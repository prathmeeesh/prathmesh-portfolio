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
  player.onReady = () => {player.wanted = 0; player.active = true;}; // A visible scene permits background frame fetching.
  await player.load('desktop'); await flush();
  assert.ok(resolveBlob); player.dispose();
  assert.equal(frameSignal.aborted, true); resolveBlob('late-data'); await flush();
  assert.equal(player.blobs.length, 0);
});

test('frame prefetch waits offscreen and in background, then resumes without losing the target', async () => {
  let frameRequests=0;
  const {player}=setup({fetch:async url=>url.endsWith('manifest.json')
    ? {ok:true,json:async()=>({frames:1,width:10,height:10,tStart:0,tEnd:1})}
    : (frameRequests++,{ok:true,blob:async()=>'frame'})});
  await player.load('desktop');await flush();assert.equal(frameRequests,0);
  player.setSuspended(true);player.seek(0);await flush();assert.equal(frameRequests,0);
  player.setSuspended(false);await flush();await flush();assert.equal(frameRequests,1);
  assert.equal(player.wanted,0);player.dispose();
});

test('balanced cache limits release furthest images and offscreen canvases release their backing store',()=>{
  const {player,canvas}=setup();let closed=0;prime(player);player.wanted=1;
  for(let i=0;i<10;i++)player.bitmaps.set(i,{close(){closed++}});
  player.configure({maxDpr:1,cacheSize:6,decodeWindow:2,concurrency:2});
  assert.equal(player.bitmaps.size,6);assert.equal(closed,4);assert.equal(player.bitmaps.has(1),true);
  player.release();assert.equal(closed,10);assert.equal(canvas.width,1);assert.equal(canvas.height,1);
});

test('decoding leans ahead of the direction of travel and a fallback never runs past the scroll', async () => {
  const order = [];
  const {player, draws} = setup({createImageBitmap: async blob => { order.push(blob); return {close() {}}; }});
  player.manifest = {frames: 30, tStart: 0, tEnd: 29, width: 10, height: 10};
  player.blobs = Array.from({length: 30}, (_, i) => i);
  player.active = true; player.decodeWindow = 2; player.cacheSize = 12;
  const settle = async () => { for (let i = 0; i < 30; i++) await flush(); };
  player.seek(5); await settle();
  order.length = 0;
  player.seek(8); await settle();                       // forward: 9–12 ahead, only 7 behind
  assert.deepEqual(order, [10, 11, 12]);
  assert.equal(player.drawn, 8);
  // Moving forward to 15 with 17 decoded but 15 not yet: the picture advances to 12, never to 17 and back.
  const pending = [];
  const slow = setup({createImageBitmap: () => new Promise(resolve => pending.push(resolve))});
  Object.assign(slow.player, {manifest: player.manifest, blobs: player.blobs, active: true, decodeWindow: 2, cacheSize: 12});
  for (const f of [8, 12, 17]) slow.player.bitmaps.set(f, {close() {}});
  slow.player.seek(8);
  slow.player.seek(15);
  assert.equal(slow.player.drawn, 12);
  assert.equal(slow.player.dir, 1);
  slow.player.seek(10);                                 // reverse: direction flips immediately
  assert.equal(slow.player.dir, -1);
  assert.ok(draws.length > 0);
  slow.player.dispose(); player.dispose();
});

test('film cross-fades keep the outgoing film opaque underneath, in both directions', () => {
  const source = fs.readFileSync(path.resolve(__dirname, '../src/app/components/code-to-experience/pipeline.js'), 'utf8').replace(/export /g, '');
  const sandbox = {window: {}}; vm.createContext(sandbox);
  const layered = vm.runInContext(source + '\nlayeredOpacities;', sandbox);
  assert.deepEqual(Array.from(layered([1, 0, 0])), [1, 0, 0]);
  assert.deepEqual(Array.from(layered([0.4, 0.6, 0])), [1, 0.6, 0]);           // mid-dissolve: no black shows through
  assert.deepEqual(Array.from(layered([0.4, 0.6, 0], [true, false, true])), [0.4, 0.6, 0]);   // incoming without a picture
  assert.deepEqual(Array.from(layered([0, 0.3, 0.7])), [0, 1, 0.7]);
});

const tiers = url => url.endsWith('manifest.json')
  ? Promise.resolve({ ok: true, json: async () => ({ frames: 3, tStart: 0, tEnd: 2, width: url.includes('-hd') ? 20 : 10, height: url.includes('-hd') ? 20 : 10 }) })
  : new Promise(() => {});

test('switching tier keeps the current picture and frame until the new tier draws that frame, at its own size', async () => {
  const { player, canvas, draws } = setup({ fetch: tiers });
  await player.load('desktop');
  player.resize(100, 100);
  player.active = true; player.bitmaps.set(1, { close() {} }); player.wanted = 1; player.draw(1);
  assert.equal(canvas.width, 10); assert.equal(player.drawn, 1);
  await player.switchVariant('desktop-hd');
  assert.equal(player.variant, 'desktop-hd'); assert.equal(player.manifest.width, 20);
  assert.equal(player.hasPicture, true); assert.equal(player.drawn, 1); assert.equal(canvas.dataset.frame, '1');
  player.resize(100, 100);
  assert.equal(canvas.width, 10, 'the kept picture is not cleared by a resize');
  assert.equal(player.bitmaps.size, 0, 'the previous tier\'s decoded frames are released');
  player.bitmaps.set(1, { close() {} }); player.draw(1);
  assert.equal(canvas.width, 20); assert.equal(canvas.height, 20); assert.equal(draws.length, 2);
  player.dispose();
});

test('a superseded tier switch never replaces the newer choice, and a failed one leaves the current tier', async () => {
  let release;
  const fetch = url => (url.includes('/desktop-hd/') ? new Promise(resolve => { release = () => resolve({ ok: true, json: async () => ({ frames: 3, width: 20, height: 20 }) }); }) : tiers(url));
  const { player } = setup({ fetch });
  await player.load('desktop');
  player.active = true; player.bitmaps.set(0, { close() {} }); player.wanted = 0; player.draw(0);
  const first = player.switchVariant('desktop-hd');
  await player.switchVariant('mobile');
  release(); await first;
  assert.equal(player.variant, 'mobile'); assert.equal(player.manifest.width, 10);
  const failing = setup({ fetch: url => (url.includes('-hd') ? Promise.resolve({ ok: false, status: 404 }) : tiers(url)) });
  await failing.player.load('desktop');
  failing.player.active = true; failing.player.bitmaps.set(2, { close() {} }); failing.player.wanted = 2; failing.player.draw(2);
  await assert.rejects(failing.player.switchVariant('desktop-hd'));
  assert.equal(failing.player.variant, 'desktop'); assert.equal(failing.player.drawn, 2); assert.equal(failing.player.manifest.width, 10);
  player.dispose(); failing.player.dispose();
});

test('after a tier switch the wanted frame is fetched, decoded and drawn by the normal path, though its index is already shown', async () => {
  const fetch = url => (url.endsWith('manifest.json') ? tiers(url) : (url.includes('-hd/') ? Promise.resolve({ ok: true, blob: async () => 'hd frame' }) : new Promise(() => {})));
  const { player, canvas } = setup({ fetch });
  await player.load('desktop');
  player.resize(100, 100);
  player.active = true; player.bitmaps.set(1, { close() {} }); player.wanted = 1; player.draw(1);
  await player.switchVariant('desktop-hd');
  for (let i = 0; i < 40 && canvas.width !== 20; i++) await new Promise(resolve => setTimeout(resolve, 5));
  assert.equal(canvas.width, 20, 'the HD frame replaced the kept picture');
  assert.equal(player.drawn, 1); assert.equal(player.hasPicture, true);
  player.dispose();
});
