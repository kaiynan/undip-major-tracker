/**
 * Canvas 2D Shareable Result Card Generator — Round 15 (Prompt N Layout & Typography Engine)
 *
 * Concept: SEEK THE UNSEEN — STAGE CLEAR
 * Retro 16-bit victory screen identity, offline-ready, 100% on-device generation.
 * Integrates 4 official visual identities:
 * 1. Roadshow 2027 (Primary Brand / Event Identity — leftmost, equal visual height)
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
 * - Petal: Blossom rose, deep plum, misty blush
 * - Meadow: Misty pine, forest sage, emerald accents
 */

import {
  APP_NAME,
  TAGLINE,
  THEME,
  EVENT_NAME,
  SITE_URL,
  SHORT_URL,
} from '@/config/brand';
import { INSTAGRAM, CONTACTS, isContactReady } from '@/config/contact';
import { LOGO_ROADSHOW, LOGO_SERADIP, LOGO_UNDIP, LOGO_GEMA_SAUJANA } from '@/config/logos';
import { SPONSORS, Sponsor } from '@/config/sponsors';
import { PALETTE, THEME_PALETTES, ThemeColors } from '@/config/palette';
import { getInterestTitle } from '@/lib/interestTitle';
import { getProgramDetailById } from '@/data/programDetails';
import QRCode from 'qrcode';

export type CardFormat = 'story' | 'square' | 'landscape';
export type CardTheme = 'golden-hour' | 'petal' | 'meadow' | 'malam' | 'fajar';

// =============================================================================
// Layout Geometry & Spacing Constants (Prompt N Section 2)
// =============================================================================
export const CANVAS_MARGIN = 24;
export const INNER_FRAME_INSET = 8;
export const FRAME_INNER_POS = CANVAS_MARGIN + INNER_FRAME_INSET; // 32
export const SAFE_MARGIN = 24;
export const SAFE_POS = FRAME_INNER_POS + SAFE_MARGIN; // 56

export const GAP_BLOCK = 32; // Major block gap (header->banner, banner->RIASEC/cards, RIASEC->cards)
export const GAP_CARD = 24; // Strict gap between cards
export const PAD_CARD = 20; // Internal card padding

// Legacy compatibility aliases
export const CARD_GAP_STORY = GAP_CARD;
export const CARD_GAP_SQUARE = GAP_CARD;
export const CARD_GAP_LANDSCAPE = GAP_CARD;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type SafeRect = Rect;

export function getSafeRect(width: number, height: number): SafeRect {
  return {
    x: SAFE_POS,
    y: SAFE_POS,
    w: width - SAFE_POS * 2,
    h: height - SAFE_POS * 2,
  };
}

export interface CardProgramItem {
  rank: number;
  programId?: string;
  name: string;
  facultyName: string;
  degreeLevel: string;
  score: number;
  tier: string;
  primaryReason?: string;
  facultyId?: string;
  description?: string;
  prospects?: string;
}

export interface CardData {
  nickname?: string;
  topPrograms: CardProgramItem[];
  riasecCode?: string;
  topDomainLabel?: string;
  topLearningLabel?: string;
  topRiasec?: { code: string; label: string; score: number }[];
  allRiasec?: { code: string; label: string; score: number }[];
  topFaculties?: { id: string; name: string; score: number }[];
}

export type ThemePalette = ThemeColors;
export const THEMES: Record<string, ThemePalette> = {
  'golden-hour': THEME_PALETTES['golden-hour'],
  petal: THEME_PALETTES['petal'],
  meadow: THEME_PALETTES['meadow'],
  // Legacy backward-compatibility fallbacks
  malam: THEME_PALETTES['meadow'],
  fajar: THEME_PALETTES['petal'],
};

export interface CardItemLayout {
  rank: number;
  programId?: string;
  facultyName: string;
  rect: Rect;
  badgeRect: Rect;
  textLeftX: number;
  nameRect: Rect;
  nameFontSize: number;
  nameFontFamily: string;
  nameLines: string[];
  facultyRect: Rect;
  facultyFontSize: number;
  scoreRect: Rect;
  scoreText: string;
  tierRect: Rect;
  tierText: string;
  tierFontSize: number;
  descRect?: Rect;
  descFontSize?: number;
  descLines?: string[];
  prospectsRect?: Rect;
  prospectsFontSize?: number;
  prospectsText?: string;
  reasonRect: Rect;
  reasonFontSize: number;
  reasonLines: string[];
}

export interface SponsorLayoutItem {
  id: string;
  name: string;
  rect: Rect;
}

export interface CardLayout {
  format: CardFormat;
  width: number;
  height: number;
  margin: number;
  innerFrameInset: number;
  safe: SafeRect;
  header: {
    box: Rect;
    brandTitle: string;
    subtitle: string;
    tagline: string;
    logoItems: Rect[];
    sponsorItems?: SponsorLayoutItem[];
  };
  participant: {
    box: Rect;
    title: string;
    nickname?: string;
    interestTitle?: string;
  };
  riasecBars?: {
    box: Rect;
    bars: {
      code: string;
      label: string;
      score: number;
      isTop: boolean;
      rect: Rect;
      barRect: Rect;
    }[];
  };
  facultyChips?: {
    box: Rect;
    chips: { name: string; score: string; rect: Rect }[];
  };
  programCards: {
    box: Rect;
    gap: number;
    cards: CardItemLayout[];
    ladderStep?: number;
  };
  footer: {
    box: Rect;
    qrRect: Rect;
    infoRect: Rect;
    ctaText: string;
    urlText: string;
    handleText: string;
    contactLines: string[];
  };
  checkerBand: Rect;
  disclaimer: {
    box: Rect;
    text: string;
    fontSize: number;
    lines: string[];
    clearance: number;
  };
  metrics: {
    deadSpace: number;
    rightColumnDeadSpace?: number;
    columnAlignmentDelta?: number;
    descriptionsShown: number;
    ladderStep?: number;
  };
}

export interface CardAssets {
  logos: {
    roadshow: HTMLImageElement | null;
    seradip: HTMLImageElement | null;
    saujana: HTMLImageElement | null;
    undip: HTMLImageElement | null;
    sponsors?: Record<string, HTMLImageElement | null>;
  };
  qrCanvas: HTMLCanvasElement | null;
}

export interface CardRenderResult {
  canvas: HTMLCanvasElement;
  layout: CardLayout;
  format: CardFormat;
  theme: string;
  sponsorsLoaded?: Record<string, boolean>;
}

export interface LayoutOptions {
  dummyCtx?: CanvasRenderingContext2D | null;
  sponsors?: Sponsor[];
}

// =============================================================================
// Helper Functions: Text Measurement, Wrapping, Drawing & Typography
// =============================================================================

export interface DrawWrappedTextOptions {
  x: number;
  y: number;
  maxWidth: number;
  font: string;
  lineHeight: number;
  maxLines?: number;
  color?: string;
  letterSpacing?: string;
  dryRun?: boolean;
  textAlign?: CanvasTextAlign;
  textBaseline?: CanvasTextBaseline;
}

export interface DrawWrappedTextResult {
  lines: string[];
  width: number; // max measured line width
  height: number;
}

export interface RecordedDrawCall {
  text: string;
  x: number;
  y: number;
  maxWidth: number;
  resultWidth: number;
  lines: string[];
  font: string;
}

let isRecordingCalls = false;
let recordedDrawCalls: RecordedDrawCall[] = [];
let clipEngagedCounter = 0;
let testClipDisabled = false;

export function startRecordingDrawCalls(): void {
  isRecordingCalls = true;
  recordedDrawCalls = [];
}

export function stopRecordingDrawCalls(): void {
  isRecordingCalls = false;
}

export function getRecordedDrawCalls(): RecordedDrawCall[] {
  return [...recordedDrawCalls];
}

export function clearRecordedDrawCalls(): void {
  recordedDrawCalls = [];
}

export function getClipEngagedCount(): number {
  return clipEngagedCounter;
}

export function resetClipEngagedCount(): void {
  clipEngagedCounter = 0;
}

export function setTestClipDisabled(disabled: boolean): void {
  testClipDisabled = disabled;
}

export function getTestClipDisabled(): boolean {
  return testClipDisabled;
}

/**
 * Universal text wrapping, measuring, and drawing function (Prompt O Section 2.1).
 * (a) Sets ctx.font/letterSpacing once
 * (b) Measures with exactly that state
 * (c) Wraps by measured width at safety margin (maxWidth - 4px)
 * (d) Draws with that same state (unless dryRun)
 * (e) Returns {lines, width: maxMeasuredLineWidth, height}
 */
export function drawWrappedText(
  ctx: CanvasRenderingContext2D | null | undefined,
  text: string,
  options: DrawWrappedTextOptions
): DrawWrappedTextResult {
  const {
    x,
    y,
    maxWidth,
    font,
    lineHeight,
    maxLines,
    color,
    letterSpacing,
    dryRun = false,
    textAlign = 'left',
    textBaseline = 'top',
  } = options;

  if (!text || !text.trim()) {
    return { lines: [], width: 0, height: 0 };
  }

  // (a) Set ctx.font and letterSpacing ONCE
  if (ctx) {
    ctx.font = font;
    if (letterSpacing && 'letterSpacing' in ctx) {
      (ctx as unknown as { letterSpacing: string }).letterSpacing = letterSpacing;
    }
  }

  const measure = (str: string): number => {
    if (ctx && typeof ctx.measureText === 'function') {
      return ctx.measureText(str).width;
    }
    let ratio = 0.55;
    if (font.includes('Press Start')) ratio = 1.0;
    else if (font.includes('Silkscreen')) ratio = 0.65;
    else if (font.includes('Mono')) ratio = 0.60;
    const sizeMatch = font.match(/(\d+)px/);
    const size = sizeMatch ? parseInt(sizeMatch[1], 10) : 24;
    return str.length * size * ratio;
  };

  // (b) & (c) Wrap at maxWidth - 4 px to absorb sub-pixel/rounding
  const targetWrapWidth = Math.max(0, maxWidth - 4);
  const words = text.trim().split(/\s+/);
  const allLines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    if (measure(testLine) <= targetWrapWidth) {
      currentLine = testLine;
    } else {
      if (currentLine) {
        allLines.push(currentLine);
      }
      currentLine = word;
    }
  }
  if (currentLine) {
    allLines.push(currentLine);
  }

  const lines = maxLines !== undefined && maxLines > 0 ? allLines.slice(0, maxLines) : allLines;

  // Measure max width of actual lines
  let maxLineWidth = 0;
  for (const line of lines) {
    const w = measure(line);
    if (w > maxLineWidth) maxLineWidth = w;
  }

  // Prompt O Item 3: if returned width > maxWidth, try re-wrapping with a smaller font rather than drawing
  if (maxLineWidth > maxWidth && font.includes('px')) {
    const sizeMatch = font.match(/(\d+)px/);
    if (sizeMatch) {
      const curSize = parseInt(sizeMatch[1], 10);
      if (curSize > 8) {
        const smallerFont = font.replace(`${curSize}px`, `${curSize - 1}px`);
        return drawWrappedText(ctx, text, {
          ...options,
          font: smallerFont,
          lineHeight: Math.max(8, lineHeight - 1),
        });
      }
    }
  }

  // (d) Draw with that same state (unless dryRun)
  if (!dryRun && ctx && typeof ctx.fillText === 'function') {
    ctx.save();
    ctx.font = font;
    if (letterSpacing && 'letterSpacing' in ctx) {
      (ctx as unknown as { letterSpacing: string }).letterSpacing = letterSpacing;
    }
    if (color) {
      ctx.fillStyle = color;
    }
    ctx.textAlign = textAlign;
    ctx.textBaseline = textBaseline;

    lines.forEach((line, i) => {
      ctx.fillText(line, x, y + i * lineHeight);
    });
    ctx.restore();
  }

  if (isRecordingCalls) {
    recordedDrawCalls.push({
      text,
      x,
      y,
      maxWidth,
      resultWidth: maxLineWidth,
      lines,
      font,
    });
  }

  return {
    lines,
    width: maxLineWidth,
    height: lines.length * lineHeight,
  };
}

/**
 * Strips leading "@" and re-adds exactly one.
 * Example: "@@sedulurdiponegoro" -> "@sedulurdiponegoro"
 */
export function formatHandle(handle: string): string {
  if (!handle) return '';
  return `@${handle.replace(/^@+/, '')}`;
}

/**
 * Formats score with Indonesian decimal notation: comma with exactly 2 decimal places.
 * Example: 86.44 -> "86,44%"
 */
export function formatCardScore(score: number): string {
  if (typeof score !== 'number' || isNaN(score)) return '0,00%';
  return `${score.toFixed(2).replace('.', ',')}%`;
}

/**
 * Builds a friendly, non-robotic single-sentence reason prefixed with "Kenapa cocok:".
 */
export function buildFriendlyCardReason(prog: CardProgramItem): string {
  let baseReason = '';
  if (prog.primaryReason && prog.primaryReason.trim().length > 0) {
    const raw = prog.primaryReason.trim();
    const cleaned = raw.replace(/\s*\(\s*\d+([.,]\d+)?\s*(poin|point|%)?\s*\)/gi, '').trim();
    if (cleaned.length > 10 && cleaned.length <= 80 && !cleaned.includes('undefined')) {
      baseReason = cleaned.endsWith('.') ? cleaned : `${cleaned}.`;
    }
  }

  if (!baseReason) {
    if (prog.rank === 1) {
      baseReason = 'Paling selaras dengan minat utama dan gaya belajarmu.';
    } else if (prog.rank === 2) {
      baseReason = 'Karakter minatmu sangat sejalan dengan kurikulum prodi ini.';
    } else {
      baseReason = 'Alternatif pilihan kuat untuk eksplorasi potensimu di Undip.';
    }
  }

  return `Kenapa cocok: ${baseReason}`;
}

/**
 * Shorter variant of the friendly reason for tight layouts.
 */
export function buildFriendlyCardShortReason(prog: CardProgramItem): string {
  if (prog.primaryReason && prog.primaryReason.trim().length > 0) {
    const raw = prog.primaryReason.trim();
    const cleaned = raw.replace(/\s*\(\s*\d+([.,]\d+)?\s*(poin|point|%)?\s*\)/gi, '').trim();
    // Try cutting at clause or qualifier boundary (Prompt N Section 3: fall back to first clause)
    const clauseMatch = cleaned.match(/^([^,;]+?)(?:\s+(?:berbasis|fokus pada|melalui|sebagai|terkait|dan|serta)\b|[,;])/i);
    if (clauseMatch && clauseMatch[1].trim().length >= 10) {
      const short = clauseMatch[1].trim();
      return `Kenapa cocok: ${short.endsWith('.') ? short : `${short}.`}`;
    }
    if (cleaned.length > 10 && !cleaned.includes('undefined')) {
      return `Kenapa cocok: ${cleaned.endsWith('.') ? cleaned : `${cleaned}.`}`;
    }
  }

  if (prog.rank === 1) {
    return 'Kenapa cocok: Selaras dengan minat utamamu.';
  } else if (prog.rank === 2) {
    return 'Kenapa cocok: Sejalan dengan potensi belajarmu.';
  } else {
    return 'Kenapa cocok: Alternatif kuat untuk eksplorasimu.';
  }
}

/**
 * Measures text width using CanvasRenderingContext2D or high-precision character ratio estimates.
 * Delegates strictly to drawWrappedText engine (Prompt O Item 1).
 */
export function measureTextWidth(
  ctx: CanvasRenderingContext2D | null | undefined,
  text: string,
  fontSize: number,
  fontFamily: string = '"Geist Sans", sans-serif',
  fontWeight: string = 'normal'
): number {
  const font = `${fontWeight === 'bold' ? 'bold ' : ''}${fontSize}px ${fontFamily}`;
  const res = drawWrappedText(ctx, text, {
    x: 0,
    y: 0,
    maxWidth: 999999,
    font,
    lineHeight: fontSize,
    dryRun: true,
  });
  return res.width;
}

/**
 * Wraps text into lines strictly respecting maxWidth without word breaks.
 * Delegates strictly to drawWrappedText engine (Prompt O Item 1).
 */
export function wrapText(
  ctx: CanvasRenderingContext2D | null | undefined,
  text: string,
  maxWidth: number,
  fontSize: number,
  fontFamily: string = '"Geist Sans", sans-serif',
  fontWeight: string = 'normal'
): string[] {
  const font = `${fontWeight === 'bold' ? 'bold ' : ''}${fontSize}px ${fontFamily}`;
  const res = drawWrappedText(ctx, text, {
    x: 0,
    y: 0,
    maxWidth,
    font,
    lineHeight: fontSize,
    dryRun: true,
  });
  return res.lines;
}

/**
 * Fits program title into at most 2 lines without EVER ending in "...".
 * Shrinks font 28 -> 22 with "Press Start 2P". If it still does not fit in 2 lines,
 * switches to the narrower "Silkscreen" font face.
 */
export function fitProgramTitle(
  ctx: CanvasRenderingContext2D | null | undefined,
  rawTitle: string,
  maxWidth: number,
  initialSize: number = 26,
  minSize: number = 22
): { fontSize: number; fontFamily: string; lines: string[] } {
  const title = rawTitle.toUpperCase();

  // 1. Try "Press Start 2P" shrinking initialSize down to minSize
  for (let size = initialSize; size >= minSize; size -= 1) {
    const font = `bold ${size}px "Press Start 2P", monospace`;
    const res = drawWrappedText(ctx, title, {
      x: 0,
      y: 0,
      maxWidth,
      font,
      lineHeight: size + 6,
      dryRun: true,
    });
    if (res.lines.length <= 2 && res.width <= maxWidth) {
      return { fontSize: size, fontFamily: '"Press Start 2P", monospace', lines: res.lines };
    }
  }

  // 2. If it still doesn't fit in 2 lines at minSize, switch to "Silkscreen"
  for (let size = initialSize; size >= minSize; size -= 1) {
    const font = `bold ${size}px "Silkscreen", monospace`;
    const res = drawWrappedText(ctx, title, {
      x: 0,
      y: 0,
      maxWidth,
      font,
      lineHeight: size + 6,
      dryRun: true,
    });
    if (res.lines.length <= 2 && res.width <= maxWidth) {
      return { fontSize: size, fontFamily: '"Silkscreen", monospace', lines: res.lines };
    }
  }

  // 3. Fallback for extreme lengths: Silkscreen down to 18px
  for (let size = minSize - 1; size >= 18; size -= 1) {
    const font = `bold ${size}px "Silkscreen", monospace`;
    const res = drawWrappedText(ctx, title, {
      x: 0,
      y: 0,
      maxWidth,
      font,
      lineHeight: size + 6,
      dryRun: true,
    });
    if (res.lines.length <= 2 && res.width <= maxWidth) {
      return { fontSize: size, fontFamily: '"Silkscreen", monospace', lines: res.lines };
    }
  }

  // Final fallback (never truncate with ellipsis)
  const res18 = drawWrappedText(ctx, title, {
    x: 0,
    y: 0,
    maxWidth,
    font: 'bold 18px "Silkscreen", monospace',
    lineHeight: 24,
    dryRun: true,
  });
  return { fontSize: 18, fontFamily: '"Silkscreen", monospace', lines: res18.lines.slice(0, 2) };
}

/**
 * Fits friendly reason into at most 2 lines without EVER ending in "...".
 */
export function fitReason(
  ctx: CanvasRenderingContext2D | null | undefined,
  prog: CardProgramItem,
  maxWidth: number,
  fontSize: number,
  fontFamily: string = '"Geist Sans", sans-serif',
  preferSingleLine: boolean = false
): { lines: string[]; fontSize: number } {
  // Body floor font sizes: >= 26px landscape, >= 24px story/square (Prompt N Section 2 item 5)
  const floorSize = fontSize >= 26 ? 26 : 24;

  const longReason = buildFriendlyCardReason(prog);
  const shortVariant = buildFriendlyCardShortReason(prog);

  const testFit = (text: string, size: number, maxL: number) => {
    const font = `${size}px ${fontFamily}`;
    const res = drawWrappedText(ctx, text, {
      x: 0,
      y: 0,
      maxWidth,
      font,
      lineHeight: size + 4,
      dryRun: true,
    });
    if (res.lines.length <= maxL && res.width <= maxWidth) {
      return res.lines;
    }
    return null;
  };

  if (preferSingleLine) {
    // 1. Check if full reason fits in 1 line
    let lines = testFit(longReason, fontSize, 1);
    if (lines) {
      return { lines, fontSize };
    }
    // 2. Check if short reason fits in 1 line
    lines = testFit(shortVariant, fontSize, 1);
    if (lines) {
      return { lines, fontSize };
    }
    // 3. Try shrinking fontSize down to floorSize for 1 line
    for (let s = fontSize - 1; s >= floorSize; s--) {
      lines = testFit(shortVariant, s, 1);
      if (lines) {
        return { lines, fontSize: s };
      }
    }
  }

  // Multi-line (up to 2 lines per Prompt N Section 3)
  let lines = testFit(longReason, fontSize, 2);
  if (lines && !preferSingleLine) {
    return { lines, fontSize };
  }

  lines = testFit(shortVariant, fontSize, preferSingleLine ? 1 : 2);
  if (lines) {
    return { lines, fontSize };
  }

  const firstClauseMatch = longReason.match(/^(Kenapa cocok:\s*[^,;]+)[,;]/i);
  if (firstClauseMatch) {
    const clauseText = `${firstClauseMatch[1].trim()}.`;
    lines = testFit(clauseText, fontSize, preferSingleLine ? 1 : 2);
    if (lines) {
      return { lines, fontSize };
    }
  }

  for (let s = fontSize - 1; s >= floorSize; s--) {
    lines = testFit(shortVariant, s, preferSingleLine ? 1 : 2);
    if (lines) {
      return { lines, fontSize: s };
    }
  }

  // If preferSingleLine could not fit in 1 line at floorSize, wrap to <= 2 lines at floorSize
  lines = testFit(shortVariant, floorSize, 2);
  if (lines) {
    return { lines, fontSize: floorSize };
  }

  const finalRes = drawWrappedText(ctx, shortVariant, {
    x: 0,
    y: 0,
    maxWidth,
    font: `${floorSize}px ${fontFamily}`,
    lineHeight: floorSize + 4,
    dryRun: true,
  });
  return { lines: finalRes.lines.slice(0, 2), fontSize: floorSize };
}

/**
 * Deterministic description summarizer (Prompt N Section 3 & Prompt O Section 2.1).
 * Slices official ringkasan at sentence and clause boundaries.
 * Guarantees output is a true subsequence/substring of source without AI hallucination or "...".
 */
export interface SummarizeDescriptionOptions {
  maxLines: number;
  maxWidth: number;
  fontSize: number;
  fontFamily?: string;
  ctx?: CanvasRenderingContext2D | null;
  programAbbr?: string;
  firstSentenceOnly?: boolean;
}

export function summarizeDescription(
  text: string,
  options: SummarizeDescriptionOptions
): { summary: string; lines: string[] } {
  const {
    maxLines,
    maxWidth,
    fontSize,
    fontFamily = '"Geist Sans", sans-serif',
    ctx = null,
    programAbbr = '',
    firstSentenceOnly = false,
  } = options;

  if (!text || maxLines <= 0) return { summary: '', lines: [] };

  const testCandidate = (cand: string): string[] | null => {
    const font = `${fontSize}px ${fontFamily}`;
    const res = drawWrappedText(ctx, cand, {
      x: 0,
      y: 0,
      maxWidth,
      font,
      lineHeight: fontSize + 4,
      dryRun: true,
    });
    if (res.lines.length <= maxLines && res.width <= maxWidth) {
      return res.lines;
    }
    return null;
  };

  const normalized = text.replace(/\s+/g, ' ').trim();
  const sentences = normalized.match(/[^.!?]+[.!?]+/g)?.map((s) => s.trim()) || [normalized];
  const s1 = sentences[0];

  // If firstSentenceOnly requested by ladder
  if (firstSentenceOnly) {
    const lines1 = testCandidate(s1);
    if (lines1) {
      return { summary: s1, lines: lines1 };
    }
  } else {
    // Check if s1 fits
    const lines1 = testCandidate(s1);
    if (lines1) {
      if (sentences.length > 1) {
        const candidate = `${s1} ${sentences[1]}`;
        const lines2 = testCandidate(candidate);
        if (lines2) {
          return { summary: candidate, lines: lines2 };
        }
      }
      return { summary: s1, lines: lines1 };
    }
  }

  // Try removing non-abbreviation parentheticals
  const s1Clean = s1
    .replace(/\s*\([^)]*\)/g, (match) => {
      if (programAbbr && match.toUpperCase().includes(programAbbr.toUpperCase())) return match;
      return '';
    })
    .replace(/\s+/g, ' ')
    .trim();

  const linesClean = testCandidate(s1Clean);
  if (linesClean) {
    return { summary: s1Clean, lines: linesClean };
  }

  // Cut at clause boundaries: ", ", " dan ", " serta ", " yang ", "; "
  const boundaries = [', ', ' dan ', ' serta ', ' yang ', '; '];
  let bestCandidate = '';
  let bestLines: string[] = [];

  for (let i = s1Clean.length - 1; i >= 10; i--) {
    for (const b of boundaries) {
      if (s1Clean.slice(i).startsWith(b)) {
        const candidate = `${s1Clean.slice(0, i).trim().replace(/[,;\s]+$/, '')}.`;
        const candLines = testCandidate(candidate);
        if (candLines) {
          bestCandidate = candidate;
          bestLines = candLines;
          break;
        }
      }
    }
    if (bestCandidate) break;
  }

  if (bestCandidate) {
    return { summary: bestCandidate, lines: bestLines };
  }

  // Clean word boundary cut ending in period if necessary
  const words = s1Clean.split(/\s+/);
  for (let count = words.length - 1; count >= 1; count--) {
    const candidate = `${words.slice(0, count).join(' ').replace(/[,;\s]+$/, '')}.`;
    const candLines = testCandidate(candidate);
    if (candLines) {
      return { summary: candidate, lines: candLines };
    }
  }

  const fallback = `${words[0]}.`;
  const fallbackLines = testCandidate(fallback) || [fallback];
  return { summary: fallback, lines: fallbackLines };
}

/**
 * Shortens career prospect items to role part (cuts before " di " / " pada " / " —").
 */
export function shortenRole(item: string): string {
  let role = item.trim();

  // 1. Cut before qualifiers: ' di ', ' pada ', ' — ', ' - '
  const cutMatch = role.match(/^(.*?)\s+(?:di|pada|—|-)\s+.*$/i);
  if (cutMatch && cutMatch[1].trim().length >= 4) {
    role = cutMatch[1].trim();
  }

  // 2. Remove parentheticals if present and non-empty
  const parenMatch = role.match(/^(.*?)\s*\([^)]*\)\s*(.*)$/);
  if (parenMatch) {
    const candidate = `${parenMatch[1]} ${parenMatch[2]}`.replace(/\s+/g, ' ').trim();
    if (candidate.length >= 4) {
      role = candidate;
    }
  }

  return role;
}

/**
 * Formats at most 2 shortened career prospect items into <= 1 line.
 * If 2 items exceed maxWidth, tries 1 item. If even 1 item exceeds, omits the line.
 */
export function formatProspectsLine(
  ctx: CanvasRenderingContext2D | null | undefined,
  prospectsArray: string[],
  maxWidth: number,
  fontSize: number,
  fontFamily: string = '"Geist Sans", sans-serif'
): string | undefined {
  if (!prospectsArray || prospectsArray.length === 0) return undefined;

  const shortened = prospectsArray.slice(0, 2).map(shortenRole);
  const font = `italic ${fontSize}px ${fontFamily}`;

  // Try 2 items
  if (shortened.length >= 2) {
    const candidate2 = `Prospek: ${shortened[0]} · ${shortened[1]}`;
    const res2 = drawWrappedText(ctx, candidate2, {
      x: 0,
      y: 0,
      maxWidth,
      font,
      lineHeight: fontSize + 4,
      dryRun: true,
    });
    if (res2.lines.length === 1 && res2.width <= maxWidth) {
      return candidate2;
    }
  }

  // Try 1 item
  if (shortened.length >= 1) {
    const candidate1 = `Prospek: ${shortened[0]}`;
    const res1 = drawWrappedText(ctx, candidate1, {
      x: 0,
      y: 0,
      maxWidth,
      font,
      lineHeight: fontSize + 4,
      dryRun: true,
    });
    if (res1.lines.length === 1 && res1.width <= maxWidth) {
      return candidate1;
    }
  }

  return undefined;
}

// =============================================================================
// Layout Engine: Pure Geometry & Degradation Ladder
// =============================================================================

function buildSponsorLogoRects(
  sponsors: Sponsor[],
  roadshowRect: Rect,
  gap: number,
  rightLimitX: number
): SponsorLayoutItem[] {
  if (!sponsors || sponsors.length === 0) return [];
  const sponsorH = Math.round(roadshowRect.h * 0.7);
  if (sponsorH < 40) {
    console.warn(`[canvasCardGenerator] Sponsor height ${sponsorH}px < 40px minimum, skipping`);
    return [];
  }
  const items: SponsorLayoutItem[] = [];
  let cursorX = roadshowRect.x + roadshowRect.w + gap;
  const sponsorY = roadshowRect.y + Math.round((roadshowRect.h - sponsorH) / 2);

  for (const sponsor of sponsors) {
    const aspect = sponsor.width > 0 && sponsor.height > 0 ? sponsor.width / sponsor.height : 1;
    const sponsorW = Math.round(sponsorH * aspect);
    if (cursorX + sponsorW > rightLimitX) {
      console.warn(`[canvasCardGenerator] Sponsor "${sponsor.id}" does not fit before rightLogosStartX (${cursorX + sponsorW} > ${rightLimitX}), skipping`);
      continue;
    }
    items.push({
      id: sponsor.id,
      name: sponsor.name,
      rect: { x: cursorX, y: sponsorY, w: sponsorW, h: sponsorH },
    });
    cursorX += sponsorW + gap;
  }
  return items;
}

export function layoutCard(
  format: CardFormat,
  data: CardData,
  options?: LayoutOptions
): CardLayout {
  const dummyCtx = options?.dummyCtx || null;
  const sponsors = options?.sponsors ?? SPONSORS;

  if (format === 'story') {
    return layoutStoryCard(data, dummyCtx, sponsors);
  } else if (format === 'square') {
    return layoutSquareCard(data, dummyCtx, sponsors);
  } else {
    return layoutLandscapeCard(data, dummyCtx, sponsors);
  }
}

/**
 * STORY FORMAT (1080 x 1920, 9:16)
 */
function layoutStoryCard(
  data: CardData,
  ctx: CanvasRenderingContext2D | null,
  sponsors: Sponsor[] = SPONSORS
): CardLayout {
  const width = 1080;
  const height = 1920;
  const safe = getSafeRect(width, height);

  // 1. Disclaimer (Anchored at bottom, clearance >= 24px above inner frame bottom)
  const innerFrameBottom = height - FRAME_INNER_POS; // 1888
  const disclaimerText = 'Hasil eksplorasi minat akademik — bukan tes psikologi resmi.';
  const disclaimerFontSize = 20; // Floor >= 20px
  const disclaimerH = 26;
  const disclaimerClearance = 28; // >= 24px
  const disclaimerY = innerFrameBottom - disclaimerClearance - disclaimerH; // 1888 - 28 - 26 = 1834
  const disclaimerBox: Rect = {
    x: safe.x,
    y: disclaimerY,
    w: safe.w,
    h: disclaimerH,
  };

  // 2. Checker Band: Directly above disclaimer across full safe width
  const checkerH = 16;
  const checkerGap = 12;
  const checkerY = disclaimerY - checkerGap - checkerH; // 1834 - 12 - 16 = 1806
  const checkerBand: Rect = {
    x: safe.x,
    y: checkerY,
    w: safe.w,
    h: checkerH,
  };

  // 3. Footer Zone (QR & Contact Persons)
  const qrSize = 156; // >= 150px
  const footerContactReady = isContactReady();
  const contactLines: string[] = [];
  if (footerContactReady) {
    const cindy = CONTACTS.find((c) => c.name.toLowerCase().includes('cindy'));
    const dian = CONTACTS.find((c) => c.name.toLowerCase().includes('dian'));
    if (cindy) contactLines.push(`Kak ${cindy.name} · ${cindy.display}`);
    if (dian) contactLines.push(`Kak ${dian.name} · ${dian.display}`);
  } else {
    console.warn('[canvasCardGenerator] SERADIP contacts are not ready in config, omitting contact lines');
  }

  const footerH = qrSize + (contactLines.length > 0 ? 56 : 20);
  const footerGap = 16;
  const footerY = checkerY - footerGap - footerH;
  const footerBox: Rect = {
    x: safe.x,
    y: footerY,
    w: safe.w,
    h: footerH,
  };
  const qrRect: Rect = {
    x: safe.x + 20,
    y: footerY + 10,
    w: qrSize,
    h: qrSize,
  };
  const infoRect: Rect = {
    x: qrRect.x + qrSize + 24,
    y: footerY + 10,
    w: safe.w - (qrSize + 64),
    h: footerH - 20,
  };

  // 4. Header Zone — 4 Logos (NO WHITE PLATE, equal visual height 64px)
  const headerY = safe.y;
  const logoH = 64;
  const roadshowW = 76;
  const instLogoW = 72;
  const instLogoGap = 20;

  const rightLogosTotalW = instLogoW * 3 + instLogoGap * 2; // 72*3 + 40 = 256
  const rightLogosStartX = safe.x + safe.w - rightLogosTotalW;

  const logoItems: Rect[] = [
    // 0: Roadshow (Primary, leftmost)
    { x: safe.x, y: headerY, w: roadshowW, h: logoH },
    // 1: SERADIP
    { x: rightLogosStartX, y: headerY, w: instLogoW, h: logoH },
    // 2: Gema Saujana
    { x: rightLogosStartX + instLogoW + instLogoGap, y: headerY, w: instLogoW, h: logoH },
    // 3: UNDIP
    { x: rightLogosStartX + (instLogoW + instLogoGap) * 2, y: headerY, w: instLogoW, h: logoH },
  ];
  const sponsorItems = buildSponsorLogoRects(sponsors, logoItems[0], instLogoGap, rightLogosStartX - instLogoGap);

  // Header Title, Event Name, Tagline
  const titleY = headerY + logoH + 12;
  const headerH = logoH + 12 + 32 + 8 + 18 + 6 + 16 + 4; // logoH + gap + title (32) + gap + sub (18) + gap + tag (16) + pad
  const headerBox: Rect = {
    x: safe.x,
    y: headerY,
    w: safe.w,
    h: headerH,
  };

  // 5. STAGE CLEAR Banner (starts >= GAP_BLOCK below tagline)
  const bannerY = headerY + headerH + GAP_BLOCK;
  const bannerH = 82; // 2 lines: "STAGE CLEAR" (22px) + "Profil: ..." (18px) + padding
  const participantBox: Rect = {
    x: safe.x,
    y: bannerY,
    w: safe.w,
    h: bannerH,
  };

  // 6. RIASEC Pixel Bars ("Sebaran minatmu") (starts >= GAP_BLOCK below banner)
  const riasecY = bannerY + bannerH + GAP_BLOCK;
  const riasecH = 224;
  const riasecBox: Rect = {
    x: safe.x,
    y: riasecY,
    w: safe.w,
    h: riasecH,
  };

  const riasecCodes = ['R', 'I', 'A', 'S', 'E', 'C'];
  const riasecLabels: Record<string, string> = {
    R: 'Realistik',
    I: 'Investigatif',
    A: 'Artistik',
    S: 'Sosial',
    E: 'Enterprising',
    C: 'Konvensional',
  };
  const topCodes = new Set((data.topRiasec || []).slice(0, 3).map((r) => r.code));
  const scoreMap = new Map<string, number>();

  if (data.allRiasec && data.allRiasec.length > 0) {
    data.allRiasec.forEach((r) => scoreMap.set(r.code, r.score));
  } else if (data.topRiasec && data.topRiasec.length > 0) {
    data.topRiasec.forEach((r) => scoreMap.set(r.code, r.score));
  }

  const topScores = (data.topRiasec || []).map((r) => r.score);
  const minTopScore = topScores.length > 0 ? Math.min(...topScores) : 50;

  const barH = 22;
  const barSpacing = 30;
  const barStartY = riasecY + 38;
  const riasecBarsList = riasecCodes.map((code, idx) => {
    let score = scoreMap.get(code);
    const isTop = topCodes.has(code);

    if (score === undefined) {
      score = isTop ? 80 - idx * 5 : Math.max(5, Math.floor(minTopScore * 0.5 - idx * 2));
    }

    const rowY = barStartY + idx * barSpacing;
    const labelW = 200;
    const maxBarW = safe.w - labelW - 140;
    const barW = Math.max(16, (score / 100) * maxBarW);

    return {
      code,
      label: riasecLabels[code] || code,
      score,
      isTop,
      rect: { x: safe.x + 16, y: rowY, w: safe.w - 32, h: barH },
      barRect: { x: safe.x + 16 + labelW, y: rowY + 3, w: barW, h: barH - 6 },
    };
  });

  // 7. Program Cards Stack (starts >= GAP_BLOCK below RIASEC block)
  const cardsStartY = riasecY + riasecH + GAP_BLOCK;
  const availableCardsH = footerY - cardsStartY - 16;
  const cardCount = Math.max(1, Math.min(3, data.topPrograms.length || 1));
  const totalGaps = (cardCount - 1) * GAP_CARD;

  // Run degradation ladder
  const ladderResult = evaluateCardsLadder({
    format: 'story',
    programs: (data.topPrograms || []).slice(0, 3),
    availableH: availableCardsH,
    cardCount,
    totalGaps,
    contentW: safe.w,
    padCard: PAD_CARD,
    ctx,
    cardX: safe.x,
  });

  const cardH = ladderResult.cardH;
  const cardsBox: Rect = {
    x: safe.x,
    y: cardsStartY,
    w: safe.w,
    h: cardCount * cardH + totalGaps,
  };

  const badgeSize = 64; // Fixed square >= 12px padding
  const textLeftX = safe.x + PAD_CARD + badgeSize + 20;

  const cardsList: CardItemLayout[] = ladderResult.cards.map((c, idx) => {
    const cardY = cardsStartY + idx * (cardH + GAP_CARD);
    const rect: Rect = {
      x: safe.x,
      y: cardY,
      w: safe.w,
      h: cardH,
    };
    const badgeRect: Rect = {
      x: safe.x + PAD_CARD,
      y: cardY + PAD_CARD,
      w: badgeSize,
      h: badgeSize,
    };

    return {
      rank: c.item.rank || idx + 1,
      programId: c.item.programId,
      facultyName: c.item.facultyName || 'Universitas Diponegoro',
      rect,
      badgeRect,
      textLeftX,
      nameRect: { x: textLeftX, y: cardY + c.nameRelY, w: c.maxNameW, h: c.nameH },
      nameFontSize: c.nameFontSize,
      nameFontFamily: c.nameFontFamily,
      nameLines: c.nameLines,
      facultyRect: { x: textLeftX, y: cardY + c.facultyRelY, w: c.maxNameW, h: c.facultyH },
      facultyFontSize: c.facultyFontSize,
      scoreRect: { x: safe.x + safe.w - 160, y: cardY + PAD_CARD, w: 140, h: 36 },
      scoreText: formatCardScore(c.item.score),
      tierRect: { x: safe.x + safe.w - 160, y: cardY + PAD_CARD + 40, w: 140, h: 34 },
      tierText: c.item.tier?.toUpperCase().startsWith('TIER') ? c.item.tier.toUpperCase() : `TIER ${c.item.tier || 'A'}`,
      tierFontSize: 20,
      descRect: c.descLines ? { x: textLeftX, y: cardY + c.descRelY, w: c.maxContentW, h: c.descH } : undefined,
      descFontSize: c.descFontSize,
      descLines: c.descLines,
      prospectsRect: c.prospectsText ? { x: textLeftX, y: cardY + c.prospectsRelY, w: c.maxContentW, h: c.prospectsH } : undefined,
      prospectsFontSize: c.prospectsFontSize,
      prospectsText: c.prospectsText,
      reasonRect: { x: textLeftX, y: cardY + c.reasonRelY, w: c.maxContentW, h: c.reasonH },
      reasonFontSize: c.reasonFontSize,
      reasonLines: c.reasonLines,
    };
  });

  const deadSpace = footerY - (cardsStartY + cardsBox.h);

  return {
    format: 'story',
    width,
    height,
    margin: CANVAS_MARGIN,
    innerFrameInset: INNER_FRAME_INSET,
    safe,
    header: {
      box: headerBox,
      brandTitle: THEME,
      subtitle: EVENT_NAME,
      tagline: TAGLINE,
      logoItems,
      sponsorItems,
    },
    participant: {
      box: participantBox,
      title: 'STAGE CLEAR',
      nickname: data.nickname,
      interestTitle: getInterestTitle(data.topRiasec).title,
    },
    riasecBars: {
      box: riasecBox,
      bars: riasecBarsList,
    },
    programCards: {
      box: cardsBox,
      gap: GAP_CARD,
      cards: cardsList,
      ladderStep: ladderResult.step,
    },
    footer: {
      box: footerBox,
      qrRect,
      infoRect,
      ctaText: 'Pindai untuk Mulai Eksplorasi',
      urlText: SHORT_URL,
      handleText: formatHandle(INSTAGRAM.handle),
      contactLines,
    },
    checkerBand,
    disclaimer: {
      box: disclaimerBox,
      text: disclaimerText,
      fontSize: disclaimerFontSize,
      lines: [disclaimerText],
      clearance: disclaimerClearance,
    },
    metrics: {
      deadSpace: Math.max(0, deadSpace),
      descriptionsShown: ladderResult.descriptionsShown,
      ladderStep: ladderResult.step,
    },
  };
}

/**
 * SQUARE FORMAT (1080 x 1080, 1:1)
 */
function layoutSquareCard(
  data: CardData,
  ctx: CanvasRenderingContext2D | null,
  sponsors: Sponsor[] = SPONSORS
): CardLayout {
  const width = 1080;
  const height = 1080;
  const safe = getSafeRect(width, height);

  // 1. Disclaimer (Anchored at bottom, clearance >= 24px above inner frame bottom)
  const innerFrameBottom = height - FRAME_INNER_POS; // 1048
  const disclaimerText = 'Hasil eksplorasi minat akademik — bukan tes psikologi resmi.';
  const disclaimerFontSize = 20; // Floor >= 20px
  const disclaimerH = 22;
  const disclaimerClearance = 24; // >= 24px
  const disclaimerY = innerFrameBottom - disclaimerClearance - disclaimerH; // 1048 - 24 - 22 = 1002
  const disclaimerBox: Rect = {
    x: safe.x,
    y: disclaimerY,
    w: safe.w,
    h: disclaimerH,
  };

  // 2. Checker Band: Directly above disclaimer across full safe width
  const checkerH = 12;
  const checkerGap = 6;
  const checkerY = disclaimerY - checkerGap - checkerH; // 1002 - 6 - 12 = 984
  const checkerBand: Rect = {
    x: safe.x,
    y: checkerY,
    w: safe.w,
    h: checkerH,
  };

  // 3. Footer Row (Compact QR & Contact Info)
  const qrSize = 150; // >= 150px
  const footerContactReady = isContactReady();
  const contactLines: string[] = [];
  if (footerContactReady) {
    const cindy = CONTACTS.find((c) => c.name.toLowerCase().includes('cindy'));
    const dian = CONTACTS.find((c) => c.name.toLowerCase().includes('dian'));
    if (cindy) contactLines.push(`Kak ${cindy.name} · ${cindy.display}`);
    if (dian) contactLines.push(`Kak ${dian.name} · ${dian.display}`);
  } else {
    console.warn('[canvasCardGenerator] SERADIP contacts are not ready in config, omitting contact lines');
  }

  const footerH = qrSize;
  const footerGap = 8;
  const footerY = checkerY - footerGap - footerH; // 984 - 8 - 150 = 826
  const footerBox: Rect = {
    x: safe.x,
    y: footerY,
    w: safe.w,
    h: footerH,
  };
  const qrRect: Rect = {
    x: safe.x + 16,
    y: footerY,
    w: qrSize,
    h: qrSize,
  };
  const infoRect: Rect = {
    x: qrRect.x + qrSize + 20,
    y: footerY,
    w: safe.w - (qrSize + 52),
    h: qrSize,
  };

  // 4. Header Zone — 4 Logos (NO WHITE PLATE, equal visual height 64px)
  const headerY = safe.y;
  const logoH = 64;
  const roadshowW = 76;
  const instLogoW = 72;
  const instLogoGap = 16;

  const rightLogosTotalW = instLogoW * 3 + instLogoGap * 2; // 72*3 + 32 = 248
  const rightLogosStartX = safe.x + safe.w - rightLogosTotalW;

  const logoItems: Rect[] = [
    { x: safe.x, y: headerY, w: roadshowW, h: logoH },
    { x: rightLogosStartX, y: headerY, w: instLogoW, h: logoH },
    { x: rightLogosStartX + instLogoW + instLogoGap, y: headerY, w: instLogoW, h: logoH },
    { x: rightLogosStartX + (instLogoW + instLogoGap) * 2, y: headerY, w: instLogoW, h: logoH },
  ];
  const sponsorItems = buildSponsorLogoRects(sponsors, logoItems[0], instLogoGap, rightLogosStartX - instLogoGap);

  const titleY = headerY + logoH + 8;
  const headerH = logoH + 8 + 24 + 6 + 16 + 4 + 14 + 4; // logoH + gap + title (24) + gap + sub (16) + gap + tag (14) + pad
  const headerBox: Rect = {
    x: safe.x,
    y: headerY,
    w: safe.w,
    h: headerH,
  };

  // 5. STAGE CLEAR Banner (starts >= GAP_BLOCK below tagline)
  const bannerY = headerY + headerH + GAP_BLOCK;
  const bannerH = 58; // 2 lines: "STAGE CLEAR" (18px) + "Profil: ..." (16px) + padding
  const participantBox: Rect = {
    x: safe.x,
    y: bannerY,
    w: safe.w,
    h: bannerH,
  };

  // 6. Top 3 Program Cards (starts >= GAP_BLOCK below STAGE CLEAR banner)
  const cardsStartY = bannerY + bannerH + GAP_BLOCK;
  const availableCardsH = footerY - cardsStartY - 8;
  const cardCount = Math.max(1, Math.min(3, data.topPrograms.length || 1));
  const totalGaps = (cardCount - 1) * GAP_CARD;

  // Run degradation ladder
  const ladderResult = evaluateCardsLadder({
    format: 'square',
    programs: (data.topPrograms || []).slice(0, 3),
    availableH: availableCardsH,
    cardCount,
    totalGaps,
    contentW: safe.w,
    padCard: 14,
    ctx,
    cardX: safe.x,
  });

  const cardH = ladderResult.cardH;
  const cardsBox: Rect = {
    x: safe.x,
    y: cardsStartY,
    w: safe.w,
    h: cardCount * cardH + totalGaps,
  };

  const badgeSize = 56;
  const textLeftX = safe.x + 14 + badgeSize + 16;

  const cardsList: CardItemLayout[] = ladderResult.cards.map((c, idx) => {
    const cardY = cardsStartY + idx * (cardH + GAP_CARD);
    const rect: Rect = {
      x: safe.x,
      y: cardY,
      w: safe.w,
      h: cardH,
    };
    const badgeRect: Rect = {
      x: safe.x + 14,
      y: cardY + 14,
      w: badgeSize,
      h: badgeSize,
    };

    return {
      rank: c.item.rank || idx + 1,
      programId: c.item.programId,
      facultyName: c.item.facultyName || 'Universitas Diponegoro',
      rect,
      badgeRect,
      textLeftX,
      nameRect: { x: textLeftX, y: cardY + c.nameRelY, w: c.maxNameW, h: c.nameH },
      nameFontSize: c.nameFontSize,
      nameFontFamily: c.nameFontFamily,
      nameLines: c.nameLines,
      facultyRect: { x: textLeftX, y: cardY + c.facultyRelY, w: c.maxNameW, h: c.facultyH },
      facultyFontSize: c.facultyFontSize,
      scoreRect: { x: safe.x + safe.w - 150, y: cardY + 14, w: 130, h: 32 },
      scoreText: formatCardScore(c.item.score),
      tierRect: { x: safe.x + safe.w - 150, y: cardY + 50, w: 130, h: 30 },
      tierText: c.item.tier?.toUpperCase().startsWith('TIER') ? c.item.tier.toUpperCase() : `TIER ${c.item.tier || 'A'}`,
      tierFontSize: 20,
      descRect: c.descLines ? { x: textLeftX, y: cardY + c.descRelY, w: c.maxContentW, h: c.descH } : undefined,
      descFontSize: c.descFontSize,
      descLines: c.descLines,
      prospectsRect: c.prospectsText ? { x: textLeftX, y: cardY + c.prospectsRelY, w: c.maxContentW, h: c.prospectsH } : undefined,
      prospectsFontSize: c.prospectsFontSize,
      prospectsText: c.prospectsText,
      reasonRect: { x: textLeftX, y: cardY + c.reasonRelY, w: c.maxContentW, h: c.reasonH },
      reasonFontSize: c.reasonFontSize,
      reasonLines: c.reasonLines,
    };
  });

  const deadSpace = footerY - (cardsStartY + cardsBox.h);

  return {
    format: 'square',
    width,
    height,
    margin: CANVAS_MARGIN,
    innerFrameInset: INNER_FRAME_INSET,
    safe,
    header: {
      box: headerBox,
      brandTitle: THEME,
      subtitle: EVENT_NAME,
      tagline: TAGLINE,
      logoItems,
      sponsorItems,
    },
    participant: {
      box: participantBox,
      title: 'STAGE CLEAR',
      nickname: data.nickname,
      interestTitle: getInterestTitle(data.topRiasec).title,
    },
    programCards: {
      box: cardsBox,
      gap: GAP_CARD,
      cards: cardsList,
      ladderStep: ladderResult.step,
    },
    footer: {
      box: footerBox,
      qrRect,
      infoRect,
      ctaText: 'Pindai untuk Mulai Eksplorasi',
      urlText: SHORT_URL,
      handleText: formatHandle(INSTAGRAM.handle),
      contactLines,
    },
    checkerBand,
    disclaimer: {
      box: disclaimerBox,
      text: disclaimerText,
      fontSize: disclaimerFontSize,
      lines: [disclaimerText],
      clearance: disclaimerClearance,
    },
    metrics: {
      deadSpace: Math.max(0, deadSpace),
      descriptionsShown: ladderResult.descriptionsShown,
      ladderStep: ladderResult.step,
    },
  };
}

/**
 * LANDSCAPE FORMAT (1920 x 1080, 16:9)
 * Two-column layout with left overview and right 3 stacked cards
 */
function layoutLandscapeCard(
  data: CardData,
  ctx: CanvasRenderingContext2D | null,
  sponsors: Sponsor[] = SPONSORS
): CardLayout {
  const width = 1920;
  const height = 1080;
  const safe = getSafeRect(width, height);

  // 1. Disclaimer (Anchored at bottom, clearance >= 24px above inner frame bottom)
  const innerFrameBottom = height - FRAME_INNER_POS; // 1048
  const disclaimerText = 'Hasil eksplorasi minat akademik — bukan tes psikologi resmi.';
  const disclaimerFontSize = 24; // Landscape floor >= 24px
  const disclaimerH = 26;
  const disclaimerClearance = 28; // >= 24px
  const disclaimerY = innerFrameBottom - disclaimerClearance - disclaimerH; // 1048 - 28 - 26 = 994
  const disclaimerBox: Rect = {
    x: safe.x,
    y: disclaimerY,
    w: safe.w,
    h: disclaimerH,
  };

  // 2. Checker Band: Directly above disclaimer across full safe width
  const checkerH = 14;
  const checkerGap = 10;
  const checkerY = disclaimerY - checkerGap - checkerH; // 994 - 10 - 14 = 970
  const checkerBand: Rect = {
    x: safe.x,
    y: checkerY,
    w: safe.w,
    h: checkerH,
  };

  // Target bottom for both left and right columns to align within ±8px
  const columnTargetBottomY = checkerY - 14; // 956

  // Column Dimensions (Prompt N Section 4: 40% / 60% minus gutter 40px)
  const gutter = 40;
  const availableW = safe.w - gutter; // 1808 - 40 = 1768
  const leftColW = Math.round(0.40 * availableW); // 707
  const rightColW = availableW - leftColW; // 1061
  const rightColX = safe.x + leftColW + gutter; // 56 + 707 + 40 = 803

  // LEFT COLUMN ---------------------------------------------------------------
  // 1. Brand Header with 4 Logos (NO WHITE PLATE, equal visual height 72px)
  const startY = safe.y;
  const logoH = 72;
  const roadshowW = 84;
  const instLogoW = 76;
  const instLogoGap = 16;

  const rightLogosTotalW = instLogoW * 3 + instLogoGap * 2; // 76*3 + 32 = 260
  const rightLogosStartX = safe.x + leftColW - rightLogosTotalW;

  const logoItems: Rect[] = [
    // 0: Roadshow (Primary, largest, leftmost)
    { x: safe.x, y: startY, w: roadshowW, h: logoH },
    // 1: SERADIP
    { x: rightLogosStartX, y: startY, w: instLogoW, h: logoH },
    // 2: Gema Saujana
    { x: rightLogosStartX + instLogoW + instLogoGap, y: startY, w: instLogoW, h: logoH },
    // 3: UNDIP
    { x: rightLogosStartX + (instLogoW + instLogoGap) * 2, y: startY, w: instLogoW, h: logoH },
  ];
  const sponsorItems = buildSponsorLogoRects(sponsors, logoItems[0], instLogoGap, rightLogosStartX - instLogoGap);

  const titleY = startY + logoH + 10;
  const headerH = logoH + 10 + 30 + 8 + 18 + 6 + 16 + 4; // logoH + gap + title (30) + gap + sub (18) + gap + tag (16) + pad
  const headerBox: Rect = {
    x: safe.x,
    y: startY,
    w: leftColW,
    h: headerH,
  };

  // 2. STAGE CLEAR Banner (starts >= GAP_BLOCK below tagline)
  const bannerY = startY + headerH + GAP_BLOCK;
  const bannerH = 76; // 2 lines: "STAGE CLEAR" (22px) + "Profil: ..." (18px)
  const participantBox: Rect = {
    x: safe.x,
    y: bannerY,
    w: leftColW,
    h: bannerH,
  };

  // 3. RIASEC Bars ("Sebaran minatmu") (starts >= GAP_BLOCK below banner)
  const riasecY = bannerY + bannerH + GAP_BLOCK;
  const riasecH = 210;
  const riasecBox: Rect = {
    x: safe.x,
    y: riasecY,
    w: leftColW,
    h: riasecH,
  };

  const riasecCodes = ['R', 'I', 'A', 'S', 'E', 'C'];
  const riasecLabels: Record<string, string> = {
    R: 'Realistik',
    I: 'Investigatif',
    A: 'Artistik',
    S: 'Sosial',
    E: 'Enterprising',
    C: 'Konvensional',
  };
  const topCodes = new Set((data.topRiasec || []).slice(0, 3).map((r) => r.code));
  const scoreMap = new Map<string, number>();

  if (data.allRiasec && data.allRiasec.length > 0) {
    data.allRiasec.forEach((r) => scoreMap.set(r.code, r.score));
  } else if (data.topRiasec && data.topRiasec.length > 0) {
    data.topRiasec.forEach((r) => scoreMap.set(r.code, r.score));
  }

  const topScores = (data.topRiasec || []).map((r) => r.score);
  const minTopScore = topScores.length > 0 ? Math.min(...topScores) : 50;

  const barH = 22;
  const barSpacing = 28;
  const barStartY = riasecY + 36;
  const riasecBarsList = riasecCodes.map((code, idx) => {
    let score = scoreMap.get(code);
    const isTop = topCodes.has(code);

    if (score === undefined) {
      score = isTop ? 80 - idx * 5 : Math.max(5, Math.floor(minTopScore * 0.5 - idx * 2));
    }

    const rowY = barStartY + idx * barSpacing;
    const labelW = 180;
    const maxBarW = leftColW - labelW - 130;
    const barW = Math.max(16, (score / 100) * maxBarW);

    return {
      code,
      label: riasecLabels[code] || code,
      score,
      isTop,
      rect: { x: safe.x + 16, y: rowY, w: leftColW - 32, h: barH },
      barRect: { x: safe.x + 16 + labelW, y: rowY + 3, w: barW, h: barH - 6 },
    };
  });

  // 4. Dominant Faculty Chips (text >= 20px, measured chip widths, wrap to 2 rows if needed)
  const facultyChipsY = riasecY + riasecH + 14;
  const rawChips = (data.topFaculties || []).slice(0, 2);
  const chipFont = 20; // Prompt N Section 4: text >= 20px
  let chipsYPos = facultyChipsY + 28;
  let chipsCurX = safe.x + 16;
  const chipsRowHeight = 40;
  const maxChipsRowW = leftColW - 32;

  const measuredChips = rawChips.map((fac) => {
    const scoreStr = formatCardScore(fac.score);
    const nameW = measureTextWidth(ctx, fac.name, chipFont, '"Geist Sans", sans-serif', 'bold');
    const scoreW = measureTextWidth(ctx, scoreStr, chipFont, '"Geist Mono", monospace', 'bold');
    const chipW = Math.min(maxChipsRowW, Math.max(160, Math.round(nameW + scoreW + 36)));

    // Check if wraps to second row
    if (chipsCurX + chipW > safe.x + 16 + maxChipsRowW && chipsCurX > safe.x + 16) {
      chipsCurX = safe.x + 16;
      chipsYPos += chipsRowHeight + 8;
    }

    const chipRect: Rect = {
      x: chipsCurX,
      y: chipsYPos,
      w: chipW,
      h: chipsRowHeight,
    };
    chipsCurX += chipW + 12;

    return {
      name: fac.name,
      score: scoreStr,
      rect: chipRect,
    };
  });

  const facultyChipsH = (chipsYPos + chipsRowHeight) - facultyChipsY;
  const facultyChipsBox: Rect = {
    x: safe.x,
    y: facultyChipsY,
    w: leftColW,
    h: facultyChipsH,
  };

  // 5. Left Column Footer (QR >= 220px, Contact Persons, URL, CTA strictly inside left column)
  const qrSize = 224; // Landscape QR >= 220px
  const footerContactReady = isContactReady();
  const contactLines: string[] = [];
  if (footerContactReady) {
    const cindy = CONTACTS.find((c) => c.name.toLowerCase().includes('cindy'));
    const dian = CONTACTS.find((c) => c.name.toLowerCase().includes('dian'));
    if (cindy) contactLines.push(`Kak ${cindy.name} · ${cindy.display}`);
    if (dian) contactLines.push(`Kak ${dian.name} · ${dian.display}`);
  } else {
    console.warn('[canvasCardGenerator] SERADIP contacts are not ready in config, omitting contact lines');
  }

  const footerY = facultyChipsY + facultyChipsH + 16;
  const footerH = columnTargetBottomY - footerY;
  const footerBox: Rect = {
    x: safe.x,
    y: footerY,
    w: leftColW,
    h: footerH,
  };
  const qrRect: Rect = {
    x: safe.x + 12,
    y: footerY + Math.max(0, Math.floor((footerH - qrSize) / 2)),
    w: qrSize,
    h: qrSize,
  };

  const infoW = leftColW - (qrSize + 44);
  const infoRect: Rect = {
    x: qrRect.x + qrSize + 20,
    y: qrRect.y,
    w: infoW,
    h: qrSize,
  };

  const leftColBottom = footerY + footerH;
  const leftDeadSpace = columnTargetBottomY - leftColBottom;

  // RIGHT COLUMN --------------------------------------------------------------
  // 3 Program Cards stacked vertically, starting at same top as left column (SAFE.y = 56)
  const rightCardsStartY = safe.y;
  const availableRightH = columnTargetBottomY - rightCardsStartY;
  const cardCount = Math.max(1, Math.min(3, data.topPrograms.length || 1));
  const totalGaps = (cardCount - 1) * GAP_CARD;

  // Run degradation ladder for landscape
  const ladderResult = evaluateCardsLadder({
    format: 'landscape',
    programs: (data.topPrograms || []).slice(0, 3),
    availableH: availableRightH,
    cardCount,
    totalGaps,
    contentW: rightColW,
    padCard: PAD_CARD,
    ctx,
    cardX: rightColX,
  });

  const cardH = ladderResult.cardH;
  const cardsBox: Rect = {
    x: rightColX,
    y: rightCardsStartY,
    w: rightColW,
    h: cardCount * cardH + totalGaps,
  };

  const badgeSize = 64; // Fixed square >= 12px padding
  const textLeftX = rightColX + PAD_CARD + badgeSize + 20;

  const cardsList: CardItemLayout[] = ladderResult.cards.map((c, idx) => {
    const cardY = rightCardsStartY + idx * (cardH + GAP_CARD);
    const rect: Rect = {
      x: rightColX,
      y: cardY,
      w: rightColW,
      h: cardH,
    };
    const badgeRect: Rect = {
      x: rightColX + PAD_CARD,
      y: cardY + PAD_CARD,
      w: badgeSize,
      h: badgeSize,
    };

    return {
      rank: c.item.rank || idx + 1,
      programId: c.item.programId,
      facultyName: c.item.facultyName || 'Universitas Diponegoro',
      rect,
      badgeRect,
      textLeftX,
      nameRect: { x: textLeftX, y: cardY + c.nameRelY, w: c.maxNameW, h: c.nameH },
      nameFontSize: c.nameFontSize,
      nameFontFamily: c.nameFontFamily,
      nameLines: c.nameLines,
      facultyRect: { x: textLeftX, y: cardY + c.facultyRelY, w: c.maxNameW, h: c.facultyH },
      facultyFontSize: c.facultyFontSize,
      scoreRect: { x: rightColX + rightColW - 170, y: cardY + PAD_CARD, w: 150, h: 40 },
      scoreText: formatCardScore(c.item.score),
      tierRect: { x: rightColX + rightColW - 170, y: cardY + PAD_CARD + 44, w: 150, h: 34 },
      tierText: c.item.tier?.toUpperCase().startsWith('TIER') ? c.item.tier.toUpperCase() : `TIER ${c.item.tier || 'A'}`,
      tierFontSize: 20,
      descRect: c.descLines ? { x: textLeftX, y: cardY + c.descRelY, w: c.maxContentW, h: c.descH } : undefined,
      descFontSize: c.descFontSize,
      descLines: c.descLines,
      prospectsRect: c.prospectsText ? { x: textLeftX, y: cardY + c.prospectsRelY, w: c.maxContentW, h: c.prospectsH } : undefined,
      prospectsFontSize: c.prospectsFontSize,
      prospectsText: c.prospectsText,
      reasonRect: { x: textLeftX, y: cardY + c.reasonRelY, w: c.maxContentW, h: c.reasonH },
      reasonFontSize: c.reasonFontSize,
      reasonLines: c.reasonLines,
    };
  });

  const rightColBottom = rightCardsStartY + cardsBox.h;
  const columnAlignmentDelta = Math.abs(leftColBottom - rightColBottom);

  return {
    format: 'landscape',
    width,
    height,
    margin: CANVAS_MARGIN,
    innerFrameInset: INNER_FRAME_INSET,
    safe,
    header: {
      box: headerBox,
      brandTitle: THEME,
      subtitle: EVENT_NAME,
      tagline: TAGLINE,
      logoItems,
      sponsorItems,
    },
    participant: {
      box: participantBox,
      title: 'STAGE CLEAR',
      nickname: data.nickname,
      interestTitle: getInterestTitle(data.topRiasec).title,
    },
    riasecBars: {
      box: riasecBox,
      bars: riasecBarsList,
    },
    facultyChips: {
      box: facultyChipsBox,
      chips: measuredChips,
    },
    programCards: {
      box: cardsBox,
      gap: GAP_CARD,
      cards: cardsList,
      ladderStep: ladderResult.step,
    },
    footer: {
      box: footerBox,
      qrRect,
      infoRect,
      ctaText: 'Pindai untuk Mulai Eksplorasi',
      urlText: SHORT_URL,
      handleText: formatHandle(INSTAGRAM.handle),
      contactLines,
    },
    checkerBand,
    disclaimer: {
      box: disclaimerBox,
      text: disclaimerText,
      fontSize: disclaimerFontSize,
      lines: [disclaimerText],
      clearance: disclaimerClearance,
    },
    metrics: {
      deadSpace: Math.max(0, leftDeadSpace),
      rightColumnDeadSpace: 0,
      columnAlignmentDelta,
      descriptionsShown: ladderResult.descriptionsShown,
      ladderStep: ladderResult.step,
    },
  };
}

// =============================================================================
// Degradation Ladder Engine (Prompt N Section 2.5)
// =============================================================================

interface LadderCardInput {
  format: CardFormat;
  programs: CardProgramItem[];
  availableH: number;
  cardCount: number;
  totalGaps: number;
  contentW: number;
  padCard: number;
  ctx: CanvasRenderingContext2D | null;
  cardX?: number;
}

interface MeasuredCardItem {
  item: CardProgramItem;
  nameRelY: number;
  nameH: number;
  nameFontSize: number;
  nameFontFamily: string;
  nameLines: string[];
  facultyRelY: number;
  facultyH: number;
  facultyFontSize: number;
  maxNameW: number;
  maxContentW: number;
  descRelY: number;
  descH: number;
  descFontSize?: number;
  descLines?: string[];
  prospectsRelY: number;
  prospectsH: number;
  prospectsFontSize?: number;
  prospectsText?: string;
  reasonRelY: number;
  reasonH: number;
  reasonFontSize: number;
  reasonLines: string[];
  measuredContentH: number;
  midBottomRelY: number;
}

interface LadderResult {
  step: number;
  cardH: number;
  cards: MeasuredCardItem[];
  descriptionsShown: number;
}

function evaluateCardsLadder(params: LadderCardInput): LadderResult {
  const { format, programs, availableH, cardCount, totalGaps, contentW, padCard, ctx } = params;

  // Floor font sizes per format
  const isLandscape = format === 'landscape';
  const nameInitialSize = isLandscape ? 28 : format === 'square' ? 24 : 26;
  const nameFloorSize = isLandscape ? 26 : 22;
  const facultyFloor = 24;
  const bodyFloor = isLandscape ? 26 : 24;

  const cardX = params.cardX ?? (format === 'landscape' ? 803 : 56);
  const cardW = contentW;
  const containerRight = cardX + cardW;

  const badgeSize = format === 'square' ? 56 : 64;
  const scoreColW = isLandscape ? 170 : format === 'square' ? 150 : 160;
  const badgeGap = format === 'square' ? 16 : 20;

  // Prompt O Item 2: text.x includes the badge indent
  const textLeftX = cardX + padCard + badgeSize + badgeGap;

  // Prompt O Item 2: maxWidth for any text inside a container = container.right - PAD - text.x
  // Available width must be cardRight - PAD_CARD - textX
  const maxContentW = containerRight - padCard - textLeftX;
  const maxNameW = containerRight - padCard - scoreColW - 16 - textLeftX;

  // Ladder steps:
  // 0: maxDescLines: 4 (landscape: 3), showProspects: true, firstSentenceOnly: false, descAllowed: true, shrinkFonts: false
  // 1: maxDescLines: 3, showProspects: true, firstSentenceOnly: false, descAllowed: true, shrinkFonts: false
  // 2: maxDescLines: 2, showProspects: true, firstSentenceOnly: false, descAllowed: true, shrinkFonts: false
  // 3: maxDescLines: 2, showProspects: false, firstSentenceOnly: false, descAllowed: true, shrinkFonts: false (drop Prospek)
  // 4: maxDescLines: 2, showProspects: false, firstSentenceOnly: true, descAllowed: true, shrinkFonts: false (desc first sentence only)
  // 5: maxDescLines: 0, showProspects: false, firstSentenceOnly: false, descAllowed: false, shrinkFonts: false (drop description)
  // 6: maxDescLines: 0, showProspects: false, firstSentenceOnly: false, descAllowed: false, shrinkFonts: true (shrink fonts down to floors)

  const steps = [0, 1, 2, 3, 4, 5, 6];

  let bestResult: LadderResult | null = null;

  for (const step of steps) {
    let maxDescLines = 4;
    let showProspects = true;
    let firstSentenceOnly = false;
    let descAllowed = true;
    let shrinkFonts = false;

    if (format === 'square') {
      // Square starts naturally more compact
      if (step === 0) {
        maxDescLines = 2;
        showProspects = false;
      } else if (step === 1) {
        maxDescLines = 1;
        showProspects = false;
      } else if (step >= 2) {
        maxDescLines = 1;
        showProspects = false;
        if (step >= 4) descAllowed = false;
      }
    } else {
      if (step === 1) maxDescLines = 3;
      else if (step === 2) maxDescLines = 2;
      else if (step === 3) {
        maxDescLines = 2;
        showProspects = false;
      } else if (step === 4) {
        maxDescLines = 2;
        showProspects = false;
        firstSentenceOnly = true;
      } else if (step === 5) {
        descAllowed = false;
        showProspects = false;
      } else if (step === 6) {
        descAllowed = false;
        showProspects = false;
        shrinkFonts = true;
      }
    }

    const curNameSize = (shrinkFonts || (format === 'square' && step >= 4)) ? nameFloorSize : nameInitialSize;
    const curFacultySize = facultyFloor;
    const curBodySize = shrinkFonts ? bodyFloor : bodyFloor;

    let descriptionsShown = 0;
    const measuredCards: MeasuredCardItem[] = [];

    for (const prog of programs) {
      // 1. Program Name
      const nameFit = fitProgramTitle(ctx, `${prog.degreeLevel} ${prog.name}`, maxNameW, curNameSize, nameFloorSize);
      const nameH = nameFit.lines.length * (nameFit.fontSize + (format === 'square' ? 4 : 6));
      const nameRelY = padCard;

      // 2. Faculty
      const gapNameFaculty = format === 'square' ? 6 : 8;
      const facultyRelY = nameRelY + nameH + gapNameFaculty;
      const facultyH = curFacultySize + (format === 'square' ? 2 : 4);

      const gapFacultyContent = format === 'square' ? 6 : 8;
      let nextRelY = facultyRelY + facultyH + gapFacultyContent;

      // 3. Official Description
      let descLines: string[] | undefined = undefined;
      let descH = 0;
      let descRelY = nextRelY;
      let descFontSize: number | undefined = undefined;

      const detail = prog.programId ? getProgramDetailById(prog.programId) : undefined;
      if (
        descAllowed &&
        detail?.ringkasan &&
        detail.ringkasan.status === 'official' &&
        detail.ringkasan.value
      ) {
        // Extract program abbreviation if present (e.g. "K3")
        const abbrMatch = prog.name.match(/\(([^)]+)\)/);
        const programAbbr = abbrMatch ? abbrMatch[1] : '';

        const descResult = summarizeDescription(detail.ringkasan.value, {
          maxLines: maxDescLines,
          maxWidth: maxContentW,
          fontSize: curBodySize,
          ctx,
          programAbbr,
          firstSentenceOnly,
        });

        if (descResult.lines.length > 0) {
          descriptionsShown++;
          descLines = descResult.lines;
          descFontSize = curBodySize;
          descH = descLines.length * (curBodySize + 4);
          descRelY = nextRelY;
          nextRelY += descH + 8;
        }
      }

      // 4. Official Career Prospects
      let prospectsText: string | undefined = undefined;
      let prospectsH = 0;
      let prospectsRelY = nextRelY;
      let prospectsFontSize: number | undefined = undefined;

      if (
        showProspects &&
        detail?.prospekKarier &&
        detail.prospekKarier.status === 'official' &&
        Array.isArray(detail.prospekKarier.value)
      ) {
        const prosLine = formatProspectsLine(ctx, detail.prospekKarier.value, maxContentW, curBodySize - 2);
        if (prosLine) {
          prospectsText = prosLine;
          prospectsFontSize = curBodySize - 2;
          prospectsH = prospectsFontSize + 4;
          prospectsRelY = nextRelY;
          nextRelY += prospectsH + 8;
        }
      }

      const midBottomRelY = nextRelY;

      // 5. Friendly Reason
      const preferSingleLineReason = format === 'square' || step >= 3;
      const reasonFit = fitReason(ctx, prog, maxContentW, curBodySize, '"Geist Sans", sans-serif', preferSingleLineReason);
      const reasonH = reasonFit.lines.length * (reasonFit.fontSize + 4);
      const reasonFontSize = reasonFit.fontSize;
      const reasonLines = reasonFit.lines;

      const measuredContentH = midBottomRelY + reasonH + padCard;

      measuredCards.push({
        item: prog,
        nameRelY,
        nameH,
        nameFontSize: nameFit.fontSize,
        nameFontFamily: nameFit.fontFamily,
        nameLines: nameFit.lines,
        facultyRelY,
        facultyH,
        facultyFontSize: curFacultySize,
        maxNameW,
        maxContentW,
        descRelY,
        descH,
        descFontSize,
        descLines,
        prospectsRelY,
        prospectsH,
        prospectsFontSize,
        prospectsText,
        reasonRelY: midBottomRelY,
        reasonH,
        reasonFontSize,
        reasonLines,
        measuredContentH,
        midBottomRelY,
      });
    }

    const maxCardContentH = Math.max(...measuredCards.map((c) => c.measuredContentH));
    const totalRequiredH = maxCardContentH * cardCount + totalGaps;

    if (totalRequiredH <= availableH || step === steps[steps.length - 1]) {
      // Found winning step: distribute remaining space equally as card padding
      const remaining = Math.max(0, availableH - totalRequiredH);
      const extraPerCard = Math.floor(remaining / cardCount);
      const finalCardH = maxCardContentH + extraPerCard;

      // Prompt O Item 4: in each card anchor "Kenapa cocok" to the card's bottom padding,
      // keep title/faculty at the top, and let description + prospek occupy the flexible middle;
      // if equal-height cards leave > 40 px slack, distribute it as extra gap above the reason line.
      measuredCards.forEach((c) => {
        const anchoredReasonRelY = finalCardH - padCard - c.reasonH;
        if (anchoredReasonRelY >= c.midBottomRelY) {
          c.reasonRelY = anchoredReasonRelY;
        } else {
          c.reasonRelY = c.midBottomRelY;
        }
      });

      bestResult = {
        step,
        cardH: finalCardH,
        cards: measuredCards,
        descriptionsShown,
      };
      break;
    }
  }

  return bestResult!;
}

// =============================================================================
// Painting Engine: Render Layout into Canvas 2D Context
// =============================================================================

export function paintCard(
  ctx: CanvasRenderingContext2D,
  layout: CardLayout,
  data: CardData,
  themeOrName: CardTheme | ThemeColors,
  assets: CardAssets
): void {
  const theme: ThemeColors =
    typeof themeOrName === 'string'
      ? THEMES[themeOrName] || THEME_PALETTES['golden-hour']
      : themeOrName;

  const { width, height } = layout;

  // 1. Multi-stop Sunset/Horizon Gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  theme.bgStops.forEach(([stop, color]) => bgGrad.addColorStop(stop, color));
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Dither Horizon Band — ONLY in Footer Zone (NEVER behind cards!)
  paintDitherHorizon(ctx, layout, theme);

  // 3. Pixel Double Border & Corner Squares
  paintPixelBorders(ctx, layout, theme);

  // 4. Header & 4 Institutional Logos (Directly on background, NO white plate)
  paintHeader(ctx, layout, theme, assets);

  // 5. Participant & RIASEC Dominant Interest Title
  paintParticipant(ctx, layout, theme);

  // 6. RIASEC Pixel Bars ("Sebaran minatmu")
  if (layout.riasecBars) {
    paintRiasecBars(ctx, layout.riasecBars, theme);
  }

  // 7. Dominant Faculty Chips (Landscape)
  if (layout.facultyChips && layout.facultyChips.chips.length > 0) {
    paintFacultyChips(ctx, layout.facultyChips, theme);
  }

  // 8. Program Cards Stack (with gaps, descriptions, prospects)
  paintProgramCards(ctx, layout, theme);

  // 9. Footer (QR, Links, & Contact Persons)
  paintFooter(ctx, layout, theme, assets);

  // 10. Checker Band (Directly above disclaimer, never behind cards)
  paintCheckerBand(ctx, layout.checkerBand, theme);

  // 11. Disclaimer
  paintDisclaimer(ctx, layout.disclaimer, theme);
}

function paintDitherHorizon(
  ctx: CanvasRenderingContext2D,
  layout: CardLayout,
  theme: ThemeColors
): void {
  const { width, height } = layout;
  const horizonY = layout.footer.box.y;
  const horizonH = height - layout.margin - horizonY;
  const stepH = Math.max(8, Math.floor(horizonH / theme.horizonColors.length));

  theme.horizonColors.forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.25 + i * 0.1;
    const y = horizonY + i * stepH;
    ctx.fillRect(0, y, width, stepH);

    if (i < theme.horizonColors.length - 1) {
      ctx.fillStyle = theme.horizonColors[i + 1];
      for (let x = 0; x < width; x += 16) {
        if ((x + y) % 32 === 0) {
          ctx.fillRect(x, y + stepH - 4, 8, 4);
        }
      }
    }
  });
  ctx.globalAlpha = 1.0;
}

function paintPixelBorders(
  ctx: CanvasRenderingContext2D,
  layout: CardLayout,
  theme: ThemeColors
): void {
  const { width, height, margin, innerFrameInset } = layout;

  // Outer Border
  ctx.lineWidth = 4;
  ctx.strokeStyle = theme.outerBorder;
  ctx.strokeRect(margin, margin, width - margin * 2, height - margin * 2);

  // Inner Border
  const innerMargin = margin + innerFrameInset;
  ctx.lineWidth = 2;
  ctx.strokeStyle = theme.innerBorder;
  ctx.strokeRect(
    innerMargin,
    innerMargin,
    width - innerMargin * 2,
    height - innerMargin * 2
  );

  // Corner Pixel Squares (8x8)
  const cornerSize = 8;
  ctx.fillStyle = theme.cornerSquare;
  const corners = [
    [innerMargin - 4, innerMargin - 4],
    [width - innerMargin - 4, innerMargin - 4],
    [innerMargin - 4, height - innerMargin - 4],
    [width - innerMargin - 4, height - innerMargin - 4],
  ];
  corners.forEach(([cx, cy]) => {
    ctx.fillRect(cx, cy, cornerSize, cornerSize);
  });
}

function paintHeader(
  ctx: CanvasRenderingContext2D,
  layout: CardLayout,
  theme: ThemeColors,
  assets: CardAssets
): void {
  const { header, safe } = layout;
  const { brandTitle, subtitle, tagline, logoItems, sponsorItems } = header;

  ctx.save();

  // Draw 4 Logos directly on card background (NO WHITE PLATE)
  const logoEntries: { img: HTMLImageElement | null; label: string; rect: Rect }[] = [
    { img: assets.logos.roadshow, label: LOGO_ROADSHOW.shortName || 'ROADSHOW', rect: logoItems[0] },
    { img: assets.logos.seradip, label: LOGO_SERADIP.shortName || 'SERADIP', rect: logoItems[1] },
    { img: assets.logos.saujana, label: LOGO_GEMA_SAUJANA.shortName || 'SAUJANA', rect: logoItems[2] },
    { img: assets.logos.undip, label: LOGO_UNDIP.shortName || 'UNDIP', rect: logoItems[3] },
  ];

  logoEntries.forEach(({ img, label, rect }) => {
    if (img && img.complete && img.naturalWidth > 0) {
      const maxW = rect.w;
      const maxH = rect.h;
      const aspect = img.naturalWidth / img.naturalHeight;
      let drawW = maxW;
      let drawH = maxW / aspect;
      if (drawH > maxH) {
        drawH = maxH;
        drawW = maxH * aspect;
      }
      const drawX = rect.x + (maxW - drawW) / 2;
      const drawY = rect.y + (maxH - drawH) / 2;

      ctx.drawImage(img, drawX, drawY, drawW, drawH);
    } else {
      ctx.fillStyle = theme.cardBg1;
      ctx.strokeStyle = theme.innerBorder;
      ctx.lineWidth = 1.5;
      roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 6);
      ctx.fill();
      ctx.stroke();

      drawWrappedText(ctx, label, {
        x: rect.x + rect.w / 2,
        y: rect.y + rect.h / 2 - 5,
        maxWidth: rect.w - 8,
        font: 'bold 10px "Press Start 2P", monospace',
        lineHeight: 12,
        maxLines: 1,
        textAlign: 'center',
        color: theme.accentText,
      });
    }
  });

  // Draw sponsor logos directly on card background (no plate, exact aspect ratio)
  if (sponsorItems && sponsorItems.length > 0 && assets.logos.sponsors) {
    for (const item of sponsorItems) {
      const img = assets.logos.sponsors[item.id];
      if (img && img.complete && img.naturalWidth > 0) {
        const aspect = img.naturalWidth / img.naturalHeight;
        let drawW = item.rect.w;
        let drawH = drawW / aspect;
        if (drawH > item.rect.h) {
          drawH = item.rect.h;
          drawW = drawH * aspect;
        }
        const drawX = item.rect.x + (item.rect.w - drawW) / 2;
        const drawY = item.rect.y + (item.rect.h - drawH) / 2;
        ctx.drawImage(img, drawX, drawY, drawW, drawH);
      }
    }
  }

  // App Theme Title (SEEK THE UNSEEN) below logo row
  const isLandscape = layout.format === 'landscape';
  const isSquare = layout.format === 'square';
  const titleY = logoItems[0].y + logoItems[0].h + (isSquare ? 8 : isLandscape ? 10 : 12);
  const titleSize = isSquare ? 24 : isLandscape ? 30 : 32;
  const maxHeaderW = isLandscape ? Math.round(0.40 * (safe.w - 40)) : safe.w;

  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 4;
  drawWrappedText(ctx, brandTitle.toUpperCase(), {
    x: safe.x,
    y: titleY,
    maxWidth: maxHeaderW,
    font: `bold ${titleSize}px "Press Start 2P", monospace`,
    lineHeight: titleSize + 6,
    maxLines: 1,
    color: theme.ribbonBg,
  });
  ctx.shadowBlur = 0;

  // Subtitle / Event Name
  const subY = titleY + titleSize + (isSquare ? 6 : 8);
  const subSize = isSquare ? 16 : 18;
  drawWrappedText(ctx, subtitle, {
    x: safe.x,
    y: subY,
    maxWidth: maxHeaderW,
    font: `bold ${subSize}px "Geist Sans", sans-serif`,
    lineHeight: subSize + 4,
    maxLines: 1,
    color: theme.accentText,
  });

  // Tagline
  const tagY = subY + subSize + (isSquare ? 4 : 6);
  const tagSize = isSquare ? 14 : 16;
  drawWrappedText(ctx, `"${tagline}"`, {
    x: safe.x,
    y: tagY,
    maxWidth: maxHeaderW,
    font: `italic ${tagSize}px "Geist Sans", sans-serif`,
    lineHeight: tagSize + 4,
    maxLines: 1,
    color: theme.taglineColor,
  });

  ctx.restore();
}

function paintParticipant(
  ctx: CanvasRenderingContext2D,
  layout: CardLayout,
  theme: ThemeColors
): void {
  const { participant } = layout;
  const { box, title, nickname, interestTitle } = participant;

  ctx.save();

  // Ribbon container plate
  ctx.fillStyle = theme.ribbonBg;
  ctx.strokeStyle = theme.ribbonBorder;
  ctx.lineWidth = 2;
  roundRect(ctx, box.x, box.y, box.w, box.h, 10);
  ctx.fill();
  ctx.stroke();

  // STAGE CLEAR text (Line 1)
  const isLandscape = layout.format === 'landscape';
  const isSquare = layout.format === 'square';
  const titleSize = isLandscape ? 22 : isSquare ? 18 : 20;
  const subSize = isLandscape ? 18 : isSquare ? 16 : 18;
  const padY = isSquare ? 10 : 14;

  const line1Y = box.y + padY;
  drawWrappedText(ctx, title, {
    x: box.x + 20,
    y: line1Y,
    maxWidth: box.w - 40,
    font: `bold ${titleSize}px "Press Start 2P", monospace`,
    lineHeight: titleSize + 6,
    maxLines: 1,
    color: theme.ribbonText,
  });

  // Participant nickname or subtitle (Line 2) — strictly below Line 1!
  const subText = nickname
    ? `Pencari Minat: ${nickname}`
    : interestTitle
    ? `Profil: ${interestTitle}`
    : 'Hasil Rekomendasi Resmi Roadshow 2027';

  const line2Y = line1Y + titleSize + (isSquare ? 8 : 10);
  drawWrappedText(ctx, subText, {
    x: box.x + 20,
    y: line2Y,
    maxWidth: box.w - 40,
    font: `bold ${subSize}px "Geist Sans", sans-serif`,
    lineHeight: subSize + 4,
    maxLines: 1,
    color: '#E2E8F0',
  });

  ctx.restore();
}

function paintRiasecBars(
  ctx: CanvasRenderingContext2D,
  riasecBars: NonNullable<CardLayout['riasecBars']>,
  theme: ThemeColors
): void {
  const { box, bars } = riasecBars;

  ctx.save();

  // Section title
  drawWrappedText(ctx, 'SEBARAN MINATMU (RIASEC)', {
    x: box.x + 16,
    y: box.y + 6,
    maxWidth: box.w - 32,
    font: 'bold 14px "Press Start 2P", monospace',
    lineHeight: 18,
    maxLines: 1,
    color: theme.accentText,
  });

  bars.forEach((item) => {
    // Label: e.g. R • Realistik (Font >= 22px)
    drawWrappedText(ctx, `${item.code} • ${item.label}`, {
      x: item.rect.x,
      y: item.rect.y + (item.rect.h - 22) / 2,
      maxWidth: 200,
      font: item.isTop ? 'bold 22px "Geist Sans", sans-serif' : '22px "Geist Sans", sans-serif',
      lineHeight: 22,
      maxLines: 1,
      color: item.isTop ? PALETTE.rank1Gold : '#CBD5E1',
    });

    // Track background
    const trackX = item.barRect.x;
    const trackW = item.rect.w - (trackX - item.rect.x) - 70;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fillRect(trackX, item.barRect.y, trackW, item.barRect.h);

    // Filled bar
    ctx.fillStyle = item.isTop ? PALETTE.rank1Gold : theme.cardBorder2;
    const fillW = Math.min(trackW, (item.score / 100) * trackW);
    ctx.fillRect(trackX, item.barRect.y, fillW, item.barRect.h);

    // Value percentage (Font >= 22px)
    drawWrappedText(ctx, `${Math.round(item.score)}%`, {
      x: item.rect.x + item.rect.w,
      y: item.rect.y + (item.rect.h - 22) / 2,
      maxWidth: 60,
      font: 'bold 22px "Geist Mono", monospace',
      lineHeight: 22,
      maxLines: 1,
      textAlign: 'right',
      color: item.isTop ? '#FEF08A' : '#CBD5E1',
    });
  });

  ctx.restore();
}

function paintFacultyChips(
  ctx: CanvasRenderingContext2D,
  facultyChips: NonNullable<CardLayout['facultyChips']>,
  theme: ThemeColors
): void {
  const { box, chips } = facultyChips;

  ctx.save();

  drawWrappedText(ctx, 'FAKULTAS PALING DOMINAN', {
    x: box.x + 16,
    y: box.y + 4,
    maxWidth: box.w - 32,
    font: 'bold 14px "Press Start 2P", monospace',
    lineHeight: 18,
    maxLines: 1,
    color: theme.accentText,
  });

  chips.forEach((chip) => {
    ctx.fillStyle = 'rgba(245, 158, 11, 0.12)';
    ctx.strokeStyle = PALETTE.rank1Gold;
    ctx.lineWidth = 1.5;
    roundRect(ctx, chip.rect.x, chip.rect.y, chip.rect.w, chip.rect.h, 8);
    ctx.fill();
    ctx.stroke();

    drawWrappedText(ctx, chip.name, {
      x: chip.rect.x + 14,
      y: chip.rect.y + (chip.rect.h - 20) / 2,
      maxWidth: chip.rect.w - 90,
      font: 'bold 20px "Geist Sans", sans-serif',
      lineHeight: 22,
      maxLines: 1,
      color: '#FFFFFF',
    });

    drawWrappedText(ctx, chip.score, {
      x: chip.rect.x + chip.rect.w - 14,
      y: chip.rect.y + (chip.rect.h - 20) / 2,
      maxWidth: 80,
      font: 'bold 20px "Geist Mono", monospace',
      lineHeight: 22,
      maxLines: 1,
      textAlign: 'right',
      color: PALETTE.rank1Gold,
    });
  });

  ctx.restore();
}

function paintProgramCards(
  ctx: CanvasRenderingContext2D,
  layout: CardLayout,
  theme: ThemeColors
): void {
  const { programCards } = layout;

  programCards.cards.forEach((card) => {
    const { rect, badgeRect, rank } = card;

    ctx.save();

    // 1. Card Container Plate
    const cardGrad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
    cardGrad.addColorStop(0, theme.cardBg1);
    cardGrad.addColorStop(1, theme.cardBg2);
    ctx.fillStyle = cardGrad;
    ctx.strokeStyle = rank === 1 ? theme.cardBorder1 : theme.cardBorder2;
    ctx.lineWidth = rank === 1 ? 2.5 : 1.5;
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
    ctx.fill();
    ctx.stroke();

    // 2. Rank Badge (Fixed Square with Padding >= 12px, vertically and horizontally centered)
    let badgeColor: string = PALETTE.rank1Gold;
    let badgeText = '#1';
    let textColor = '#1C1917';
    if (rank === 2) {
      badgeColor = PALETTE.rank2Silver;
      badgeText = '#2';
      textColor = '#0F172A';
    } else if (rank === 3) {
      badgeColor = PALETTE.rank3Bronze;
      badgeText = '#3';
      textColor = '#1C1917';
    }

    ctx.fillStyle = badgeColor;
    roundRect(ctx, badgeRect.x, badgeRect.y, badgeRect.w, badgeRect.h, 8);
    ctx.fill();

    ctx.font = 'bold 22px "Press Start 2P", monospace';
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, badgeRect.x + badgeRect.w / 2, badgeRect.y + badgeRect.h / 2);

    // 5. Score with Indonesian Comma 2 decimals (e.g. 86,44%)
    ctx.fillStyle = rank === 1 ? PALETTE.rank1Gold : '#FFFFFF';
    ctx.font = 'bold 32px "Geist Mono", monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText(card.scoreText, card.scoreRect.x + card.scoreRect.w, card.scoreRect.y);

    // 6. Tier Badge ("TIER A" at >= 20px)
    ctx.fillStyle = rank === 1 ? 'rgba(245, 158, 11, 0.2)' : 'rgba(255, 255, 255, 0.1)';
    ctx.strokeStyle = rank === 1 ? PALETTE.rank1Gold : '#94A3B8';
    ctx.lineWidth = 1.5;
    roundRect(ctx, card.tierRect.x, card.tierRect.y, card.tierRect.w, card.tierRect.h, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = rank === 1 ? '#FEF08A' : '#E2E8F0';
    ctx.font = `bold ${card.tierFontSize}px "Press Start 2P", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(card.tierText, card.tierRect.x + card.tierRect.w / 2, card.tierRect.y + card.tierRect.h / 2);

    // Prompt O Item 5: Last-resort guard: wrap every card's text drawing in
    // ctx.save(); ctx.beginPath(); ctx.rect(card inner); ctx.clip(); ... ctx.restore();
    ctx.save();
    const innerCardX = rect.x + 2;
    const innerCardY = rect.y + 2;
    const innerCardW = rect.w - 4;
    const innerCardH = rect.h - 4;

    if (!testClipDisabled) {
      ctx.beginPath();
      ctx.rect(innerCardX, innerCardY, innerCardW, innerCardH);
      ctx.clip();
    }

    // 3. Program Name via drawWrappedText
    const nameLineH = card.nameFontSize + (layout.format === 'square' ? 4 : 6);
    const nameRes = drawWrappedText(ctx, card.nameLines.join(' '), {
      x: card.nameRect.x,
      y: card.nameRect.y,
      maxWidth: card.nameRect.w,
      font: `bold ${card.nameFontSize}px ${card.nameFontFamily}`,
      lineHeight: nameLineH,
      maxLines: 2,
      color: rank === 1 ? '#FEF08A' : '#FFFFFF',
    });
    if (
      card.nameRect.x + nameRes.width > rect.x + rect.w - 2 ||
      card.nameRect.y + nameRes.height > rect.y + rect.h - 2
    ) {
      clipEngagedCounter++;
    }

    // 4. Faculty Name via drawWrappedText
    const facRes = drawWrappedText(ctx, card.facultyName, {
      x: card.facultyRect.x,
      y: card.facultyRect.y,
      maxWidth: card.facultyRect.w,
      font: `bold ${card.facultyFontSize}px "Geist Sans", sans-serif`,
      lineHeight: card.facultyFontSize + 4,
      maxLines: 1,
      color: theme.accentText,
    });
    if (
      card.facultyRect.x + facRes.width > rect.x + rect.w - 2 ||
      card.facultyRect.y + facRes.height > rect.y + rect.h - 2
    ) {
      clipEngagedCounter++;
    }

    // 7. Official Description via drawWrappedText
    if (card.descRect && card.descLines && card.descLines.length > 0) {
      const descRes = drawWrappedText(ctx, card.descLines.join(' '), {
        x: card.descRect.x,
        y: card.descRect.y,
        maxWidth: card.descRect.w,
        font: `${card.descFontSize}px "Geist Sans", sans-serif`,
        lineHeight: card.descFontSize! + 4,
        maxLines: card.descLines.length,
        color: '#CBD5E1',
      });
      if (
        card.descRect.x + descRes.width > rect.x + rect.w - 2 ||
        card.descRect.y + descRes.height > rect.y + rect.h - 2
      ) {
        clipEngagedCounter++;
      }
    }

    // 8. Official Career Prospects via drawWrappedText
    if (card.prospectsRect && card.prospectsText) {
      const prosRes = drawWrappedText(ctx, card.prospectsText, {
        x: card.prospectsRect.x,
        y: card.prospectsRect.y,
        maxWidth: card.prospectsRect.w,
        font: `italic ${card.prospectsFontSize}px "Geist Sans", sans-serif`,
        lineHeight: card.prospectsFontSize! + 4,
        maxLines: 1,
        color: theme.taglineColor,
      });
      if (
        card.prospectsRect.x + prosRes.width > rect.x + rect.w - 2 ||
        card.prospectsRect.y + prosRes.height > rect.y + rect.h - 2
      ) {
        clipEngagedCounter++;
      }
    }

    // 9. Friendly Reason via drawWrappedText
    const reasonRes = drawWrappedText(ctx, card.reasonLines.join(' '), {
      x: card.reasonRect.x,
      y: card.reasonRect.y,
      maxWidth: card.reasonRect.w,
      font: `${card.reasonFontSize}px "Geist Sans", sans-serif`,
      lineHeight: card.reasonFontSize + 4,
      maxLines: card.reasonLines.length,
      color: '#E2E8F0',
    });
    if (
      card.reasonRect.x + reasonRes.width > rect.x + rect.w - 2 ||
      card.reasonRect.y + reasonRes.height > rect.y + rect.h - 2
    ) {
      clipEngagedCounter++;
    }

    ctx.restore(); // restore clip guard

    ctx.restore(); // restore card state
  });
}

function paintFooter(
  ctx: CanvasRenderingContext2D,
  layout: CardLayout,
  theme: ThemeColors,
  assets: CardAssets
): void {
  const { footer } = layout;
  const { qrRect, infoRect, ctaText, urlText, handleText, contactLines } = footer;

  ctx.save();

  // QR Code on Clean Rounded Plate
  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, qrRect.x, qrRect.y, qrRect.w, qrRect.h, 12);
  ctx.fill();

  if (assets.qrCanvas) {
    ctx.drawImage(
      assets.qrCanvas,
      qrRect.x + 8,
      qrRect.y + 8,
      qrRect.w - 16,
      qrRect.h - 16
    );
  }

  const isLandscape = layout.format === 'landscape';
  const ctaFont = isLandscape ? 15 : layout.format === 'square' ? 16 : 20;

  let curY = infoRect.y + 4;

  // CTA Text via drawWrappedText
  const ctaRes = drawWrappedText(ctx, ctaText, {
    x: infoRect.x,
    y: curY,
    maxWidth: infoRect.w,
    font: `bold ${ctaFont}px "Press Start 2P", monospace`,
    lineHeight: ctaFont + 6,
    maxLines: isLandscape ? 2 : 1,
    color: theme.accentText,
  });
  curY += ctaRes.height + 6;

  // URL via drawWrappedText
  const urlRes = drawWrappedText(ctx, urlText, {
    x: infoRect.x,
    y: curY,
    maxWidth: infoRect.w,
    font: 'bold 22px "Geist Mono", monospace',
    lineHeight: 26,
    maxLines: 1,
    color: PALETTE.rank1Gold,
  });
  curY += urlRes.height + 6;

  // Instagram Handle via drawWrappedText
  const igRes = drawWrappedText(ctx, `Instagram: ${handleText}`, {
    x: infoRect.x,
    y: curY,
    maxWidth: infoRect.w,
    font: 'bold 20px "Geist Sans", sans-serif',
    lineHeight: 24,
    maxLines: 1,
    color: '#CBD5E1',
  });
  curY += igRes.height + 6;

  // Contact Persons under Instagram via drawWrappedText
  if (contactLines && contactLines.length > 0) {
    const contactFont = isLandscape ? 22 : 20;
    contactLines.forEach((line) => {
      const cRes = drawWrappedText(ctx, line, {
        x: infoRect.x,
        y: curY,
        maxWidth: infoRect.w,
        font: `bold ${contactFont}px "Geist Sans", sans-serif`,
        lineHeight: contactFont + 4,
        maxLines: 1,
        color: theme.accentText,
      });
      curY += cRes.height + 4;
    });
  }

  ctx.restore();
}

function paintCheckerBand(
  ctx: CanvasRenderingContext2D,
  band: Rect,
  theme: ThemeColors
): void {
  ctx.save();
  const squareSize = 10;
  const rows = Math.floor(band.h / squareSize);
  const cols = Math.floor(band.w / squareSize);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const isEven = (r + c) % 2 === 0;
      ctx.fillStyle = isEven ? PALETTE.rank1Gold : theme.cardBorder2;
      ctx.fillRect(
        band.x + c * squareSize,
        band.y + r * squareSize,
        squareSize,
        squareSize
      );
    }
  }
  ctx.restore();
}

function paintDisclaimer(
  ctx: CanvasRenderingContext2D,
  disclaimer: CardLayout['disclaimer'],
  theme: ThemeColors
): void {
  const { box, text, fontSize } = disclaimer;

  ctx.save();
  drawWrappedText(ctx, text, {
    x: box.x + box.w / 2,
    y: box.y + (box.h - fontSize) / 2,
    maxWidth: box.w,
    font: `italic ${fontSize}px "Geist Sans", sans-serif`,
    lineHeight: fontSize + 4,
    maxLines: 1,
    textAlign: 'center',
    color: theme.taglineColor,
  });
  ctx.restore();
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// =============================================================================
// Orchestrator: renderResultCard & Asset Loaders
// =============================================================================

const imageCache = new Map<string, HTMLImageElement>();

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

export async function ensureFontsLoaded(): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;

  try {
    await document.fonts.ready;
    const sizes = [10, 12, 14, 15, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34];
    const fontSpecs: string[] = [];
    for (const s of sizes) {
      fontSpecs.push(`${s}px "Press Start 2P"`);
      fontSpecs.push(`bold ${s}px "Press Start 2P"`);
      fontSpecs.push(`${s}px "Silkscreen"`);
      fontSpecs.push(`bold ${s}px "Silkscreen"`);
      fontSpecs.push(`${s}px "Geist Sans"`);
      fontSpecs.push(`bold ${s}px "Geist Sans"`);
      fontSpecs.push(`italic ${s}px "Geist Sans"`);
      fontSpecs.push(`bold italic ${s}px "Geist Sans"`);
      fontSpecs.push(`${s}px "Geist Mono"`);
      fontSpecs.push(`bold ${s}px "Geist Mono"`);
    }

    await Promise.allSettled(
      fontSpecs.map((spec) =>
        document.fonts.load(spec).catch((err) => {
          console.warn(`Font load spec ${spec} failed:`, err);
        })
      )
    );
  } catch (err) {
    console.warn('[canvasCardGenerator] Font loading encountered an issue:', err);
  }
}

export async function renderResultCard(
  canvas: HTMLCanvasElement,
  data: CardData,
  format: CardFormat = 'story',
  theme: CardTheme = 'golden-hour',
  options?: { sponsors?: Sponsor[] }
): Promise<CardRenderResult> {
  await ensureFontsLoaded();

  const activeSponsors = options?.sponsors ?? SPONSORS;

  // Load all 4 official logos: Roadshow (primary), SERADIP, Gema Saujana, UNDIP, plus sponsors
  const [roadshowLogo, seradipLogo, saujanaLogo, undipLogo, ...sponsorImages] = await Promise.all([
    getDecodedImage(LOGO_ROADSHOW.src),
    getDecodedImage(LOGO_SERADIP.src),
    getDecodedImage(LOGO_GEMA_SAUJANA.src),
    getDecodedImage(LOGO_UNDIP.src),
    ...activeSponsors.map((s) => getDecodedImage(s.src)),
  ]);

  if (!roadshowLogo) console.warn('[canvasCardGenerator] Roadshow logo could not be loaded');
  if (!seradipLogo) console.warn('[canvasCardGenerator] SERADIP logo could not be loaded');
  if (!saujanaLogo) console.warn('[canvasCardGenerator] Gema Saujana logo could not be loaded');
  if (!undipLogo) console.warn('[canvasCardGenerator] UNDIP logo could not be loaded');

  const sponsorMap: Record<string, HTMLImageElement | null> = {};
  const sponsorsLoaded: Record<string, boolean> = {};
  activeSponsors.forEach((s, idx) => {
    const img = sponsorImages[idx] || null;
    sponsorMap[s.id] = img;
    sponsorsLoaded[s.id] = Boolean(img && img.complete && img.naturalWidth > 0);
    if (!sponsorsLoaded[s.id]) {
      console.warn(`[canvasCardGenerator] Sponsor logo "${s.id}" could not be loaded`);
    }
  });

  // Generate QR Code targeting SITE_URL
  let qrCanvas: HTMLCanvasElement | null = null;
  if (typeof document !== 'undefined') {
    qrCanvas = document.createElement('canvas');
    try {
      await QRCode.toCanvas(qrCanvas, SITE_URL, {
        width: 256,
        margin: 1,
        color: {
          dark: '#000000',
          light: '#FFFFFF',
        },
      });
    } catch (err) {
      console.warn('[canvasCardGenerator] QR generation failed:', err);
    }
  }

  const assets: CardAssets = {
    logos: {
      roadshow: roadshowLogo,
      seradip: seradipLogo,
      saujana: saujanaLogo,
      undip: undipLogo,
      sponsors: sponsorMap,
    },
    qrCanvas,
  };

  const dummyCtx = canvas.getContext('2d');
  const layout = layoutCard(format, data, { dummyCtx, sponsors: activeSponsors });

  canvas.width = layout.width;
  canvas.height = layout.height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is not available');
  }

  paintCard(ctx, layout, data, theme, assets);

  return {
    canvas,
    layout,
    format,
    theme,
    sponsorsLoaded,
  };
}

// =============================================================================
// Export & Share Utilities
// =============================================================================

export function getCanvasBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error('Failed to convert canvas to PNG blob'));
      }
    }, 'image/png');
  });
}

export async function shareOrDownloadCard(
  blob: Blob,
  fileName: string
): Promise<'shared' | 'downloaded'> {
  if (typeof navigator !== 'undefined' && navigator.share && navigator.canShare) {
    const file = new File([blob], fileName, { type: 'image/png' });
    const shareData = {
      files: [file],
      title: `${APP_NAME} — Hasil Rekomendasi`,
      text: `${TAGLINE} • Eksplorasi potensimu bersama ${EVENT_NAME}!`,
      url: SITE_URL,
    };

    if (navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
        return 'shared';
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          console.warn('Navigator share error, falling back to download:', err);
        }
      }
    }
  }

  downloadBlob(blob, fileName);
  return 'downloaded';
}

export function downloadBlob(blob: Blob, fileName: string): void {
  if (typeof window === 'undefined') return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
