import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatDuration,
  parseExtension,
  suggestEpisodeFromFilename,
  reorderEpisodes,
  computeWatchPercent,
  selectActiveBtsId,
  findForbiddenCopyWord,
  validateManifestCopy,
  exportManifestJson,
  parseImportedManifestJson,
} from './manifest';
import { DEFAULT_MANIFEST } from '../data/defaultManifest';

test('formatDuration formats seconds accurately into m:ss', () => {
  assert.equal(formatDuration(0), '0:00');
  assert.equal(formatDuration(-5), '0:00');
  assert.equal(formatDuration(94), '1:34');
  assert.equal(formatDuration(138), '2:18');
  assert.equal(formatDuration(65.4), '1:05');
});

test('parseExtension extracts normalized file extensions', () => {
  assert.equal(parseExtension('EP01_flowers.MP4'), 'mp4');
  assert.equal(parseExtension('soundtrack.final.wav'), 'wav');
  assert.equal(parseExtension('noext'), '');
});

test('suggestEpisodeFromFilename identifies episodes and BTS clips honestly', () => {
  const f1 = suggestEpisodeFromFilename('ep01_sorry_flowers_1080p.mp4');
  assert.equal(f1.suggestedEpisodeNumber, '01');
  assert.equal(f1.suggestedCategory, 'main');
  assert.equal(f1.extension, 'mp4');

  const f2 = suggestEpisodeFromFilename('nature_leaves_draft.mov');
  assert.equal(f2.suggestedEpisodeNumber, '02');

  const f3 = suggestEpisodeFromFilename('blooper_wind_take3.mp4');
  assert.equal(f3.suggestedCategory, 'bts');
  assert.equal(f3.suggestedEpisodeNumber, null);

  const f4 = suggestEpisodeFromFilename('final_thoughts_v2.mp4');
  assert.equal(f4.suggestedEpisodeNumber, '08');
  assert.equal(f4.suggestedCategory, 'finale');
});

test('reorderEpisodes swaps episode positions and renumbers order sequentially', () => {
  const sample = DEFAULT_MANIFEST.episodes.slice(0, 3);
  const movedUp = reorderEpisodes(sample, 'ep-02', 'up');
  assert.deepEqual(
    movedUp.map((e) => e.id),
    ['ep-02', 'ep-01', 'ep-03']
  );
  assert.deepEqual(
    movedUp.map((e) => e.order),
    [1, 2, 3]
  );

  const movedEdge = reorderEpisodes(sample, 'ep-01', 'up');
  assert.deepEqual(
    movedEdge.map((e) => e.id),
    ['ep-01', 'ep-02', 'ep-03']
  );
});

test('computeWatchPercent bounds progress between 0 and 100', () => {
  assert.equal(computeWatchPercent(0, 100), 0);
  assert.equal(computeWatchPercent(45, 100), 45);
  assert.equal(computeWatchPercent(200, 100), 100);
  assert.equal(computeWatchPercent(20, 0), 0);
});

test('selectActiveBtsId picks the most visible centered clip above threshold', () => {
  assert.equal(selectActiveBtsId([]), null);
  assert.equal(
    selectActiveBtsId([
      { id: 'bts-01', intersectionRatio: 0.2, centerDistancePx: 50 },
    ]),
    null
  );
  assert.equal(
    selectActiveBtsId([
      { id: 'bts-01', intersectionRatio: 0.6, centerDistancePx: 140 },
      { id: 'bts-02', intersectionRatio: 0.65, centerDistancePx: 25 },
    ]),
    'bts-02'
  );
  assert.equal(
    selectActiveBtsId([
      { id: 'bts-01', intersectionRatio: 0.9, centerDistancePx: 100 },
      { id: 'bts-02', intersectionRatio: 0.45, centerDistancePx: 40 },
    ]),
    'bts-01'
  );
});

test('default manifest contains zero occurrences of forbidden word friend', () => {
  const issues = validateManifestCopy(DEFAULT_MANIFEST);
  assert.deepEqual(issues, []);
  assert.equal(findForbiddenCopyWord('Hello Bujji'), null);
  assert.equal(findForbiddenCopyWord('My best friend forever'), 'friend');
});

test('exportManifestJson and parseImportedManifestJson round-trip cleanly', () => {
  const raw = exportManifestJson(DEFAULT_MANIFEST);
  const parsed = parseImportedManifestJson(raw);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.manifest.episodes.length, DEFAULT_MANIFEST.episodes.length);
    assert.equal(parsed.manifest.btsEntries.length, DEFAULT_MANIFEST.btsEntries.length);
  }

  const bad = parseImportedManifestJson('{ invalid');
  assert.equal(bad.ok, false);
});
