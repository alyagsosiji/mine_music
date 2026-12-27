import type { BiomeId } from '../data/biomes';

export interface AsciiSceneRenderParams {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  timeSec: number;
  biomeId: BiomeId;
  isPlaying: boolean;
  campfireLevel: number;
  speechText: string | null;
  speechAlpha: number;
  spectrum: Uint8Array;
}

const BRAILLE_LEVELS = [' ', '⡀', '⡄', '⡆', '⡇', '⣇', '⣧', '⣷', '⣿'];

/**
 * Authentic UsualFM-inspired high-contrast ASCII & Braille Minecraft diorama mode!
 * Crisp monospace art on deep pitch-black canvas with warm amber/biome highlights
 * and genuine Unicode Braille live audio visualizer along the bottom strip.
 */
export function renderAsciiScene(params: AsciiSceneRenderParams) {
  const {
    ctx,
    width,
    height,
    timeSec,
    biomeId,
    isPlaying,
    campfireLevel,
    speechText,
    speechAlpha,
    spectrum,
  } = params;

  ctx.fillStyle = '#030304';
  ctx.fillRect(0, 0, width, height);

  const cols = 80;
  const rows = 28;
  const cellH = height / rows;
  const fontSize = Math.floor(Math.min((width / cols) * 1.56, cellH * 0.86));

  ctx.font = `500 ${fontSize}px "JetBrains Mono", monospace`;
  ctx.textBaseline = 'top';
  const charW = ctx.measureText('M').width;
  const gridWidth = cols * charW;
  const originX = Math.floor((width - gridWidth) / 2);

  const drawText = (col: number, row: number, text: string, color = '#f4f4f5') => {
    ctx.fillStyle = color;
    ctx.fillText(text, Math.round(originX + col * charW), Math.round(row * cellH));
  };

  // Subtle dithered distant Minecraft block silhouettes (like UsualFM's faint buildings)
  const hillMask = [
    { c: 2, r: 15, w: 18, h: 7 },
    { c: 22, r: 16, w: 22, h: 6 },
    { c: 48, r: 17, w: 14, h: 5 },
  ];
  for (const h of hillMask) {
    const line = '░'.repeat(h.w);
    for (let dy = 0; dy < h.h; dy++) {
      drawText(h.c, h.r + dy, line, 'rgba(255, 255, 255, 0.07)');
    }
  }

  // Twinkling ASCII Stars & Weather
  const stars: [number, number, string][] = [
    [16, 4, '+'], [24, 6, '.'], [52, 5, '✧'], [64, 7, '+'],
    [72, 9, '.'], [10, 8, '.'], [68, 4, '*'], [46, 6, '.'],
  ];
  stars.forEach(([c, r, ch], i) => {
    const on = Math.sin(timeSec * (1.4 + (i % 3) * 0.5) + i * 2) > -0.35;
    if (on) {
      drawText(c, r, ch, biomeId === 'nether-hearth' ? '#fb923c' : '#d4d4d8');
    }
  });

  // Square Minecraft Moon / Sun in Braille dots!
  const moonArt =
    biomeId === 'cherry-dawn'
      ? ['  ⢀⣠⣤⣤⣄⡀  ', ' ⢰⣿⣿⣿⣿⣿⡆ ', ' ⢸⣿⣿⣿⣿⣿⡇ ', ' ⠸⣿⣿⣿⣿⣿⠇ ', '  ⠈⠙⠛⠛⠋⠁  ']
      : ['  ⣿⣿⣿⣿⣿⣿  ', '  ⣿⠿⣿⣿⣿⠿  ', '  ⣿⣿⣿⣿⣿⣿  ', '  ⣿⣿⠿⣿⣿⣿  '];
  const moonColor =
    biomeId === 'cherry-dawn'
      ? '#fdba74'
      : biomeId === 'nether-hearth'
        ? '#5eead4'
        : '#e4e4e7';
  moonArt.forEach((line, idx) => drawText(34, 4 + idx, line, moonColor));

  // Weather Particles (Rain / Petals / Embers)
  if (biomeId === 'spruce-rain') {
    for (let i = 0; i < 24; i++) {
      const c = Math.floor(((i * 19 + timeSec * 4) % 74) + 3);
      const r = Math.floor(((i * 7 + timeSec * 14) % 16) + 4);
      drawText(c, r, '/', 'rgba(147, 197, 253, 0.45)');
    }
  } else if (biomeId === 'cherry-dawn') {
    for (let i = 0; i < 12; i++) {
      const c = Math.floor(76 - ((i * 13 + timeSec * 5) % 70));
      const r = Math.floor(((i * 5 + timeSec * 3.5) % 16) + 5);
      drawText(c, r, i % 2 === 0 ? '✿' : '·', '#f472b6');
    }
  } else if (biomeId === 'nether-hearth') {
    for (let i = 0; i < 14; i++) {
      const c = Math.floor(((i * 17 + Math.sin(timeSec + i) * 3) % 72) + 4);
      const r = Math.floor(20 - ((i * 4 + timeSec * 3.5) % 15));
      drawText(c, r, i % 3 === 0 ? '°' : '·', i % 3 === 0 ? '#5eead4' : '#fb923c');
    }
  }

  // Left: Minecraft Oak Fence & Hanging Lantern (UsualFM streetlamp homage)
  const lampColor = biomeId === 'nether-hearth' ? '#5eead4' : '#fbbf24';
  const lampLines = [
    '  _____  ',
    ' /_____\\ ',
    ' | (●) | ',
    ' \\_____/ ',
    '   | |   ',
    '   | |   ',
    '   | |   ',
    '   | |   ',
    '   | |   ',
    '   | |   ',
    '  _| |_  ',
  ];
  lampLines.forEach((line, idx) => {
    if (idx === 2) {
      drawText(7, 11 + idx, ' | ', '#e4e4e7');
      drawText(10, 11 + idx, '(●)', lampColor);
      drawText(13, 11 + idx, ' | ', '#e4e4e7');
    } else {
      drawText(7, 11 + idx, line, '#e4e4e7');
    }
  });

  // Center-Left: Minecraft Jukebox Block with Floating Music Notes
  const jukeboxLines = [
    '+----------+',
    '| [======] |',
    '|  ::  ::  |',
    '|  ::  ::  |',
    '+----------+',
  ];
  jukeboxLines.forEach((line, idx) => {
    drawText(21, 17 + idx, line, idx === 1 && isPlaying ? '#34d399' : '#e4e4e7');
  });
  if (isPlaying) {
    const bob1 = Math.floor(Math.sin(timeSec * 3.2) * 1.2);
    const bob2 = Math.floor(Math.cos(timeSec * 2.6) * 1.2);
    drawText(24, 14 + bob1, '♪', '#34d399');
    drawText(28, 13 + bob2, '♫', '#fbbf24');
  }

  // Center: Crackling Campfire
  const fireFrame = Math.floor(timeSec * 6) % 2;
  const fireColor = biomeId === 'nether-hearth' ? '#2dd4bf' : '#fb923c';
  if (campfireLevel > 0.08) {
    drawText(36, 17, fireFrame === 0 ? '  ( )  ' : '   ) ( ', 'rgba(212, 212, 216, 0.45)');
    drawText(36, 18, fireFrame === 0 ? '  /^\\  ' : '  \\^/  ', '#fde047');
    drawText(36, 19, fireFrame === 0 ? ' /\\|/\\ ' : ' \\/|\\/ ', fireColor);
  }
  drawText(35, 20, ' [=====] ', '#a1a1aa');
  drawText(35, 21, '/=======\\', '#71717a');

  // Center-Right: Orange Minecraft Cat / Companion (Direct loving UsualFM homage!)
  const petColor =
    biomeId === 'spruce-rain'
      ? '#e2e8f0'
      : biomeId === 'cherry-dawn'
        ? '#fb923c'
        : biomeId === 'nether-hearth'
          ? '#fb7185'
          : '#f59e0b';
  const blink = Math.sin(timeSec * 0.9) > 0.96;
  const eyes = blink ? '-o-' : '°o°';
  const petLines =
    biomeId === 'nether-hearth'
      ? ['  ┌───┐  ', ` ~│${eyes}│~ `, '  └┬─┬┘  ']
      : ['  /\\_/\\  ', ` ( ${eyes} ) `, '  (")_(")_'];
  petLines.forEach((line, idx) => drawText(47, 19 + idx, line, petColor));

  if (speechText && speechAlpha > 0.05) {
    ctx.save();
    ctx.globalAlpha = speechAlpha;
    drawText(56, 19, speechText, '#f4f4f5');
    ctx.restore();
  }

  // Right: Tiered Minecraft Spruce / Block Tree
  const treeColor = biomeId === 'cherry-dawn' ? '#f472b6' : '#e4e4e7';
  const treeLines = [
    '     /\\     ',
    '    /  \\    ',
    '   /    \\   ',
    '  /_    _\\  ',
    '   /    \\   ',
    '  /      \\  ',
    ' /_      _\\ ',
    '  /      \\  ',
    ' /________\\ ',
    '     ||     ',
  ];
  treeLines.forEach((line, idx) => drawText(64, 12 + idx, line, treeColor));

  // Crisp Full-Width Horizontal Horizon Ground Line
  drawText(2, 22, '─'.repeat(76), '#e4e4e7');

  // Bottom Authentic Unicode Braille Live Audio Spectrum Bar (centered & balanced)
  const barCols = 58;
  const startCol = Math.floor((cols - barCols) / 2);
  const topRow = 24;
  const botRow = 25;
  const mid = (barCols - 1) / 2;

  let topStr = '';
  let botStr = '';
  for (let i = 0; i < barCols; i++) {
    const dist = Math.abs(i - mid) / mid;
    const bin = Math.min(spectrum.length - 1, Math.floor(1 + Math.pow(dist, 1.35) * 24));
    const organic = 0.85 + 0.15 * Math.sin(timeSec * 1.8 + i * 0.42);
    const raw = (spectrum[bin] / 255) * organic * (1.05 - dist * 0.25);
    const idle = isPlaying
      ? Math.max(0, Math.sin(timeSec * 2.2 + i * 0.3) * 0.10)
      : Math.max(0, (Math.sin(timeSec * 1.2 + i * 0.24) * 0.14 + 0.04) * (1 - dist * 0.4));
    const val = Math.min(1, isPlaying ? Math.max(raw * 1.12, idle) : idle);
    const scaled = Math.round(val * 14); // 0..14 across 2 stacked Braille rows

    const botIdx = Math.min(8, Math.max(1, scaled));
    const topIdx = Math.max(0, scaled - 8);
    botStr += BRAILLE_LEVELS[botIdx];
    topStr += BRAILLE_LEVELS[topIdx];
  }

  drawText(startCol, topRow, topStr, '#f4f4f5');
  drawText(startCol, botRow, botStr, '#a1a1aa');
}
