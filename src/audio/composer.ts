export type InstrumentVoice = 'piano' | 'pad' | 'celesta' | 'bass';

export type TrackCategory = 'overworld' | 'rain' | 'dawn' | 'cavern' | 'custom';

export interface NoteEvent {
  /** Start time in beats (0-based within the loop) */
  beat: number;
  /** MIDI note number (e.g., 60 = C4) */
  midi: number;
  /** Duration in beats */
  duration: number;
  /** Velocity 0..1 */
  velocity: number;
  /** Instrument voice */
  voice: InstrumentVoice;
}

export interface TrackDefinition {
  id: string;
  numberLabel: string;
  titleKo: string;
  titleEn: string;
  moodKo: string;
  category: TrackCategory;
  keyLabel: string;
  bpm: number;
  beatsPerBar: number;
  totalBars: number;
  discColor: string;
  isCustom?: boolean;
  events: NoteEvent[];
}

export type ScaleMood = 'plains-major' | 'forest-dorian' | 'cherry-lydian' | 'cavern-minor';
export type LeadStyle = 'piano' | 'celesta' | 'ambient';

export interface ComposeOptions {
  titleKo?: string;
  scaleMood: ScaleMood;
  bpm: number;
  leadStyle: LeadStyle;
  seed: number;
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function getTrackDurationSeconds(track: TrackDefinition): number {
  const totalBeats = track.totalBars * track.beatsPerBar;
  return (totalBeats * 60) / Math.max(30, track.bpm);
}

/** Deterministic PRNG (Mulberry32) */
export function createSeededRng(seed: number): () => number {
  let a = (Math.floor(seed) >>> 0) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Helper to add a chord as pad or piano notes */
function addChord(
  events: NoteEvent[],
  beat: number,
  midis: number[],
  duration: number,
  velocity: number,
  voice: InstrumentVoice,
  arpeggiateStep = 0
) {
  midis.forEach((midi, idx) => {
    events.push({
      beat: beat + idx * arpeggiateStep,
      midi,
      duration: Math.max(0.5, duration - idx * arpeggiateStep * 0.4),
      velocity,
      voice,
    });
  });
}

// ============================================================================
// 6 HAND-CRAFTED SIGNATURE MINECRAFT-INSPIRED BGM COMPOSITIONS (001 ~ 006)
// ============================================================================

function buildBirchDusk(): TrackDefinition {
  const events: NoteEvent[] = [];
  const chords: { bar: number; bass: number; pad: number[]; piano: number[] }[] = [
    { bar: 0, bass: 41, pad: [53, 57, 60, 64], piano: [53, 60, 64] },
    { bar: 2, bass: 48, pad: [52, 55, 60, 62], piano: [48, 55, 62] },
    { bar: 4, bass: 45, pad: [52, 57, 60, 64], piano: [45, 57, 60] },
    { bar: 6, bass: 43, pad: [50, 55, 59, 62], piano: [43, 55, 59] },
    { bar: 8, bass: 41, pad: [53, 57, 60, 67], piano: [53, 60, 67] },
    { bar: 10, bass: 43, pad: [50, 55, 59, 64], piano: [43, 55, 64] },
    { bar: 12, bass: 45, pad: [52, 57, 60, 67], piano: [45, 57, 64] },
    { bar: 14, bass: 48, pad: [52, 55, 60, 64], piano: [48, 55, 60] },
  ];

  for (const c of chords) {
    const b = c.bar * 4;
    events.push({ beat: b, midi: c.bass, duration: 7.5, velocity: 0.42, voice: 'bass' });
    addChord(events, b, c.pad, 7.6, 0.24, 'pad');
    addChord(events, b, c.piano, 3.8, 0.48, 'piano', 0.14);
    addChord(events, b + 4, c.piano, 3.6, 0.36, 'piano', 0.18);
  }

  const melody: [number, number, number, number][] = [
    [1.0, 69, 2.5, 0.56],
    [3.5, 67, 1.5, 0.48],
    [5.0, 64, 3.0, 0.52],
    [9.0, 67, 2.0, 0.54],
    [11.0, 64, 1.5, 0.46],
    [12.5, 62, 3.0, 0.50],
    [17.0, 64, 2.0, 0.52],
    [19.0, 67, 2.0, 0.56],
    [21.0, 72, 3.0, 0.60],
    [25.0, 71, 2.5, 0.54],
    [27.5, 67, 2.5, 0.48],
    [30.0, 64, 2.0, 0.42],
    [33.0, 72, 2.0, 0.58],
    [35.0, 74, 1.5, 0.52],
    [36.5, 76, 3.2, 0.62],
    [41.0, 74, 2.0, 0.54],
    [43.0, 71, 2.0, 0.50],
    [45.0, 67, 2.8, 0.48],
    [49.0, 69, 2.0, 0.52],
    [51.0, 72, 2.0, 0.56],
    [53.0, 69, 2.5, 0.48],
    [56.5, 67, 3.0, 0.50],
    [60.0, 64, 3.8, 0.44],
  ];

  for (const [beat, midi, duration, velocity] of melody) {
    events.push({ beat, midi, duration, velocity, voice: 'piano' });
  }

  const sparkles: [number, number][] = [
    [34.5, 81],
    [39.0, 79],
    [44.5, 83],
    [52.5, 79],
    [58.5, 76],
  ];
  for (const [beat, midi] of sparkles) {
    events.push({ beat, midi, duration: 2.4, velocity: 0.28, voice: 'celesta' });
  }

  return {
    id: 'birch-dusk',
    numberLabel: '001',
    titleKo: '자작나무 황혼',
    titleEn: 'Birch Dusk',
    moodKo: '따뜻한 피아노 · 평온함',
    category: 'overworld',
    keyLabel: 'C Maj',
    bpm: 66,
    beatsPerBar: 4,
    totalBars: 16,
    discColor: '#34d399',
    events,
  };
}

function buildRainOnSpruce(): TrackDefinition {
  const events: NoteEvent[] = [];
  const chords: { bar: number; bass: number; pad: number[]; piano: number[] }[] = [
    { bar: 0, bass: 38, pad: [50, 53, 57, 60], piano: [50, 57, 60] },
    { bar: 2, bass: 46, pad: [50, 53, 58, 62], piano: [46, 53, 62] },
    { bar: 4, bass: 41, pad: [53, 57, 60, 64], piano: [41, 57, 60] },
    { bar: 6, bass: 45, pad: [52, 57, 60, 64], piano: [45, 52, 60] },
    { bar: 8, bass: 43, pad: [50, 55, 58, 62], piano: [43, 55, 58] },
    { bar: 10, bass: 38, pad: [50, 53, 57, 64], piano: [50, 57, 64] },
    { bar: 12, bass: 46, pad: [53, 58, 62, 65], piano: [46, 58, 62] },
    { bar: 14, bass: 45, pad: [52, 57, 60, 62], piano: [45, 52, 57] },
  ];

  for (const c of chords) {
    const b = c.bar * 4;
    events.push({ beat: b, midi: c.bass, duration: 7.8, velocity: 0.48, voice: 'bass' });
    addChord(events, b, c.pad, 7.8, 0.28, 'pad');
    addChord(events, b + 0.5, c.piano, 3.5, 0.42, 'piano', 0.22);
  }

  const melody: [number, number, number, number][] = [
    [2.0, 69, 3.0, 0.50],
    [5.5, 67, 2.0, 0.44],
    [8.5, 65, 3.5, 0.52],
    [13.0, 62, 2.5, 0.42],
    [17.0, 64, 2.5, 0.48],
    [20.0, 65, 2.5, 0.52],
    [23.0, 69, 3.5, 0.54],
    [27.5, 67, 3.0, 0.46],
    [33.0, 70, 2.5, 0.52],
    [36.0, 69, 2.5, 0.48],
    [39.0, 65, 3.0, 0.46],
    [43.0, 64, 3.0, 0.44],
    [48.5, 65, 2.5, 0.50],
    [51.5, 69, 3.0, 0.54],
    [55.0, 67, 2.5, 0.46],
    [58.5, 64, 4.5, 0.40],
  ];
  for (const [beat, midi, duration, velocity] of melody) {
    events.push({ beat, midi, duration, velocity, voice: 'piano' });
  }

  const drops: [number, number][] = [
    [6.0, 77],
    [14.5, 74],
    [22.0, 81],
    [30.5, 76],
    [38.0, 77],
    [46.5, 74],
    [54.0, 81],
    [61.5, 76],
  ];
  for (const [beat, midi] of drops) {
    events.push({ beat, midi, duration: 2.0, velocity: 0.24, voice: 'celesta' });
  }

  return {
    id: 'rain-on-spruce',
    numberLabel: '002',
    titleKo: '가문비 숲의 비',
    titleEn: 'Rain on Spruce',
    moodKo: '서정적 · 빗속의 쉼터',
    category: 'rain',
    keyLabel: 'D Min',
    bpm: 58,
    beatsPerBar: 4,
    totalBars: 16,
    discColor: '#60a5fa',
    events,
  };
}

function buildLanternWaltz(): TrackDefinition {
  const events: NoteEvent[] = [];
  const progression: { root: number; chord: number[]; arp: number[] }[] = [
    { root: 43, chord: [55, 59, 62], arp: [67, 71, 74] },
    { root: 43, chord: [55, 59, 62], arp: [67, 74, 71] },
    { root: 40, chord: [52, 55, 59], arp: [64, 67, 71] },
    { root: 40, chord: [52, 55, 59], arp: [67, 71, 76] },
    { root: 48, chord: [55, 60, 64], arp: [67, 72, 76] },
    { root: 48, chord: [55, 60, 64], arp: [72, 76, 79] },
    { root: 50, chord: [54, 57, 62], arp: [69, 74, 78] },
    { root: 50, chord: [54, 57, 62], arp: [66, 69, 74] },
    { root: 47, chord: [54, 59, 62], arp: [66, 71, 74] },
    { root: 40, chord: [52, 55, 59], arp: [67, 71, 74] },
    { root: 48, chord: [55, 60, 64], arp: [67, 72, 76] },
    { root: 45, chord: [52, 57, 60], arp: [64, 69, 72] },
    { root: 48, chord: [55, 60, 64], arp: [67, 72, 74] },
    { root: 50, chord: [54, 57, 62], arp: [69, 72, 74] },
    { root: 43, chord: [55, 59, 62], arp: [67, 71, 74] },
    { root: 43, chord: [55, 59, 62], arp: [71, 74, 79] },
  ];

  progression.forEach((barData, idx) => {
    const b = idx * 3;
    events.push({ beat: b, midi: barData.root, duration: 2.8, velocity: 0.42, voice: 'bass' });
    addChord(events, b + 1, barData.chord, 1.4, 0.30, 'piano');
    addChord(events, b + 2, barData.chord, 1.0, 0.24, 'piano');

    if (idx % 2 === 0) {
      addChord(events, b, barData.chord, 5.6, 0.18, 'pad');
    }

    barData.arp.forEach((n, step) => {
      events.push({
        beat: b + step,
        midi: n,
        duration: 1.8,
        velocity: step === 0 ? 0.44 : 0.34,
        voice: 'celesta',
      });
    });
  });

  const melody: [number, number, number, number][] = [
    [0, 74, 2.5, 0.52],
    [3, 71, 2.5, 0.48],
    [6, 71, 2.0, 0.50],
    [8, 72, 1.0, 0.44],
    [9, 71, 2.8, 0.48],
    [12, 67, 2.5, 0.50],
    [15, 72, 2.5, 0.54],
    [18, 74, 3.0, 0.56],
    [21, 69, 2.5, 0.48],
    [24, 74, 2.5, 0.54],
    [27, 76, 2.5, 0.56],
    [30, 79, 2.5, 0.58],
    [33, 76, 2.5, 0.52],
    [36, 74, 2.5, 0.54],
    [39, 72, 2.5, 0.50],
    [42, 71, 4.8, 0.52],
  ];
  for (const [beat, midi, duration, velocity] of melody) {
    events.push({ beat, midi, duration, velocity, voice: 'piano' });
  }

  return {
    id: 'lantern-waltz',
    numberLabel: '003',
    titleKo: '랜턴 왈츠',
    titleEn: 'Lantern Waltz',
    moodKo: '오르골 3/4박자 · 포근함',
    category: 'dawn',
    keyLabel: 'G Maj',
    bpm: 72,
    beatsPerBar: 3,
    totalBars: 16,
    discColor: '#fbbf24',
    events,
  };
}

function buildAmethystDawn(): TrackDefinition {
  const events: NoteEvent[] = [];
  const chords: { bar: number; bass: number; pad: number[]; pattern: number[] }[] = [
    { bar: 0, bass: 45, pad: [57, 61, 64, 68], pattern: [69, 73, 76, 80, 76, 73, 75, 76] },
    { bar: 2, bass: 40, pad: [52, 56, 59, 64], pattern: [68, 71, 76, 80, 76, 71, 73, 76] },
    { bar: 4, bass: 42, pad: [54, 57, 61, 64], pattern: [69, 73, 76, 78, 76, 73, 69, 73] },
    { bar: 6, bass: 47, pad: [54, 59, 63, 66], pattern: [71, 75, 78, 83, 78, 75, 71, 75] },
    { bar: 8, bass: 45, pad: [57, 61, 64, 68], pattern: [73, 76, 80, 81, 80, 76, 73, 76] },
    { bar: 10, bass: 44, pad: [56, 59, 63, 68], pattern: [71, 75, 76, 80, 76, 75, 71, 68] },
    { bar: 12, bass: 42, pad: [54, 57, 61, 68], pattern: [69, 73, 76, 80, 76, 73, 71, 69] },
    { bar: 14, bass: 40, pad: [52, 56, 59, 63], pattern: [68, 71, 75, 76, 80, 76, 71, 68] },
  ];

  for (const c of chords) {
    const b = c.bar * 4;
    events.push({ beat: b, midi: c.bass, duration: 7.5, velocity: 0.42, voice: 'bass' });
    addChord(events, b, c.pad, 7.8, 0.25, 'pad');

    for (let rep = 0; rep < 2; rep++) {
      c.pattern.forEach((midi, i) => {
        events.push({
          beat: b + rep * 4 + i * 0.5,
          midi,
          duration: 1.4,
          velocity: i % 4 === 0 ? 0.36 : 0.24,
          voice: 'celesta',
        });
      });
    }
  }

  const pianoNotes: [number, number, number][] = [
    [0, 64, 4.0],
    [4, 68, 4.0],
    [8, 63, 4.0],
    [16, 61, 4.0],
    [24, 66, 4.0],
    [32, 68, 4.0],
    [36, 71, 4.0],
    [44, 68, 4.0],
    [52, 64, 4.0],
    [56, 63, 6.0],
  ];
  for (const [beat, midi, duration] of pianoNotes) {
    events.push({ beat, midi, duration, velocity: 0.46, voice: 'piano' });
  }

  return {
    id: 'amethyst-dawn',
    numberLabel: '004',
    titleKo: '자수정 새벽',
    titleEn: 'Amethyst Dawn',
    moodKo: '영롱한 아르페지오 · 새벽녘',
    category: 'dawn',
    keyLabel: 'E Maj',
    bpm: 68,
    beatsPerBar: 4,
    totalBars: 16,
    discColor: '#f472b6',
    events,
  };
}

function buildObsidianHearth(): TrackDefinition {
  const events: NoteEvent[] = [];
  const chords: { bar: number; bass: number; pad: number[] }[] = [
    { bar: 0, bass: 37, pad: [49, 56, 61, 64] },
    { bar: 4, bass: 42, pad: [49, 54, 59, 64] },
    { bar: 8, bass: 44, pad: [51, 56, 59, 63] },
    { bar: 12, bass: 37, pad: [49, 56, 61, 63] },
  ];

  for (const c of chords) {
    const b = c.bar * 4;
    events.push({ beat: b, midi: c.bass, duration: 15.5, velocity: 0.50, voice: 'bass' });
    addChord(events, b, c.pad, 15.6, 0.30, 'pad');
  }

  const sparsePiano: [number, number, number, number][] = [
    [2.0, 61, 4.5, 0.42],
    [6.5, 68, 4.0, 0.38],
    [11.0, 64, 4.5, 0.40],
    [18.0, 66, 4.5, 0.44],
    [23.0, 63, 4.0, 0.38],
    [28.0, 61, 4.5, 0.42],
    [34.0, 68, 4.5, 0.45],
    [39.0, 71, 4.0, 0.42],
    [44.0, 66, 4.5, 0.38],
    [50.0, 64, 5.0, 0.44],
    [56.0, 63, 5.5, 0.40],
  ];
  for (const [beat, midi, duration, velocity] of sparsePiano) {
    events.push({ beat, midi, duration, velocity, voice: 'piano' });
  }

  const bells: [number, number][] = [
    [8.0, 73],
    [20.0, 78],
    [36.0, 76],
    [52.0, 73],
  ];
  for (const [beat, midi] of bells) {
    events.push({ beat, midi, duration: 4.0, velocity: 0.24, voice: 'celesta' });
  }

  return {
    id: 'obsidian-hearth',
    numberLabel: '005',
    titleKo: '흑요석 모닥불',
    titleEn: 'Obsidian Hearth',
    moodKo: '깊은 동굴 드론 · 명상',
    category: 'cavern',
    keyLabel: 'C# Dor',
    bpm: 54,
    beatsPerBar: 4,
    totalBars: 16,
    discColor: '#2dd4bf',
    events,
  };
}

function buildMidnightVillage(): TrackDefinition {
  const events: NoteEvent[] = [];
  const chords: { bar: number; bass: number; pad: number[]; piano: number[] }[] = [
    { bar: 0, bass: 41, pad: [53, 57, 60, 64], piano: [53, 57, 60] },
    { bar: 2, bass: 46, pad: [53, 58, 62, 65], piano: [50, 58, 62] },
    { bar: 4, bass: 43, pad: [50, 55, 58, 62], piano: [50, 55, 58] },
    { bar: 6, bass: 48, pad: [52, 55, 60, 62], piano: [48, 55, 62] },
    { bar: 8, bass: 45, pad: [52, 57, 60, 64], piano: [52, 57, 60] },
    { bar: 10, bass: 38, pad: [50, 53, 57, 60], piano: [50, 53, 60] },
    { bar: 12, bass: 46, pad: [53, 58, 62, 64], piano: [50, 58, 62] },
    { bar: 14, bass: 48, pad: [52, 55, 60, 65], piano: [48, 55, 60] },
  ];

  for (const c of chords) {
    const b = c.bar * 4;
    events.push({ beat: b, midi: c.bass, duration: 7.4, velocity: 0.44, voice: 'bass' });
    addChord(events, b, c.pad, 7.6, 0.22, 'pad');
    addChord(events, b, c.piano, 3.6, 0.44, 'piano', 0.12);
    addChord(events, b + 4, c.piano, 3.4, 0.34, 'piano', 0.16);
  }

  const melody: [number, number, number, number][] = [
    [0.5, 69, 1.5, 0.52],
    [2.0, 72, 2.0, 0.56],
    [4.5, 74, 2.5, 0.54],
    [8.5, 72, 2.0, 0.52],
    [10.5, 69, 1.5, 0.48],
    [12.0, 65, 3.0, 0.50],
    [16.5, 67, 2.0, 0.50],
    [18.5, 69, 1.5, 0.52],
    [20.0, 70, 2.5, 0.54],
    [24.5, 69, 2.0, 0.50],
    [26.5, 67, 3.5, 0.46],
    [32.5, 72, 2.0, 0.56],
    [34.5, 76, 2.0, 0.58],
    [36.5, 74, 3.0, 0.54],
    [41.0, 72, 2.0, 0.52],
    [43.0, 69, 2.5, 0.48],
    [48.5, 70, 2.0, 0.52],
    [50.5, 69, 2.0, 0.50],
    [52.5, 67, 2.5, 0.48],
    [56.5, 65, 4.5, 0.46],
  ];

  for (const [beat, midi, duration, velocity] of melody) {
    events.push({ beat, midi, duration, velocity, voice: 'piano' });
  }

  for (let bar = 0; bar < 16; bar += 2) {
    const chord = chords[bar / 2];
    events.push({ beat: bar * 4 + 3, midi: chord.piano[2] + 12, duration: 1.5, velocity: 0.30, voice: 'celesta' });
    events.push({ beat: bar * 4 + 6.5, midi: chord.piano[1] + 12, duration: 1.5, velocity: 0.25, voice: 'celesta' });
  }

  return {
    id: 'midnight-village',
    numberLabel: '006',
    titleKo: '자정의 마을',
    titleEn: 'Midnight Village',
    moodKo: '포근한 자장가 · 노트블록',
    category: 'overworld',
    keyLabel: 'F Maj',
    bpm: 68,
    beatsPerBar: 4,
    totalBars: 16,
    discColor: '#a78bfa',
    events,
  };
}

// ============================================================================
// SCALE DEFINITIONS & CALM MINECRAFT BGM PROCEDURAL COMPOSER
// ============================================================================

const SCALE_CONFIGS: Record<
  ScaleMood,
  {
    rootMidi: number;
    intervals: number[];
    keyLabel: string;
    moodKo: string;
    category: Exclude<TrackCategory, 'custom'>;
    discColor: string;
    progressions: number[][];
    defaultTitles: string[];
  }
> = {
  'plains-major': {
    rootMidi: 60, // C4
    intervals: [0, 2, 4, 5, 7, 9, 11],
    keyLabel: 'C Maj',
    moodKo: '따뜻한 피아노 · 평온한 밤',
    category: 'overworld',
    discColor: '#34d399',
    progressions: [
      [3, 0, 5, 4],
      [0, 4, 5, 3],
      [5, 3, 0, 4],
      [0, 2, 3, 4],
      [3, 4, 2, 5],
    ],
    defaultTitles: ['초원의 오후', '하얀 구름 산책', '잔디 블록 위의 낮잠'],
  },
  'forest-dorian': {
    rootMidi: 62, // D4
    intervals: [0, 2, 3, 5, 7, 9, 10],
    keyLabel: 'D Dor',
    moodKo: '빗소리 타이가 · 잔잔한 여운',
    category: 'rain',
    discColor: '#60a5fa',
    progressions: [
      [0, 3, 5, 6],
      [0, 6, 3, 0],
      [0, 2, 6, 3],
      [2, 6, 0, 3],
      [0, 4, 3, 6],
    ],
    defaultTitles: ['이슬 맺힌 가문비', '타이가의 빗소리', '작은 오두막 불빛'],
  },
  'cherry-lydian': {
    rootMidi: 65, // F4
    intervals: [0, 2, 4, 6, 7, 9, 11],
    keyLabel: 'F Lyd',
    moodKo: '새벽 오르골 · 포근한 멜로디',
    category: 'dawn',
    discColor: '#f472b6',
    progressions: [
      [0, 1, 4, 0],
      [0, 4, 1, 2],
      [2, 0, 1, 4],
      [0, 2, 1, 0],
      [4, 0, 2, 1],
    ],
    defaultTitles: ['흩날리는 픽셀 꽃잎', '새벽녘 연못', '분홍빛 언덕길'],
  },
  'cavern-minor': {
    rootMidi: 57, // A3
    intervals: [0, 2, 3, 5, 7, 8, 10],
    keyLabel: 'A Min',
    moodKo: '깊은 동굴 · 명상 앰비언트',
    category: 'cavern',
    discColor: '#2dd4bf',
    progressions: [
      [0, 5, 2, 6],
      [0, 3, 5, 4],
      [5, 6, 0, 2],
      [0, 2, 5, 3],
      [3, 5, 0, 6],
    ],
    defaultTitles: ['자수정 동굴의 메아리', '깊은 밤의 횃불', '고요한 기반암'],
  },
};

const KEY_TRANSPOSITIONS: { offset: number; labelSuffix: string }[] = [
  { offset: 0, labelSuffix: '' },
  { offset: -2, labelSuffix: ' (Low)' },
  { offset: 2, labelSuffix: ' (Warm)' },
  { offset: -5, labelSuffix: ' (Deep)' },
  { offset: 5, labelSuffix: ' (Bright)' },
];

const KEY_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

function formatTransposedKey(baseRootMidi: number, offset: number, mood: ScaleMood): string {
  const noteName = KEY_NAMES[(((baseRootMidi + offset) % 12) + 12) % 12];
  const quality =
    mood === 'plains-major'
      ? 'Maj'
      : mood === 'forest-dorian'
        ? 'Dor'
        : mood === 'cherry-lydian'
          ? 'Lyd'
          : 'Min';
  return `${noteName} ${quality}`;
}

function scaleDegreeToMidi(rootMidi: number, intervals: number[], degree: number, octaveShift = 0): number {
  const len = intervals.length;
  const normalized = ((degree % len) + len) % len;
  const octOffset = Math.floor(degree / len) + octaveShift;
  let midi = rootMidi + intervals[normalized] + octOffset * 12;
  while (midi > 88) midi -= 12;
  while (midi < 36) midi += 12;
  return midi;
}

type CalmTexture = 'solo-piano' | 'felt-pad' | 'waltz-box' | 'kalimba-dawn' | 'cavern-drone' | 'lullaby';

interface CuratedTrackSpec {
  titleKo: string;
  titleEn: string;
  mood: ScaleMood;
  texture: CalmTexture;
  bpm: number;
  discColor: string;
  transposeIdx: number;
}

// 94 uniquely named, serene, Minecraft-inspired calm compositions (Tracks 007 ~ 100)
const CURATED_CALM_SPECS: CuratedTrackSpec[] = [
  // Overworld & Night Plains (007 ~ 030)
  { titleKo: '별빛 얹힌 자작나무', titleEn: 'Starlit Birch', mood: 'plains-major', texture: 'felt-pad', bpm: 62, discColor: '#34d399', transposeIdx: 0 },
  { titleKo: '처마 밑의 빗방울', titleEn: 'Raindrops Under Eaves', mood: 'forest-dorian', texture: 'solo-piano', bpm: 56, discColor: '#60a5fa', transposeIdx: 0 },
  { titleKo: '새벽 이슬 연못가', titleEn: 'Dewy Dawn Pond', mood: 'cherry-lydian', texture: 'kalimba-dawn', bpm: 64, discColor: '#f472b6', transposeIdx: 0 },
  { titleKo: '영혼 랜턴의 숨결', titleEn: 'Soul Lantern Breath', mood: 'cavern-minor', texture: 'cavern-drone', bpm: 52, discColor: '#2dd4bf', transposeIdx: 0 },
  { titleKo: '양털 구름 위의 낮잠', titleEn: 'Nap on Wool Clouds', mood: 'plains-major', texture: 'lullaby', bpm: 64, discColor: '#a78bfa', transposeIdx: 1 },
  { titleKo: '안개 낀 가문비 오솔길', titleEn: 'Misty Spruce Trail', mood: 'forest-dorian', texture: 'felt-pad', bpm: 58, discColor: '#38bdf8', transposeIdx: 1 },
  { titleKo: '분홍 꽃잎의 자장가', titleEn: 'Pink Petal Lullaby', mood: 'cherry-lydian', texture: 'waltz-box', bpm: 68, discColor: '#f9a8d4', transposeIdx: 1 },
  { titleKo: '깊은 밤의 기반암', titleEn: 'Midnight Bedrock', mood: 'cavern-minor', texture: 'solo-piano', bpm: 54, discColor: '#5eead4', transposeIdx: 1 },
  { titleKo: '오래된 참나무 울타리', titleEn: 'Old Oak Fence', mood: 'plains-major', texture: 'solo-piano', bpm: 60, discColor: '#4ade80', transposeIdx: 2 },
  { titleKo: '타이가 오두막의 난로', titleEn: 'Taiga Cabin Hearth', mood: 'forest-dorian', texture: 'lullaby', bpm: 60, discColor: '#fbbf24', transposeIdx: 2 },
  { titleKo: '복숭아빛 수평선', titleEn: 'Peach Horizon', mood: 'cherry-lydian', texture: 'felt-pad', bpm: 62, discColor: '#fb7185', transposeIdx: 2 },
  { titleKo: '고요한 흑요석 회랑', titleEn: 'Quiet Obsidian Hall', mood: 'cavern-minor', texture: 'cavern-drone', bpm: 50, discColor: '#818cf8', transposeIdx: 2 },
  { titleKo: '반딧불이 맴도는 초원', titleEn: 'Firefly Meadow', mood: 'plains-major', texture: 'kalimba-dawn', bpm: 66, discColor: '#fde047', transposeIdx: 3 },
  { titleKo: '젖은 이끼와 조약돌', titleEn: 'Wet Moss & Cobble', mood: 'forest-dorian', texture: 'cavern-drone', bpm: 54, discColor: '#6ee7b7', transposeIdx: 3 },
  { titleKo: '아침 햇살 창가', titleEn: 'Morning Pane Light', mood: 'cherry-lydian', texture: 'solo-piano', bpm: 66, discColor: '#fdba74', transposeIdx: 3 },
  { titleKo: '자수정 정동의 속삭임', titleEn: 'Amethyst Geode Whisper', mood: 'cavern-minor', texture: 'kalimba-dawn', bpm: 58, discColor: '#c084fc', transposeIdx: 3 },
  { titleKo: '밀밭을 스치는 밤바람', titleEn: 'Night Breeze on Wheat', mood: 'plains-major', texture: 'felt-pad', bpm: 64, discColor: '#fcd34d', transposeIdx: 4 },
  { titleKo: '소나기 지난 자작숲', titleEn: 'Birch Forest After Shower', mood: 'forest-dorian', texture: 'felt-pad', bpm: 60, discColor: '#93c5fd', transposeIdx: 4 },
  { titleKo: '꽃잎이 내려앉은 계단', titleEn: 'Petal-Strewn Stairs', mood: 'cherry-lydian', texture: 'lullaby', bpm: 64, discColor: '#f472b6', transposeIdx: 4 },
  { titleKo: '횃불 하나의 그림자', titleEn: 'Shadow of One Torch', mood: 'cavern-minor', texture: 'felt-pad', bpm: 52, discColor: '#fb923c', transposeIdx: 4 },
  { titleKo: '네모난 달빛 아래서', titleEn: 'Under the Square Moon', mood: 'plains-major', texture: 'waltz-box', bpm: 68, discColor: '#e2e8f0', transposeIdx: 0 },
  { titleKo: '빗물 고인 조약돌 길', titleEn: 'Puddled Cobble Road', mood: 'forest-dorian', texture: 'solo-piano', bpm: 56, discColor: '#60a5fa', transposeIdx: 1 },
  { titleKo: '잠든 여우의 꿈결', titleEn: 'Sleeping Fox Dream', mood: 'cherry-lydian', texture: 'felt-pad', bpm: 60, discColor: '#fb923c', transposeIdx: 2 },
  { titleKo: '지하 호수의 잔물결', titleEn: 'Subterranean Ripples', mood: 'cavern-minor', texture: 'cavern-drone', bpm: 52, discColor: '#2dd4bf', transposeIdx: 3 },
  // 031 ~ 054
  { titleKo: '작은 나룻배와 밤강', titleEn: 'Oak Boat on Night River', mood: 'plains-major', texture: 'solo-piano', bpm: 58, discColor: '#38bdf8', transposeIdx: 1 },
  { titleKo: '젖은 지붕 위의 고양이', titleEn: 'Cat on a Wet Roof', mood: 'forest-dorian', texture: 'lullaby', bpm: 62, discColor: '#f59e0b', transposeIdx: 2 },
  { titleKo: '분홍빛 바람개비 언덕', titleEn: 'Blossom Breeze Hill', mood: 'cherry-lydian', texture: 'kalimba-dawn', bpm: 66, discColor: '#f9a8d4', transposeIdx: 0 },
  { titleKo: '심층암의 오랜 침묵', titleEn: 'Ancient Deepslate Silence', mood: 'cavern-minor', texture: 'solo-piano', bpm: 50, discColor: '#94a3b8', transposeIdx: 4 },
  { titleKo: '별이 잠기는 우물가', titleEn: 'Starry Village Well', mood: 'plains-major', texture: 'felt-pad', bpm: 62, discColor: '#818cf8', transposeIdx: 2 },
  { titleKo: '구름 낀 산등성이', titleEn: 'Cloudy Mountain Ridge', mood: 'forest-dorian', texture: 'felt-pad', bpm: 56, discColor: '#64748b', transposeIdx: 0 },
  { titleKo: '유리창에 스민 여명', titleEn: 'Daybreak Through Glass', mood: 'cherry-lydian', texture: 'solo-piano', bpm: 64, discColor: '#fde68a', transposeIdx: 1 },
  { titleKo: '발광 이끼의 온기', titleEn: 'Glow Lichen Warmth', mood: 'cavern-minor', texture: 'felt-pad', bpm: 54, discColor: '#5eead4', transposeIdx: 0 },
  { titleKo: '모닥불 옆 털실 바구니', titleEn: 'Yarn Basket by Fire', mood: 'plains-major', texture: 'lullaby', bpm: 64, discColor: '#fbbf24', transposeIdx: 3 },
  { titleKo: '가을비 내리는 늪지대', titleEn: 'Autumn Rain in Swamp', mood: 'forest-dorian', texture: 'cavern-drone', bpm: 54, discColor: '#4ade80', transposeIdx: 4 },
  { titleKo: '종소리가 울리는 아침', titleEn: 'Village Bell Morning', mood: 'cherry-lydian', texture: 'waltz-box', bpm: 70, discColor: '#fcd34d', transposeIdx: 3 },
  { titleKo: '붉은 숲의 느린 재', titleEn: 'Slow Ash of Crimson', mood: 'cavern-minor', texture: 'cavern-drone', bpm: 52, discColor: '#fb7185', transposeIdx: 2 },
  { titleKo: '해질녘 등대 오솔길', titleEn: 'Dusk Lighthouse Path', mood: 'plains-major', texture: 'felt-pad', bpm: 60, discColor: '#fb923c', transposeIdx: 4 },
  { titleKo: '이끼 낀 숲속 사원', titleEn: 'Mossy Forest Shrine', mood: 'forest-dorian', texture: 'kalimba-dawn', bpm: 58, discColor: '#34d399', transposeIdx: 3 },
  { titleKo: '꿀벌이 쉬어가는 들꽃', titleEn: 'Bees Resting on Wildflowers', mood: 'cherry-lydian', texture: 'lullaby', bpm: 66, discColor: '#fde047', transposeIdx: 4 },
  { titleKo: '메아리치는 폐광의 밤', titleEn: 'Echoing Mineshaft Night', mood: 'cavern-minor', texture: 'solo-piano', bpm: 54, discColor: '#a78bfa', transposeIdx: 1 },
  { titleKo: '서쪽 하늘의 노을 조각', titleEn: 'Western Sunset Shards', mood: 'plains-major', texture: 'solo-piano', bpm: 62, discColor: '#fb7185', transposeIdx: 0 },
  { titleKo: '눈발 섞인 겨울비', titleEn: 'Sleet Over Pine', mood: 'forest-dorian', texture: 'felt-pad', bpm: 56, discColor: '#bae6fd', transposeIdx: 2 },
  { titleKo: '산들바람과 대나무 숲', titleEn: 'Breeze in Bamboo Grove', mood: 'cherry-lydian', texture: 'kalimba-dawn', bpm: 68, discColor: '#86efac', transposeIdx: 2 },
  { titleKo: '청록빛 버섯의 쉼터', titleEn: 'Warped Fungus Shelter', mood: 'cavern-minor', texture: 'felt-pad', bpm: 56, discColor: '#2dd4bf', transposeIdx: 3 },
  { titleKo: '마을 도서관의 밤샘', titleEn: 'Late Night Library', mood: 'plains-major', texture: 'waltz-box', bpm: 66, discColor: '#d97706', transposeIdx: 1 },
  { titleKo: '창문 너머 빗물 자국', titleEn: 'Rain Streaks on Glass', mood: 'forest-dorian', texture: 'lullaby', bpm: 58, discColor: '#93c5fd', transposeIdx: 0 },
  { titleKo: '연분홍 안개의 계곡', titleEn: 'Rose Mist Valley', mood: 'cherry-lydian', texture: 'felt-pad', bpm: 62, discColor: '#f472b6', transposeIdx: 1 },
  { titleKo: '현무암 기둥 사이의 바람', titleEn: 'Wind Between Basalt', mood: 'cavern-minor', texture: 'cavern-drone', bpm: 50, discColor: '#71717a', transposeIdx: 4 },
  // 055 ~ 078
  { titleKo: '푸른 언덕의 풍차', titleEn: 'Windmill on Green Hill', mood: 'plains-major', texture: 'kalimba-dawn', bpm: 66, discColor: '#34d399', transposeIdx: 2 },
  { titleKo: '촉촉한 버섯섬의 새벽', titleEn: 'Damp Mushroom Dawn', mood: 'forest-dorian', texture: 'solo-piano', bpm: 56, discColor: '#c084fc', transposeIdx: 3 },
  { titleKo: '수정 같은 시냇물', titleEn: 'Crystal Brook', mood: 'cherry-lydian', texture: 'kalimba-dawn', bpm: 68, discColor: '#38bdf8', transposeIdx: 3 },
  { titleKo: '고요한 스컬크의 밤', titleEn: 'Quiet Sculk Night', mood: 'cavern-minor', texture: 'cavern-drone', bpm: 52, discColor: '#06b6d4', transposeIdx: 0 },
  { titleKo: '다락방의 작은 축음기', titleEn: 'Attic Phonograph', mood: 'plains-major', texture: 'waltz-box', bpm: 64, discColor: '#f59e0b', transposeIdx: 3 },
  { titleKo: '젖은 늑대의 발자국', titleEn: 'Wolf Tracks in Rain', mood: 'forest-dorian', texture: 'felt-pad', bpm: 60, discColor: '#cbd5e1', transposeIdx: 4 },
  { titleKo: '햇살 머금은 꽃화분', titleEn: 'Sunlit Flower Pot', mood: 'cherry-lydian', texture: 'solo-piano', bpm: 64, discColor: '#fb7185', transposeIdx: 0 },
  { titleKo: '빛나는 열매 덩굴', titleEn: 'Glow Berry Vines', mood: 'cavern-minor', texture: 'lullaby', bpm: 58, discColor: '#fbbf24', transposeIdx: 1 },
  { titleKo: '고요한 강가의 낚시터', titleEn: 'Quiet Riverside Pier', mood: 'plains-major', texture: 'solo-piano', bpm: 58, discColor: '#60a5fa', transposeIdx: 4 },
  { titleKo: '천둥 없는 잔비', titleEn: 'Soft Rain Without Thunder', mood: 'forest-dorian', texture: 'lullaby', bpm: 56, discColor: '#67e8f9', transposeIdx: 1 },
  { titleKo: '눈 녹는 이른 봄날', titleEn: 'Thawing Early Spring', mood: 'cherry-lydian', texture: 'felt-pad', bpm: 62, discColor: '#f9a8d4', transposeIdx: 4 },
  { titleKo: '오래된 성채의 촛불', titleEn: 'Stronghold Candlelight', mood: 'cavern-minor', texture: 'solo-piano', bpm: 54, discColor: '#fde68a', transposeIdx: 2 },
  { titleKo: '느린 구름의 그림자', titleEn: 'Slow Cloud Shadow', mood: 'plains-major', texture: 'felt-pad', bpm: 60, discColor: '#e4e4e7', transposeIdx: 0 },
  { titleKo: '비 개인 뒤의 무지개', titleEn: 'After Rain Horizon', mood: 'forest-dorian', texture: 'kalimba-dawn', bpm: 62, discColor: '#34d399', transposeIdx: 2 },
  { titleKo: '새벽 공기의 오르골', titleEn: 'Dawn Air Music Box', mood: 'cherry-lydian', texture: 'waltz-box', bpm: 68, discColor: '#c4b5fd', transposeIdx: 2 },
  { titleKo: '용암 너머의 잔불', titleEn: 'Embers Across Lava', mood: 'cavern-minor', texture: 'felt-pad', bpm: 52, discColor: '#f97316', transposeIdx: 3 },
  { titleKo: '별빛이 내려앉은 지붕', titleEn: 'Starlight on Timber Roof', mood: 'plains-major', texture: 'lullaby', bpm: 62, discColor: '#a78bfa', transposeIdx: 1 },
  { titleKo: '깊은 타이가의 황혼', titleEn: 'Deep Taiga Twilight', mood: 'forest-dorian', texture: 'solo-piano', bpm: 56, discColor: '#38bdf8', transposeIdx: 0 },
  { titleKo: '꽃비 내리는 오두막', titleEn: 'Blossom Rain Cabin', mood: 'cherry-lydian', texture: 'lullaby', bpm: 64, discColor: '#f472b6', transposeIdx: 1 },
  { titleKo: '아홀로틀의 작은 연못', titleEn: 'Axolotl Quiet Pool', mood: 'cavern-minor', texture: 'kalimba-dawn', bpm: 60, discColor: '#f472b6', transposeIdx: 4 },
  { titleKo: '밤하늘의 픽셀 은하수', titleEn: 'Pixel Milky Way', mood: 'plains-major', texture: 'felt-pad', bpm: 60, discColor: '#818cf8', transposeIdx: 2 },
  { titleKo: '안개 자욱한 다리 위', titleEn: 'Misty Wooden Bridge', mood: 'forest-dorian', texture: 'cavern-drone', bpm: 54, discColor: '#94a3b8', transposeIdx: 3 },
  { titleKo: '아침 이슬과 나비', titleEn: 'Morning Dew & Wings', mood: 'cherry-lydian', texture: 'solo-piano', bpm: 66, discColor: '#fde047', transposeIdx: 3 },
  { titleKo: '석영 기둥의 울림', titleEn: 'Quartz Pillar Echo', mood: 'cavern-minor', texture: 'cavern-drone', bpm: 52, discColor: '#f1f5f9', transposeIdx: 0 },
  // 079 ~ 100
  { titleKo: '따뜻한 코코아와 모닥불', titleEn: 'Cocoa by the Campfire', mood: 'plains-major', texture: 'lullaby', bpm: 64, discColor: '#d97706', transposeIdx: 3 },
  { titleKo: '새벽 두 시의 빗소리', titleEn: '2 AM Gentle Rain', mood: 'forest-dorian', texture: 'felt-pad', bpm: 56, discColor: '#60a5fa', transposeIdx: 1 },
  { titleKo: '연못에 비친 분홍 달', titleEn: 'Pink Moon on Pond', mood: 'cherry-lydian', texture: 'felt-pad', bpm: 60, discColor: '#f9a8d4', transposeIdx: 0 },
  { titleKo: '고요한 네더의 별빛', titleEn: 'Quiet Nether Glow', mood: 'cavern-minor', texture: 'felt-pad', bpm: 54, discColor: '#2dd4bf', transposeIdx: 1 },
  { titleKo: '책장 사이의 먼지 빛', titleEn: 'Dust Motes by Bookshelf', mood: 'plains-major', texture: 'solo-piano', bpm: 60, discColor: '#fbbf24', transposeIdx: 4 },
  { titleKo: '솔방울 구르는 숲길', titleEn: 'Pinecone Forest Path', mood: 'forest-dorian', texture: 'lullaby', bpm: 60, discColor: '#4ade80', transposeIdx: 4 },
  { titleKo: '하얀 자작나무의 새벽', titleEn: 'White Birch Daybreak', mood: 'cherry-lydian', texture: 'kalimba-dawn', bpm: 66, discColor: '#e2e8f0', transposeIdx: 2 },
  { titleKo: '깊은 우물의 잔향', titleEn: 'Resonance of Deep Well', mood: 'cavern-minor', texture: 'solo-piano', bpm: 52, discColor: '#38bdf8', transposeIdx: 2 },
  { titleKo: '잠든 고양이의 숨소리', titleEn: 'Sleeping Cat Breath', mood: 'plains-major', texture: 'felt-pad', bpm: 58, discColor: '#f59e0b', transposeIdx: 0 },
  { titleKo: '눈 덮인 마을의 랜턴', titleEn: 'Snowy Village Lantern', mood: 'forest-dorian', texture: 'waltz-box', bpm: 64, discColor: '#bae6fd', transposeIdx: 2 },
  { titleKo: '살구빛 구름의 인사', titleEn: 'Apricot Cloud Greeting', mood: 'cherry-lydian', texture: 'solo-piano', bpm: 64, discColor: '#fdba74', transposeIdx: 4 },
  { titleKo: '영혼 모래 위의 발걸음', titleEn: 'Steps on Soul Sand', mood: 'cavern-minor', texture: 'cavern-drone', bpm: 50, discColor: '#5eead4', transposeIdx: 3 },
  { titleKo: '오래된 지도의 여백', titleEn: 'Margin of an Old Map', mood: 'plains-major', texture: 'kalimba-dawn', bpm: 64, discColor: '#fcd34d', transposeIdx: 1 },
  { titleKo: '빗속의 작은 텐트', titleEn: 'Small Tent in Rain', mood: 'forest-dorian', texture: 'solo-piano', bpm: 56, discColor: '#93c5fd', transposeIdx: 0 },
  { titleKo: '꽃잎 편지가 닿는 곳', titleEn: 'Where Petal Letters Land', mood: 'cherry-lydian', texture: 'lullaby', bpm: 62, discColor: '#f472b6', transposeIdx: 3 },
  { titleKo: '어둠 속의 푸른 촛불', titleEn: 'Blue Candle in the Dark', mood: 'cavern-minor', texture: 'felt-pad', bpm: 54, discColor: '#60a5fa', transposeIdx: 4 },
  { titleKo: '밤기차처럼 흐르는 구름', titleEn: 'Night Clouds Drifting', mood: 'plains-major', texture: 'felt-pad', bpm: 60, discColor: '#c4b5fd', transposeIdx: 2 },
  { titleKo: '고요한 설원의 침엽수', titleEn: 'Silent Snowy Pines', mood: 'forest-dorian', texture: 'felt-pad', bpm: 54, discColor: '#e0f2fe', transposeIdx: 3 },
  { titleKo: '분홍빛 노을의 오르골', titleEn: 'Rose Dusk Music Box', mood: 'cherry-lydian', texture: 'waltz-box', bpm: 66, discColor: '#fb7185', transposeIdx: 1 },
  { titleKo: '동굴 천장의 물방울', titleEn: 'Cavern Ceiling Droplets', mood: 'cavern-minor', texture: 'kalimba-dawn', bpm: 56, discColor: '#2dd4bf', transposeIdx: 0 },
  { titleKo: '별이 지기 전의 평원', titleEn: 'Plains Before Stars Fade', mood: 'plains-major', texture: 'solo-piano', bpm: 58, discColor: '#34d399', transposeIdx: 3 },
  { titleKo: '새벽을 기다리는 주크박스', titleEn: 'Jukebox Awaiting Dawn', mood: 'plains-major', texture: 'lullaby', bpm: 62, discColor: '#fbbf24', transposeIdx: 0 },
];

function buildCuratedCalmTrack(spec: CuratedTrackSpec, trackNumber: number): TrackDefinition {
  const cfg = SCALE_CONFIGS[spec.mood];
  const transpose = KEY_TRANSPOSITIONS[spec.transposeIdx % KEY_TRANSPOSITIONS.length].offset;
  const rootMidi = cfg.rootMidi + transpose;
  const seed = trackNumber * 7919 + spec.bpm * 31 + spec.transposeIdx * 131;
  const rng = createSeededRng(seed);

  const isWaltz = spec.texture === 'waltz-box';
  const beatsPerBar = isWaltz ? 3 : 4;
  const totalBars = 16;
  const events: NoteEvent[] = [];

  const progA = cfg.progressions[Math.floor(rng() * cfg.progressions.length)];
  const progB = cfg.progressions[(Math.floor(rng() * cfg.progressions.length) + 1) % cfg.progressions.length];
  const fullProgression = [...progA, ...progB]; // 8 chords x 2 bars each = 16 bars
  const chordSpanBeats = beatsPerBar * 2;

  let lastDegree = 3 + Math.floor(rng() * 3);

  fullProgression.forEach((degree, chordIdx) => {
    const startBeat = chordIdx * chordSpanBeats;
    const bassMidi = Math.max(36, scaleDegreeToMidi(rootMidi, cfg.intervals, degree, -2));
    const triad = [
      scaleDegreeToMidi(rootMidi, cfg.intervals, degree, -1),
      scaleDegreeToMidi(rootMidi, cfg.intervals, degree + 2, -1),
      scaleDegreeToMidi(rootMidi, cfg.intervals, degree + 4, -1),
      scaleDegreeToMidi(rootMidi, cfg.intervals, degree + 6, -1),
    ];

    // Gentle low bass & pad foundation
    events.push({
      beat: startBeat,
      midi: bassMidi,
      duration: chordSpanBeats - 0.3,
      velocity: spec.texture === 'cavern-drone' ? 0.44 : 0.36,
      voice: 'bass',
    });

    if (spec.texture !== 'solo-piano' || chordIdx % 2 === 0) {
      addChord(
        events,
        startBeat,
        triad,
        chordSpanBeats - 0.2,
        spec.texture === 'cavern-drone' ? 0.26 : 0.19,
        'pad'
      );
    }

    if (isWaltz) {
      // Soft 3/4 waltz chords & gentle music-box arpeggio
      for (let barOff = 0; barOff < 2; barOff++) {
        const b = startBeat + barOff * 3;
        addChord(events, b + 1, triad.slice(0, 3), 1.3, 0.26, 'piano');
        addChord(events, b + 2, triad.slice(0, 3), 0.9, 0.20, 'piano');
        [0, 2, 4].forEach((degOff, step) => {
          events.push({
            beat: b + step,
            midi: scaleDegreeToMidi(rootMidi, cfg.intervals, degree + degOff, 1),
            duration: 1.6,
            velocity: step === 0 ? 0.34 : 0.25,
            voice: 'celesta',
          });
        });
      }
    } else if (spec.texture === 'kalimba-dawn') {
      // Delicate shimmering celesta arpeggio + warm piano anchor
      addChord(events, startBeat, triad.slice(0, 3), 3.6, 0.36, 'piano', 0.16);
      const pattern = [0, 2, 4, 6, 4, 2, 4, 2];
      pattern.forEach((degOff, step) => {
        if (rng() > 0.18) {
          events.push({
            beat: startBeat + step * 1.0,
            midi: scaleDegreeToMidi(rootMidi, cfg.intervals, degree + degOff, 1),
            duration: 1.8,
            velocity: step % 4 === 0 ? 0.32 : 0.22,
            voice: 'celesta',
          });
        }
      });
    } else if (spec.texture === 'cavern-drone') {
      // Ultra-sparse meditative piano tones over long pad drone
      const beats = [1.5, 5.0];
      beats.forEach((off) => {
        if (rng() > 0.22) {
          lastDegree = Math.max(0, Math.min(7, lastDegree + (rng() > 0.5 ? 1 : -1)));
          events.push({
            beat: startBeat + off,
            midi: scaleDegreeToMidi(rootMidi, cfg.intervals, lastDegree, 0),
            duration: 4.0,
            velocity: 0.34 + rng() * 0.10,
            voice: 'piano',
          });
        }
      });
      if (chordIdx % 2 === 1) {
        events.push({
          beat: startBeat + 3.5,
          midi: scaleDegreeToMidi(rootMidi, cfg.intervals, degree + 4, 1),
          duration: 3.2,
          velocity: 0.20,
          voice: 'celesta',
        });
      }
    } else {
      // solo-piano / felt-pad / lullaby: C418-style lyrical breathing piano phrases
      addChord(events, startBeat, triad.slice(0, 3), 3.6, 0.36, 'piano', 0.16);
      if (spec.texture !== 'solo-piano') {
        addChord(events, startBeat + 4, triad.slice(0, 3), 3.2, 0.28, 'piano', 0.20);
      }

      const slots = spec.texture === 'lullaby' ? [0.5, 2.0, 4.0, 6.0] : [1.0, 3.0, 5.0, 6.5];
      slots.forEach((off) => {
        if (rng() < 0.72) {
          const stepDelta = [-2, -1, 0, 1, 2][Math.floor(rng() * 5)];
          lastDegree = Math.max(0, Math.min(8, lastDegree + stepDelta));
          events.push({
            beat: startBeat + off,
            midi: scaleDegreeToMidi(rootMidi, cfg.intervals, lastDegree, 0),
            duration: 2.2 + rng() * 1.4,
            velocity: 0.38 + rng() * 0.12,
            voice: 'piano',
          });
        }
      });

      if (spec.texture === 'lullaby' && rng() > 0.45) {
        events.push({
          beat: startBeat + 3.5,
          midi: scaleDegreeToMidi(rootMidi, cfg.intervals, degree + 4, 1),
          duration: 2.0,
          velocity: 0.24,
          voice: 'celesta',
        });
      }
    }
  });

  events.sort((a, b) => a.beat - b.beat);

  return {
    id: `calm-${String(trackNumber).padStart(3, '0')}`,
    numberLabel: String(trackNumber).padStart(3, '0'),
    titleKo: spec.titleKo,
    titleEn: spec.titleEn,
    moodKo: cfg.moodKo,
    category: cfg.category,
    keyLabel: formatTransposedKey(cfg.rootMidi, transpose, spec.mood),
    bpm: spec.bpm,
    beatsPerBar,
    totalBars,
    discColor: spec.discColor,
    events,
  };
}

export const BUILTIN_TRACKS: TrackDefinition[] = [
  buildBirchDusk(),
  buildRainOnSpruce(),
  buildLanternWaltz(),
  buildAmethystDawn(),
  buildObsidianHearth(),
  buildMidnightVillage(),
  ...CURATED_CALM_SPECS.map((spec, idx) => buildCuratedCalmTrack(spec, idx + 7)),
];

export function composeProceduralTrack(options: ComposeOptions, trackNumber = 101): TrackDefinition {
  const cfg = SCALE_CONFIGS[options.scaleMood] ?? SCALE_CONFIGS['plains-major'];
  const rng = createSeededRng(options.seed);
  const clampedBpm = Math.max(50, Math.min(84, Math.round(options.bpm)));
  const totalBars = 16;
  const beatsPerBar = 4;
  const events: NoteEvent[] = [];

  const progIndex = Math.floor(rng() * cfg.progressions.length);
  const baseProg = cfg.progressions[progIndex];
  const fullProgression = [...baseProg, ...baseProg];

  const leadVoice: InstrumentVoice =
    options.leadStyle === 'celesta' ? 'celesta' : 'piano';

  let lastDegree = 4;

  fullProgression.forEach((degree, chordIdx) => {
    const startBeat = chordIdx * 8;
    const bassMidi = scaleDegreeToMidi(cfg.rootMidi, cfg.intervals, degree, -2);
    const triad = [
      scaleDegreeToMidi(cfg.rootMidi, cfg.intervals, degree, -1),
      scaleDegreeToMidi(cfg.rootMidi, cfg.intervals, degree + 2, -1),
      scaleDegreeToMidi(cfg.rootMidi, cfg.intervals, degree + 4, -1),
      scaleDegreeToMidi(cfg.rootMidi, cfg.intervals, degree + 6, -1),
    ];

    events.push({ beat: startBeat, midi: bassMidi, duration: 7.5, velocity: 0.40, voice: 'bass' });
    addChord(events, startBeat, triad, 7.6, options.leadStyle === 'ambient' ? 0.28 : 0.20, 'pad');

    addChord(events, startBeat, triad.slice(0, 3), 3.6, 0.36, 'piano', 0.14);
    if (options.leadStyle !== 'ambient') {
      addChord(events, startBeat + 4, triad.slice(0, 3), 3.2, 0.28, 'piano', 0.18);
    }

    const noteCount = options.leadStyle === 'ambient' ? 2 : 3 + Math.floor(rng() * 2);
    const beatCursorChoices = options.leadStyle === 'ambient'
      ? [1.0, 4.5]
      : [0.5, 2.0, 4.0, 6.0];

    for (let i = 0; i < Math.min(noteCount, beatCursorChoices.length); i++) {
      const offsetBeat = beatCursorChoices[i] + (rng() > 0.72 ? 0.5 : 0);
      if (offsetBeat >= 7.5) continue;

      const stepChoices = [-2, -1, 0, 1, 2];
      const delta = stepChoices[Math.floor(rng() * stepChoices.length)];
      lastDegree = Math.max(0, Math.min(8, lastDegree + delta));
      const octaveBoost = options.leadStyle === 'celesta' ? 1 : 0;
      const midi = scaleDegreeToMidi(cfg.rootMidi, cfg.intervals, lastDegree, octaveBoost);

      events.push({
        beat: startBeat + offsetBeat,
        midi,
        duration: options.leadStyle === 'ambient' ? 3.8 : 2.4,
        velocity: 0.38 + rng() * 0.12,
        voice: leadVoice,
      });

      if (rng() > 0.68) {
        events.push({
          beat: startBeat + offsetBeat + 0.5,
          midi: scaleDegreeToMidi(cfg.rootMidi, cfg.intervals, degree + 4, 1),
          duration: 2.0,
          velocity: 0.22,
          voice: 'celesta',
        });
      }
    }
  });

  events.sort((a, b) => a.beat - b.beat);

  const fallbackTitle = cfg.defaultTitles[Math.floor(rng() * cfg.defaultTitles.length)];
  const trimmedTitle = options.titleKo?.trim();
  const titleKo = trimmedTitle && trimmedTitle.length > 0 ? trimmedTitle : `${fallbackTitle} #${(options.seed % 99) + 1}`;

  return {
    id: `custom-${options.seed}-${Date.now().toString(36)}`,
    numberLabel: String(trackNumber).padStart(3, '0'),
    titleKo,
    titleEn: `Custom Mix #${(options.seed % 99) + 1}`,
    moodKo: `${cfg.moodKo.split('·')[0].trim()} · 커스텀`,
    category: 'custom',
    keyLabel: cfg.keyLabel,
    bpm: clampedBpm,
    beatsPerBar,
    totalBars,
    discColor: cfg.discColor,
    isCustom: true,
    events,
  };
}
