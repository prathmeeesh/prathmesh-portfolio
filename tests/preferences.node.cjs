const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = fs.readFileSync(path.resolve(__dirname, '../src/app/components/code-to-experience/preferences.js'), 'utf8').replace(/export /g, '');
const api = vm.runInNewContext(source + ';({ parsePreferences, readPreferences, writePreferences, preferenceStorage, PREFERENCES_KEY })', {});
const memory = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), raw: m }; };

test('only valid, versioned choices are restored', () => {
  assert.deepEqual({ ...api.parsePreferences('{"v":1,"experience":"cinematic","quality":"high"}') }, { experience: 'cinematic', quality: 'high' });
  assert.deepEqual({ ...api.parsePreferences('{"v":1,"experience":"rocket","quality":"high"}') }, { quality: 'high' });
  for (const raw of [null, '', 'not json', '{"v":2,"experience":"cinematic"}', '{"experience":"cinematic"}', '{"v":1,"experience":"quick"}', '[]', '7'])
    assert.equal(api.parsePreferences(raw), null, String(raw));
});

test('choices are merged, stored with their version, and never include anything else', () => {
  const s = memory();
  assert.equal(api.writePreferences(s, { experience: 'cinematic' }), true);
  assert.equal(api.writePreferences(s, { quality: 'high', automatic: 'low' }), true);
  assert.deepEqual(JSON.parse(s.raw.get(api.PREFERENCES_KEY)), { v: 1, experience: 'cinematic', quality: 'high' });
  assert.deepEqual({ ...api.readPreferences(s) }, { experience: 'cinematic', quality: 'high' });
});

test('unavailable or failing storage means the defaults, without throwing', () => {
  const throwing = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
  assert.equal(api.readPreferences(throwing), null);
  assert.equal(api.writePreferences(throwing, { quality: 'high' }), false);
  assert.equal(api.readPreferences(null), null);
  assert.equal(api.writePreferences(null, { quality: 'high' }), false);
  const blocked = {}; Object.defineProperty(blocked, 'localStorage', { get() { throw new Error('SecurityError'); } });
  assert.equal(api.preferenceStorage(blocked), null);
});
