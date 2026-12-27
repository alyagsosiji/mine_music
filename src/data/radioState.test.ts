import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampVolume,
  formatAsciiVolumeBar,
  formatDuration,
  getNextTrackIndex,
  getPrevTrackIndex,
  parseSettings,
  serializeSettings,
  stepVolume,
} from './radioState';

test('volume clamping and stepping stay in [0, 1]', () => {
  assert.equal(clampVolume(1.5), 1);
  assert.equal(clampVolume(-0.2), 0);
  assert.equal(stepVolume(0.7, 0.1), 0.8);
  assert.equal(stepVolume(0.0, -0.1), 0);
  assert.equal(stepVolume(1.0, 0.1), 1);
});

test('formatAsciiVolumeBar matches retro 10-slot radio bar format', () => {
  assert.equal(formatAsciiVolumeBar(0.8, false), '[########..]');
  assert.equal(formatAsciiVolumeBar(0.8, true), '[..........]');
  assert.equal(formatAsciiVolumeBar(0, false), '[..........]');
  assert.equal(formatAsciiVolumeBar(1, false), '[##########]');
});

test('formatDuration formats seconds as MM:SS', () => {
  assert.equal(formatDuration(0), '00:00');
  assert.equal(formatDuration(65), '01:05');
  assert.equal(formatDuration(134.9), '02:14');
  assert.equal(formatDuration(-10), '00:00');
});

test('track index cycling wraps cleanly forward and backward', () => {
  assert.equal(getNextTrackIndex(5, 6, false), 0);
  assert.equal(getNextTrackIndex(2, 6, false), 3);
  assert.equal(getPrevTrackIndex(0, 6), 5);
  assert.equal(getPrevTrackIndex(3, 6), 2);
  // Shuffle never repeats same index when total > 1
  assert.notEqual(getNextTrackIndex(2, 6, true, () => 2 / 6), 2);
});

test('settings serialization round-trips safely and rejects malformed input', () => {
  const raw = serializeSettings({
    volume: 0.7,
    muted: false,
    biomeId: 'spruce-rain',
    visualMode: 'ascii',
    autoAdvance: true,
    ambience: { rain: 0.5, campfire: 0.3, wind: 0.2 },
    customTracks: [],
  });
  const parsed = parseSettings(raw);
  assert.equal(parsed.volume, 0.7);
  assert.equal(parsed.biomeId, 'spruce-rain');
  assert.equal(parsed.visualMode, 'ascii');
  assert.deepEqual(parsed.ambience, { rain: 0.5, campfire: 0.3, wind: 0.2 });

  assert.deepEqual(parseSettings('not-json'), {});
  assert.deepEqual(parseSettings(null), {});
});
