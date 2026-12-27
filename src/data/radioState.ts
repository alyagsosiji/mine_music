import type { AmbienceMix, BiomeId } from './biomes';
import type { TrackDefinition } from '../audio/composer';

export type VisualMode = 'pixel' | 'ascii';

export interface PersistedRadioSettings {
  volume: number;
  muted: boolean;
  biomeId: BiomeId;
  visualMode: VisualMode;
  autoAdvance: boolean;
  ambience: AmbienceMix;
  customTracks: TrackDefinition[];
}

const STORAGE_KEY = 'blockfm_settings_v1';

export function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return 0.7;
  return Math.max(0, Math.min(1, Math.round(value * 100) / 100));
}

export function stepVolume(current: number, delta: number): number {
  return clampVolume(Math.round((current + delta) * 10) / 10);
}

export function formatAsciiVolumeBar(volume: number, muted: boolean, slots = 10): string {
  const effective = muted ? 0 : clampVolume(volume);
  const filled = Math.round(effective * slots);
  const empty = Math.max(0, slots - filled);
  return `[${'#'.repeat(filled)}${'.'.repeat(empty)}]`;
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getNextTrackIndex(
  currentIndex: number,
  total: number,
  shuffle: boolean,
  rng: () => number = Math.random
): number {
  if (total <= 1) return 0;
  if (!shuffle) {
    return (currentIndex + 1) % total;
  }
  let next = Math.floor(rng() * total);
  if (next === currentIndex) {
    next = (currentIndex + 1) % total;
  }
  return next;
}

export function getPrevTrackIndex(currentIndex: number, total: number): number {
  if (total <= 1) return 0;
  return (currentIndex - 1 + total) % total;
}

export function serializeSettings(settings: PersistedRadioSettings): string {
  return JSON.stringify(settings);
}

export function parseSettings(raw: string | null): Partial<PersistedRadioSettings> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as Partial<PersistedRadioSettings>;
    const out: Partial<PersistedRadioSettings> = {};
    if (typeof parsed.volume === 'number') out.volume = clampVolume(parsed.volume);
    if (typeof parsed.muted === 'boolean') out.muted = parsed.muted;
    if (
      parsed.biomeId === 'overworld-night' ||
      parsed.biomeId === 'spruce-rain' ||
      parsed.biomeId === 'cherry-dawn' ||
      parsed.biomeId === 'nether-hearth'
    ) {
      out.biomeId = parsed.biomeId;
    }
    if (parsed.visualMode === 'pixel' || parsed.visualMode === 'ascii') {
      out.visualMode = parsed.visualMode;
    }
    if (typeof parsed.autoAdvance === 'boolean') out.autoAdvance = parsed.autoAdvance;
    if (parsed.ambience && typeof parsed.ambience === 'object') {
      out.ambience = {
        rain: clampVolume(parsed.ambience.rain ?? 0),
        campfire: clampVolume(parsed.ambience.campfire ?? 0.35),
        wind: clampVolume(parsed.ambience.wind ?? 0.22),
      };
    }
    if (Array.isArray(parsed.customTracks)) {
      out.customTracks = parsed.customTracks.filter(
        (t) =>
          t &&
          typeof t.id === 'string' &&
          typeof t.titleKo === 'string' &&
          typeof t.bpm === 'number' &&
          Array.isArray(t.events)
      );
    }
    return out;
  } catch {
    return {};
  }
}

export function loadPersistedSettings(): Partial<PersistedRadioSettings> {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  return parseSettings(window.localStorage.getItem(STORAGE_KEY));
}

export function savePersistedSettings(settings: PersistedRadioSettings): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, serializeSettings(settings));
  } catch {
    // Ignore storage quota errors
  }
}
