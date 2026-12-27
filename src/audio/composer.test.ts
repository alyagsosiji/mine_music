import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILTIN_TRACKS,
  composeProceduralTrack,
  getTrackDurationSeconds,
  midiToFreq,
} from './composer';

test('midiToFreq computes accurate standard concert pitch', () => {
  assert.equal(Math.round(midiToFreq(69)), 440);
  assert.equal(Math.round(midiToFreq(60) * 100) / 100, 261.63);
  assert.equal(Math.round(midiToFreq(57)), 220);
});

test('built-in catalog has exactly 100 unique calm Minecraft BGM tracks', () => {
  assert.equal(BUILTIN_TRACKS.length, 100);

  const ids = new Set<string>();
  const titles = new Set<string>();

  for (let i = 0; i < BUILTIN_TRACKS.length; i++) {
    const track = BUILTIN_TRACKS[i];
    assert.equal(track.numberLabel, String(i + 1).padStart(3, '0'));
    assert.ok(!ids.has(track.id), `duplicate track id ${track.id}`);
    assert.ok(!titles.has(track.titleKo), `duplicate title ${track.titleKo}`);
    ids.add(track.id);
    titles.add(track.titleKo);

    assert.ok(track.bpm >= 50 && track.bpm <= 76, `${track.titleKo} BPM ${track.bpm} should stay calm`);
    assert.ok(track.events.length >= 20, `${track.id} should have rich musical events`);
    const dur = getTrackDurationSeconds(track);
    assert.ok(dur >= 30 && dur <= 120, `${track.id} loop duration ${dur}s should be reasonable`);
    for (const ev of track.events) {
      assert.ok(ev.beat >= 0 && ev.beat < track.totalBars * track.beatsPerBar);
      assert.ok(ev.midi >= 30 && ev.midi <= 96);
      assert.ok(ev.velocity > 0 && ev.velocity <= 1);
    }
  }
});

test('composeProceduralTrack generates deterministic valid custom tracks', () => {
  const trackA = composeProceduralTrack(
    {
      titleKo: '테스트 숲의 밤',
      scaleMood: 'forest-dorian',
      bpm: 66,
      leadStyle: 'piano',
      seed: 12345,
    },
    101
  );
  const trackB = composeProceduralTrack(
    {
      titleKo: '테스트 숲의 밤',
      scaleMood: 'forest-dorian',
      bpm: 66,
      leadStyle: 'piano',
      seed: 12345,
    },
    101
  );

  assert.equal(trackA.titleKo, '테스트 숲의 밤');
  assert.equal(trackA.numberLabel, '101');
  assert.equal(trackA.bpm, 66);
  assert.equal(trackA.isCustom, true);
  assert.equal(trackA.events.length, trackB.events.length);
  assert.deepEqual(trackA.events, trackB.events);
  assert.ok(trackA.events.some((e) => e.voice === 'bass'));
  assert.ok(trackA.events.some((e) => e.voice === 'pad'));
  assert.ok(trackA.events.some((e) => e.voice === 'piano'));
});

test('composeProceduralTrack clamps extreme BPM values to calm bounds', () => {
  const slow = composeProceduralTrack({ scaleMood: 'cavern-minor', bpm: 10, leadStyle: 'ambient', seed: 1 });
  const fast = composeProceduralTrack({ scaleMood: 'cherry-lydian', bpm: 240, leadStyle: 'celesta', seed: 2 });
  assert.equal(slow.bpm, 50);
  assert.equal(fast.bpm, 84);
});
