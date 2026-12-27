import React, { useMemo, useState } from 'react';
import { Flame, CloudRain, Wind, Sparkles, Trash2, RotateCcw, Disc3, Play, Search, Shuffle } from 'lucide-react';
import type { AmbienceMix, BiomeConfig } from '../data/biomes';
import type { ComposeOptions, LeadStyle, ScaleMood, TrackCategory, TrackDefinition } from '../audio/composer';
import { getTrackDurationSeconds } from '../audio/composer';
import { formatDuration } from '../data/radioState';

export type ActivePanel = 'discs' | 'ambience' | 'compose' | null;

interface RadioPanelsProps {
  activePanel: ActivePanel;
  tracks: TrackDefinition[];
  activeTrackId: string;
  isPlaying: boolean;
  shuffle: boolean;
  ambience: AmbienceMix;
  biome: BiomeConfig;
  onSelectTrack: (trackId: string) => void;
  onToggleShuffle: () => void;
  onDeleteCustomTrack: (trackId: string) => void;
  onChangeAmbience: (next: AmbienceMix) => void;
  onResetAmbience: () => void;
  onComposeTrack: (options: ComposeOptions) => void;
}

const SCALE_OPTIONS: { id: ScaleMood; label: string; sub: string }[] = [
  { id: 'plains-major', label: '평원 (C Major)', sub: '따뜻하고 향수 어린 피아노' },
  { id: 'forest-dorian', label: '타이가 (D Dorian)', sub: '비 오는 밤의 서정적 화음' },
  { id: 'cherry-lydian', label: '벚꽃 언덕 (F Lydian)', sub: '영롱하고 포근한 새벽빛' },
  { id: 'cavern-minor', label: '깊은 동굴 (A Minor)', sub: '차분하고 몽환적인 명상' },
];

const LEAD_OPTIONS: { id: LeadStyle; label: string }[] = [
  { id: 'piano', label: '따뜻한 피아노 중심' },
  { id: 'celesta', label: '오르골 · 노트블록 중심' },
  { id: 'ambient', label: '느린 앰비언트 패드 중심' },
];

const CATEGORY_TABS: { id: 'all' | TrackCategory; label: string }[] = [
  { id: 'all', label: '전체' },
  { id: 'overworld', label: '평온한 밤' },
  { id: 'rain', label: '비·숲' },
  { id: 'dawn', label: '새벽·오르골' },
  { id: 'cavern', label: '동굴·명상' },
  { id: 'custom', label: '내 작곡' },
];

/** Minimal pixel-art Minecraft Music Disc SVG icon */
function PixelDiscIcon({ color, spinning }: { color: string; spinning: boolean }) {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 16 16"
      className={`shrink-0 ${spinning ? 'animate-[spin_7s_linear_infinite]' : ''}`}
      style={{ imageRendering: 'pixelated' }}
      aria-hidden="true"
    >
      <rect x="4" y="1" width="8" height="14" fill="#18181b" />
      <rect x="2" y="3" width="12" height="10" fill="#18181b" />
      <rect x="1" y="5" width="14" height="6" fill="#27272a" />
      <rect x="3" y="3" width="10" height="10" fill="#27272a" />
      <rect x="5" y="2" width="6" height="12" fill="#3f3f46" />
      <rect x="4" y="4" width="8" height="8" fill="#18181b" />
      <rect x="5" y="5" width="6" height="6" fill={color} />
      <rect x="7" y="7" width="2" height="2" fill="#09090b" />
    </svg>
  );
}

export const RadioPanels: React.FC<RadioPanelsProps> = ({
  activePanel,
  tracks,
  activeTrackId,
  isPlaying,
  shuffle,
  ambience,
  biome,
  onSelectTrack,
  onToggleShuffle,
  onDeleteCustomTrack,
  onChangeAmbience,
  onResetAmbience,
  onComposeTrack,
}) => {
  const [customTitle, setCustomTitle] = useState('');
  const [scaleMood, setScaleMood] = useState<ScaleMood>('plains-major');
  const [leadStyle, setLeadStyle] = useState<LeadStyle>('piano');
  const [bpm, setBpm] = useState(64);
  const [categoryFilter, setCategoryFilter] = useState<'all' | TrackCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tracks.filter((t) => {
      const cat = t.category ?? (t.isCustom ? 'custom' : 'overworld');
      if (categoryFilter !== 'all' && cat !== categoryFilter) return false;
      if (!q) return true;
      return (
        t.titleKo.toLowerCase().includes(q) ||
        t.titleEn.toLowerCase().includes(q) ||
        t.numberLabel.includes(q)
      );
    });
  }, [tracks, categoryFilter, searchQuery]);

  const hasCustomTracks = useMemo(() => tracks.some((t) => t.isCustom), [tracks]);

  if (!activePanel) return null;

  const handleComposeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const seed = Math.floor(Math.random() * 900000) + 100000;
    onComposeTrack({
      titleKo: customTitle.trim() || undefined,
      scaleMood,
      leadStyle,
      bpm,
      seed,
    });
    setCustomTitle('');
  };

  return (
    <section
      aria-label={
        activePanel === 'discs'
          ? '음반 목록'
          : activePanel === 'ambience'
            ? '환경음 믹서'
            : '나만의 BGM 작곡실'
      }
      className="w-full bg-[#111114] border border-zinc-800 p-4 sm:p-5 text-zinc-100"
    >
      {activePanel === 'discs' && (
        <div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3.5">
            <h2 className="text-sm sm:text-base font-semibold text-zinc-100 flex items-center gap-2 shrink-0">
              <Disc3 className="w-4 h-4 text-amber-400" aria-hidden="true" />
              <span>음반 보관함</span>
              <span data-testid="track-total-count" className="text-xs font-mono text-zinc-400 tabular-nums">
                {filteredTracks.length} / {tracks.length}곡
              </span>
            </h2>

            <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
              <div className="relative flex-1 sm:w-52">
                <Search
                  className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="곡 제목 또는 번호 검색"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="곡 제목 · 번호 검색"
                  className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-zinc-950 border border-zinc-800 text-zinc-100 placeholder:text-zinc-600 focus-visible:outline-2 focus-visible:outline-amber-400"
                />
              </div>

              <button
                type="button"
                onClick={onToggleShuffle}
                aria-pressed={shuffle}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  shuffle
                    ? 'bg-zinc-800 text-amber-300 border-amber-500/60'
                    : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:border-zinc-700 hover:text-zinc-100'
                }`}
              >
                <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>셔플 {shuffle ? '켜짐' : '꺼짐'}</span>
              </button>
            </div>
          </div>

          {/* Mood Category Filter Bar */}
          <div
            role="group"
            aria-label="분위기 필터"
            className="flex items-center gap-1.5 overflow-x-auto pb-3 mb-2 border-b border-zinc-800/80"
          >
            {CATEGORY_TABS.filter((tab) => tab.id !== 'custom' || hasCustomTracks).map((tab) => {
              const active = categoryFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryFilter(tab.id)}
                  aria-pressed={active}
                  className={`px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                    active
                      ? 'bg-zinc-800 text-zinc-100 border border-zinc-600'
                      : 'text-zinc-400 border border-transparent hover:text-zinc-200 hover:bg-zinc-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {filteredTracks.length === 0 ? (
            <div className="py-8 text-center text-xs text-zinc-500">
              검색 조건에 맞는 음반이 없습니다.
            </div>
          ) : (
            <div className="max-h-[340px] overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {filteredTracks.map((t) => {
                const isActive = t.id === activeTrackId;
                const loopSec = getTrackDurationSeconds(t);
                return (
                  <div
                    key={t.id}
                    className={`flex items-center justify-between gap-2 border transition-colors ${
                      isActive
                        ? 'bg-zinc-900 border-amber-400/70'
                        : 'bg-zinc-950/70 border-zinc-800/90 hover:border-zinc-700'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectTrack(t.id)}
                      aria-pressed={isActive}
                      className="flex-1 flex items-center gap-3 px-3 py-2 text-left min-w-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
                    >
                      <PixelDiscIcon color={t.discColor} spinning={isActive && isPlaying} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs text-zinc-500 tabular-nums">{t.numberLabel}</span>
                          <span className="text-sm font-medium text-zinc-100 truncate">{t.titleKo}</span>
                        </div>
                        <div className="text-xs text-zinc-400 truncate mt-0.5">
                          <span>{t.keyLabel}</span>
                          <span className="mx-1 text-zinc-600" aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{t.bpm} BPM</span>
                          <span className="mx-1 text-zinc-600" aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{formatDuration(loopSec)}</span>
                        </div>
                      </div>
                      {isActive && (
                        <Play className="w-3.5 h-3.5 text-amber-400 shrink-0 fill-amber-400" aria-hidden="true" />
                      )}
                    </button>

                    {t.isCustom && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustomTrack(t.id)}
                        aria-label={`커스텀 곡 '${t.titleKo}' 삭제`}
                        className="p-2.5 text-zinc-500 hover:text-rose-400 transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activePanel === 'ambience' && (
        <div>
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="text-sm sm:text-base font-semibold text-zinc-100">
              실시간 환경음 믹서
              <span className="ml-2 text-xs font-normal text-zinc-400">
                현재 바이옴: {biome.nameKo}
              </span>
            </h2>
            <button
              type="button"
              onClick={onResetAmbience}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-zinc-300 bg-zinc-900 border border-zinc-800 hover:border-zinc-600 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>기본값 복원</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Rain Slider */}
            <div className="bg-zinc-950/70 border border-zinc-800/90 p-3.5">
              <div className="flex items-center justify-between mb-2.5">
                <label htmlFor="ambience-rain" className="text-sm font-medium text-zinc-200 flex items-center gap-2">
                  <CloudRain className="w-4 h-4 text-sky-400" aria-hidden="true" />
                  <span>빗소리</span>
                </label>
                <span className="font-mono text-xs text-zinc-400 tabular-nums">
                  {Math.round(ambience.rain * 100)}%
                </span>
              </div>
              <input
                id="ambience-rain"
                type="range"
                min={0}
                max={100}
                value={Math.round(ambience.rain * 100)}
                onChange={(e) => onChangeAmbience({ ...ambience, rain: Number(e.target.value) / 100 })}
                className="w-full block-slider"
              />
            </div>

            {/* Campfire Slider */}
            <div className="bg-zinc-950/70 border border-zinc-800/90 p-3.5">
              <div className="flex items-center justify-between mb-2.5">
                <label htmlFor="ambience-campfire" className="text-sm font-medium text-zinc-200 flex items-center gap-2">
                  <Flame className="w-4 h-4 text-amber-400" aria-hidden="true" />
                  <span>모닥불 장작</span>
                </label>
                <span className="font-mono text-xs text-zinc-400 tabular-nums">
                  {Math.round(ambience.campfire * 100)}%
                </span>
              </div>
              <input
                id="ambience-campfire"
                type="range"
                min={0}
                max={100}
                value={Math.round(ambience.campfire * 100)}
                onChange={(e) => onChangeAmbience({ ...ambience, campfire: Number(e.target.value) / 100 })}
                className="w-full block-slider"
              />
            </div>

            {/* Night Breeze / Cave Wind Slider */}
            <div className="bg-zinc-950/70 border border-zinc-800/90 p-3.5">
              <div className="flex items-center justify-between mb-2.5">
                <label htmlFor="ambience-wind" className="text-sm font-medium text-zinc-200 flex items-center gap-2">
                  <Wind className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                  <span>밤바람 · 동굴 울림</span>
                </label>
                <span className="font-mono text-xs text-zinc-400 tabular-nums">
                  {Math.round(ambience.wind * 100)}%
                </span>
              </div>
              <input
                id="ambience-wind"
                type="range"
                min={0}
                max={100}
                value={Math.round(ambience.wind * 100)}
                onChange={(e) => onChangeAmbience({ ...ambience, wind: Number(e.target.value) / 100 })}
                className="w-full block-slider"
              />
            </div>
          </div>
        </div>
      )}

      {activePanel === 'compose' && (
        <form onSubmit={handleComposeSubmit} className="space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-sm sm:text-base font-semibold text-zinc-100 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" aria-hidden="true" />
              <span>나만의 마크풍 BGM 작곡실</span>
            </h2>
            <p className="text-xs text-zinc-400 hidden sm:block">
              조성과 악기를 고르면 새로운 16마디 오리지널 BGM 음반을 즉석에서 생성합니다
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
            {/* Track Title */}
            <div className="lg:col-span-3">
              <label htmlFor="compose-title" className="block text-xs text-zinc-400 mb-1.5">
                곡 제목 (비워두면 자동 작명)
              </label>
              <input
                id="compose-title"
                type="text"
                maxLength={28}
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="예: 눈 내리는 마을의 밤"
                className="w-full px-3 py-2 text-sm bg-zinc-950 border border-zinc-800 text-zinc-100 placeholder:text-zinc-600 focus-visible:outline-2 focus-visible:outline-amber-400"
              />
            </div>

            {/* Scale / Mood */}
            <div className="lg:col-span-4">
              <label htmlFor="compose-scale" className="block text-xs text-zinc-400 mb-1.5">
                화음 분위기 (조성)
              </label>
              <select
                id="compose-scale"
                value={scaleMood}
                onChange={(e) => setScaleMood(e.target.value as ScaleMood)}
                className="w-full px-3 py-2 text-sm bg-zinc-950 border border-zinc-800 text-zinc-100 focus-visible:outline-2 focus-visible:outline-amber-400"
              >
                {SCALE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label} — {opt.sub}
                  </option>
                ))}
              </select>
            </div>

            {/* Lead Instrument */}
            <div className="lg:col-span-3">
              <label htmlFor="compose-lead" className="block text-xs text-zinc-400 mb-1.5">
                주 악기 구성
              </label>
              <select
                id="compose-lead"
                value={leadStyle}
                onChange={(e) => setLeadStyle(e.target.value as LeadStyle)}
                className="w-full px-3 py-2 text-sm bg-zinc-950 border border-zinc-800 text-zinc-100 focus-visible:outline-2 focus-visible:outline-amber-400"
              >
                {LEAD_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Tempo */}
            <div className="lg:col-span-2">
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="compose-bpm" className="text-xs text-zinc-400">
                  템포
                </label>
                <span className="font-mono text-xs text-amber-300 tabular-nums">{bpm} BPM</span>
              </div>
              <input
                id="compose-bpm"
                type="range"
                min={54}
                max={88}
                step={2}
                value={bpm}
                onChange={(e) => setBpm(Number(e.target.value))}
                className="w-full block-slider mb-1.5"
              />
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium bg-amber-500 text-zinc-950 hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-300"
            >
              새 곡 작곡 및 재생
            </button>
          </div>
        </form>
      )}
    </section>
  );
};
