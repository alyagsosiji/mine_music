import React, { useEffect, useRef, useState } from 'react';
import type { BiomeConfig, BiomeId } from '../data/biomes';
import type { TrackDefinition } from '../audio/composer';
import type { VisualMode } from '../data/radioState';
import { formatAsciiVolumeBar } from '../data/radioState';
import {
  createInitialParticles,
  renderPixelScene,
  stepParticles,
  VIRTUAL_H,
  VIRTUAL_W,
  type FloatingNote,
  type WeatherParticle,
} from '../canvas/pixelScene';
import { renderAsciiScene } from '../canvas/asciiScene';
import type { BlockRadioEngine } from '../audio/engine';

interface RadioStageCanvasProps {
  engine: BlockRadioEngine;
  biome: BiomeConfig;
  track: TrackDefinition;
  isPlaying: boolean;
  volume: number;
  muted: boolean;
  campfireLevel: number;
  rainLevel: number;
  visualMode: VisualMode;
  notePulseCount: number;
  onTogglePlay: () => void;
  onCycleBiome: () => void;
  onStepVolume: (delta: number) => void;
  onToggleMute: () => void;
  onToggleCampfire: () => void;
  onCompanionInteract: () => void;
}

type HoverZone = 'jukebox' | 'companion' | 'campfire' | 'sky' | null;

const NOTE_COLORS = ['#34d399', '#fbbf24', '#60a5fa', '#f472b6', '#a78bfa'];

export const RadioStageCanvas: React.FC<RadioStageCanvasProps> = ({
  engine,
  biome,
  track,
  isPlaying,
  volume,
  muted,
  campfireLevel,
  rainLevel,
  visualMode,
  notePulseCount,
  onTogglePlay,
  onCycleBiome,
  onStepVolume,
  onToggleMute,
  onToggleCampfire,
  onCompanionInteract,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hoverZone, setHoverZone] = useState<HoverZone>(null);
  const [visibleSpeech, setVisibleSpeech] = useState<string | null>(biome.companionSounds[0]);
  const speechTimeoutRef = useRef<number | null>(null);

  // Keep dynamic state in refs so RAF loop runs continuously without tearing down
  const stateRef = useRef({
    biomeId: biome.id as BiomeId,
    isPlaying,
    campfireLevel,
    rainLevel,
    visualMode,
    hoverZone: null as HoverZone,
  });

  stateRef.current.biomeId = biome.id;
  stateRef.current.isPlaying = isPlaying;
  stateRef.current.campfireLevel = campfireLevel;
  stateRef.current.rainLevel = rainLevel;
  stateRef.current.visualMode = visualMode;
  stateRef.current.hoverZone = hoverZone;

  const speechRef = useRef<{ text: string | null; untilSec: number }>({
    text: biome.companionSounds[0],
    untilSec: 6.5,
  });
  const notesRef = useRef<FloatingNote[]>([]);
  const particlesRef = useRef<WeatherParticle[]>(createInitialParticles(biome.id));
  const lastBiomeRef = useRef<BiomeId>(biome.id);
  const timeRef = useRef(0);

  const showCompanionSpeech = (text: string, durationMs = 4200) => {
    speechRef.current = { text, untilSec: timeRef.current + durationMs / 1000 };
    setVisibleSpeech(text);
    if (speechTimeoutRef.current !== null) {
      window.clearTimeout(speechTimeoutRef.current);
    }
    speechTimeoutRef.current = window.setTimeout(() => {
      setVisibleSpeech(null);
    }, durationMs);
  };

  useEffect(() => {
    speechTimeoutRef.current = window.setTimeout(() => {
      setVisibleSpeech(null);
    }, 5500);
    return () => {
      if (speechTimeoutRef.current !== null) {
        window.clearTimeout(speechTimeoutRef.current);
      }
    };
  }, []);

  // Reset weather particles & trigger cute greeting when biome changes
  useEffect(() => {
    if (lastBiomeRef.current !== biome.id) {
      lastBiomeRef.current = biome.id;
      particlesRef.current = createInitialParticles(biome.id);
      showCompanionSpeech(biome.companionSounds[0], 4200);
    }
  }, [biome]);

  // Spawn floating Minecraft music note from jukebox whenever synth triggers a lead note
  useEffect(() => {
    if (!isPlaying || notePulseCount === 0) return;
    if (notesRef.current.length > 10) return;
    notesRef.current.push({
      x: 113 + Math.random() * 8,
      y: 120,
      vx: (Math.random() - 0.5) * 6,
      vy: -14 - Math.random() * 8,
      life: 0,
      maxLife: 2.2 + Math.random() * 0.9,
      color: NOTE_COLORS[notePulseCount % NOTE_COLORS.length],
      symbol: notePulseCount % 2 === 0 ? 'single' : 'double',
    });
  }, [notePulseCount, isPlaying]);

  // Main animation loop (mounted once)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const spectrum = new Uint8Array(128);
    let rafId = 0;
    let lastTs = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      timeRef.current += dt;
      const t = timeRef.current;
      const st = stateRef.current;

      // Update particles & floating music notes
      stepParticles(particlesRef.current, st.biomeId, dt, t);
      for (let i = notesRef.current.length - 1; i >= 0; i--) {
        const n = notesRef.current[i];
        n.life += dt;
        n.x += (n.vx + Math.sin(t * 3 + i) * 3) * dt;
        n.y += n.vy * dt;
        if (n.life >= n.maxLife) {
          notesRef.current.splice(i, 1);
        }
      }

      // Periodically spawn a gentle note while playing so jukebox always feels alive
      if (st.isPlaying && notesRef.current.length < 3 && Math.random() < dt * 0.7) {
        notesRef.current.push({
          x: 114 + Math.random() * 6,
          y: 120,
          vx: (Math.random() - 0.5) * 5,
          vy: -13 - Math.random() * 6,
          life: 0,
          maxLife: 2.3,
          color: NOTE_COLORS[Math.floor(Math.random() * NOTE_COLORS.length)],
          symbol: Math.random() > 0.5 ? 'double' : 'single',
        });
      }

      engine.getFrequencyData(spectrum);

      // Compute speech fade
      const remaining = speechRef.current.untilSec - t;
      const speechAlpha = remaining <= 0 ? 0 : Math.min(1, remaining * 1.4);

      if (st.visualMode === 'pixel') {
        if (canvas.width !== VIRTUAL_W || canvas.height !== VIRTUAL_H) {
          canvas.width = VIRTUAL_W;
          canvas.height = VIRTUAL_H;
        }
        renderPixelScene({
          ctx,
          timeSec: t,
          biomeId: st.biomeId,
          isPlaying: st.isPlaying,
          campfireLevel: st.campfireLevel,
          rainLevel: st.rainLevel,
          speechText: speechRef.current.text,
          speechAlpha,
          notes: notesRef.current,
          particles: particlesRef.current,
          spectrum,
          hoverZone: st.hoverZone,
        });
      } else {
        const targetW = 960;
        const targetH = 540;
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        renderAsciiScene({
          ctx,
          width: targetW,
          height: targetH,
          timeSec: t,
          biomeId: st.biomeId,
          isPlaying: st.isPlaying,
          campfireLevel: st.campfireLevel,
          speechText: speechRef.current.text,
          speechAlpha,
          spectrum,
        });
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [engine]);

  const getVirtualPoint = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const vx = ((e.clientX - rect.left) / rect.width) * VIRTUAL_W;
    const vy = ((e.clientY - rect.top) / rect.height) * VIRTUAL_H;
    return { vx, vy };
  };

  const detectZone = (vx: number, vy: number): HoverZone => {
    if (vy < 24) return null; // Top HUD area
    if (vx >= 100 && vx <= 134 && vy >= 114 && vy <= 144) return 'jukebox';
    if (vx >= 144 && vx <= 178 && vy >= 120 && vy <= 145) return 'campfire';
    if (vx >= 186 && vx <= 220 && vy >= 116 && vy <= 145) return 'companion';
    if (vx >= 130 && vx <= 168 && vy >= 22 && vy <= 68) return 'sky';
    return null;
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { vx, vy } = getVirtualPoint(e);
    const zone = detectZone(vx, vy);
    if (zone !== hoverZone) setHoverZone(zone);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { vx, vy } = getVirtualPoint(e);
    const zone = detectZone(vx, vy);

    if (zone === 'companion') {
      const nextMsg =
        biome.companionSounds[Math.floor(Math.random() * biome.companionSounds.length)];
      showCompanionSpeech(nextMsg, 3600);
      onCompanionInteract();
      return;
    }
    if (zone === 'campfire') {
      onToggleCampfire();
      return;
    }
    if (zone === 'sky') {
      onCycleBiome();
      return;
    }
    // Clicking Jukebox or anywhere else on the broadcast frame toggles playback (just like UsualFM!)
    onTogglePlay();
  };

  const hoverHint =
    hoverZone === 'jukebox'
      ? isPlaying
        ? '주크박스 · 클릭하여 일시정지'
        : '주크박스 · 클릭하여 라디오 재생'
      : hoverZone === 'companion'
        ? `${biome.companionNameKo} · 쓰다듬기`
        : hoverZone === 'campfire'
          ? '모닥불 · 불빛/장작 소리 전환'
          : hoverZone === 'sky'
            ? '하늘 · 클릭하여 다음 바이옴으로 이동'
            : null;

  const volBar = formatAsciiVolumeBar(volume, muted);

  return (
    <div
      className="relative w-full aspect-video bg-black border-2 border-zinc-200/85 shadow-[0_24px_60px_rgba(0,0,0,0.65)] overflow-hidden select-none"
      data-testid="radio-frame"
      data-biome={biome.id}
      data-visual-mode={visualMode}
      data-playing={isPlaying ? 'true' : 'false'}
    >
      {/* Live Animated Minecraft Pixel / ASCII Diorama Canvas */}
      <canvas
        ref={canvasRef}
        data-testid="radio-stage-canvas"
        aria-label={`BlockFM ${biome.nameKo} 장면. 현재 곡: ${track.titleKo}. 화면을 클릭하면 재생 또는 일시정지됩니다.`}
        role="img"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverZone(null)}
        onClick={handleCanvasClick}
        className={`w-full h-full block cursor-pointer ${visualMode === 'pixel' ? 'pixel-canvas' : ''}`}
      />

      {/* Crisp Companion Speech Bubble Overlay in Pixel Mode */}
      {visualMode === 'pixel' && visibleSpeech && (
        <div
          aria-live="polite"
          className="pointer-events-none absolute left-[65%] top-[63%] px-2 py-0.5 bg-zinc-950/90 border border-zinc-300/60 font-mono text-[10px] sm:text-xs text-amber-200 tracking-wide whitespace-nowrap"
        >
          {visibleSpeech}
        </div>
      )}

      {/* Top In-Frame Retro HUD (Faithful 3-zone rhythm of fm.usual24.link) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 px-3 sm:px-5 py-2 sm:py-3 flex items-center justify-between gap-2 bg-gradient-to-b from-black/75 via-black/35 to-transparent font-mono text-[11px] sm:text-sm md:text-base tracking-wide text-zinc-100">
        {/* Left Zone: Retro ASCII Volume Control */}
        <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? '음소거 해제' : '음소거'}
            className="px-1 py-0.5 text-zinc-200 hover:text-amber-300 transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 cursor-pointer whitespace-nowrap"
          >
            {muted ? 'MUTE' : 'VOL'}
          </button>
          <button
            type="button"
            onClick={() => onStepVolume(-0.1)}
            aria-label="볼륨 줄이기"
            className="w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center text-zinc-300 hover:text-white hover:bg-white/10 transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 cursor-pointer"
          >
            -
          </button>
          <span
            data-testid="hud-volume-bar"
            className="tabular-nums text-zinc-100 hidden sm:inline"
          >
            {volBar}
          </span>
          <span className="tabular-nums text-zinc-300 text-[11px] sm:hidden">
            {muted ? '0%' : `${Math.round(volume * 100)}%`}
          </span>
          <button
            type="button"
            onClick={() => onStepVolume(0.1)}
            aria-label="볼륨 높이기"
            className="w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center text-zinc-300 hover:text-white hover:bg-white/10 transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 cursor-pointer"
          >
            +
          </button>
        </div>

        {/* Center Zone: Biome · Time · Temp · Weather */}
        <button
          type="button"
          onClick={onCycleBiome}
          aria-label={`현재 바이옴 ${biome.nameKo}, 클릭하여 다음 바이옴으로 전환`}
          className="pointer-events-auto px-2 py-0.5 text-zinc-100 hover:text-amber-200 hover:bg-white/10 transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 cursor-pointer truncate max-w-[44%] sm:max-w-none"
        >
          <span className="font-semibold">{biome.hudCode}</span>
          <span className="mx-1.5 text-zinc-500 hidden sm:inline">·</span>
          <span className="tabular-nums hidden md:inline">{biome.timeLabel}</span>
          <span className="mx-1.5 text-zinc-500 hidden md:inline">·</span>
          <span className="tabular-nums hidden sm:inline">{biome.tempLabel}</span>
          <span className="ml-1.5 text-zinc-300">{biome.weatherCode}</span>
        </button>

        {/* Right Zone: Broadcast Track Readout */}
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? '라디오 일시정지' : '라디오 재생'}
          className="pointer-events-auto px-2 py-0.5 text-right text-zinc-100 hover:text-amber-200 hover:bg-white/10 transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 cursor-pointer whitespace-nowrap truncate max-w-[34%] sm:max-w-[36%]"
        >
          <span className="mr-1.5 text-amber-300">{isPlaying ? '♪' : '❚❚'}</span>
          <span className="tabular-nums text-zinc-400 mr-1 hidden sm:inline">{track.numberLabel}.</span>
          <span className="font-sans text-xs sm:text-sm font-medium">{track.titleKo}</span>
        </button>
      </div>

      {/* Subtle Contextual Hover Hint OR First-Visit Start Cue (cleanly tucked in bottom obsidian strip, never covering campfire) */}
      {hoverHint ? (
        <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-[8.5%] px-2.5 py-0.5 bg-zinc-950/90 border border-zinc-700/80 text-[11px] sm:text-xs text-zinc-200 font-sans whitespace-nowrap">
          {hoverHint}
        </div>
      ) : !isPlaying ? (
        <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-[8.5%] px-3 py-1 bg-zinc-950/85 border border-zinc-700/70 text-[11px] sm:text-xs text-zinc-200 font-sans whitespace-nowrap">
          화면을 클릭하거나 재생 버튼을 눌러 라디오를 켜세요
        </div>
      ) : null}
    </div>
  );
};
