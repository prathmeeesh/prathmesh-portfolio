// Pure parts of the V4 ambient scheduler: chapter layer blending, studio drift and the emitter mask.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const dir = path.resolve(__dirname, '../src/app/components/code-to-experience');
const scenes = fs.readFileSync(path.join(dir, 'environments/scenes.js'), 'utf8');
const pick = name => scenes.slice(scenes.indexOf(`export const ${name}`), scenes.indexOf(';\n', scenes.indexOf(`export const ${name}`)) + 2);
const source = [pick('CHAPTER_SCENES'), pick('MOTION_LAYERS'), fs.readFileSync(path.join(dir, 'ambientScene.js'), 'utf8').replace(/^import .*$/m, '')]
  .join('\n').replace(/export /g, '');
const sandbox = {};
vm.createContext(sandbox);
const { motionMix, driftAt, CHAPTER_SCENES } = vm.runInContext(`${source}\n({ motionMix, driftAt, CHAPTER_SCENES });`, sandbox);

test('chapters 01–09 each have living motion, and layers blend across boundaries instead of popping', () => {
  assert.equal(CHAPTER_SCENES.length, 9);
  for (let i = 0; i < 9; i++) {
    const mix = motionMix(i + 0.5);
    assert.ok(Object.values(mix).some(v => v > 0.1), `chapter ${i + 1} has a time layer`);
  }
  // Continuity: a tiny step in progress never changes any weight by more than a tiny amount.
  for (let t = 0; t < 8.99; t += 0.01) {
    const a = motionMix(t), b = motionMix(t + 0.01);
    for (const key of Object.keys(a)) assert.ok(Math.abs(a[key] - b[key]) < 0.06, `${key} jumps at t=${t.toFixed(2)}`);
  }
  assert.equal(motionMix(0.2).drift, 1);
  assert.equal(motionMix(3.5).drift, 0);
});

test('studio drift stays within safe limits and is a pure function of time', () => {
  let max = { x: 0, y: 0, s: 0 };
  for (let s = 0; s < 120; s += 0.25) {
    const d = driftAt(s);
    max = { x: Math.max(max.x, Math.abs(d.x)), y: Math.max(max.y, Math.abs(d.y)), s: Math.max(max.s, d.s - 1) };
    assert.ok(d.s >= 1);
  }
  assert.ok(max.x <= 7 && max.y <= 4 && max.s <= 0.0091);
  assert.deepEqual(driftAt(12.5), driftAt(12.5));
});

test('every film frame has its emitter map, at the size its manifest declares', () => {
  const root = path.resolve(__dirname, '../public/cinematic');
  for (const scene of ['pipeline', 'runtime', 'library']) for (const variant of ['desktop', 'mobile', 'desktop-hd', 'mobile-hd']) {
    // Base tiers always ship; an HD tier is optional per film, but complete whenever it ships.
    if (variant.endsWith('-hd') && !fs.existsSync(path.join(root, scene, variant, 'manifest.json'))) continue;
    const manifest = JSON.parse(fs.readFileSync(path.join(root, scene, variant, 'manifest.json'), 'utf8'));
    assert.ok(manifest.emit, `${scene}/${variant} declares emitter maps`);
    const files = fs.readdirSync(path.join(root, scene, variant, 'emit')).filter(name => name.endsWith('.webp'));
    assert.equal(files.length, manifest.frames, `${scene}/${variant} has one map per frame`);
    const first = fs.readFileSync(path.join(root, scene, variant, 'emit', files[0]));
    assert.equal(first.toString('ascii', 0, 4), 'RIFF');
    assert.equal(first.toString('ascii', 12, 16), 'VP8X');            // extended WebP: the map lives in alpha
    const width = 1 + first.readUIntLE(24, 3), height = 1 + first.readUIntLE(27, 3);
    assert.deepEqual([width, height], [manifest.emit.width, manifest.emit.height]);
    assert.ok(manifest.emit.bytes / manifest.frames < 12 * 1024, 'maps stay small');
  }
});
