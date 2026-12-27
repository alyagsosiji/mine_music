export type BiomeId = 'overworld-night' | 'spruce-rain' | 'cherry-dawn' | 'nether-hearth';

export interface AmbienceMix {
  rain: number;
  campfire: number;
  wind: number;
}

export interface BiomeConfig {
  id: BiomeId;
  nameKo: string;
  shortNameKo: string;
  hudCode: string;
  weatherCode: string;
  tempLabel: string;
  timeLabel: string;
  descriptionKo: string;
  accentHex: string;
  discColor: string;
  companionNameKo: string;
  companionSounds: string[];
  defaultAmbience: AmbienceMix;
  recommendedTrackId: string;
}

export const BIOMES: BiomeConfig[] = [
  {
    id: 'overworld-night',
    nameKo: '오버월드 별밤',
    shortNameKo: '오버월드',
    hudCode: 'OVERWORLD',
    weatherCode: 'CLEAR',
    tempLabel: '12°C',
    timeLabel: '22:40',
    descriptionKo: '랜턴과 모닥불, 네모난 달이 뜬 고요한 초원의 밤',
    accentHex: '#f59e0b',
    discColor: '#34d399',
    companionNameKo: '치즈 고양이',
    companionSounds: ['meow~', 'purr...', '♪ nya~', 'zzz...'],
    defaultAmbience: { rain: 0, campfire: 0.35, wind: 0.22 },
    recommendedTrackId: 'birch-dusk',
  },
  {
    id: 'spruce-rain',
    nameKo: '비 내리는 가문비 숲',
    shortNameKo: '가문비 비',
    hudCode: 'SPRUCE',
    weatherCode: 'RAIN',
    tempLabel: '6°C',
    timeLabel: '01:15',
    descriptionKo: '오두막 처마 아래로 잔잔한 빗방울이 떨어지는 타이가 밤',
    accentHex: '#60a5fa',
    discColor: '#60a5fa',
    companionNameKo: '길들인 늑대',
    companionSounds: ['woof~', 'arf...', '♪ ruff~', 'sniff...'],
    defaultAmbience: { rain: 0.52, campfire: 0.28, wind: 0.18 },
    recommendedTrackId: 'rain-on-spruce',
  },
  {
    id: 'cherry-dawn',
    nameKo: '벚꽃 언덕 새벽',
    shortNameKo: '벚꽃 새벽',
    hudCode: 'CHERRY',
    weatherCode: 'PETALS',
    tempLabel: '16°C',
    timeLabel: '06:05',
    descriptionKo: '분홍빛 픽셀 꽃잎이 흩날리는 고요한 새벽녘 연못가',
    accentHex: '#f472b6',
    discColor: '#f472b6',
    companionNameKo: '잠든 여우',
    companionSounds: ['yip~', 'krr...', '♪ chirp~', 'zzz...'],
    defaultAmbience: { rain: 0, campfire: 0.12, wind: 0.36 },
    recommendedTrackId: 'amethyst-dawn',
  },
  {
    id: 'nether-hearth',
    nameKo: '네더 영혼 쉼터',
    shortNameKo: '네더 쉼터',
    hudCode: 'NETHER',
    weatherCode: 'EMBERS',
    tempLabel: '38°C',
    timeLabel: 'DEEP',
    descriptionKo: '푸른 영혼 랜턴과 따뜻한 불씨가 일렁이는 고요한 동굴 쉼터',
    accentHex: '#2dd4bf',
    discColor: '#fb7185',
    companionNameKo: '아기 스트라이더',
    companionSounds: ['bloop~', 'brrr...', '♪ purr~', 'warm~'],
    defaultAmbience: { rain: 0, campfire: 0.45, wind: 0.34 },
    recommendedTrackId: 'obsidian-hearth',
  },
];

export function getBiomeById(id: BiomeId): BiomeConfig {
  return BIOMES.find((b) => b.id === id) ?? BIOMES[0];
}

export function getNextBiomeId(current: BiomeId): BiomeId {
  const idx = BIOMES.findIndex((b) => b.id === current);
  return BIOMES[(idx + 1) % BIOMES.length].id;
}
