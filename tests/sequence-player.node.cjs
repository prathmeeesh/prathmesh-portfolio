const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

function setup(overrides = {}) {
  const source = fs.readFileSync(path.resolve(__dirname, '../src/app/components/code-to-experience/pipeline.js'), 'utf8').replace(/export /g, '');
  const sandbox = {AbortController, setTimeout, clearTimeout, window: {}, createImageBitmap: async () => ({close() {}}), ...overrides};
  vm.createContext(sandbox);
  const Player = vm.runInContext(source + '\nSequencePlayer;', sandbox);
  const draws = [];
  const canvas = {dataset: {}, getContext: () => ({drawImage: (...args) => draws.push(args)})};
  const player = new Player(canvas, {decodeWindow: 1});
  return {player, draws, canvas, sandbox};
}
const flush = () => new Promise(resolve => setImmediate(resolve));
function prime(player) {
  player.manifest = {frames: 3, tStart: 0, tEnd: 2, width: 10, height: 10};
  player.blobs = ['first', 'second', 'third'];
  player.active = true;
}

test('disposing aborts pending manifest work and never publishes late metadata', async () => {
  let resolveFetch, signal;
  const {player, canvas} = setup({fetch: (_, options) => {signal = options.signal; return new Promise(resolve => {resolveFetch = resolve;});}});
  let ready = 0; player.onReady = () => ready++;
  const loading = player.load('desktop'); player.dispose();
  assert.equal(signal.aborted, true);
  resolveFetch({ok: true, json: async () => ({frames: 3})});
  await loading;
  assert.equal(player.manifest, null); assert.equal(ready, 0); assert.equal(canvas.dataset.frames, undefined);
});

test('a released frame finishing decode is closed instead of reviving the hidden film', async () => {
  let resolveDecode, closed = 0;
  const {player, draws} = setup({createImageBitmap: () => new Promise(resolve => {resolveDecode = resolve;})});
  prime(player); player.wanted = 1;
  const decoding = player.decode(1); player.release();
  resolveDecode({close() {closed++;}}); await decoding;
  assert.equal(closed, 1); assert.equal(player.bitmaps.size, 0); assert.equal(draws.length, 0);
});

test('an old viewport decode cannot populate or draw in the replacement variant', async () => {
  let resolveDecode, closed = 0;
  const {player, draws} = setup({createImageBitmap: () => new Promise(resolve => {resolveDecode = resolve;})});
  prime(player); const pending = player.decode(1); player.reset();
  player.manifest = {frames: 3, width: 20, height: 20};
  resolveDecode({close() {closed++;}}); await pending;
  assert.equal(closed, 1); assert.equal(player.bitmaps.size, 0); assert.equal(draws.length, 0);
});

test('native decode concurrency is bounded while a new target still reaches its exact frame', async () => {
  const pending = []; let active = 0, peak = 0;
  const {player} = setup({createImageBitmap: () => {active++; peak = Math.max(peak, active); return new Promise(resolve => pending.push(() => {active--; resolve({close() {}});}));}});
  prime(player); player.seek(0); player.seek(2);
  assert.equal(peak, 2);
  for (let i = 0; i < 10 && (pending.length || player.activeDecodes); i++) {pending.shift()?.(); await flush();}
  assert.equal(player.drawn, 2); assert.equal(peak, 2); assert.equal(player.activeDecodes, 0);
  player.dispose();
});

test('failed bitmap decoding is contained without an unhandled retry loop', async () => {
  let calls = 0;
  const {player, draws} = setup({createImageBitmap: async () => {calls++; throw Error('invalid image');}});
  prime(player); player.seek(1); await flush(); await flush();
  assert.equal(calls, 3); assert.equal(player.activeDecodes, 0); assert.equal(draws.length, 0);
  player.dispose();
});

test('a frame response arriving after disposal cannot refill the blob cache', async () => {
  let resolveBlob, frameSignal;
  const {player} = setup({fetch: async (url, options) => {
    if (url.endsWith('manifest.json')) return {ok: true, json: async () => ({frames: 1})};
    frameSignal = options.signal;
    return {ok: true, blob: () => new Promise(resolve => {resolveBlob = resolve;})};
  }});
  player.wanted = 0;
  player.onReady = () => {player.wanted = 0;};
  await player.load('desktop'); await flush();
  assert.ok(resolveBlob); player.dispose();
  assert.equal(frameSignal.aborted, true); resolveBlob('late-data'); await flush();
  assert.equal(player.blobs.length, 0);
});
