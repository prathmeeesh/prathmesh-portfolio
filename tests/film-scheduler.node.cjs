const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = fs.readFileSync(path.resolve(__dirname, '../src/app/components/code-to-experience/filmScheduler.js'), 'utf8').replace(/export /g, '');
const create = (options = '') => { const sb = {}; vm.createContext(sb); return vm.runInContext(source + `\ncreateFilmScheduler(${options});`, sb); };

test('every display frame presents the film while frames are on time, at any refresh rate', () => {
  for (const hz of [60, 120]) {
    const s = create(); let t = 0, presented = 0;
    for (let i = 0; i < 240; i++) { t += 1000 / hz; if (s.frame(t, 3)) presented++; }
    assert.equal(presented, 240); assert.equal(s.stride, 1);
  }
});

test('measured pressure during a fast scrub halves film presentation, with hysteresis, then recovers', () => {
  const s = create(); let t = 0;
  for (let i = 0; i < 30; i++) { t += 16.7; s.frame(t, 6); }
  for (let i = 0; i < 6; i++) { t += i % 2 ? 16.7 : 40; s.frame(t, 6); }   // missed vsyncs while scrubbing fast
  assert.equal(s.stride, 2);
  let presented = 0;
  for (let i = 0; i < 10; i++) { t += 16.7; if (s.frame(t, 6)) presented++; }
  assert.ok(presented >= 4 && presented <= 6, `about half presented while held (${presented})`);
  for (let i = 0; i < 60; i++) { t += 16.7; s.frame(t, 6); }
  assert.equal(s.stride, 1);
});

test('a typical wheel speed keeps every film frame, even with some missed vsyncs', () => {
  const s = create(); let t = 0, presented = 0;
  for (let i = 0; i < 30; i++) { t += 16.7; s.frame(t, 3); }
  for (let i = 0; i < 24; i++) { t += i % 2 ? 16.7 : 40; if (s.frame(t, 3)) presented++; }
  assert.equal(presented, 24); assert.equal(s.stride, 1);
});

test('slow scrolling never drops film frames, and an idle gap is not a slow frame', () => {
  const s = create(); let t = 0;
  for (let i = 0; i < 30; i++) { t += 16.7; s.frame(t, 0.5); }
  for (let i = 0; i < 10; i++) { t += 40; assert.equal(s.frame(t, 0.5), true); }
  assert.equal(s.stride, 1);
  t += 3000; assert.equal(s.frame(t, 3), true);
});

test('the fixed baseline presents every display frame even under pressure', () => {
  const s = create('{ fixed: true }'); let t = 0, presented = 0;
  for (let i = 0; i < 60; i++) { t += i % 2 ? 16.7 : 40; if (s.frame(t, 3)) presented++; }
  assert.equal(presented, 60); assert.equal(s.stride, 1);
});
