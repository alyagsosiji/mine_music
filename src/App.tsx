import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Disc3,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Terminal,
  Grid2x2,
} from 'lucide-react';
import { BlockRadioEngine } from './audio/engine';
import {
  BUILTIN_TRACKS,
  composeProceduralTrack,
  type ComposeOptions,
  type TrackDefinition,
} from './audio/composer';
import { BIOMES, getBiomeById, getNextBiomeId, type AmbienceMix, type BiomeId } from './data/biomes';
import {
  formatDuration,
  getNextTrackIndex,
  getPrevTrackIndex,
  loadPersistedSettings,
  savePersistedSettings,
  stepVolume,
  type VisualMode,
} from './data/radioState';
import { RadioStageCanvas } from './components/RadioStageCanvas';
import { RadioPanels, type ActivePanel } from './components/RadioPanels';

export default function App() {
  const initial = useMemo(() => loadPersistedSettings(), []);

  const [biomeId, setBiomeId] = useState<BiomeId>(initial.biomeId ?? 'overworld-night');
  const [visualMode, setVisualMode] = useState<VisualMode>(initial.visualMode ?? 'pixel');
  const [volume, setVolume] = useState<number>(initial.volume ?? 0.75);
  const [muted, setMuted] = useState<boolean>(initial.muted ?? false);
  const [ambience, setAmbience] = useState<AmbienceMix>(
    initial.ambience ?? getBiomeById(initial.biomeId ?? 'overworld-night').defaultAmbience
  );
  const [customTracks, setCustomTracks] = useState<TrackDefinition[]>(initial.customTracks ?? []);

  const allTracks = useMemo(() => [...BUILTIN_TRACKS, ...customTracks], [customTracks]);
  const [trackIndex, setTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [notePulseCount, setNotePulseCount] = useState(0);
  const [progress, setProgress] = useState({ elapsedSec: 0, durationSec: 56, ratio: 0 });

  const engineRef = useRef<BlockRadioEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new BlockRadioEngine();
  }
  const engine = engineRef.current;

  const safeTrackIndex = Math.min(trackIndex, Math.max(0, allTracks.length - 1));
  const currentTrack = allTracks[safeTrackIndex] ?? BUILTIN_TRACKS[0];
  const currentBiome = getBiomeById(biomeId);

  // Persist user preferences in localStorage
  useEffect(() => {
    savePersistedSettings({
      volume,
      muted,
      biomeId,
      visualMode,
      autoAdvance: true,
      ambience,
      customTracks,
    });
  }, [volume, muted, biomeId, visualMode, ambience, customTracks]);

  // Keep engine synced with volume & ambience
  useEffect(() => {
    engine.setVolume(volume, muted);
  }, [engine, volume, muted]);

  useEffect(() => {
    engine.setAmbience(ambience);
  }, [engine, ambience]);

  // Track auto-advance & note animation callbacks
  const allTracksLenRef = useRef(allTracks.length);
  allTracksLenRef.current = allTracks.length;
  const shuffleRef = useRef(shuffle);
  shuffleRef.current = shuffle;

  useEffect(() => {
    engine.setCallbacks({
      onTrackEnd: () => {
        setTrackIndex((idx) => getNextTrackIndex(idx, allTracksLenRef.current, shuffleRef.current));
      },
      onNoteTriggered: () => {
        setNotePulseCount((c) => c + 1);
      },
    });
  }, [engine]);

  // Load current track into engine when track changes
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  useEffect(() => {
    engine.loadTrack(currentTrack, isPlayingRef.current);
  }, [engine, currentTrack]);

  // Clean up audio engine on unmount
  useEffect(() => {
    return () => {
      engine.dispose();
    };
  }, [engine]);

  // Poll progress cleanly at 4Hz for smooth playback bar without 60Hz React churn
  useEffect(() => {
    const id = window.setInterval(() => {
      setProgress(engine.getProgress());
    }, 250);
    return () => window.clearInterval(id);
  }, [engine]);

  const handleTogglePlay = useCallback(async () => {
    if (isPlayingRef.current) {
      engine.pause();
      setIsPlaying(false);
    } else {
      engine.loadTrack(currentTrack, false);
      const started = await engine.play();
      setIsPlaying(started);
    }
  }, [engine, currentTrack]);

  // Optional ?autostart=1 support for quick testing
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      void handleTogglePlay();
    }
  }, [handleTogglePlay]);

  const handlePrevTrack = useCallback(() => {
    setTrackIndex((idx) => getPrevTrackIndex(idx, allTracks.length));
    if (!isPlayingRef.current) {
      void engine.play().then((ok) => setIsPlaying(ok));
    }
  }, [allTracks.length, engine]);

  const handleNextTrack = useCallback(() => {
    setTrackIndex((idx) => getNextTrackIndex(idx, allTracks.length, shuffleRef.current));
    if (!isPlayingRef.current) {
      void engine.play().then((ok) => setIsPlaying(ok));
    }
  }, [allTracks.length, engine]);

  const handleSelectBiome = useCallback((id: BiomeId) => {
    setBiomeId(id);
    const nextBiome = getBiomeById(id);
    setAmbience(nextBiome.defaultAmbience);
  }, []);

  const handleCycleBiome = useCallback(() => {
    handleSelectBiome(getNextBiomeId(biomeId));
  }, [biomeId, handleSelectBiome]);

  const handleStepVolume = useCallback((delta: number) => {
    setMuted(false);
    setVolume((v) => stepVolume(v, delta));
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((m) => !m);
  }, []);

  const handleToggleCampfire = useCallback(() => {
    setAmbience((prev) => ({
      ...prev,
      campfire: prev.campfire > 0.1 ? 0 : 0.42,
    }));
    engine.playCompanionChime(biomeId);
  }, [engine, biomeId]);

  const handleCompanionInteract = useCallback(() => {
    engine.playCompanionChime(biomeId);
  }, [engine, biomeId]);

  const handleSelectTrack = useCallback(
    (trackId: string) => {
      const idx = allTracks.findIndex((t) => t.id === trackId);
      if (idx === -1) return;
      setTrackIndex(idx);
      const target = allTracks[idx];
      engine.loadTrack(target, false);
      void engine.play().then((ok) => setIsPlaying(ok));
    },
    [allTracks, engine]
  );

  const handleComposeTrack = useCallback(
    (options: ComposeOptions) => {
      const nextNum = allTracks.length + 1;
      const newTrack = composeProceduralTrack(options, nextNum);
      setCustomTracks((prev) => [...prev, newTrack]);
      setTrackIndex(allTracks.length);
      engine.loadTrack(newTrack, false);
      void engine.play().then((ok) => setIsPlaying(ok));
      setActivePanel('discs');
    },
    [allTracks.length, engine]
  );

  const handleDeleteCustomTrack = useCallback(
    (trackId: string) => {
      setCustomTracks((prev) => prev.filter((t) => t.id !== trackId));
      if (currentTrack.id === trackId) {
        setTrackIndex(0);
      }
    },
    [currentTrack.id]
  );

  const togglePanel = (panel: ActivePanel) => {
    setActivePanel((cur) => (cur === panel ? null : panel));
  };

  // Global keyboard shortcuts (skip when typing inside inputs/selects)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Space') {
        e.preventDefault();
        void handleTogglePlay();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        handleNextTrack();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        handlePrevTrack();
      } else if (e.code === 'ArrowUp') {
        e.preventDefault();
        handleStepVolume(0.1);
      } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        handleStepVolume(-0.1);
      } else if (e.key.toLowerCase() === 'm') {
        handleToggleMute();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePlay, handleNextTrack, handlePrevTrack, handleStepVolume, handleToggleMute]);

  return (
    <div className="min-h-screen w-full bg-[#161618] text-zinc-100 flex flex-col items-center justify-center px-3 sm:px-6 py-4 sm:py-6">
      <main className="w-full max-w-[1180px] flex flex-col gap-3">
        {/* Primary Focal Anchor: Framed 16:9 Broadcast Screen (UsualFM Spirit) */}
        <RadioStageCanvas
          engine={engine}
          biome={currentBiome}
          track={currentTrack}
          isPlaying={isPlaying}
          volume={volume}
          muted={muted}
          campfireLevel={ambience.campfire}
          rainLevel={ambience.rain}
          visualMode={visualMode}
          notePulseCount={notePulseCount}
          onTogglePlay={() => void handleTogglePlay()}
          onCycleBiome={handleCycleBiome}
          onStepVolume={handleStepVolume}
          onToggleMute={handleToggleMute}
          onToggleCampfire={handleToggleCampfire}
          onCompanionInteract={handleCompanionInteract}
        />

        {/* Slim Compact Radio Control Deck Directly Beneath the Frame */}
        <div className="w-full bg-[#111114] border border-zinc-800 px-3 sm:px-4 py-2.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          {/* Left: Transport Controls & Active Disc Info */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handlePrevTrack}
                aria-label="이전 곡"
                className="w-9 h-9 flex items-center justify-center text-zinc-300 hover:text-white hover:bg-zinc-800/80 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => void handleTogglePlay()}
                aria-label={isPlaying ? '일시정지' : '라디오 재생'}
                className="w-10 h-9 flex items-center justify-center bg-amber-500 text-zinc-950 hover:bg-amber-400 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4 fill-zinc-950" />
                ) : (
                  <Play className="w-4 h-4 fill-zinc-950 ml-0.5" />
                )}
              </button>
              <button
                type="button"
                onClick={handleNextTrack}
                aria-label="다음 곡"
                className="w-9 h-9 flex items-center justify-center text-zinc-300 hover:text-white hover:bg-zinc-800/80 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-sm">
                <span className="font-semibold text-zinc-100 truncate">{currentTrack.titleKo}</span>
                <span className="text-xs text-zinc-500 font-mono shrink-0 hidden sm:inline">
                  {currentTrack.keyLabel} · {currentTrack.bpm} BPM
                </span>
              </div>
              <div className="flex items-center gap-2 mt-1">
                <div className="h-1 flex-1 max-w-[160px] bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full bg-amber-400 transition-[width] duration-200"
                    style={{ width: `${Math.round(progress.ratio * 100)}%` }}
                  />
                </div>
                <span className="font-mono text-[11px] text-zinc-500 tabular-nums shrink-0">
                  {formatDuration(progress.elapsedSec)} / {formatDuration(progress.durationSec)}
                </span>
              </div>
            </div>
          </div>

          {/* Center: 4 Minecraft Biome Switchers */}
          <div
            role="group"
            aria-label="바이옴 선택"
            className="flex items-center gap-1 overflow-x-auto pb-0.5 lg:pb-0"
          >
            {BIOMES.map((b) => {
              const active = b.id === biomeId;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => handleSelectBiome(b.id)}
                  aria-pressed={active}
                  className={`px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                    active
                      ? 'bg-zinc-800 text-amber-300 border border-zinc-600'
                      : 'text-zinc-400 border border-transparent hover:text-zinc-100 hover:bg-zinc-900'
                  }`}
                >
                  {b.shortNameKo}
                </button>
              );
            })}
          </div>

          {/* Right: Drawers & Pixel/ASCII View Toggle */}
          <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap shrink-0">
            <button
              type="button"
              onClick={() => togglePanel('discs')}
              aria-expanded={activePanel === 'discs'}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                activePanel === 'discs'
                  ? 'bg-zinc-800 text-zinc-100 border-zinc-600'
                  : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-700 hover:text-white'
              }`}
            >
              <Disc3 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>음반</span>
            </button>

            <button
              type="button"
              onClick={() => togglePanel('ambience')}
              aria-expanded={activePanel === 'ambience'}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                activePanel === 'ambience'
                  ? 'bg-zinc-800 text-zinc-100 border-zinc-600'
                  : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-700 hover:text-white'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>환경음</span>
            </button>

            <button
              type="button"
              onClick={() => togglePanel('compose')}
              aria-expanded={activePanel === 'compose'}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                activePanel === 'compose'
                  ? 'bg-zinc-800 text-amber-300 border-amber-500/60'
                  : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-700 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>작곡실</span>
            </button>

            <button
              type="button"
              onClick={() => setVisualMode((m) => (m === 'pixel' ? 'ascii' : 'pixel'))}
              aria-label={visualMode === 'pixel' ? '아스키 아트 모드로 전환' : '픽셀 아트 모드로 전환'}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono border border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-600 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              {visualMode === 'pixel' ? (
                <>
                  <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>ASCII</span>
                </>
              ) : (
                <>
                  <Grid2x2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>PIXEL</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Collapsible Disc Shelf / Ambient Mixer / Custom Composer Panel */}
        <RadioPanels
          activePanel={activePanel}
          tracks={allTracks}
          activeTrackId={currentTrack.id}
          isPlaying={isPlaying}
          shuffle={shuffle}
          ambience={ambience}
          biome={currentBiome}
          onSelectTrack={handleSelectTrack}
          onToggleShuffle={() => setShuffle((s) => !s)}
          onDeleteCustomTrack={handleDeleteCustomTrack}
          onChangeAmbience={setAmbience}
          onResetAmbience={() => setAmbience(currentBiome.defaultAmbience)}
          onComposeTrack={handleComposeTrack}
        />

        {/* Quiet Single-Line Footer Info */}
        <footer className="flex items-center justify-between text-[11px] text-zinc-500 px-1">
          <span>BlockFM · 마크풍 앰비언트 라디오</span>
          <span className="hidden sm:inline font-mono">
            Space 재생/일시정지 · ←/→ 곡 이동 · ↑/↓ 볼륨 · M 음소거
          </span>
        </footer>
      </main>
    </div>
  );
}
