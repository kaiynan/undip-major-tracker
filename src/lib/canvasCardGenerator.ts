/**
 * Canvas 2D Shareable Result Card Generator — Round 13 Refinements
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
 * - Petal: Blossom rose, deep plum, misty blush
 * - Meadow: Misty pine, forest sage, emerald accents
 */

import {
  APP_NAME,
  APP_NAME_SHORT,
  TAGLINE,
  THEME,
  EVENT_NAME,
  SITE_URL,
  SHORT_URL,
} from '@/config/brand';
import { INSTAGRAM } from '@/config/contact';
import { LOGO_SERADIP, LOGO_UNDIP, LOGO_GEMA_SAUJANA } from '@/config/logos';
import { PALETTE, THEME_PALETTES, ThemeColors } from '@/config/palette';
import { getInterestTitle } from '@/lib/interestTitle';
import QRCode from 'qrcode';

export type CardFormat = 'story' | 'square' | 'landscape';
export type CardTheme = 'golden-hour' | 'petal' | 'meadow' | 'malam' | 'fajar';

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

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CardItemLayout {
  rank: number;
  facultyName: string;
  rect: Rect;
  badgeRect: Rect;
  textLeftX: number;
  nameRect: Rect;
  nameFontSize: number;
  nameLines: string[];
  facultyRect: Rect;
  facultyFontSize: number;
  scoreRect: Rect;
  scoreText: string;
  tierRect: Rect;
  tierText: string;
  reasonRect: Rect;
  reasonFontSize: number;
  reasonLines: string[];
}

export interface CardLayout {
  format: CardFormat;
  width: number;
  height: number;
  margin: number;
  innerFrameInset: number;
  header: {
    box: Rect;
    brandTitle: string;
    subtitle: string;
    tagline: string;
    logosPlate: Rect;
    logoItems: Rect[];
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
    cards: CardItemLayout[];
  };
  footer: {
    box: Rect;
    qrRect: Rect;
    infoRect: Rect;
    ctaText: string;
    urlText: string;
    handleText: string;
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
  };
}

export interface CardAssets {
  logos: {
    seradip: HTMLImageElement | null;
    undip: HTMLImageElement | null;
    saujana: HTMLImageElement | null;
  };
  qrCanvas: HTMLCanvasElement | null;
}

export interface CardRenderResult {
  canvas: HTMLCanvasElement;
  layout: CardLayout;
  format: CardFormat;
  theme: string;
}

export interface LayoutOptions {
  dummyCtx?: CanvasRenderingContext2D | null;
}

// =============================================================================
// Helper Functions: Text Measurement, Formatting, & Reason Generation
// =============================================================================

/**
 * Formats score with Indonesian decimal notation: comma with exactly 2 decimal places.
 * Example: 86.44 -> "86,44%"
 */
export function formatCardScore(score: number): string {
  if (typeof score !== 'number' || isNaN(score)) return '0,00%';
  return `${score.toFixed(2).replace('.', ',')}%`;
}

/**
 * Builds a friendly, non-robotic single-sentence reason from program properties.
 */
export function buildFriendlyCardReason(prog: CardProgramItem): string {
  if (prog.primaryReason && prog.primaryReason.trim().length > 0) {
    const raw = prog.primaryReason.trim();
    // Clean up any point or bracket references like (XX.X poin)
    const cleaned = raw.replace(/\s*\(\s*\d+([.,]\d+)?\s*(poin|point|%)?\s*\)/gi, '').trim();
    if (cleaned.length > 10 && cleaned.length <= 80 && !cleaned.includes('undefined')) {
      return cleaned.endsWith('.') ? cleaned : `${cleaned}.`;
    }
  }

  // Friendly defaults based on rank and characteristics
  if (prog.rank === 1) {
    return 'Paling selaras dengan minat utama dan gaya belajarmu.';
  } else if (prog.rank === 2) {
    return 'Karakter minatmu sangat sejalan dengan kurikulum prodi ini.';
  } else {
    return 'Alternatif pilihan kuat untuk eksplorasi potensimu di Undip.';
  }
}

/**
 * Estimates text width when no canvas 2D context is available (e.g. in headless unit tests).
 */
function measureTextWidth(
  ctx: CanvasRenderingContext2D | null | undefined,
  text: string,
  fontSize: number,
  isPixel: boolean = false
): number {
  if (ctx && typeof ctx.measureText === 'function') {
    ctx.font = isPixel
      ? `${fontSize}px "Press Start 2P", monospace`
      : `bold ${fontSize}px "Geist Sans", sans-serif`;
    return ctx.measureText(text).width;
  }
  // Robust fallback character measurement ratios
  const charRatio = isPixel ? 1.05 : 0.58;
  return text.length * fontSize * charRatio;
}

/**
 * Fits text into maxWidth and maxLines without EVER truncating mid-word.
 * Shrinks font size down to minFontSize before wrapping with ellipsis at word boundary.
 */
export function fitText(
  ctx: CanvasRenderingContext2D | null | undefined,
  text: string,
  maxWidth: number,
  maxLines: number,
  initialFontSize: number,
  minFontSize: number,
  fontFamily: string = '"Geist Sans", sans-serif',
  fontWeight: string = 'normal'
): { fontSize: number; lines: string[] } {
  const words = text.trim().split(/\s+/);
  if (words.length === 0 || text.trim() === '') {
    return { fontSize: initialFontSize, lines: [] };
  }

  const isPixel = fontFamily.includes('Press Start');

  for (let size = initialFontSize; size >= minFontSize; size -= 1) {
    const lines: string[] = [];
    let currentLine = '';

    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      const testWidth = measureTextWidth(ctx, testLine, size, isPixel);

      if (testWidth <= maxWidth) {
        currentLine = testLine;
      } else {
        if (currentLine) {
          lines.push(currentLine);
          currentLine = word;
        } else {
          // A single word is wider than maxWidth
          currentLine = word;
        }
      }
    }
    if (currentLine) {
      lines.push(currentLine);
    }

    if (lines.length <= maxLines) {
      return { fontSize: size, lines };
    }
  }

  // At minFontSize, wrap to maxLines and truncate at clean word boundary if necessary
  const finalSize = minFontSize;
  const lines: string[] = [];
  let currentLine = '';
  let wordIndex = 0;

  while (wordIndex < words.length && lines.length < maxLines - 1) {
    const word = words[wordIndex];
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    const testWidth = measureTextWidth(ctx, testLine, finalSize, isPixel);

    if (testWidth <= maxWidth) {
      currentLine = testLine;
      wordIndex++;
    } else {
      if (currentLine) {
        lines.push(currentLine);
        currentLine = '';
      } else {
        lines.push(word);
        wordIndex++;
      }
    }
  }

  if (currentLine && lines.length < maxLines - 1) {
    lines.push(currentLine);
    currentLine = '';
  }

  // Fill the final line
  const remainingWords = words.slice(wordIndex);
  let lastLine = '';
  for (let i = 0; i < remainingWords.length; i++) {
    const candidate = lastLine ? `${lastLine} ${remainingWords[i]}` : remainingWords[i];
    const isLast = i === remainingWords.length - 1;
    const testText = isLast ? candidate : `${candidate}…`;
    const testWidth = measureTextWidth(ctx, testText, finalSize, isPixel);

    if (testWidth <= maxWidth) {
      lastLine = candidate;
    } else {
      lastLine = `${lastLine}…`;
      break;
    }
  }

  if (lastLine) {
    lines.push(lastLine);
  }

  return { fontSize: finalSize, lines };
}

// =============================================================================
// Layout Engine: Pure Geometry Calculation
// =============================================================================

export function layoutCard(
  format: CardFormat,
  data: CardData,
  options?: LayoutOptions
): CardLayout {
  const dummyCtx = options?.dummyCtx || null;

  if (format === 'story') {
    return layoutStoryCard(data, dummyCtx);
  } else if (format === 'square') {
    return layoutSquareCard(data, dummyCtx);
  } else {
    return layoutLandscapeCard(data, dummyCtx);
  }
}

/**
 * STORY FORMAT (1080 x 1920, 9:16)
 */
function layoutStoryCard(data: CardData, ctx: CanvasRenderingContext2D | null): CardLayout {
  const width = 1080;
  const height = 1920;
  const margin = 24;
  const innerFrameInset = 8;
  const innerFrameY = margin + innerFrameInset; // 32
  const innerFrameBottom = height - innerFrameY; // 1888
  const padX = margin;
  const contentW = width - margin * 2; // 1032

  // 1. Disclaimer (Anchored at bottom, clearance >= 24px above inner frame bottom)
  const disclaimerText = 'Hasil eksplorasi minat akademik — bukan tes psikologi resmi.';
  const disclaimerFontSize = 20; // Floor >= 20px
  const disclaimerH = 26;
  const disclaimerClearance = 28; // >= 24px
  const disclaimerY = innerFrameBottom - disclaimerClearance - disclaimerH; // 1888 - 28 - 26 = 1834
  const disclaimerBox: Rect = {
    x: padX,
    y: disclaimerY,
    w: contentW,
    h: disclaimerH,
  };

  // 2. Checker Band: Directly above disclaimer across full content width, NEVER behind cards
  const checkerH = 16;
  const checkerGap = 12;
  const checkerY = disclaimerY - checkerGap - checkerH; // 1834 - 12 - 16 = 1806
  const checkerBand: Rect = {
    x: padX,
    y: checkerY,
    w: contentW,
    h: checkerH,
  };

  // 3. Footer Zone (QR & Contact)
  const qrSize = 136;
  const footerH = qrSize + 20;
  const footerGap = 16;
  const footerY = checkerY - footerGap - footerH; // 1806 - 16 - 156 = 1634
  const footerBox: Rect = {
    x: padX,
    y: footerY,
    w: contentW,
    h: footerH,
  };
  const qrRect: Rect = {
    x: padX + 20,
    y: footerY + 10,
    w: qrSize,
    h: qrSize,
  };
  const infoRect: Rect = {
    x: qrRect.x + qrSize + 28,
    y: footerY + 14,
    w: contentW - (qrSize + 68),
    h: qrSize,
  };

  // 4. Header Zone
  const headerY = margin + 18;
  const headerH = 156;
  const logosPlateH = 68;
  const logosPlateW = 340;
  const logosPlate: Rect = {
    x: padX + contentW - logosPlateW - 8,
    y: headerY + 10,
    w: logosPlateW,
    h: logosPlateH,
  };

  const logoItems: Rect[] = [
    { x: logosPlate.x + 16, y: logosPlate.y + 2, w: 90, h: 64 },
    { x: logosPlate.x + 124, y: logosPlate.y + 2, w: 90, h: 64 },
    { x: logosPlate.x + 232, y: logosPlate.y + 2, w: 90, h: 64 },
  ];

  const headerBox: Rect = {
    x: padX,
    y: headerY,
    w: contentW,
    h: headerH,
  };

  // 5. Participant Info Plate
  const participantY = headerY + headerH + 12;
  const participantH = 88;
  const participantBox: Rect = {
    x: padX,
    y: participantY,
    w: contentW,
    h: participantH,
  };

  // 6. RIASEC Pixel Bars ("Sebaran minatmu")
  const riasecY = participantY + participantH + 14;
  const riasecH = 154; // <= 220px
  const riasecBox: Rect = {
    x: padX,
    y: riasecY,
    w: contentW,
    h: riasecH,
  };

  // Build 6 RIASEC bars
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
  (data.allRiasec || data.topRiasec || []).forEach((r) => scoreMap.set(r.code, r.score));

  const barH = 14;
  const barSpacing = 20;
  const barStartY = riasecY + 36;
  const riasecBarsList = riasecCodes.map((code, idx) => {
    const score = scoreMap.get(code) || (topCodes.has(code) ? 80 - idx * 5 : 45 - idx * 2);
    const rowY = barStartY + idx * barSpacing;
    const isTop = topCodes.has(code);
    const labelW = 140;
    const maxBarW = contentW - labelW - 120;
    const barW = Math.max(16, (score / 100) * maxBarW);

    return {
      code,
      label: riasecLabels[code] || code,
      score,
      isTop,
      rect: { x: padX + 16, y: rowY, w: contentW - 32, h: barH },
      barRect: { x: padX + 16 + labelW, y: rowY + 1, w: barW, h: barH - 2 },
    };
  });

  // 7. Top 3 Program Cards (Stacked between RIASEC bars and Footer)
  const cardsStartY = riasecY + riasecH + 16;
  const availableCardsH = footerY - cardsStartY - 16;
  const cardCount = Math.max(1, Math.min(3, data.topPrograms.length || 1));
  const cardGap = 16;
  const totalGaps = (cardCount - 1) * cardGap;
  const cardH = Math.floor((availableCardsH - totalGaps) / cardCount);
  const cardsBox: Rect = {
    x: padX,
    y: cardsStartY,
    w: contentW,
    h: cardCount * cardH + totalGaps,
  };

  const badgeSize = 64; // Fixed square >= 12px padding
  const textLeftX = padX + 24 + badgeSize + 20; // 24 + 64 + 20 = 108

  const cardsList: CardItemLayout[] = (data.topPrograms || []).slice(0, 3).map((prog, idx) => {
    const cardY = cardsStartY + idx * (cardH + cardGap);
    const rect: Rect = {
      x: padX,
      y: cardY,
      w: contentW,
      h: cardH,
    };
    const badgeRect: Rect = {
      x: padX + 20,
      y: cardY + 20,
      w: badgeSize,
      h: badgeSize,
    };

    const nameInitialSize = 28;
    const nameFloor = 24; // Floor >= 24px
    const maxNameW = contentW - (textLeftX - padX) - 150;
    const nameFit = fitText(
      ctx,
      `${prog.degreeLevel} ${prog.name}`.toUpperCase(),
      maxNameW,
      2,
      nameInitialSize,
      nameFloor,
      '"Press Start 2P"'
    );

    const reasonInitialSize = 26;
    const reasonFloor = 24; // Floor >= 24px
    const reasonText = buildFriendlyCardReason(prog);
    const maxReasonW = contentW - (textLeftX - padX) - 32;
    const reasonFit = fitText(
      ctx,
      reasonText,
      maxReasonW,
      2,
      reasonInitialSize,
      reasonFloor,
      '"Geist Sans"'
    );

    return {
      rank: prog.rank || idx + 1,
      facultyName: prog.facultyName || 'Universitas Diponegoro',
      rect,
      badgeRect,
      textLeftX,
      nameRect: { x: textLeftX, y: cardY + 20, w: maxNameW, h: nameFit.lines.length * 32 },
      nameFontSize: nameFit.fontSize,
      nameLines: nameFit.lines,
      facultyRect: { x: textLeftX, y: cardY + 24 + nameFit.lines.length * 32, w: maxNameW, h: 26 },
      facultyFontSize: 22,
      scoreRect: { x: padX + contentW - 140, y: cardY + 22, w: 120, h: 36 },
      scoreText: formatCardScore(prog.score),
      tierRect: { x: padX + contentW - 140, y: cardY + 62, w: 120, h: 28 },
      tierText: prog.tier || 'TIER A',
      reasonRect: {
        x: textLeftX,
        y: cardY + cardH - 18 - reasonFit.lines.length * 28,
        w: maxReasonW,
        h: reasonFit.lines.length * 28,
      },
      reasonFontSize: reasonFit.fontSize,
      reasonLines: reasonFit.lines,
    };
  });

  const deadSpace = footerY - (cardsStartY + cardsBox.h);

  return {
    format: 'story',
    width,
    height,
    margin,
    innerFrameInset,
    header: {
      box: headerBox,
      brandTitle: THEME,
      subtitle: EVENT_NAME,
      tagline: TAGLINE,
      logosPlate,
      logoItems,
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
      cards: cardsList,
    },
    footer: {
      box: footerBox,
      qrRect,
      infoRect,
      ctaText: 'Pindai untuk Mulai Eksplorasi',
      urlText: SHORT_URL,
      handleText: `@${INSTAGRAM.handle}`,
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
    },
  };
}

/**
 * SQUARE FORMAT (1080 x 1080, 1:1)
 */
function layoutSquareCard(data: CardData, ctx: CanvasRenderingContext2D | null): CardLayout {
  const width = 1080;
  const height = 1080;
  const margin = 24;
  const innerFrameInset = 8;
  const innerFrameY = margin + innerFrameInset; // 32
  const innerFrameBottom = height - innerFrameY; // 1048
  const padX = margin;
  const contentW = width - margin * 2; // 1032

  // 1. Disclaimer (Anchored at bottom, clearance >= 24px above inner frame bottom)
  const disclaimerText = 'Hasil eksplorasi minat akademik — bukan tes psikologi resmi.';
  const disclaimerFontSize = 20; // Floor >= 20px
  const disclaimerH = 24;
  const disclaimerClearance = 26; // >= 24px
  const disclaimerY = innerFrameBottom - disclaimerClearance - disclaimerH; // 1048 - 26 - 24 = 998
  const disclaimerBox: Rect = {
    x: padX,
    y: disclaimerY,
    w: contentW,
    h: disclaimerH,
  };

  // 2. Checker Band: Directly above disclaimer across full content width, NEVER behind cards
  const checkerH = 14;
  const checkerGap = 10;
  const checkerY = disclaimerY - checkerGap - checkerH; // 998 - 10 - 14 = 974
  const checkerBand: Rect = {
    x: padX,
    y: checkerY,
    w: contentW,
    h: checkerH,
  };

  // 3. Header Zone (Compact)
  const headerY = margin + 14;
  const headerH = 110;
  const logosPlateH = 68;
  const logosPlateW = 340;
  const logosPlate: Rect = {
    x: padX + contentW - logosPlateW - 8,
    y: headerY + 6,
    w: logosPlateW,
    h: logosPlateH,
  };

  const logoItems: Rect[] = [
    { x: logosPlate.x + 16, y: logosPlate.y + 2, w: 90, h: 64 },
    { x: logosPlate.x + 124, y: logosPlate.y + 2, w: 90, h: 64 },
    { x: logosPlate.x + 232, y: logosPlate.y + 2, w: 90, h: 64 },
  ];

  const headerBox: Rect = {
    x: padX,
    y: headerY,
    w: contentW,
    h: headerH,
  };

  // 4. Participant & Interest Row
  const participantY = headerY + headerH + 8;
  const participantH = 54;
  const participantBox: Rect = {
    x: padX,
    y: participantY,
    w: contentW,
    h: participantH,
  };

  // 5. Footer Row (Compact QR and Contact Info)
  const qrSize = 108;
  const footerH = qrSize + 12;
  const footerGap = 12;
  const footerY = checkerY - footerGap - footerH; // 974 - 12 - 120 = 842
  const footerBox: Rect = {
    x: padX,
    y: footerY,
    w: contentW,
    h: footerH,
  };
  const qrRect: Rect = {
    x: padX + 16,
    y: footerY + 6,
    w: qrSize,
    h: qrSize,
  };
  const infoRect: Rect = {
    x: qrRect.x + qrSize + 24,
    y: footerY + 8,
    w: contentW - (qrSize + 56),
    h: qrSize,
  };

  // 6. Top 3 Program Cards (Stacked in middle zone)
  const cardsStartY = participantY + participantH + 12;
  const availableCardsH = footerY - cardsStartY - 12;
  const cardCount = Math.max(1, Math.min(3, data.topPrograms.length || 1));
  const cardGap = 12;
  const totalGaps = (cardCount - 1) * cardGap;
  const cardH = Math.floor((availableCardsH - totalGaps) / cardCount);
  const cardsBox: Rect = {
    x: padX,
    y: cardsStartY,
    w: contentW,
    h: cardCount * cardH + totalGaps,
  };

  const badgeSize = 56; // Fixed square >= 12px padding
  const textLeftX = padX + 20 + badgeSize + 18;

  const cardsList: CardItemLayout[] = (data.topPrograms || []).slice(0, 3).map((prog, idx) => {
    const cardY = cardsStartY + idx * (cardH + cardGap);
    const rect: Rect = {
      x: padX,
      y: cardY,
      w: contentW,
      h: cardH,
    };
    const badgeRect: Rect = {
      x: padX + 16,
      y: cardY + 16,
      w: badgeSize,
      h: badgeSize,
    };

    const nameInitialSize = 26;
    const nameFloor = 24; // Floor >= 24px
    const maxNameW = contentW - (textLeftX - padX) - 150;
    const nameFit = fitText(
      ctx,
      `${prog.degreeLevel} ${prog.name}`.toUpperCase(),
      maxNameW,
      1,
      nameInitialSize,
      nameFloor,
      '"Press Start 2P"'
    );

    const reasonInitialSize = 24;
    const reasonFloor = 24; // Floor >= 24px
    const reasonText = buildFriendlyCardReason(prog);
    const maxReasonW = contentW - (textLeftX - padX) - 30;
    const reasonFit = fitText(
      ctx,
      reasonText,
      maxReasonW,
      1,
      reasonInitialSize,
      reasonFloor,
      '"Geist Sans"'
    );

    return {
      rank: prog.rank || idx + 1,
      facultyName: prog.facultyName || 'Universitas Diponegoro',
      rect,
      badgeRect,
      textLeftX,
      nameRect: { x: textLeftX, y: cardY + 16, w: maxNameW, h: 28 },
      nameFontSize: nameFit.fontSize,
      nameLines: nameFit.lines,
      facultyRect: { x: textLeftX, y: cardY + 48, w: maxNameW, h: 24 },
      facultyFontSize: 22,
      scoreRect: { x: padX + contentW - 140, y: cardY + 16, w: 120, h: 32 },
      scoreText: formatCardScore(prog.score),
      tierRect: { x: padX + contentW - 140, y: cardY + 52, w: 120, h: 26 },
      tierText: prog.tier || 'TIER A',
      reasonRect: {
        x: textLeftX,
        y: cardY + cardH - 14 - reasonFit.lines.length * 24,
        w: maxReasonW,
        h: reasonFit.lines.length * 24,
      },
      reasonFontSize: reasonFit.fontSize,
      reasonLines: reasonFit.lines,
    };
  });

  const deadSpace = footerY - (cardsStartY + cardsBox.h);

  return {
    format: 'square',
    width,
    height,
    margin,
    innerFrameInset,
    header: {
      box: headerBox,
      brandTitle: THEME,
      subtitle: EVENT_NAME,
      tagline: TAGLINE,
      logosPlate,
      logoItems,
    },
    participant: {
      box: participantBox,
      title: 'STAGE CLEAR',
      nickname: data.nickname,
      interestTitle: getInterestTitle(data.topRiasec).title,
    },
    programCards: {
      box: cardsBox,
      cards: cardsList,
    },
    footer: {
      box: footerBox,
      qrRect,
      infoRect,
      ctaText: 'Pindai untuk Mulai Eksplorasi',
      urlText: SHORT_URL,
      handleText: `@${INSTAGRAM.handle}`,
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
    },
  };
}

/**
 * LANDSCAPE FORMAT (1920 x 1080, 16:9)
 * Two-column layout with left overview and right 3 stacked cards
 */
function layoutLandscapeCard(data: CardData, ctx: CanvasRenderingContext2D | null): CardLayout {
  const width = 1920;
  const height = 1080;
  const margin = 24;
  const innerFrameInset = 8;
  const innerFrameY = margin + innerFrameInset; // 32
  const innerFrameBottom = height - innerFrameY; // 1048
  const padX = margin;
  const contentW = width - margin * 2; // 1872

  // 1. Disclaimer (Anchored at bottom, clearance >= 24px above inner frame bottom)
  const disclaimerText = 'Hasil eksplorasi minat akademik — bukan tes psikologi resmi.';
  const disclaimerFontSize = 24; // Landscape floor >= 24px
  const disclaimerH = 28;
  const disclaimerClearance = 28; // >= 24px
  const disclaimerY = innerFrameBottom - disclaimerClearance - disclaimerH; // 1048 - 28 - 28 = 992
  const disclaimerBox: Rect = {
    x: padX,
    y: disclaimerY,
    w: contentW,
    h: disclaimerH,
  };

  // 2. Checker Band: Directly above disclaimer across full content width, NEVER behind cards
  const checkerH = 16;
  const checkerGap = 12;
  const checkerY = disclaimerY - checkerGap - checkerH; // 992 - 12 - 16 = 964
  const checkerBand: Rect = {
    x: padX,
    y: checkerY,
    w: contentW,
    h: checkerH,
  };

  // Target bottom for both left and right columns to align within ±8px
  const columnTargetBottomY = checkerY - 14; // 950

  // Column Dimensions
  const leftColW = 760;
  const colGap = 44;
  const rightColX = padX + leftColW + colGap; // 24 + 760 + 44 = 828
  const rightColW = contentW - leftColW - colGap; // 1872 - 760 - 44 = 1068
  const startY = margin + 18; // 42

  // LEFT COLUMN ---------------------------------------------------------------
  // 1. Brand Header
  const headerH = 120;
  const headerBox: Rect = {
    x: padX,
    y: startY,
    w: leftColW,
    h: headerH,
  };

  // 2. Participant Ribbon
  const participantY = startY + headerH + 12;
  const participantH = 68;
  const participantBox: Rect = {
    x: padX,
    y: participantY,
    w: leftColW,
    h: participantH,
  };

  // 3. RIASEC Bars ("Sebaran minatmu")
  const riasecY = participantY + participantH + 12;
  const riasecH = 154; // <= 220px
  const riasecBox: Rect = {
    x: padX,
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
  (data.allRiasec || data.topRiasec || []).forEach((r) => scoreMap.set(r.code, r.score));

  const barH = 14;
  const barSpacing = 20;
  const barStartY = riasecY + 36;
  const riasecBarsList = riasecCodes.map((code, idx) => {
    const score = scoreMap.get(code) || (topCodes.has(code) ? 80 - idx * 5 : 45 - idx * 2);
    const rowY = barStartY + idx * barSpacing;
    const isTop = topCodes.has(code);
    const labelW = 140;
    const maxBarW = leftColW - labelW - 110;
    const barW = Math.max(16, (score / 100) * maxBarW);

    return {
      code,
      label: riasecLabels[code] || code,
      score,
      isTop,
      rect: { x: padX + 16, y: rowY, w: leftColW - 32, h: barH },
      barRect: { x: padX + 16 + labelW, y: rowY + 1, w: barW, h: barH - 2 },
    };
  });

  // 4. Dominant Faculty Chips (if available)
  const facultyChipsY = riasecY + riasecH + 12;
  const facultyChipsH = 74;
  const facultyChipsBox: Rect = {
    x: padX,
    y: facultyChipsY,
    w: leftColW,
    h: facultyChipsH,
  };
  const facultyChips = (data.topFaculties || []).slice(0, 2).map((fac, idx) => {
    const chipW = Math.floor((leftColW - 32 - 12) / 2);
    return {
      name: fac.name,
      score: formatCardScore(fac.score),
      rect: {
        x: padX + 16 + idx * (chipW + 12),
        y: facultyChipsY + 30,
        w: chipW,
        h: 36,
      },
    };
  });

  // 5. Institutional Logos Plate (Spans between faculty chips and footer in left column, height >= 72px)
  const logosPlateY = facultyChipsY + facultyChipsH + 12;
  const logosPlateH = 84;
  const logosPlateW = leftColW - 32;
  const logosPlate: Rect = {
    x: padX + 16,
    y: logosPlateY,
    w: logosPlateW,
    h: logosPlateH,
  };
  const logoSlotW = Math.floor((logosPlateW - 64) / 3);
  const logoItems: Rect[] = [
    { x: logosPlate.x + 16, y: logosPlate.y + 8, w: logoSlotW, h: 68 },
    { x: logosPlate.x + 32 + logoSlotW, y: logosPlate.y + 8, w: logoSlotW, h: 68 },
    { x: logosPlate.x + 48 + logoSlotW * 2, y: logosPlate.y + 8, w: logoSlotW, h: 68 },
  ];

  // 6. Left Column Footer (QR & Contact)
  const footerY = logosPlateY + logosPlateH + 14;
  const footerH = columnTargetBottomY - footerY;
  const qrSize = 136;
  const footerBox: Rect = {
    x: padX,
    y: footerY,
    w: leftColW,
    h: footerH,
  };
  const qrRect: Rect = {
    x: padX + 20,
    y: footerY + 12,
    w: qrSize,
    h: qrSize,
  };
  const infoRect: Rect = {
    x: qrRect.x + qrSize + 24,
    y: footerY + 14,
    w: leftColW - (qrSize + 64),
    h: qrSize,
  };

  const leftColBottom = footerY + footerH;
  const leftDeadSpace = columnTargetBottomY - leftColBottom;

  // RIGHT COLUMN --------------------------------------------------------------
  // 3 Program Cards stacked vertically to match columnTargetBottomY exactly
  const rightHeaderH = 34;
  const rightCardsStartY = startY + rightHeaderH + 12;
  const availableRightH = columnTargetBottomY - rightCardsStartY;
  const cardCount = Math.max(1, Math.min(3, data.topPrograms.length || 1));
  const cardGap = 16;
  const totalGaps = (cardCount - 1) * cardGap;
  const cardH = Math.floor((availableRightH - totalGaps) / cardCount);

  const badgeSize = 64; // Fixed square >= 12px padding
  const textLeftX = rightColX + 24 + badgeSize + 20;

  const cardsList: CardItemLayout[] = (data.topPrograms || []).slice(0, 3).map((prog, idx) => {
    const cardY = rightCardsStartY + idx * (cardH + cardGap);
    const rect: Rect = {
      x: rightColX,
      y: cardY,
      w: rightColW,
      h: cardH,
    };
    const badgeRect: Rect = {
      x: rightColX + 20,
      y: cardY + 20,
      w: badgeSize,
      h: badgeSize,
    };

    const nameInitialSize = 30;
    const nameFloor = 26; // Floor >= 26px
    const maxNameW = rightColW - (textLeftX - rightColX) - 180;
    const nameFit = fitText(
      ctx,
      `${prog.degreeLevel} ${prog.name}`.toUpperCase(),
      maxNameW,
      2,
      nameInitialSize,
      nameFloor,
      '"Press Start 2P"'
    );

    const reasonInitialSize = 28;
    const reasonFloor = 26; // Floor >= 26px
    const reasonText = buildFriendlyCardReason(prog);
    const maxReasonW = rightColW - (textLeftX - rightColX) - 36;
    const reasonFit = fitText(
      ctx,
      reasonText,
      maxReasonW,
      2,
      reasonInitialSize,
      reasonFloor,
      '"Geist Sans"'
    );

    return {
      rank: prog.rank || idx + 1,
      facultyName: prog.facultyName || 'Universitas Diponegoro',
      rect,
      badgeRect,
      textLeftX,
      nameRect: { x: textLeftX, y: cardY + 20, w: maxNameW, h: nameFit.lines.length * 34 },
      nameFontSize: nameFit.fontSize,
      nameLines: nameFit.lines,
      facultyRect: {
        x: textLeftX,
        y: cardY + 24 + nameFit.lines.length * 34,
        w: maxNameW,
        h: 26,
      },
      facultyFontSize: 22,
      scoreRect: { x: rightColX + rightColW - 170, y: cardY + 20, w: 150, h: 40 },
      scoreText: formatCardScore(prog.score),
      tierRect: { x: rightColX + rightColW - 170, y: cardY + 68, w: 150, h: 30 },
      tierText: prog.tier || 'TIER S',
      reasonRect: {
        x: textLeftX,
        y: cardY + cardH - 18 - reasonFit.lines.length * 30,
        w: maxReasonW,
        h: reasonFit.lines.length * 30,
      },
      reasonFontSize: reasonFit.fontSize,
      reasonLines: reasonFit.lines,
    };
  });

  const cardsBox: Rect = {
    x: rightColX,
    y: rightCardsStartY,
    w: rightColW,
    h: cardCount * cardH + totalGaps,
  };

  const rightColBottom = rightCardsStartY + cardsBox.h;
  const columnAlignmentDelta = Math.abs(leftColBottom - rightColBottom);

  return {
    format: 'landscape',
    width,
    height,
    margin,
    innerFrameInset,
    header: {
      box: headerBox,
      brandTitle: THEME,
      subtitle: EVENT_NAME,
      tagline: TAGLINE,
      logosPlate,
      logoItems,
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
      chips: facultyChips,
    },
    programCards: {
      box: cardsBox,
      cards: cardsList,
    },
    footer: {
      box: footerBox,
      qrRect,
      infoRect,
      ctaText: 'Pindai untuk Mulai Eksplorasi',
      urlText: SHORT_URL,
      handleText: `@${INSTAGRAM.handle}`,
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
    },
  };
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

  // 2. Dither Horizon Band
  paintDitherHorizon(ctx, layout, theme);

  // 3. Pixel Double Border & Corner Squares
  paintPixelBorders(ctx, layout, theme);

  // 4. Header & Institutional Logos Plate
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

  // 8. Program Cards Stack
  paintProgramCards(ctx, layout, theme);

  // 9. Footer (QR & Contact)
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
  const horizonY = Math.floor(height * 0.42);
  const horizonH = Math.floor(height * 0.22);
  const stepH = Math.floor(horizonH / theme.horizonColors.length);

  theme.horizonColors.forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.35 + i * 0.12;
    const y = horizonY + i * stepH;
    ctx.fillRect(0, y, width, stepH);

    // Subtle dither pixels at interface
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
  const { header } = layout;
  const { box, brandTitle, subtitle, tagline, logosPlate, logoItems } = header;

  ctx.save();

  // App Theme Title (SEEK THE UNSEEN)
  ctx.fillStyle = theme.ribbonBg;
  ctx.font = 'bold 36px "Press Start 2P", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 4;
  ctx.fillText(brandTitle.toUpperCase(), box.x + 16, box.y + 14);
  ctx.shadowBlur = 0;

  // Subtitle / Event Name
  ctx.fillStyle = theme.accentText;
  ctx.font = 'bold 18px "Geist Sans", sans-serif';
  ctx.fillText(subtitle, box.x + 16, box.y + 64);

  // Tagline
  ctx.fillStyle = theme.taglineColor;
  ctx.font = 'italic 16px "Geist Sans", sans-serif';
  ctx.fillText(`"${tagline}"`, box.x + 16, box.y + 92);

  // Institutional Logos Plate (Light plate for contrast >= 4.5:1)
  ctx.fillStyle = theme.plateBg;
  ctx.strokeStyle = theme.plateBorder;
  ctx.lineWidth = 2;
  roundRect(ctx, logosPlate.x, logosPlate.y, logosPlate.w, logosPlate.h, 12);
  ctx.fill();
  ctx.stroke();

  // Draw 3 Institutional Logos: SERADIP, UNDIP, GEMA SAUJANA
  const logoEntries: { img: HTMLImageElement | null; label: string; rect: Rect }[] = [
    { img: assets.logos.seradip, label: LOGO_SERADIP.shortName || 'SERADIP', rect: logoItems[0] },
    { img: assets.logos.undip, label: LOGO_UNDIP.shortName || 'UNDIP', rect: logoItems[1] },
    { img: assets.logos.saujana, label: LOGO_GEMA_SAUJANA.shortName || 'SAUJANA', rect: logoItems[2] },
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
      // Crisp pixel fallback badge inside plate
      ctx.fillStyle = '#1C1917';
      ctx.font = 'bold 12px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2);
    }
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

  // Ribbon plate
  ctx.fillStyle = theme.ribbonBg;
  ctx.strokeStyle = theme.ribbonBorder;
  ctx.lineWidth = 2;
  roundRect(ctx, box.x + 8, box.y, box.w - 16, box.h, 10);
  ctx.fill();
  ctx.stroke();

  // STAGE CLEAR text
  ctx.fillStyle = theme.ribbonText;
  ctx.font = 'bold 22px "Press Start 2P", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, box.x + 28, box.y + 26);

  // Participant nickname or subtitle
  const subText = nickname
    ? `Pencari Minat: ${nickname}`
    : interestTitle
    ? `Profil: ${interestTitle}`
    : 'Hasil Rekomendasi Resmi Roadshow 2027';

  ctx.font = 'bold 18px "Geist Sans", sans-serif';
  ctx.fillText(subText, box.x + 28, box.y + box.h - 22);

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
  ctx.fillStyle = theme.accentText;
  ctx.font = 'bold 14px "Press Start 2P", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('SEBARAN MINATMU (RIASEC)', box.x + 16, box.y + 8);

  bars.forEach((item) => {
    // Label: e.g. R - Realistik
    ctx.fillStyle = item.isTop ? PALETTE.rank1Gold : '#94A3B8';
    ctx.font = item.isTop
      ? 'bold 14px "Geist Sans", sans-serif'
      : '14px "Geist Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      `${item.code} • ${item.label}`,
      item.rect.x,
      item.rect.y + item.rect.h / 2
    );

    // Track background
    const trackX = item.barRect.x;
    const trackW = item.rect.w - (trackX - item.rect.x) - 50;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fillRect(trackX, item.barRect.y, trackW, item.barRect.h);

    // Filled bar
    ctx.fillStyle = item.isTop ? PALETTE.rank1Gold : theme.cardBorder2;
    const fillW = Math.min(trackW, (item.score / 100) * trackW);
    ctx.fillRect(trackX, item.barRect.y, fillW, item.barRect.h);

    // Value percentage
    ctx.fillStyle = item.isTop ? '#FEF08A' : '#CBD5E1';
    ctx.font = 'bold 13px "Geist Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.round(item.score)}%`, item.rect.x + item.rect.w, item.rect.y + item.rect.h / 2);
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

  ctx.fillStyle = theme.accentText;
  ctx.font = 'bold 13px "Press Start 2P", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('FAKULTAS PALING DOMINAN', box.x + 16, box.y + 4);

  chips.forEach((chip) => {
    ctx.fillStyle = 'rgba(245, 158, 11, 0.12)';
    ctx.strokeStyle = PALETTE.rank1Gold;
    ctx.lineWidth = 1.5;
    roundRect(ctx, chip.rect.x, chip.rect.y, chip.rect.w, chip.rect.h, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 14px "Geist Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(chip.name, chip.rect.x + 12, chip.rect.y + chip.rect.h / 2);

    ctx.fillStyle = PALETTE.rank1Gold;
    ctx.font = 'bold 14px "Geist Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(chip.score, chip.rect.x + chip.rect.w - 12, chip.rect.y + chip.rect.h / 2);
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

    // Perfectly center text in badge using actualBoundingBoxAscent & actualBoundingBoxDescent
    ctx.font = 'bold 22px "Press Start 2P", monospace';
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    const metrics = ctx.measureText(badgeText);
    const ascent = metrics.actualBoundingBoxAscent || 16;
    const descent = metrics.actualBoundingBoxDescent || 4;
    const badgeCenterY = badgeRect.y + badgeRect.h / 2 + (ascent - descent) / 2;
    ctx.fillText(badgeText, badgeRect.x + badgeRect.w / 2, badgeCenterY);

    // 3. Program Name (Upper case, font floor respected, maxLines = 2, wrapped cleanly)
    ctx.fillStyle = rank === 1 ? '#FEF08A' : '#FFFFFF';
    ctx.font = `bold ${card.nameFontSize}px "Press Start 2P", monospace`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    card.nameLines.forEach((line, i) => {
      ctx.fillText(line, card.nameRect.x, card.nameRect.y + i * (card.nameFontSize + 6));
    });

    // 4. Faculty Name (Font floor >= 22px)
    ctx.fillStyle = theme.accentText;
    ctx.font = `${card.facultyFontSize}px "Geist Sans", sans-serif`;
    ctx.fillText(card.facultyName, card.facultyRect.x, card.facultyRect.y);

    // 5. Score with Indonesian Comma 2 decimals (e.g. 86,44%)
    ctx.fillStyle = rank === 1 ? PALETTE.rank1Gold : '#FFFFFF';
    ctx.font = 'bold 32px "Geist Mono", monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText(card.scoreText, card.scoreRect.x + card.scoreRect.w, card.scoreRect.y);

    // 6. Tier Badge
    ctx.fillStyle = rank === 1 ? 'rgba(245, 158, 11, 0.2)' : 'rgba(255, 255, 255, 0.1)';
    ctx.strokeStyle = rank === 1 ? PALETTE.rank1Gold : '#94A3B8';
    ctx.lineWidth = 1;
    roundRect(ctx, card.tierRect.x, card.tierRect.y, card.tierRect.w, card.tierRect.h, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = rank === 1 ? '#FEF08A' : '#E2E8F0';
    ctx.font = 'bold 14px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(card.tierText, card.tierRect.x + card.tierRect.w / 2, card.tierRect.y + card.tierRect.h / 2);

    // 7. Friendly Reason (All 3 cards, font floor >= 24px (landscape 26px), never cut mid-word)
    ctx.fillStyle = '#E2E8F0';
    ctx.font = `${card.reasonFontSize}px "Geist Sans", sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    card.reasonLines.forEach((line, i) => {
      ctx.fillText(line, card.reasonRect.x, card.reasonRect.y + i * (card.reasonFontSize + 4));
    });

    ctx.restore();
  });
}

function paintFooter(
  ctx: CanvasRenderingContext2D,
  layout: CardLayout,
  theme: ThemeColors,
  assets: CardAssets
): void {
  const { footer } = layout;
  const { qrRect, infoRect, ctaText, urlText, handleText } = footer;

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

  // CTA & Links
  ctx.fillStyle = theme.accentText;
  ctx.font = 'bold 20px "Press Start 2P", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(ctaText, infoRect.x, infoRect.y + 6);

  ctx.fillStyle = PALETTE.rank1Gold;
  ctx.font = 'bold 24px "Geist Mono", monospace';
  ctx.fillText(urlText, infoRect.x, infoRect.y + 42);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '18px "Geist Sans", sans-serif';
  ctx.fillText(`Instagram: ${handleText}`, infoRect.x, infoRect.y + 78);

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
  ctx.fillStyle = theme.taglineColor;
  ctx.font = `${fontSize}px "Geist Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, box.x + box.w / 2, box.y + box.h / 2);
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
    const fontSpecs = [
      '14px "Press Start 2P"',
      '18px "Press Start 2P"',
      '22px "Press Start 2P"',
      '26px "Press Start 2P"',
      '30px "Press Start 2P"',
      '36px "Press Start 2P"',
      'bold 24px "Geist Sans"',
      '22px "Geist Sans"',
      '20px "Geist Sans"',
      'bold 32px "Geist Mono"',
    ];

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
  theme: CardTheme = 'golden-hour'
): Promise<CardRenderResult> {
  await ensureFontsLoaded();

  // Load official logos
  const [seradipLogo, undipLogo, saujanaLogo] = await Promise.all([
    getDecodedImage(LOGO_SERADIP.src),
    getDecodedImage(LOGO_UNDIP.src),
    getDecodedImage(LOGO_GEMA_SAUJANA.src),
  ]);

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
      seradip: seradipLogo,
      undip: undipLogo,
      saujana: saujanaLogo,
    },
    qrCanvas,
  };

  const dummyCtx = canvas.getContext('2d');
  const layout = layoutCard(format, data, { dummyCtx });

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
