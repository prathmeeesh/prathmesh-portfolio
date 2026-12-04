const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = fs.readFileSync(path.resolve(__dirname, '../src/app/components/code-to-experience/filmTier.js'), 'utf8').replace(/export /g, '');
const { chooseFilmVariant } = vm.runInNewContext(source + ';({ chooseFilmVariant })', {});
const laptop = { portrait: false, cores: 12, memory: 8, viewport: { w: 1440, h: 900 }, dpr: 1 };
const phone = { portrait: true, cores: 8, memory: 4, viewport: { w: 390, h: 844 }, dpr: 3 };
const pick = (over) => chooseFilmVariant({ scene: 'pipeline', experience: 'balanced', quality: 'auto', ...laptop, ...over });

test('Balanced with Automatic quality keeps the standard frames; Cinematic prefers the HD masters', () => {
  assert.equal(pick({}), 'desktop');
  assert.equal(pick({ experience: 'cinematic' }), 'desktop-hd');
  assert.equal(pick({ experience: 'cinematic', ...phone }), 'mobile-hd');
});

test('explicit quality wins over the experience and the device heuristics; data saving wins over both', () => {
  assert.equal(pick({ quality: 'high' }), 'desktop-hd');
  assert.equal(pick({ quality: 'high', cores: 2, memory: 2, viewport: { w: 800, h: 450 } }), 'desktop-hd');
  assert.equal(pick({ experience: 'cinematic', quality: 'low' }), 'desktop');
  assert.equal(pick({ experience: 'cinematic', quality: 'high', saveData: true }), 'desktop');
});

test('Cinematic with Automatic quality falls back on a constrained device or where HD adds nothing', () => {
  assert.equal(pick({ experience: 'cinematic', cores: 2 }), 'desktop');
  assert.equal(pick({ experience: 'cinematic', memory: 2 }), 'desktop');
  assert.equal(pick({ experience: 'cinematic', viewport: { w: 1280, h: 720 } }), 'desktop');
});

test('a film without an HD master for this orientation never asks for one', () => {
  for (const quality of ['auto', 'high']) assert.equal(chooseFilmVariant({ scene: 'library', experience: 'cinematic', quality, ...phone }), 'mobile');
  assert.equal(chooseFilmVariant({ scene: 'library', experience: 'cinematic', quality: 'high', ...laptop }), 'desktop-hd');
  assert.equal(chooseFilmVariant({ scene: 'library', quality: 'high', pinned: 'hd', ...phone }), 'mobile');
});

test('a pinned measurement tier overrides the preferences', () => {
  assert.equal(pick({ experience: 'cinematic', pinned: 'base' }), 'desktop');
  assert.equal(pick({ pinned: 'hd' }), 'desktop-hd');
});
