import type { BiomeId } from '../data/biomes';

export interface FloatingNote {
  x: number;
  y: number;
  vy: number;
  vx: number;
  life: number;
  maxLife: number;
  color: string;
  symbol: 'single' | 'double';
}

export interface WeatherParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  color: string;
}

export interface PixelSceneRenderParams {
  ctx: CanvasRenderingContext2D;
  timeSec: number;
  biomeId: BiomeId;
  isPlaying: boolean;
  campfireLevel: number;
  rainLevel: number;
  speechText: string | null;
  speechAlpha: number;
  notes: FloatingNote[];
  particles: WeatherParticle[];
  spectrum: Uint8Array;
  hoverZone: 'jukebox' | 'companion' | 'campfire' | 'sky' | null;
}

export const VIRTUAL_W = 320;
export const VIRTUAL_H = 180;
export const GROUND_Y = 142;

interface BiomePalette {
  skyTop: string;
  skyMid: string;
  skyLow: string;
  hillFar: string;
  hillNear: string;
  groundTop: string;
  groundTopDark: string;
  groundDirt: string;
  groundUnder: string;
  lanternGlow: string;
  lanternCore: string;
  vizColor: string;
  vizPeak: string;
}

const PALETTES: Record<BiomeId, BiomePalette> = {
  'overworld-night': {
    skyTop: '#050814',
    skyMid: '#0b1326',
    skyLow: '#142038',
    hillFar: '#0a101f',
    hillNear: '#0f1829',
    groundTop: '#3a6b35',
    groundTopDark: '#274d26',
    groundDirt: '#241a15',
    groundUnder: '#050609',
    lanternGlow: 'rgba(251, 191, 36, 0.16)',
    lanternCore: '#fde68a',
    vizColor: '#e4e4e7',
    vizPeak: '#fbbf24',
  },
  'spruce-rain': {
    skyTop: '#070b14',
    skyMid: '#0f1726',
    skyLow: '#1b273a',
    hillFar: '#0c131f',
    hillNear: '#101a28',
    groundTop: '#2b4c3f',
    groundTopDark: '#1d362d',
    groundDirt: '#1d1918',
    groundUnder: '#05070a',
    lanternGlow: 'rgba(251, 191, 36, 0.14)',
    lanternCore: '#fcd34d',
    vizColor: '#93c5fd',
    vizPeak: '#e0f2fe',
  },
  'cherry-dawn': {
    skyTop: '#16132b',
    skyMid: '#372340',
    skyLow: '#834555',
    hillFar: '#261931',
    hillNear: '#31203b',
    groundTop: '#4c7c48',
    groundTopDark: '#365c36',
    groundDirt: '#281d1d',
    groundUnder: '#09060b',
    lanternGlow: 'rgba(253, 186, 116, 0.16)',
    lanternCore: '#fed7aa',
    vizColor: '#fbcfe8',
    vizPeak: '#f472b6',
  },
  'nether-hearth': {
    skyTop: '#0c0508',
    skyMid: '#1e0b12',
    skyLow: '#331217',
    hillFar: '#16080d',
    hillNear: '#210c12',
    groundTop: '#6b2232',
    groundTopDark: '#471522',
    groundDirt: '#1a0c10',
    groundUnder: '#070406',
    lanternGlow: 'rgba(45, 212, 191, 0.18)',
    lanternCore: '#99f6e4',
    vizColor: '#5eead4',
    vizPeak: '#fb923c',
  },
};

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function createInitialParticles(biomeId: BiomeId): WeatherParticle[] {
  const out: WeatherParticle[] = [];
  if (biomeId === 'spruce-rain') {
    for (let i = 0; i < 65; i++) {
      out.push({
        x: Math.random() * VIRTUAL_W,
        y: Math.random() * GROUND_Y,
        vx: -18,
        vy: 115 + Math.random() * 45,
        size: 1,
        phase: Math.random() * 6,
        color: i % 3 === 0 ? 'rgba(186, 230, 253, 0.55)' : 'rgba(147, 197, 253, 0.35)',
      });
    }
  } else if (biomeId === 'cherry-dawn') {
    for (let i = 0; i < 30; i++) {
      out.push({
        x: Math.random() * VIRTUAL_W,
        y: Math.random() * GROUND_Y,
        vx: -8 - Math.random() * 10,
        vy: 10 + Math.random() * 12,
        size: i % 2 === 0 ? 2 : 1,
        phase: Math.random() * Math.PI * 2,
        color: i % 3 === 0 ? '#fbcfe8' : '#f472b6',
      });
    }
  } else if (biomeId === 'nether-hearth') {
    for (let i = 0; i < 34; i++) {
      out.push({
        x: Math.random() * VIRTUAL_W,
        y: Math.random() * GROUND_Y,
        vx: (Math.random() - 0.5) * 6,
        vy: -8 - Math.random() * 14,
        size: 1,
        phase: Math.random() * Math.PI * 2,
        color: i % 4 === 0 ? '#5eead4' : i % 2 === 0 ? '#fb923c' : '#fde047',
      });
    }
  } else {
    // Fireflies for overworld night
    for (let i = 0; i < 16; i++) {
      out.push({
        x: 20 + Math.random() * (VIRTUAL_W - 40),
        y: 64 + Math.random() * 72,
        vx: (Math.random() - 0.5) * 5,
        vy: (Math.random() - 0.5) * 3,
        size: 1,
        phase: Math.random() * Math.PI * 2,
        color: '#fef08a',
      });
    }
  }
  return out;
}

export function stepParticles(particles: WeatherParticle[], biomeId: BiomeId, dt: number, timeSec: number) {
  for (const p of particles) {
    if (biomeId === 'spruce-rain') {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y > GROUND_Y) {
        p.y = -4;
        p.x = Math.random() * (VIRTUAL_W + 30);
      }
      if (p.x < -5) p.x += VIRTUAL_W + 20;
    } else if (biomeId === 'cherry-dawn') {
      p.x += (p.vx + Math.sin(timeSec * 1.4 + p.phase) * 7) * dt;
      p.y += p.vy * dt;
      if (p.y > GROUND_Y) {
        p.y = 18 + Math.random() * 25;
        p.x = 160 + Math.random() * 165;
      }
      if (p.x < -4) p.x = VIRTUAL_W + 2;
    } else if (biomeId === 'nether-hearth') {
      p.x += (p.vx + Math.sin(timeSec * 1.1 + p.phase) * 4) * dt;
      p.y += p.vy * dt;
      if (p.y < 14) {
        p.y = GROUND_Y - 2;
        p.x = Math.random() * VIRTUAL_W;
      }
    } else {
      p.x += (p.vx + Math.sin(timeSec * 0.8 + p.phase) * 3) * dt;
      p.y += (p.vy + Math.cos(timeSec * 1.1 + p.phase) * 2.5) * dt;
      if (p.x < 12) p.x = VIRTUAL_W - 12;
      if (p.x > VIRTUAL_W - 12) p.x = 12;
      if (p.y < 52) p.y = 132;
      if (p.y > 136) p.y = 60;
    }
  }
}

export function renderPixelScene(params: PixelSceneRenderParams) {
  const {
    ctx,
    timeSec,
    biomeId,
    isPlaying,
    campfireLevel,
    rainLevel,
    speechText,
    speechAlpha,
    notes,
    particles,
    spectrum,
    hoverZone,
  } = params;

  const pal = PALETTES[biomeId];
  ctx.imageSmoothingEnabled = false;

  // 1. Stepped Minecraft Sky Gradient Bands
  const bandCount = 12;
  const skyH = GROUND_Y;
  const bandH = Math.ceil(skyH / bandCount);
  const grad = ctx.createLinearGradient(0, 0, 0, skyH);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(0.55, pal.skyMid);
  grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIRTUAL_W, skyH);

  // Subtle horizontal pixel dither bands for retro sky warmth
  for (let i = 0; i < bandCount; i++) {
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      ctx.fillRect(0, i * bandH, VIRTUAL_W, 1);
    }
  }

  // 2. Stars & Square Minecraft Moon / Sun (or Nether Cavern Ceiling)
  if (biomeId !== 'nether-hearth') {
    drawStars(ctx, timeSec, biomeId);
    drawCelestialBody(ctx, biomeId, hoverZone === 'sky');
    drawMinecraftClouds(ctx, timeSec, biomeId);
  } else {
    drawNetherCeiling(ctx, timeSec);
  }

  // 3. Distant Voxel Silhouettes & Cozy Cabin
  drawDistantTerrain(ctx, pal, biomeId, timeSec);

  // 4. Oak Fence Post + Hanging Minecraft Lantern (Left, echoing UsualFM lamp)
  drawLanternPost(ctx, 50, GROUND_Y, biomeId, timeSec, pal);

  // 5. Minecraft Jukebox Block (Center-Left)
  drawJukebox(ctx, 108, GROUND_Y - 18, isPlaying, timeSec, hoverZone === 'jukebox');

  // 6. Crackling Minecraft Campfire (Center)
  const fireIntensity = Math.max(0.25, campfireLevel);
  drawCampfire(ctx, 152, GROUND_Y - 7, timeSec, fireIntensity, biomeId === 'nether-hearth', hoverZone === 'campfire');

  // 7. Cozy Minecraft Companion Mob (Center-Right)
  drawCompanionMob(ctx, 194, GROUND_Y, biomeId, timeSec, hoverZone === 'companion');

  // 8. Signature Biome Tree on the Right (echoing UsualFM pine tree)
  drawBiomeTree(ctx, 266, GROUND_Y, biomeId, timeSec);

  // 9. Weather Particles (Rain / Petals / Embers / Fireflies)
  drawParticles(ctx, particles, biomeId, timeSec, rainLevel);

  // 10. Floating Jukebox Pixel Music Notes
  for (const n of notes) {
    const alpha = Math.max(0, Math.min(1, 1 - n.life / n.maxLife));
    ctx.save();
    ctx.globalAlpha = alpha;
    drawPixelMusicNote(ctx, n.x, n.y, n.color, n.symbol);
    ctx.restore();
  }

  // 11. Blocky Ground Horizon Line + Obsidian Subterranean Strip
  drawGroundAndVisualizer(ctx, pal, spectrum, isPlaying, timeSec);
}

function drawStars(ctx: CanvasRenderingContext2D, timeSec: number, biomeId: BiomeId) {
  const starOpacity = biomeId === 'cherry-dawn' ? 0.45 : biomeId === 'spruce-rain' ? 0.25 : 0.9;
  const starCoords = [
    [22, 32], [44, 24], [76, 36], [96, 26], [134, 44], [176, 28],
    [204, 38], [228, 25], [254, 42], [286, 30], [302, 48], [62, 54],
    [118, 60], [190, 52], [238, 60], [294, 66], [34, 66], [164, 48],
  ];
  starCoords.forEach(([x, y], idx) => {
    const twinkle = 0.45 + 0.55 * Math.sin(timeSec * (1.2 + (idx % 4) * 0.4) + idx * 1.9);
    ctx.fillStyle = `rgba(244, 244, 245, ${(twinkle * starOpacity).toFixed(2)})`;
    const sz = idx % 5 === 0 ? 2 : 1;
    ctx.fillRect(x, y, sz, sz);
  });
}

function drawCelestialBody(ctx: CanvasRenderingContext2D, biomeId: BiomeId, hovered: boolean) {
  const cx = 148;
  const cy = biomeId === 'cherry-dawn' ? 54 : 34;

  if (biomeId === 'cherry-dawn') {
    // Rising Square Minecraft Sun
    px(ctx, cx - 10, cy - 10, 20, 20, hovered ? 'rgba(253, 186, 116, 0.26)' : 'rgba(253, 186, 116, 0.16)');
    px(ctx, cx - 7, cy - 7, 14, 14, '#fdba74');
    px(ctx, cx - 5, cy - 5, 10, 10, '#fef3c7');
  } else {
    // Classic Square Minecraft Moon with craters
    const glow = hovered ? 'rgba(226, 232, 240, 0.20)' : 'rgba(226, 232, 240, 0.10)';
    px(ctx, cx - 9, cy - 9, 18, 18, glow);
    px(ctx, cx - 6, cy - 6, 12, 12, '#e2e8f0');
    px(ctx, cx - 5, cy - 5, 10, 10, '#f8fafc');
    // Pixel craters
    px(ctx, cx - 4, cy - 3, 3, 2, '#cbd5e1');
    px(ctx, cx + 1, cy + 1, 3, 3, '#cbd5e1');
    px(ctx, cx - 1, cy + 3, 2, 1, '#94a3b8');
  }
}

function drawMinecraftClouds(ctx: CanvasRenderingContext2D, timeSec: number, biomeId: BiomeId) {
  const cloudColor =
    biomeId === 'cherry-dawn'
      ? 'rgba(251, 207, 232, 0.16)'
      : biomeId === 'spruce-rain'
        ? 'rgba(100, 116, 139, 0.22)'
        : 'rgba(148, 163, 184, 0.10)';

  const clouds = [
    { x: 20, y: 42, w: 38, h: 6, speed: 1.8 },
    { x: 168, y: 50, w: 52, h: 7, speed: 1.4 },
    { x: 264, y: 34, w: 34, h: 5, speed: 2.1 },
  ];

  for (const c of clouds) {
    const x = ((c.x + timeSec * c.speed) % (VIRTUAL_W + c.w)) - c.w;
    px(ctx, x, c.y, c.w, c.h, cloudColor);
    px(ctx, x + 6, c.y - 2, c.w - 14, 2, cloudColor);
  }
}

function drawNetherCeiling(ctx: CanvasRenderingContext2D, timeSec: number) {
  // Blocky basalt stalactites hanging from cavern ceiling
  const pillars = [
    [0, 30, 26], [30, 18, 20], [56, 22, 16], [92, 16, 22],
    [130, 26, 18], [182, 20, 24], [220, 32, 16], [272, 48, 28],
  ];
  for (const [x, w, h] of pillars) {
    px(ctx, x, 18, w, h, '#14080c');
    px(ctx, x + 2, 18 + h, Math.max(4, w - 8), 6, '#14080c');
  }
  // Glowing shroomlight clusters embedded in ceiling
  const pulse = 0.7 + 0.3 * Math.sin(timeSec * 1.6);
  ctx.fillStyle = `rgba(251, 146, 60, ${(0.75 * pulse).toFixed(2)})`;
  ctx.fillRect(36, 34, 4, 4);
  ctx.fillRect(188, 36, 4, 4);
  ctx.fillStyle = `rgba(94, 234, 212, ${(0.8 * pulse).toFixed(2)})`;
  ctx.fillRect(284, 42, 4, 4);
}

function drawDistantTerrain(ctx: CanvasRenderingContext2D, pal: BiomePalette, biomeId: BiomeId, timeSec: number) {
  // Far blocky hill blocks
  const farHills = [
    [0, 114, 48, 28], [44, 108, 56, 34], [96, 118, 62, 24],
    [154, 110, 58, 32], [208, 116, 60, 26], [264, 106, 56, 36],
  ];
  for (const [x, y, w, h] of farHills) {
    px(ctx, x, y, w, h, pal.hillFar);
  }

  // Near terraced hills
  const nearHills = [
    [0, 126, 74, 16], [70, 122, 68, 20], [180, 128, 80, 14], [250, 120, 70, 22],
  ];
  for (const [x, y, w, h] of nearHills) {
    px(ctx, x, y, w, h, pal.hillNear);
  }

  // Cozy distant Minecraft Cabin silhouette with warm glowing window (mid-left)
  if (biomeId !== 'nether-hearth') {
    const cx = 10;
    const cy = GROUND_Y - 26;
    px(ctx, cx + 4, cy + 8, 24, 18, '#131824');
    // Stepped gabled roof
    px(ctx, cx + 2, cy + 6, 28, 3, '#1a2030');
    px(ctx, cx + 6, cy + 3, 20, 3, '#1a2030');
    px(ctx, cx + 10, cy, 12, 3, '#1a2030');
    // Warm flickering window pane
    const glow = 0.8 + 0.2 * Math.sin(timeSec * 3.1);
    ctx.fillStyle = `rgba(251, 191, 36, ${glow.toFixed(2)})`;
    ctx.fillRect(cx + 11, cy + 13, 5, 5);
    px(ctx, cx + 13, cy + 13, 1, 5, '#131824');
    px(ctx, cx + 11, cy + 15, 5, 1, '#131824');
  } else {
    // Basalt columns in background for Nether
    px(ctx, 18, 92, 12, 50, '#180a10');
    px(ctx, 32, 104, 10, 38, '#1e0d14');
    px(ctx, 214, 98, 14, 44, '#180a10');
  }

  // Calm Reflective Pond in Cherry Dawn
  if (biomeId === 'cherry-dawn') {
    px(ctx, 216, GROUND_Y - 2, 34, 3, '#312e59');
    px(ctx, 222, GROUND_Y - 1, 10, 1, 'rgba(253, 186, 116, 0.55)');
  }
}

function drawLanternPost(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  biomeId: BiomeId,
  timeSec: number,
  pal: BiomePalette
) {
  const postColor = biomeId === 'nether-hearth' ? '#2c1824' : '#3e2c22';
  const postHighlight = biomeId === 'nether-hearth' ? '#422536' : '#573e30';

  // Cobblestone base
  px(ctx, x - 3, groundY - 4, 8, 4, '#3f3f46');
  px(ctx, x - 2, groundY - 4, 4, 2, '#52525b');

  // Vertical Oak Fence Post
  px(ctx, x - 1, groundY - 56, 4, 52, postColor);
  px(ctx, x - 1, groundY - 56, 1, 52, postHighlight);

  // Horizontal arm extending right
  px(ctx, x - 2, groundY - 56, 16, 3, postColor);
  px(ctx, x - 2, groundY - 56, 16, 1, postHighlight);

  // Hanging Chain + Lantern (subtle wind sway)
  const sway = Math.round(Math.sin(timeSec * 1.5) * 0.8);
  const lx = x + 10 + sway;
  const ly = groundY - 48;

  // Radial pixel lantern glow
  const flicker = 0.9 + 0.1 * Math.sin(timeSec * 5.2);
  ctx.save();
  ctx.globalAlpha = flicker;
  px(ctx, lx - 14, ly - 10, 32, 32, pal.lanternGlow);
  px(ctx, lx - 8, ly - 4, 20, 20, pal.lanternGlow);
  ctx.restore();

  // Chain
  px(ctx, lx + 1, ly - 5, 2, 5, '#52525b');
  // Lantern Iron Cap
  px(ctx, lx - 1, ly, 6, 2, '#27272a');
  px(ctx, lx - 2, ly + 2, 8, 8, '#3f3f46');
  // Glowing Glass Core
  px(ctx, lx - 1, ly + 3, 6, 6, biomeId === 'nether-hearth' ? '#2dd4bf' : '#f59e0b');
  px(ctx, lx, ly + 4, 4, 4, pal.lanternCore);
  // Bottom Iron Base
  px(ctx, lx - 2, ly + 10, 8, 2, '#27272a');
}

function drawJukebox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  isPlaying: boolean,
  timeSec: number,
  hovered: boolean
) {
  const pulse = isPlaying ? Math.round(Math.sin(timeSec * 6) * 0.5) : 0;
  const jy = y - (isPlaying && pulse > 0 ? 1 : 0);

  if (hovered) {
    px(ctx, x - 2, jy - 2, 22, 22, 'rgba(251, 191, 36, 0.25)');
  }

  // Outer Dark Oak Jukebox Block (18x18)
  px(ctx, x, jy, 18, 18, '#4a2b1d');
  // Wood plank border highlight
  px(ctx, x + 1, jy + 1, 16, 16, '#6e402a');
  px(ctx, x + 2, jy + 2, 14, 14, '#5a3322');

  // Top disc slot & diamond sparkle hint
  px(ctx, x + 4, jy + 1, 10, 2, '#18181b');
  if (isPlaying) {
    px(ctx, x + 7, jy + 1, 4, 1, '#34d399');
  }

  // Front lattice speaker grille
  for (let gx = 4; gx <= 12; gx += 4) {
    for (let gy = 5; gy <= 13; gy += 4) {
      px(ctx, x + gx, jy + gy, 2, 2, '#2b1710');
    }
  }
  // Subtle speaker highlight
  px(ctx, x + 1, jy + 1, 16, 1, '#855138');
}

function drawCampfire(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  timeSec: number,
  intensity: number,
  isSoulFire: boolean,
  hovered: boolean
) {
  const active = intensity > 0.08;
  const f1 = Math.sin(timeSec * 9.5);
  const f2 = Math.cos(timeSec * 12.2);

  if (hovered) {
    px(ctx, x - 3, y - 12, 26, 22, 'rgba(251, 191, 36, 0.22)');
  }

  // Warm ambient fire halo on ground & air
  if (active) {
    const glowColor = isSoulFire
      ? `rgba(45, 212, 191, ${(0.14 * intensity).toFixed(2)})`
      : `rgba(249, 115, 22, ${(0.18 * intensity).toFixed(2)})`;
    px(ctx, x - 14, y - 18, 48, 28, glowColor);
    px(ctx, x - 6, y - 12, 32, 20, glowColor);
  }

  // Crossed Minecraft Campfire Logs
  px(ctx, x, y + 3, 20, 4, '#4b3022');
  px(ctx, x + 2, y + 2, 16, 2, '#694430');
  px(ctx, x + 3, y + 5, 14, 2, '#321f16');

  // Glowing coal bed
  px(ctx, x + 4, y + 2, 12, 3, isSoulFire ? '#0f766e' : '#9a3412');
  px(ctx, x + 6, y + 2, 8, 2, isSoulFire ? '#2dd4bf' : '#ea580c');

  if (!active) return;

  // Animated blocky pixel flames
  const flameOuter = isSoulFire ? '#14b8a6' : '#f97316';
  const flameMid = isSoulFire ? '#5eead4' : '#fbbf24';
  const flameCore = isSoulFire ? '#ccfbf1' : '#fef9c3';

  const h1 = Math.round((7 + f1 * 2) * (0.65 + intensity * 0.55));
  const h2 = Math.round((5 + f2 * 2) * (0.65 + intensity * 0.55));

  px(ctx, x + 5, y + 2 - h1, 4, h1, flameOuter);
  px(ctx, x + 9, y + 2 - h2 - 2, 4, h2 + 2, flameOuter);
  px(ctx, x + 12, y + 2 - h2, 3, h2, flameOuter);

  px(ctx, x + 6, y + 2 - Math.max(3, h1 - 2), 3, Math.max(3, h1 - 2), flameMid);
  px(ctx, x + 9, y + 2 - Math.max(3, h2), 3, Math.max(3, h2), flameMid);
  px(ctx, x + 8, y - 1, 4, 3, flameCore);

  // Rising pixel smoke cubes
  for (let i = 0; i < 4; i++) {
    const cycle = (timeSec * 0.55 + i * 0.25) % 1;
    const sx = x + 8 + Math.sin(timeSec * 1.8 + i * 2) * 3;
    const sy = y - 8 - cycle * 32;
    const alpha = (1 - cycle) * 0.28 * intensity;
    ctx.fillStyle = `rgba(212, 212, 216, ${alpha.toFixed(2)})`;
    const sz = cycle > 0.5 ? 3 : 2;
    ctx.fillRect(Math.round(sx), Math.round(sy), sz, sz);
  }
}

function drawCompanionMob(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  biomeId: BiomeId,
  timeSec: number,
  hovered: boolean
) {
  const blink = Math.sin(timeSec * 0.9) > 0.96;
  const tailWag = Math.round(Math.sin(timeSec * 3.5) * 1.5);

  if (hovered) {
    px(ctx, x - 4, groundY - 22, 24, 22, 'rgba(251, 191, 36, 0.22)');
  }

  if (biomeId === 'overworld-night') {
    // Cozy Sitting Orange Tabby Minecraft Cat!
    // Tail
    px(ctx, x + 13, groundY - 5 + tailWag, 5, 2, '#d97706');
    px(ctx, x + 16, groundY - 7 + tailWag, 2, 3, '#f59e0b');
    // Body
    px(ctx, x + 2, groundY - 10, 12, 10, '#ea8c2c');
    px(ctx, x + 4, groundY - 8, 8, 5, '#d97706'); // tabby stripe
    px(ctx, x + 3, groundY - 3, 4, 3, '#fef3c7'); // front paws
    px(ctx, x + 9, groundY - 3, 3, 3, '#fef3c7');
    // Head
    px(ctx, x + 1, groundY - 17, 10, 8, '#f59e0b');
    // Ears
    px(ctx, x + 1, groundY - 19, 3, 2, '#d97706');
    px(ctx, x + 8, groundY - 19, 3, 2, '#d97706');
    // Eyes (emerald green, blinking)
    if (!blink) {
      px(ctx, x + 2, groundY - 14, 2, 2, '#34d399');
      px(ctx, x + 7, groundY - 14, 2, 2, '#34d399');
    } else {
      px(ctx, x + 2, groundY - 13, 2, 1, '#78350f');
      px(ctx, x + 7, groundY - 13, 2, 1, '#78350f');
    }
    // Cute nose
    px(ctx, x + 5, groundY - 12, 2, 1, '#fda4af');
  } else if (biomeId === 'spruce-rain') {
    // Sitting Tamed Minecraft Wolf with Red Collar
    px(ctx, x + 13, groundY - 6 + tailWag, 5, 3, '#cbd5e1');
    px(ctx, x + 2, groundY - 11, 12, 11, '#e2e8f0');
    px(ctx, x + 2, groundY - 12, 10, 2, '#ef4444'); // iconic red collar!
    px(ctx, x + 1, groundY - 19, 10, 8, '#f1f5f9');
    px(ctx, x + 1, groundY - 21, 3, 2, '#94a3b8');
    px(ctx, x + 8, groundY - 21, 3, 2, '#94a3b8');
    // Snout
    px(ctx, x - 2, groundY - 14, 4, 3, '#cbd5e1');
    px(ctx, x - 2, groundY - 14, 2, 1, '#1e293b');
    if (!blink) {
      px(ctx, x + 2, groundY - 16, 2, 2, '#0f172a');
      px(ctx, x + 7, groundY - 16, 2, 2, '#0f172a');
    }
  } else if (biomeId === 'cherry-dawn') {
    // Curled-up Sleeping Minecraft Fox
    // Fluffy white-tipped tail wrapped around
    px(ctx, x + 10, groundY - 6, 8, 5, '#ea580c');
    px(ctx, x + 15, groundY - 6, 4, 4, '#f8fafc');
    // Body
    px(ctx, x + 1, groundY - 8, 12, 8, '#f97316');
    // Head resting low
    px(ctx, x - 1, groundY - 11, 9, 7, '#fb923c');
    px(ctx, x, groundY - 13, 2, 2, '#431407');
    px(ctx, x + 5, groundY - 13, 2, 2, '#431407');
    // Sleepy closed eyes
    px(ctx, x + 1, groundY - 8, 2, 1, '#1c1917');
    px(ctx, x + 5, groundY - 8, 2, 1, '#1c1917');
    px(ctx, x - 2, groundY - 7, 3, 2, '#fef3c7');
  } else {
    // Cute Bobbing Nether Strider
    const bob = Math.round(Math.sin(timeSec * 2.4) * 1.2);
    // Legs
    px(ctx, x + 3, groundY - 6, 3, 6, '#3f3f46');
    px(ctx, x + 10, groundY - 6, 3, 6, '#3f3f46');
    // Cube head/body
    px(ctx, x + 1, groundY - 18 + bob, 14, 12, '#be123c');
    px(ctx, x + 2, groundY - 17 + bob, 12, 10, '#e11d48');
    // Side wispy hairs
    px(ctx, x - 2, groundY - 15 + bob, 3, 1, '#e4e4e7');
    px(ctx, x - 2, groundY - 12 + bob, 3, 1, '#e4e4e7');
    px(ctx, x + 15, groundY - 15 + bob, 3, 1, '#e4e4e7');
    px(ctx, x + 15, groundY - 12 + bob, 3, 1, '#e4e4e7');
    // Sad-cute eyes
    if (!blink) {
      px(ctx, x + 3, groundY - 13 + bob, 2, 2, '#18181b');
      px(ctx, x + 10, groundY - 13 + bob, 2, 2, '#18181b');
    }
  }
}

function drawBiomeTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  biomeId: BiomeId,
  timeSec: number
) {
  if (biomeId === 'overworld-night') {
    // Classic Blocky Minecraft Birch / Oak Tree
    px(ctx, x - 4, groundY - 38, 8, 38, '#523b2c');
    px(ctx, x - 2, groundY - 38, 2, 38, '#6b4e3b');
    // Leaf canopy blocks
    px(ctx, x - 24, groundY - 64, 48, 26, '#1c3b29');
    px(ctx, x - 20, groundY - 76, 40, 14, '#244a34');
    px(ctx, x - 12, groundY - 84, 24, 10, '#2c593f');
    // Subtle leaf pixel dither highlights
    px(ctx, x - 16, groundY - 70, 6, 4, '#366b4c');
    px(ctx, x + 6, groundY - 60, 8, 4, '#152e20');
    px(ctx, x - 6, groundY - 80, 6, 3, '#3b7352');
  } else if (biomeId === 'spruce-rain') {
    // Tall Tiered Minecraft Spruce Tree (homage to UsualFM pine tree!)
    px(ctx, x - 3, groundY - 26, 6, 26, '#36261d');
    const tiers = [
      [28, 12, 16], [22, 24, 14], [16, 36, 14], [10, 48, 14], [4, 60, 12],
    ];
    for (const [halfW, yOff, h] of tiers) {
      px(ctx, x - halfW, groundY - yOff - h, halfW * 2, h, '#14302c');
      px(ctx, x - halfW + 2, groundY - yOff - h, halfW, 3, '#1e453e');
    }
    px(ctx, x - 2, groundY - 78, 4, 8, '#1e453e');
  } else if (biomeId === 'cherry-dawn') {
    // Lush Pink Minecraft Cherry Blossom Tree
    px(ctx, x - 4, groundY - 36, 8, 36, '#3a222b');
    px(ctx, x - 12, groundY - 40, 10, 6, '#3a222b');
    // Pink voxel canopy
    px(ctx, x - 28, groundY - 62, 54, 22, '#9d446e');
    px(ctx, x - 22, groundY - 74, 44, 16, '#db6597');
    px(ctx, x - 14, groundY - 82, 28, 10, '#f48fb1');
    // Blossom petal highlights
    px(ctx, x - 18, groundY - 68, 8, 4, '#fbcfe8');
    px(ctx, x + 4, groundY - 76, 8, 4, '#fce7f3');
    px(ctx, x - 6, groundY - 56, 10, 4, '#be4c7f');
  } else {
    // Giant Warped / Crimson Nether Fungus Tree with glowing Shroomlights
    px(ctx, x - 4, groundY - 40, 8, 40, '#4c1d32');
    px(ctx, x - 2, groundY - 40, 2, 40, '#6e2847');
    px(ctx, x - 24, groundY - 66, 48, 26, '#701a32');
    px(ctx, x - 18, groundY - 76, 36, 12, '#881337');
    // Glowing Shroomlight blocks hanging underneath
    const pulse = 0.75 + 0.25 * Math.sin(timeSec * 2.2);
    ctx.fillStyle = `rgba(253, 186, 116, ${pulse.toFixed(2)})`;
    ctx.fillRect(x - 16, groundY - 44, 5, 5);
    ctx.fillRect(x + 11, groundY - 46, 5, 5);
    ctx.fillStyle = `rgba(94, 234, 212, ${pulse.toFixed(2)})`;
    ctx.fillRect(x - 10, groundY - 68, 4, 4);
  }
}

function drawParticles(
  ctx: CanvasRenderingContext2D,
  particles: WeatherParticle[],
  biomeId: BiomeId,
  timeSec: number,
  rainLevel: number
) {
  for (const p of particles) {
    if (biomeId === 'spruce-rain') {
      const alphaScale = Math.max(0.25, rainLevel);
      ctx.save();
      ctx.globalAlpha = alphaScale;
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 5);
      ctx.restore();
    } else if (biomeId === 'overworld-night') {
      // Gentle pulsing fireflies
      const glow = 0.25 + 0.75 * Math.max(0, Math.sin(timeSec * 2.1 + p.phase));
      ctx.fillStyle = `rgba(254, 240, 138, ${glow.toFixed(2)})`;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
      if (glow > 0.75) {
        ctx.fillStyle = 'rgba(254, 240, 138, 0.22)';
        ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 3, 3);
      }
    } else {
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
  }
}

function drawPixelMusicNote(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  symbol: 'single' | 'double'
) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  ctx.fillStyle = color;
  if (symbol === 'single') {
    ctx.fillRect(rx, ry + 3, 3, 2);
    ctx.fillRect(rx + 2, ry - 2, 1, 5);
    ctx.fillRect(rx + 3, ry - 2, 2, 1);
  } else {
    ctx.fillRect(rx, ry + 3, 2, 2);
    ctx.fillRect(rx + 4, ry + 2, 2, 2);
    ctx.fillRect(rx + 1, ry - 2, 1, 5);
    ctx.fillRect(rx + 5, ry - 3, 1, 5);
    ctx.fillRect(rx + 1, ry - 2, 5, 1);
  }
}

function drawGroundAndVisualizer(
  ctx: CanvasRenderingContext2D,
  pal: BiomePalette,
  spectrum: Uint8Array,
  isPlaying: boolean,
  timeSec: number
) {
  // Crisp Minecraft Grass/Turf Crust Layer at GROUND_Y
  px(ctx, 0, GROUND_Y, VIRTUAL_W, 2, pal.groundTop);
  px(ctx, 0, GROUND_Y + 2, VIRTUAL_W, 2, pal.groundTopDark);
  // Textured pixel overhang teeth
  for (let gx = 0; gx < VIRTUAL_W; gx += 8) {
    if ((gx / 8) % 2 === 0) {
      px(ctx, gx + 2, GROUND_Y + 4, 3, 1, pal.groundTopDark);
    }
  }
  // Subterranean obsidian strip for Braille/pixel dot audio visualizer
  px(ctx, 0, GROUND_Y + 5, VIRTUAL_W, VIRTUAL_H - GROUND_Y - 5, pal.groundUnder);
  // Subtle crisp UsualFM-inspired horizon divider
  px(ctx, 8, GROUND_Y + 5, VIRTUAL_W - 16, 1, 'rgba(255, 255, 255, 0.14)');

  // Live Dot-Matrix Pixel Audio Visualizer (50 bars centered, center-weighted harmonic spread)
  const bars = 50;
  const spacing = 5;
  const totalW = bars * spacing;
  const startX = Math.floor((VIRTUAL_W - totalW) / 2);
  const baseY = VIRTUAL_H - 6;
  const maxDots = 7;
  const mid = (bars - 1) / 2;

  for (let i = 0; i < bars; i++) {
    // Symmetric center-out musical FFT mapping so warm acoustic piano fills left & right gracefully
    const distFromCenter = Math.abs(i - mid) / mid; // 0 at center, 1 at edges
    const binFloat = 1 + Math.pow(distFromCenter, 1.35) * 24;
    const binA = Math.min(spectrum.length - 1, Math.floor(binFloat));
    const binB = Math.min(spectrum.length - 1, binA + 1);
    const rawA = spectrum[binA] / 255;
    const rawB = spectrum[binB] / 255;
    // Slight organic left/right phase variation so twin hills feel natural, not robotic
    const organicShift = 0.85 + 0.15 * Math.sin(timeSec * 1.9 + i * 0.45);
    const raw = ((rawA * 0.65 + rawB * 0.35) * organicShift) * (1.05 - distFromCenter * 0.25);

    const idleWave = isPlaying
      ? Math.max(0, Math.sin(timeSec * 2.2 + i * 0.32) * 0.10)
      : Math.max(0, (Math.sin(timeSec * 1.3 + i * 0.26) * 0.12 + 0.05) * (1 - distFromCenter * 0.4));

    const level = Math.min(1, isPlaying ? Math.max(raw * 1.18, idleWave) : idleWave);
    const activeDots = Math.round(level * maxDots);

    const bx = startX + i * spacing;
    px(ctx, bx, baseY, 2, 1, 'rgba(255, 255, 255, 0.22)');

    for (let d = 0; d < activeDots; d++) {
      const dy = baseY - d * 3;
      const isTopDot = d === activeDots - 1 && activeDots >= 5;
      px(ctx, bx, dy, 2, 2, isTopDot ? pal.vizPeak : pal.vizColor);
    }
  }
}
