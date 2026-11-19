/**
 * Canvas 2D Shareable Result Card Generator — Round 12 Redesign
 *
 * Concept: SEEK THE UNSEEN — STAGE CLEAR
 * Retro 16-bit victory screen identity, offline-ready, 100% on-device generation.
 * Integrates 4 official visual identities:
 * 1. Roadshow 2027 (Primary Brand / Event Identity)
 * 2. SERADIP (Sedulur Serang Diponegoro)
 * 3. Gema Saujana (Partner)
 * 4. UNDIP (Universitas Diponegoro)
 *
 * Supported Formats:
 * - Story: 1080 x 1920 (9:16)
 * - Square: 1080 x 1080 (1:1)
 * - Landscape: 1920 x 1080 (16:9)
 *
 * Supported Themes:
 * - Golden Hour (Default): Warm amber, sunset orange, deep brown
 * - Malam: Midnight navy, deep indigo, cyan/sky stars
 * - Fajar: Dawn hues, rose magenta, dawn gold
 */

import { APP_NAME, APP_NAME_SHORT, TAGLINE, EVENT_NAME, SITE_URL, SHORT_URL } from '@/config/brand';
import { INSTAGRAM } from '@/config/contact';
import { getInterestTitle, InterestTitleResult } from '@/lib/interestTitle';
import { getFacultyColor, formatScoreIndonesian } from '@/lib/exportData';
import QRCode from 'qrcode';

export type CardFormat = 'story' | 'square' | 'landscape';
export type CardTheme = 'golden-hour' | 'malam' | 'fajar';

export interface CardProgramItem {
  rank: number;
  name: string;
  facultyName: string;
  degreeLevel: string;
  score: number;
  tier: string;
  primaryReason?: string;
  facultyId?: string;
}

export interface CardData {
  nickname?: string;
  topPrograms: CardProgramItem[];
  riasecCode?: string;
  topDomainLabel?: string;
  topLearningLabel?: string;
  topRiasec?: { code: string; label: string; score: number }[];
}

export interface ThemePalette {
  id: CardTheme;
  name: string;
  bgStops: [number, string][];
  outerBorder: string;
  innerBorder: string;
  cornerSquare: string;
  horizonColors: string[];
  ribbonBg: string;
  ribbonBorder: string;
  ribbonText: string;
  cardBg1: string;
  cardBg2: string;
  cardBorder1: string;
  cardBorder2: string;
  goldMedal: string;
  silverMedal: string;
  bronzeMedal: string;
  accentText: string;
  starColor: string;
}

export const THEMES: Record<CardTheme, ThemePalette> = {
  'golden-hour': {
    id: 'golden-hour',
    name: 'Golden Hour (Bawaan)',
    bgStops: [
      [0, '#100704'],
      [0.22, '#241007'],
      [0.48, '#451A08'],
      [0.72, '#7C2D12'],
      [0.86, '#9A3412'],
      [1, '#1A0E08'],
    ],
    outerBorder: '#78350F',
    innerBorder: '#F59E0B',
    cornerSquare: '#FDE68A',
    horizonColors: ['#5C2323', '#78350F', '#9A3412', '#B45309', '#D97706'],
    ribbonBg: '#F59E0B',
    ribbonBorder: '#FDE68A',
    ribbonText: '#1A0E08',
    cardBg1: '#26130B',
    cardBg2: '#1D0D07',
    cardBorder1: '#F59E0B',
    cardBorder2: '#78350F',
    goldMedal: '#F59E0B',
    silverMedal: '#CBD5E1',
    bronzeMedal: '#B45309',
    accentText: '#FDE68A',
    starColor: '#FDE68A',
  },
  malam: {
    id: 'malam',
    name: 'Malam (Midnight)',
    bgStops: [
      [0, '#020617'],
      [0.25, '#0B1528'],
      [0.55, '#111E38'],
      [0.75, '#1E293B'],
      [0.9, '#0F172A'],
      [1, '#020617'],
    ],
    outerBorder: '#1E3A8A',
    innerBorder: '#38BDF8',
    cornerSquare: '#BAE6FD',
    horizonColors: ['#0C1938', '#1E3A8A', '#2563EB', '#38BDF8', '#7DD3FC'],
    ribbonBg: '#38BDF8',
    ribbonBorder: '#BAE6FD',
    ribbonText: '#020617',
    cardBg1: '#0F172A',
    cardBg2: '#0B1220',
    cardBorder1: '#38BDF8',
    cardBorder2: '#1E3A8A',
    goldMedal: '#FACC15',
    silverMedal: '#E2E8F0',
    bronzeMedal: '#FB923C',
    accentText: '#BAE6FD',
    starColor: '#BAE6FD',
  },
  fajar: {
    id: 'fajar',
    name: 'Fajar (Dawn)',
    bgStops: [
      [0, '#1A0B1A'],
      [0.28, '#2E082E'],
      [0.52, '#581145'],
      [0.72, '#831843'],
      [0.88, '#9D174D'],
      [1, '#1A0B1A'],
    ],
    outerBorder: '#831843',
    innerBorder: '#F472B6',
    cornerSquare: '#FDF2F8',
    horizonColors: ['#4A154B', '#701A75', '#9D174D', '#C026D3', '#F472B6'],
    ribbonBg: '#F472B6',
    ribbonBorder: '#FDF2F8',
    ribbonText: '#2E082E',
    cardBg1: '#260B24',
    cardBg2: '#1F071D',
    cardBorder1: '#F472B6',
    cardBorder2: '#831843',
    goldMedal: '#F59E0B',
    silverMedal: '#F1F5F9',
    bronzeMedal: '#E11D48',
    accentText: '#FDE68A',
    starColor: '#FDE68A',
  },
};

// Image element cache to avoid re-fetching / re-decoding across redraws
const imageCache = new Map<string, HTMLImageElement>();

/**
 * Loads and decodes an image element asynchronously with Image.decode().
 */
export async function getDecodedImage(src: string): Promise<HTMLImageElement | null> {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return null;
  if (imageCache.has(src)) return imageCache.get(src)!;

  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const loadPromise = new Promise<HTMLImageElement>((resolve, reject) => {
      img.onload = async () => {
        try {
          if ('decode' in img) {
            await img.decode();
          }
          resolve(img);
        } catch {
          resolve(img);
        }
      };
      img.onerror = () => reject(new Error(`Failed to load image from: ${src}`));
    });
    img.src = src;
    const loaded = await loadPromise;
    imageCache.set(src, loaded);
    return loaded;
  } catch (err) {
    console.warn(`[canvasCardGenerator] Could not load logo image ${src}:`, err);
    return null;
  }
}

/**
 * Ensures pixel and sans fonts are fully loaded and validated before drawing.
 */
export async function ensureFontsLoaded(): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;

  try {
    await document.fonts.ready;
    const fontSpecs = [
      '11px "Press Start 2P"',
      '12px "Press Start 2P"',
      '13px "Press Start 2P"',
      '14px "Press Start 2P"',
      '15px "Press Start 2P"',
      '16px "Press Start 2P"',
      '24px "Press Start 2P"',
      '28px "Press Start 2P"',
      '32px "Press Start 2P"',
      '34px "Press Start 2P"',
      '16px "Silkscreen"',
      'bold 24px "Geist Sans"',
      '22px "Geist Sans"',
      '20px "Geist Sans"',
      '18px "Geist Sans"',
      '16px "Geist Sans"',
      '14px "Geist Sans"',
      'bold 18px "Geist Mono"',
    ];

    await Promise.allSettled(
      fontSpecs.map((spec) =>
        document.fonts.load(spec).catch((err) => {
          console.warn(`Font load spec ${spec} failed:`, err);
        })
      )
    );

    // Validate with document.fonts.check()
    const isPixelLoaded =
      document.fonts.check('16px "Press Start 2P"') ||
      document.fonts.check('24px "Press Start 2P"') ||
      document.fonts.check('34px "Press Start 2P"');

    if (!isPixelLoaded) {
      if (typeof FontFace !== 'undefined') {
        try {
          const pixelFont = new FontFace('Press Start 2P', 'url(/fonts/press-start-2p.woff2)');
          await pixelFont.load();
          document.fonts.add(pixelFont);
        } catch (err) {
          console.error('[canvasCardGenerator] Failed to load Press Start 2P via FontFace API:', err);
        }
      }
    }

    if (!document.fonts.check('16px "Press Start 2P"')) {
      throw new Error(
        '[canvasCardGenerator] Critical pixel font "Press Start 2P" is not loaded. Card export aborted to prevent fallback rendering.'
      );
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('Critical pixel font')) {
      throw err;
    }
    console.warn('[canvasCardGenerator] Font loading encountered an issue:', err);
  }
}

export interface DrawBrandTitleOptions {
  x: number;
  y: number;
  maxWidth: number;
  baseFontSize: number;
  minFontSize?: number;
  color?: string;
  textAlign?: CanvasTextAlign;
  textBaseline?: CanvasTextBaseline;
}

export interface BrandTitleBoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface BrandTitleResult {
  text: string;
  x: number;
  y: number;
  fontSize: number;
  actualWidth: number;
  actualHeight: number;
  maxWidth: number;
  font: string;
  textAlign: CanvasTextAlign;
  textBaseline: CanvasTextBaseline;
  boundingBox: BrandTitleBoundingBox;
}

export interface CardRenderResult {
  format: CardFormat;
  theme: CardTheme;
  titleMetadata: BrandTitleResult;
}

/**
 * Renders the official application brand title ("SEEK THE UNSEEN") with Press Start 2P.
 * Dynamically fits within maxWidth without ellipsis truncation and calculates deterministic bounding box.
 */
export function drawAppBrandTitle(
  ctx: CanvasRenderingContext2D,
  options: DrawBrandTitleOptions
): BrandTitleResult {
  const text = APP_NAME.toUpperCase();
  const textAlign = options.textAlign || 'center';
  const textBaseline = options.textBaseline || 'top';
  const color = options.color || '#FFFFFF';
  const minFontSize = options.minFontSize || 12;

  let fontSize = options.baseFontSize;
  ctx.save();
  ctx.textAlign = textAlign;
  ctx.textBaseline = textBaseline;
  ctx.font = `${fontSize}px "Press Start 2P", monospace`;
  let metrics = ctx.measureText(text);

  // Auto-fit font size if title exceeds maxWidth, without ellipsis truncation
  while (metrics.width > options.maxWidth && fontSize > minFontSize) {
    fontSize -= 1;
    ctx.font = `${fontSize}px "Press Start 2P", monospace`;
    metrics = ctx.measureText(text);
  }

  const actualWidth = metrics.width;
  const actualHeight = fontSize;

  let left = options.x;
  if (textAlign === 'center') {
    left = options.x - actualWidth / 2;
  } else if (textAlign === 'right') {
    left = options.x - actualWidth;
  }
  const right = left + actualWidth;

  let top = options.y;
  if (textBaseline === 'middle') {
    top = options.y - actualHeight / 2;
  } else if (textBaseline === 'bottom' || textBaseline === 'alphabetic') {
    top = options.y - actualHeight;
  }
  const bottom = top + actualHeight;

  ctx.fillStyle = color;
  ctx.fillText(text, options.x, options.y);
  ctx.restore();

  const boundingBox: BrandTitleBoundingBox = {
    x: left,
    y: top,
    width: actualWidth,
    height: actualHeight,
    left,
    top,
    right,
    bottom,
  };

  return {
    text,
    x: options.x,
    y: options.y,
    fontSize,
    actualWidth,
    actualHeight,
    maxWidth: options.maxWidth,
    font: `${fontSize}px "Press Start 2P", monospace`,
    textAlign,
    textBaseline,
    boundingBox,
  };
}

/**
 * Wraps text into lines that do not exceed maxWidth.
 */
function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let currentLine = '';

  for (let i = 0; i < words.length; i++) {
    const testLine = currentLine ? `${currentLine} ${words[i]}` : words[i];
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = words[i];
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) {
    lines.push(currentLine);
  }
  return lines;
}

/**
 * Fits text within maxWidth and maxLines by reducing font size if necessary.
 */
function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
  startFontSize: number,
  minFontSize: number,
  fontFamily: string,
  fontWeight: string = 'bold'
): { lines: string[]; fontSize: number } {
  let fontSize = startFontSize;

  while (fontSize >= minFontSize) {
    ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
    const wrapped = wrapText(ctx, text, maxWidth);
    if (wrapped.length <= maxLines) {
      return { lines: wrapped, fontSize };
    }
    fontSize -= 2;
  }

  // Fallback: at minimum font size, truncate last line with ellipsis
  ctx.font = `${fontWeight} ${minFontSize}px ${fontFamily}`;
  const lines = wrapText(ctx, text, maxWidth);
  if (lines.length > maxLines) {
    const keep = lines.slice(0, maxLines);
    let last = keep[maxLines - 1];
    while (ctx.measureText(`${last}...`).width > maxWidth && last.length > 0) {
      last = last.slice(0, -1);
    }
    keep[maxLines - 1] = `${last}...`;
    return { lines: keep, fontSize: minFontSize };
  }
  return { lines, fontSize: minFontSize };
}

/**
 * Draws the retro pixel dither horizon.
 */
function drawDitherHorizon(ctx: CanvasRenderingContext2D, y: number, width: number, colors: string[]) {
  const step = 8;
  for (let row = 0; row < 6; row++) {
    const color = colors[row % colors.length];
    ctx.fillStyle = color;
    for (let x = 0; x < width; x += step * 2) {
      const offsetX = (row % 2) * step;
      ctx.fillRect(x + offsetX, y + row * step, step, step);
    }
  }
}

/**
 * Draws pixel stars across the background.
 */
function drawStars(ctx: CanvasRenderingContext2D, width: number, height: number, count: number, starColor: string) {
  ctx.fillStyle = starColor;
  // Deterministic pseudo-random star pattern
  for (let i = 0; i < count; i++) {
    const x = Math.floor(Math.sin(i * 997 + 13) * 10000) % width;
    const y = Math.floor(Math.cos(i * 613 + 47) * 10000) % (height * 0.75);
    const positiveX = Math.abs(x);
    const positiveY = Math.abs(y);
    const size = (i % 3 === 0) ? 4 : 2;

    ctx.fillRect(positiveX, positiveY, size, size);
    if (i % 7 === 0) {
      ctx.fillRect(positiveX - 2, positiveY, 6, 2);
      ctx.fillRect(positiveX, positiveY - 2, 2, 6);
    }
  }
}

/**
 * Draws the retro 16-bit double pixel border with corner blocks.
 */
function drawPixelFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  theme: ThemePalette
) {
  const margin = 24;

  // Outer border
  ctx.strokeStyle = theme.outerBorder;
  ctx.lineWidth = 8;
  ctx.strokeRect(margin, margin, width - margin * 2, height - margin * 2);

  // Inner border
  ctx.strokeStyle = theme.innerBorder;
  ctx.lineWidth = 3;
  ctx.strokeRect(margin + 8, margin + 8, width - (margin + 8) * 2, height - (margin + 8) * 2);

  // Corner decorative blocks (16x16)
  ctx.fillStyle = theme.cornerSquare;
  const corners = [
    [margin + 4, margin + 4],
    [width - margin - 20, margin + 4],
    [margin + 4, height - margin - 20],
    [width - margin - 20, height - margin - 20],
  ];
  corners.forEach(([x, y]) => {
    ctx.fillRect(x, y, 16, 16);
  });
}

/**
 * Draws an offline QR code onto the canvas.
 */
function drawQrCode(
  ctx: CanvasRenderingContext2D,
  url: string,
  x: number,
  y: number,
  size: number,
  fgColor: string = '#000000',
  bgColor: string = '#FFFFFF'
) {
  try {
    const qr = QRCode.create(url, { errorCorrectionLevel: 'M' });
    const modCount = qr.modules.size;
    const cellSize = Math.floor(size / modCount);
    const actualSize = cellSize * modCount;
    const startX = x + Math.floor((size - actualSize) / 2);
    const startY = y + Math.floor((size - actualSize) / 2);

    // Padding background with quiet zone
    ctx.fillStyle = bgColor;
    ctx.fillRect(startX - 6, startY - 6, actualSize + 12, actualSize + 12);

    // QR modules
    ctx.fillStyle = fgColor;
    for (let r = 0; r < modCount; r++) {
      for (let c = 0; c < modCount; c++) {
        if (qr.modules.get(r, c)) {
          ctx.fillRect(startX + c * cellSize, startY + r * cellSize, cellSize, cellSize);
        }
      }
    }
  } catch (err) {
    console.warn('[canvasCardGenerator] QR generation failed, drawing placeholder:', err);
    ctx.fillStyle = bgColor;
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = fgColor;
    ctx.font = '10px monospace';
    ctx.fillText('QR CODE', x + 10, y + size / 2);
  }
}

/**
 * Helper to draw a logo with preserved aspect ratio inside a bounding box.
 */
function drawLogoBox(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  fallbackText: string,
  x: number,
  y: number,
  maxW: number,
  maxH: number,
  accentColor: string
) {
  if (img && img.width > 0 && img.height > 0) {
    const aspect = img.width / img.height;
    let drawW = maxW;
    let drawH = maxW / aspect;
    if (drawH > maxH) {
      drawH = maxH;
      drawW = maxH * aspect;
    }
    const drawX = x + (maxW - drawW) / 2;
    const drawY = y + (maxH - drawH) / 2;
    ctx.drawImage(img, drawX, drawY, drawW, drawH);
  } else {
    // Elegant fallback pixel badge
    ctx.fillStyle = '#2A160E';
    ctx.fillRect(x, y, maxW, maxH);
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, maxW, maxH);
    ctx.fillStyle = accentColor;
    ctx.textAlign = 'center';
    ctx.font = '8px "Press Start 2P", monospace';
    ctx.fillText(fallbackText, x + maxW / 2, y + maxH / 2 + 3);
  }
}

/**
 * Renders the result card onto an HTML Canvas 2D context.
 */
export async function renderResultCard(
  canvas: HTMLCanvasElement,
  data: CardData,
  format: CardFormat = 'story',
  themeId: CardTheme = 'golden-hour'
): Promise<CardRenderResult> {
  await ensureFontsLoaded();

  let titleResult!: BrandTitleResult;

  const theme = THEMES[themeId] || THEMES['golden-hour'];

  // Dimension mapping
  let width = 1080;
  let height = 1920;
  if (format === 'square') {
    width = 1080;
    height = 1080;
  } else if (format === 'landscape') {
    width = 1920;
    height = 1080;
  }

  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get Canvas 2D context');

  ctx.imageSmoothingEnabled = true;

  // Pre-load all 4 official logos
  const [roadshowImg, seradipImg, gemaImg, undipImg] = await Promise.all([
    getDecodedImage('/logos/roadshow.png'),
    getDecodedImage('/logos/seradip.png'),
    getDecodedImage('/logos/gema-saujana.png'),
    getDecodedImage('/logos/undip.png'),
  ]);

  // 1. BACKGROUND GRADIENT
  const bgGradient = ctx.createLinearGradient(0, 0, 0, height);
  for (const [stop, color] of theme.bgStops) {
    bgGradient.addColorStop(stop, color);
  }
  ctx.fillStyle = bgGradient;
  ctx.fillRect(0, 0, width, height);

  // 2. STARS & DITHER HORIZON
  const starCount = format === 'landscape' ? 65 : format === 'story' ? 50 : 35;
  drawStars(ctx, width, height, starCount, theme.starColor);

  // Position dither horizon safely
  let horizonY = height * 0.78;
  if (format === 'square') {
    horizonY = 820; // Safe under card 3 (card 3 ends at ~690px)
  } else if (format === 'landscape') {
    horizonY = height * 0.72;
  }
  drawDitherHorizon(ctx, horizonY, width, theme.horizonColors);

  // 3. PIXEL FRAME
  drawPixelFrame(ctx, width, height, theme);

  // Derive interest title from RIASEC traits
  const interestTitle: InterestTitleResult = getInterestTitle(data.topRiasec);
  const headline = data.nickname && data.nickname.trim().length > 0
    ? `Hasil eksplorasi ${data.nickname.trim()}`
    : 'Hasil eksplorasimu!';

  const programs = (data.topPrograms || []).slice(0, 3);
  const padX = format === 'landscape' ? 64 : format === 'square' ? 48 : 60;
  const contentW = width - padX * 2;

  // =========================================================================
  // FORMAT A: STORY (1080 x 1920) — 9:16
  // =========================================================================
  if (format === 'story') {
    let cursorY = 65;

    // 1. Header with 4 Official Logos Row
    const logoBarY = cursorY;
    const logoBarH = 56;

    // Roadshow Primary Logo on center-left
    drawLogoBox(ctx, roadshowImg, 'ROADSHOW', padX, logoBarY, 56, logoBarH, theme.accentText);

    // Supporting logos on right: UNDIP, SERADIP, Gema Saujana
    const rightLogosX = padX + contentW - (44 * 3 + 16 * 2);
    drawLogoBox(ctx, undipImg, 'UNDIP', rightLogosX, logoBarY + 6, 44, 44, theme.accentText);
    drawLogoBox(ctx, seradipImg, 'SERADIP', rightLogosX + 44 + 16, logoBarY + 6, 44, 44, theme.accentText);
    drawLogoBox(ctx, gemaImg, 'GEMA', rightLogosX + (44 + 16) * 2, logoBarY + 6, 44, 44, theme.accentText);

    cursorY += logoBarH + 24;

    // 2. Event Header
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = theme.accentText;
    ctx.font = '13px "Press Start 2P", monospace';
    ctx.fillText('UNIVERSITAS DIPONEGORO • ROADSHOW SERADIP 2027', width / 2, cursorY);
    cursorY += 36;

    // 3. STAGE CLEAR Ribbon (Separated from title with generous margin)
    const ribbonW = 560;
    const ribbonH = 46;
    const ribbonX = (width - ribbonW) / 2;
    const ribbonY = cursorY;
    ctx.fillStyle = theme.ribbonBg;
    ctx.fillRect(ribbonX, ribbonY, ribbonW, ribbonH);
    ctx.strokeStyle = theme.ribbonBorder;
    ctx.lineWidth = 3;
    ctx.strokeRect(ribbonX, ribbonY, ribbonW, ribbonH);

    ctx.fillStyle = theme.ribbonText;
    ctx.font = '16px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★ STAGE CLEAR ★', width / 2, ribbonY + ribbonH / 2);

    // 4. Main Title: SEEK THE UNSEEN (Rendered cleanly below ribbon without collision)
    const titleY = ribbonY + ribbonH + 28;
    titleResult = drawAppBrandTitle(ctx, {
      x: width / 2,
      y: titleY,
      maxWidth: contentW - 40,
      baseFontSize: 34,
      minFontSize: 18,
      textAlign: 'center',
      textBaseline: 'top',
      color: '#FFFFFF',
    });

    // 5. Tagline (Proportionally spaced below main title)
    const taglineY = titleResult.boundingBox.bottom + 20;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = '22px "Geist Sans", sans-serif';
    ctx.fillStyle = theme.accentText;
    ctx.fillText(`“${TAGLINE}”`, width / 2, taglineY);

    cursorY = taglineY + 28 + 24;

    // 6. Candidate & Dominant Interest Title Box
    const titleBoxH = 135;
    ctx.fillStyle = theme.cardBg1;
    ctx.fillRect(padX, cursorY, contentW, titleBoxH);
    ctx.strokeStyle = theme.cardBorder2;
    ctx.lineWidth = 3;
    ctx.strokeRect(padX, cursorY, contentW, titleBoxH);

    ctx.textAlign = 'left';
    ctx.fillStyle = theme.accentText;
    ctx.font = '15px "Press Start 2P", monospace';
    ctx.fillText(headline.toUpperCase(), padX + 24, cursorY + 36);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 26px "Geist Sans", sans-serif';
    ctx.fillText(`Julukan Minat: ${interestTitle.title} (${interestTitle.subtitle})`, padX + 24, cursorY + 76);

    const chipText = `Tipe Minat: ${data.riasecCode || 'R / I / A'} • Bidang: ${data.topDomainLabel || 'Bidang Terunggul'}`;
    ctx.fillStyle = theme.accentText;
    ctx.font = '16px "Geist Sans", sans-serif';
    ctx.fillText(chipText, padX + 24, cursorY + 110);

    cursorY += titleBoxH + 34;

    // 7. Section Header
    ctx.textAlign = 'left';
    ctx.font = '15px "Press Start 2P", monospace';
    ctx.fillStyle = theme.accentText;
    ctx.fillText('▶ 3 PROGRAM STUDI PALING SELARAS', padX, cursorY);
    cursorY += 28;

    // 8. Top 3 Podium Cards
    const cardHeights = [275, 215, 215];

    for (let i = 0; i < programs.length; i++) {
      const prog = programs[i];
      const cardH = cardHeights[i] || 215;
      const isFirst = i === 0;

      ctx.fillStyle = isFirst ? theme.cardBg1 : theme.cardBg2;
      ctx.fillRect(padX, cursorY, contentW, cardH);
      ctx.strokeStyle = isFirst ? theme.cardBorder1 : theme.cardBorder2;
      ctx.lineWidth = isFirst ? 4 : 2;
      ctx.strokeRect(padX, cursorY, contentW, cardH);

      // Left faculty color indicator strip
      const facColor = prog.facultyId ? getFacultyColor(prog.facultyId) : theme.accentText;
      ctx.fillStyle = facColor;
      ctx.fillRect(padX, cursorY, 8, cardH);

      // Medal Box
      const medalW = isFirst ? 80 : 66;
      const medalH = isFirst ? 80 : 66;
      const medalX = padX + 24;
      const medalY = cursorY + 22;

      const medalColor = i === 0 ? theme.goldMedal : i === 1 ? theme.silverMedal : theme.bronzeMedal;
      ctx.fillStyle = medalColor;
      ctx.fillRect(medalX, medalY, medalW, medalH);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.strokeRect(medalX, medalY, medalW, medalH);

      ctx.fillStyle = '#000000';
      ctx.textAlign = 'center';
      ctx.font = isFirst ? '32px "Press Start 2P", monospace' : '24px "Press Start 2P", monospace';
      ctx.fillText(`#${prog.rank}`, medalX + medalW / 2, medalY + (isFirst ? 54 : 44));

      // Program Text Area
      const textX = medalX + medalW + 24;
      const maxTextW = contentW - medalW - 240;

      ctx.textAlign = 'left';
      ctx.fillStyle = '#FFFFFF';

      const { lines: progLines, fontSize } = fitText(
        ctx,
        prog.name,
        maxTextW,
        2,
        isFirst ? 28 : 23,
        18,
        '"Geist Sans", sans-serif',
        'bold'
      );

      let lineY = cursorY + (isFirst ? 40 : 34);
      progLines.forEach((l) => {
        ctx.font = `bold ${fontSize}px "Geist Sans", sans-serif`;
        ctx.fillText(l, textX, lineY);
        lineY += fontSize * 1.25;
      });

      ctx.fillStyle = theme.accentText;
      ctx.font = '17px "Geist Sans", sans-serif';
      ctx.fillText(`${prog.facultyName} • Jenjang ${prog.degreeLevel}`, textX, lineY + 6);

      // Right Tier & Score
      const rightX = padX + contentW - 24;
      ctx.textAlign = 'right';

      ctx.fillStyle = prog.tier === 'S' ? '#10B981' : prog.tier === 'A' ? '#F59E0B' : '#93C5FD';
      ctx.font = '15px "Press Start 2P", monospace';
      ctx.fillText(`TIER ${prog.tier}`, rightX, cursorY + 42);

      ctx.fillStyle = theme.accentText;
      ctx.font = '30px "Press Start 2P", monospace';
      ctx.fillText(formatScoreIndonesian(prog.score), rightX, cursorY + 86);

      // Distinct primary reason for Rank 1
      if (isFirst && prog.primaryReason) {
        ctx.textAlign = 'left';
        ctx.fillStyle = '#E2E8F0';
        ctx.font = '15px "Geist Sans", sans-serif';
        const reasonLines = wrapText(ctx, `Alasan: ${prog.primaryReason}`, contentW - 48);
        let rY = cursorY + 175;
        reasonLines.slice(0, 2).forEach((rl) => {
          ctx.fillText(rl, padX + 24, rY);
          rY += 22;
        });
      }

      // Proportional score bar
      const barX = textX;
      const barY = cursorY + cardH - 24;
      const barW = contentW - medalW - 60;
      const barH = 10;

      ctx.fillStyle = '#0F0704';
      ctx.fillRect(barX, barY, barW, barH);
      ctx.strokeStyle = theme.cardBorder2;
      ctx.lineWidth = 1;
      ctx.strokeRect(barX, barY, barW, barH);

      const fillRatio = Math.max(0, Math.min(1, prog.score / 100));
      const fillW = Math.max(4, Math.floor(barW * fillRatio));
      ctx.fillStyle = medalColor;
      ctx.fillRect(barX + 1, barY + 1, fillW - 2, barH - 2);

      cursorY += cardH + 20;
    }

    // 9. Footer: QR Code, Instagram, Branding (Clean, balanced)
    cursorY = height - 230;
    const qrSize = 136;
    const qrX = padX + 16;
    drawQrCode(ctx, SITE_URL, qrX, cursorY, qrSize, '#000000', '#FFFFFF');

    const infoX = qrX + qrSize + 28;
    ctx.textAlign = 'left';

    ctx.fillStyle = theme.accentText;
    ctx.font = '14px "Press Start 2P", monospace';
    ctx.fillText('SCAN UNTUK CEK REKOMENDASIMU!', infoX, cursorY + 28);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '18px "Geist Sans", sans-serif';
    ctx.fillText(`Website: ${SHORT_URL}`, infoX, cursorY + 62);

    ctx.fillStyle = '#F472B6';
    ctx.font = '18px "Geist Sans", sans-serif';
    ctx.fillText(`Instagram: ${INSTAGRAM.handle}`, infoX, cursorY + 94);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '15px "Geist Sans", sans-serif';
    ctx.fillText(EVENT_NAME, infoX, cursorY + 124);

    // 1-line disclaimer safely spaced above bottom border
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FEF08A';
    ctx.font = '14px "Geist Sans", sans-serif';
    ctx.fillText('Hasil eksplorasi minat akademik — bukan tes psikologi resmi.', width / 2, height - 52);
  }

  // =========================================================================
  // FORMAT B: SQUARE (1080 x 1080) — 1:1
  // =========================================================================
  else if (format === 'square') {
    // Top Header: 4 Official Logos + Event Title
    let cursorY = 40;

    // 4 Logos in compact row
    drawLogoBox(ctx, roadshowImg, 'ROADSHOW', padX, cursorY, 36, 36, theme.accentText);
    drawLogoBox(ctx, undipImg, 'UNDIP', padX + 48, cursorY + 2, 32, 32, theme.accentText);
    drawLogoBox(ctx, seradipImg, 'SERADIP', padX + 88, cursorY + 2, 32, 32, theme.accentText);
    drawLogoBox(ctx, gemaImg, 'GEMA', padX + 128, cursorY + 2, 32, 32, theme.accentText);

    // Event title top right
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = theme.accentText;
    ctx.font = '11px "Press Start 2P", monospace';
    ctx.fillText('ROADSHOW SERADIP 2027', width - padX, cursorY + 18);

    // App Name: SEEK THE UNSEEN (Proportionally spaced below logos, no collision)
    const titleY = cursorY + 46;
    titleResult = drawAppBrandTitle(ctx, {
      x: width / 2,
      y: titleY,
      maxWidth: contentW - 20,
      baseFontSize: 24,
      minFontSize: 16,
      textAlign: 'center',
      textBaseline: 'top',
      color: '#FFFFFF',
    });

    // Tagline & STAGE CLEAR row below title
    const taglineY = titleResult.boundingBox.bottom + 12;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = '14px "Geist Sans", sans-serif';
    ctx.fillStyle = theme.accentText;
    ctx.fillText(`“${TAGLINE}” • ★ STAGE CLEAR ★`, width / 2, taglineY);

    cursorY = taglineY + 20 + 12;

    // Candidate Headline & Interest Title Strip
    ctx.fillStyle = theme.cardBg1;
    ctx.fillRect(padX, cursorY, contentW, 58);
    ctx.strokeStyle = theme.cardBorder2;
    ctx.lineWidth = 2;
    ctx.strokeRect(padX, cursorY, contentW, 58);

    ctx.textAlign = 'left';
    ctx.fillStyle = theme.accentText;
    ctx.font = '11px "Press Start 2P", monospace';
    ctx.fillText(headline.toUpperCase(), padX + 14, cursorY + 22);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 16px "Geist Sans", sans-serif';
    ctx.fillText(
      `Julukan: ${interestTitle.title} (${interestTitle.subtitle}) • Tipe Minat: ${data.riasecCode || 'RIASEC'}`,
      padX + 14,
      cursorY + 44
    );

    cursorY += 70;

    // 3 Cards stacked compactly with strict vertical budgeting:
    // Card 1: 155px, Card 2 & 3: 135px. Total height: 155 + 135 + 135 + 24 = 449px.
    // Content ends at: cursorY (224) + 449 = 673px.
    // Footer starts at: 860px.
    // Safe margin: 860 - 673 = 187px (> 64px requirement).
    const cardHeights = [155, 135, 135];
    const cardGap = 12;

    for (let i = 0; i < programs.length; i++) {
      const prog = programs[i];
      const cardH = cardHeights[i] || 135;
      const isFirst = i === 0;

      ctx.fillStyle = isFirst ? theme.cardBg1 : theme.cardBg2;
      ctx.fillRect(padX, cursorY, contentW, cardH);
      ctx.strokeStyle = isFirst ? theme.cardBorder1 : theme.cardBorder2;
      ctx.lineWidth = isFirst ? 3 : 2;
      ctx.strokeRect(padX, cursorY, contentW, cardH);

      // Faculty color indicator strip
      const facColor = prog.facultyId ? getFacultyColor(prog.facultyId) : theme.accentText;
      ctx.fillStyle = facColor;
      ctx.fillRect(padX, cursorY, 6, cardH);

      // Medal
      const medalW = isFirst ? 54 : 48;
      const medalH = isFirst ? 54 : 48;
      const medalX = padX + 16;
      const medalY = cursorY + 14;
      const medalColor = i === 0 ? theme.goldMedal : i === 1 ? theme.silverMedal : theme.bronzeMedal;

      ctx.fillStyle = medalColor;
      ctx.fillRect(medalX, medalY, medalW, medalH);
      ctx.fillStyle = '#000000';
      ctx.textAlign = 'center';
      ctx.font = isFirst ? '22px "Press Start 2P", monospace' : '18px "Press Start 2P", monospace';
      ctx.fillText(`#${prog.rank}`, medalX + medalW / 2, medalY + (isFirst ? 38 : 34));

      // Program Name
      const textX = medalX + medalW + 18;
      const maxTextW = contentW - medalW - 190;

      ctx.textAlign = 'left';
      ctx.fillStyle = '#FFFFFF';
      const { lines: progLines, fontSize } = fitText(
        ctx,
        prog.name,
        maxTextW,
        2,
        isFirst ? 19 : 17,
        14,
        '"Geist Sans", sans-serif',
        'bold'
      );

      let lineY = cursorY + 24;
      progLines.forEach((l) => {
        ctx.font = `bold ${fontSize}px "Geist Sans", sans-serif`;
        ctx.fillText(l, textX, lineY);
        lineY += fontSize * 1.25;
      });

      ctx.fillStyle = theme.accentText;
      ctx.font = '13px "Geist Sans", sans-serif';
      ctx.fillText(`${prog.facultyName} • Jenjang ${prog.degreeLevel}`, textX, lineY + 4);

      // Score on Right
      const rightX = padX + contentW - 16;
      ctx.textAlign = 'right';

      ctx.fillStyle = prog.tier === 'S' ? '#10B981' : prog.tier === 'A' ? '#F59E0B' : '#93C5FD';
      ctx.font = '12px "Press Start 2P", monospace';
      ctx.fillText(`TIER ${prog.tier}`, rightX, cursorY + 28);

      ctx.fillStyle = theme.accentText;
      ctx.font = isFirst ? '24px "Press Start 2P", monospace' : '20px "Press Start 2P", monospace';
      ctx.fillText(formatScoreIndonesian(prog.score), rightX, cursorY + (isFirst ? 66 : 60));

      // Score bar
      const barX = textX;
      const barY = cursorY + cardH - 16;
      const barW = contentW - medalW - 44;
      const barH = 7;
      ctx.fillStyle = '#0F0704';
      ctx.fillRect(barX, barY, barW, barH);
      const fillRatio = Math.max(0, Math.min(1, prog.score / 100));
      const fillW = Math.max(4, Math.floor(barW * fillRatio));
      ctx.fillStyle = medalColor;
      ctx.fillRect(barX + 1, barY + 1, fillW - 2, barH - 2);

      cursorY += cardH + cardGap;
    }

    // Square Footer: Safe margin > 100px from card 3
    const footerY = 875;
    const qrSize = 92;
    const qrX = padX + 8;
    drawQrCode(ctx, SITE_URL, qrX, footerY, qrSize, '#000000', '#FFFFFF');

    const infoX = qrX + qrSize + 22;
    ctx.textAlign = 'left';
    ctx.fillStyle = theme.accentText;
    ctx.font = '11px "Press Start 2P", monospace';
    ctx.fillText('SEEK THE UNSEEN — STAGE CLEAR', infoX, footerY + 22);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '14px "Geist Sans", sans-serif';
    ctx.fillText(`Website: ${SHORT_URL}`, infoX, footerY + 48);

    ctx.fillStyle = '#F472B6';
    ctx.font = '14px "Geist Sans", sans-serif';
    ctx.fillText(`Instagram: ${INSTAGRAM.handle}`, infoX, footerY + 72);

    // 1-line disclaimer safely spaced from bottom border
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FEF08A';
    ctx.font = '12px "Geist Sans", sans-serif';
    ctx.fillText('Hasil eksplorasi minat akademik — bukan tes psikologi resmi.', width / 2, height - 48);
  }

  // =========================================================================
  // FORMAT C: LANDSCAPE (1920 x 1080) — 16:9
  // =========================================================================
  else if (format === 'landscape') {
    // 2-Column Composition:
    // Left column: Brand, 4 Logos, Profile, QR, Instagram (width: 740px)
    // Right column: Top 3 Podium Cards with Rank 1 prominent (width: 1020px)

    const leftColW = 740;
    const rightColX = padX + leftColW + 48;
    const rightColW = width - rightColX - padX;

    // LEFT COLUMN
    let leftY = 64;

    // 1. Row of 4 Official Logos
    drawLogoBox(ctx, roadshowImg, 'ROADSHOW', padX, leftY, 52, 52, theme.accentText);
    drawLogoBox(ctx, undipImg, 'UNDIP', padX + 68, leftY + 6, 40, 40, theme.accentText);
    drawLogoBox(ctx, seradipImg, 'SERADIP', padX + 120, leftY + 6, 40, 40, theme.accentText);
    drawLogoBox(ctx, gemaImg, 'GEMA', padX + 172, leftY + 6, 40, 40, theme.accentText);

    leftY += 66;

    // 2. Event Tag
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = theme.accentText;
    ctx.font = '12px "Press Start 2P", monospace';
    ctx.fillText('UNIVERSITAS DIPONEGORO • ROADSHOW SERADIP 2027', padX, leftY);
    leftY += 32;

    // 3. STAGE CLEAR Ribbon (Separated from title by ample margin)
    const ribbonTop = leftY;
    const ribbonW = 380;
    const ribbonH = 36;
    ctx.fillStyle = theme.ribbonBg;
    ctx.fillRect(padX, ribbonTop, ribbonW, ribbonH);
    ctx.strokeStyle = theme.ribbonBorder;
    ctx.lineWidth = 2;
    ctx.strokeRect(padX, ribbonTop, ribbonW, ribbonH);

    ctx.fillStyle = theme.ribbonText;
    ctx.font = '14px "Press Start 2P", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('★ STAGE CLEAR ★', padX + 24, ribbonTop + ribbonH / 2);

    // 4. Title: SEEK THE UNSEEN (Cleanly positioned below ribbon within leftColW)
    const titleY = ribbonTop + ribbonH + 20;
    titleResult = drawAppBrandTitle(ctx, {
      x: padX,
      y: titleY,
      maxWidth: leftColW,
      baseFontSize: 32,
      minFontSize: 18,
      textAlign: 'left',
      textBaseline: 'top',
      color: '#FFFFFF',
    });

    // 5. Tagline
    const taglineY = titleResult.boundingBox.bottom + 14;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = '18px "Geist Sans", sans-serif';
    ctx.fillStyle = theme.accentText;
    ctx.fillText(`“${TAGLINE}”`, padX, taglineY);

    leftY = taglineY + 24 + 18;

    // 6. Interest Profile Box (Left Column)
    const profileH = 220;
    ctx.fillStyle = theme.cardBg1;
    ctx.fillRect(padX, leftY, leftColW, profileH);
    ctx.strokeStyle = theme.cardBorder2;
    ctx.lineWidth = 2;
    ctx.strokeRect(padX, leftY, leftColW, profileH);

    ctx.fillStyle = theme.accentText;
    ctx.font = '13px "Press Start 2P", monospace';
    ctx.fillText(headline.toUpperCase(), padX + 20, leftY + 34);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 22px "Geist Sans", sans-serif';
    ctx.fillText(`Julukan: ${interestTitle.title}`, padX + 20, leftY + 70);

    ctx.fillStyle = theme.accentText;
    ctx.font = '16px "Geist Sans", sans-serif';
    ctx.fillText(`Fokus Karakter: ${interestTitle.subtitle}`, padX + 20, leftY + 100);

    // Profile narrative wrapped
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '14px "Geist Sans", sans-serif';
    const narrativeLines = wrapText(ctx, interestTitle.narrative, leftColW - 40);
    let nY = leftY + 132;
    narrativeLines.slice(0, 3).forEach((nl) => {
      ctx.fillText(nl, padX + 20, nY);
      nY += 22;
    });

    leftY += profileH + 34;

    // 7. QR Code & Instagram Card (Bottom Left)
    const qrSize = 130;
    drawQrCode(ctx, SITE_URL, padX + 10, leftY, qrSize, '#000000', '#FFFFFF');

    const infoX = padX + qrSize + 28;
    ctx.fillStyle = theme.accentText;
    ctx.font = '13px "Press Start 2P", monospace';
    ctx.fillText('CEK REKOMENDASIMU!', infoX, leftY + 28);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '17px "Geist Sans", sans-serif';
    ctx.fillText(`Kunjungi: ${SHORT_URL}`, infoX, leftY + 60);

    ctx.fillStyle = '#F472B6';
    ctx.font = '17px "Geist Sans", sans-serif';
    ctx.fillText(`Instagram: ${INSTAGRAM.handle}`, infoX, leftY + 90);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '14px "Geist Sans", sans-serif';
    ctx.fillText('Roadshow Sedulur Serang Diponegoro 2027', infoX, leftY + 118);

    // 1-line disclaimer bottom left safely spaced from bottom border
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FEF08A';
    ctx.font = '13px "Geist Sans", sans-serif';
    ctx.fillText('Hasil eksplorasi minat akademik — bukan tes psikologi resmi.', padX, height - 50);

    // RIGHT COLUMN: TOP 3 PODIUM CARDS
    let rightY = 64;

    ctx.textAlign = 'left';
    ctx.font = '15px "Press Start 2P", monospace';
    ctx.fillStyle = theme.accentText;
    ctx.fillText('▶ 3 PROGRAM STUDI PALING SELARAS', rightColX, rightY + 10);
    rightY += 32;

    const landscapeCardHeights = [280, 230, 230];

    for (let i = 0; i < programs.length; i++) {
      const prog = programs[i];
      const cardH = landscapeCardHeights[i] || 230;
      const isFirst = i === 0;

      ctx.fillStyle = isFirst ? theme.cardBg1 : theme.cardBg2;
      ctx.fillRect(rightColX, rightY, rightColW, cardH);
      ctx.strokeStyle = isFirst ? theme.cardBorder1 : theme.cardBorder2;
      ctx.lineWidth = isFirst ? 3 : 2;
      ctx.strokeRect(rightColX, rightY, rightColW, cardH);

      // Faculty color indicator strip
      const facColor = prog.facultyId ? getFacultyColor(prog.facultyId) : theme.accentText;
      ctx.fillStyle = facColor;
      ctx.fillRect(rightColX, rightY, 8, cardH);

      // Medal
      const medalW = isFirst ? 76 : 64;
      const medalH = isFirst ? 76 : 64;
      const medalX = rightColX + 24;
      const medalY = rightY + 20;
      const medalColor = i === 0 ? theme.goldMedal : i === 1 ? theme.silverMedal : theme.bronzeMedal;

      ctx.fillStyle = medalColor;
      ctx.fillRect(medalX, medalY, medalW, medalH);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.strokeRect(medalX, medalY, medalW, medalH);

      ctx.fillStyle = '#000000';
      ctx.textAlign = 'center';
      ctx.font = isFirst ? '28px "Press Start 2P", monospace' : '22px "Press Start 2P", monospace';
      ctx.fillText(`#${prog.rank}`, medalX + medalW / 2, medalY + (isFirst ? 48 : 42));

      // Program Name
      const textX = medalX + medalW + 24;
      const maxTextW = rightColW - medalW - 240;

      ctx.textAlign = 'left';
      ctx.fillStyle = '#FFFFFF';
      const { lines: progLines, fontSize } = fitText(
        ctx,
        prog.name,
        maxTextW,
        2,
        isFirst ? 26 : 22,
        17,
        '"Geist Sans", sans-serif',
        'bold'
      );

      let lineY = rightY + 36;
      progLines.forEach((l) => {
        ctx.font = `bold ${fontSize}px "Geist Sans", sans-serif`;
        ctx.fillText(l, textX, lineY);
        lineY += fontSize * 1.25;
      });

      ctx.fillStyle = theme.accentText;
      ctx.font = '16px "Geist Sans", sans-serif';
      ctx.fillText(`${prog.facultyName} • Jenjang ${prog.degreeLevel}`, textX, lineY + 6);

      // Score on Right
      const rightCardX = rightColX + rightColW - 24;
      ctx.textAlign = 'right';

      ctx.fillStyle = prog.tier === 'S' ? '#10B981' : prog.tier === 'A' ? '#F59E0B' : '#93C5FD';
      ctx.font = '14px "Press Start 2P", monospace';
      ctx.fillText(`TIER ${prog.tier}`, rightCardX, rightY + 36);

      ctx.fillStyle = theme.accentText;
      ctx.font = '28px "Press Start 2P", monospace';
      ctx.fillText(formatScoreIndonesian(prog.score), rightCardX, rightY + 76);

      // Distinct primary reason
      if (prog.primaryReason) {
        ctx.textAlign = 'left';
        ctx.fillStyle = '#CBD5E1';
        ctx.font = '14px "Geist Sans", sans-serif';
        const reasonLines = wrapText(ctx, `Alasan: ${prog.primaryReason}`, rightColW - medalW - 60);
        let rY = rightY + (isFirst ? 165 : 135);
        reasonLines.slice(0, 2).forEach((rl) => {
          ctx.fillText(rl, textX, rY);
          rY += 20;
        });
      }

      // Score bar
      const barX = textX;
      const barY = rightY + cardH - 20;
      const barW = rightColW - medalW - 60;
      const barH = 8;
      ctx.fillStyle = '#0F0704';
      ctx.fillRect(barX, barY, barW, barH);
      const fillRatio = Math.max(0, Math.min(1, prog.score / 100));
      const fillW = Math.max(4, Math.floor(barW * fillRatio));
      ctx.fillStyle = medalColor;
      ctx.fillRect(barX + 1, barY + 1, fillW - 2, barH - 2);

      rightY += cardH + 18;
    }
  }

  (canvas as unknown as { __titleMetadata?: BrandTitleResult }).__titleMetadata = titleResult;
  return {
    format,
    theme: themeId,
    titleMetadata: titleResult,
  };
}

/**
 * Converts canvas to PNG Blob.
 */
export function getCanvasBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error('Canvas toBlob returned null'));
      }
    }, 'image/png');
  });
}

/**
 * Triggers native Web Share API with File, or falls back to PNG download.
 */
export async function shareOrDownloadCard(
  blob: Blob,
  fileName: string = `hasil-rekomendasi-${APP_NAME_SHORT.toLowerCase().replace(/\s+/g, '-')}.png`,
  title: string = `${APP_NAME} - Rekomendasi Program Studi`
): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const file = new File([blob], fileName, { type: 'image/png' });

  if (
    typeof navigator !== 'undefined' &&
    navigator.canShare &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        files: [file],
        title,
        text: `${title} — ${TAGLINE}. Cek di ${SHORT_URL}`,
      });
      return 'shared';
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'cancelled';
      }
    }
  }

  downloadBlob(blob, fileName);
  return 'downloaded';
}

/**
 * Direct file download trigger via anchor tag.
 */
export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 300);
}
