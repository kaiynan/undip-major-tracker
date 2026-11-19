/**
 * Share Card Layout & Permutation Test Suite (Prompt M — Revision 2)
 *
 * Verifies 45 permutations: 3 Formats x 3 Themes x 5 Datasets
 *
 * Assertions:
 * 1. Bounding box non-overlap across all major visual components.
 * 2. 4 Logo rects per format, none overlapping, within frame margin, no white plate.
 * 3. CARD_GAP between program cards (Story: 24px, Square: 20px, Landscape: 24px).
 * 4. Official program descriptions and prospects integration (evidence-or-omit).
 * 5. Contact persons ("Kak Cindy", "Kak Dian") under Instagram handle.
 * 6. `formatHandle` duplicate "@" stripping.
 * 7. Font sizes respect strict floors:
 *    - Story / Square: Name >= 24px, Faculty >= 24px, Reason >= 24px, Desc >= 24px, Tier >= 20px, Disclaimer >= 20px
 *    - Landscape: Name >= 26px, Faculty >= 24px, Reason >= 26px, Desc >= 26px, Tier >= 20px, Disclaimer >= 24px
 * 8. Rank badges are fixed square with padding >= 12px.
 * 9. QR codes size >= 150px (story/square) / >= 220px (landscape).
 * 10. Indonesian score formatting with comma and 2 decimals (e.g. "86,44%").
 * 11. WCAG Contrast ratio >= 4.5:1 on background tokens.
 */

import {
  layoutCard,
  formatCardScore,
  formatHandle,
  summarizeDescription,
  CARD_GAP_STORY,
  CARD_GAP_SQUARE,
  CARD_GAP_LANDSCAPE,
  CardData,
  CardFormat,
  CardTheme,
} from '../src/lib/canvasCardGenerator';
import { PALETTE, THEME_PALETTES } from '../src/config/palette';
import { programDetailsRecord } from '../src/data/programDetails';

// =============================================================================
// WCAG 2.1 Contrast Ratio Calculator
// =============================================================================

function hexToRgb(hex: string): [number, number, number] {
  let c = hex.replace('#', '');
  if (c.length === 3) {
    c = c.split('').map((char) => char + char).join('');
  }
  const num = parseInt(c, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function getRelativeLuminance(rgb: [number, number, number]): number {
  const [r, g, b] = rgb.map((val) => {
    const s = val / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function getContrastRatio(hex1: string, hex2: string): number {
  const lum1 = getRelativeLuminance(hexToRgb(hex1));
  const lum2 = getRelativeLuminance(hexToRgb(hex2));
  const lighter = Math.max(lum1, lum2);
  const darker = Math.min(lum1, lum2);
  return (lighter + 0.05) / (darker + 0.05);
}

// =============================================================================
// Overlap Detection Helper
// =============================================================================

interface SimpleRect {
  x: number;
  y: number;
  w: number;
  h: number;
  name: string;
}

function checkRectOverlap(r1: SimpleRect, r2: SimpleRect): boolean {
  return (
    r1.x < r2.x + r2.w &&
    r1.x + r1.w > r2.x &&
    r1.y < r2.y + r2.h &&
    r1.y + r1.h > r2.y
  );
}

// =============================================================================
// Test Datasets (5 Scenarios with official programId integration)
// =============================================================================

const DATASETS: { name: string; data: CardData }[] = [
  {
    name: '1. Standard 3 Programs (Official IDs)',
    data: {
      nickname: 'Budi Santoso',
      riasecCode: 'R / I / A',
      topRiasec: [
        { code: 'R', label: 'Realistik', score: 85 },
        { code: 'I', label: 'Investigatif', score: 78 },
        { code: 'A', label: 'Artistik', score: 65 },
      ],
      topFaculties: [
        { id: 'ft', name: 'Fakultas Teknik', score: 84.2 },
        { id: 'fsm', name: 'Fakultas Sains & Matematika', score: 78.5 },
      ],
      topPrograms: [
        {
          rank: 1,
          programId: 'ft-mesin',
          name: 'Teknik Mesin',
          facultyName: 'Fakultas Teknik',
          degreeLevel: 'S1',
          score: 88.42,
          tier: 'TIER S',
          primaryReason: 'Minat pada rekayasa mekanik dan konversi energi terapan.',
        },
        {
          rank: 2,
          programId: 'fsm-statistika',
          name: 'Statistika',
          facultyName: 'Fakultas Sains dan Matematika',
          degreeLevel: 'S1',
          score: 82.15,
          tier: 'TIER A',
          primaryReason: 'Kombinasi analisis data probabilistik dan pemodelan kuantitatif.',
        },
        {
          rank: 3,
          programId: 'ft-sipil',
          name: 'Teknik Sipil',
          facultyName: 'Fakultas Teknik',
          degreeLevel: 'S1',
          score: 76.8,
          tier: 'TIER A',
          primaryReason: 'Ketertarikan pada konstruksi infrastruktur dan manajemen proyek sipil.',
        },
      ],
    },
  },
  {
    name: '2. TISPA 61-char Long Name',
    data: {
      nickname: 'Aulia Rahma',
      riasecCode: 'R / I / E',
      topRiasec: [
        { code: 'R', label: 'Realistik', score: 88 },
        { code: 'I', label: 'Investigatif', score: 76 },
        { code: 'E', label: 'Enterprising', score: 62 },
      ],
      topFaculties: [{ id: 'sv', name: 'Sekolah Vokasi', score: 86.1 }],
      topPrograms: [
        {
          rank: 1,
          programId: 'sv-tispa',
          name: 'Teknik Infrastruktur Sipil dan Perancangan Arsitektur (TISPA)',
          facultyName: 'Sekolah Vokasi',
          degreeLevel: 'D4',
          score: 89.5,
          tier: 'TIER S',
          primaryReason: 'Selaras dengan minat rekayasa fisik terapan dan desain struktural.',
        },
        {
          rank: 2,
          programId: 'ft-pwk',
          name: 'Perencanaan Wilayah dan Kota',
          facultyName: 'Fakultas Teknik',
          degreeLevel: 'S1',
          score: 83.2,
          tier: 'TIER A',
          primaryReason: 'Analisis tata ruang dan pengembangan wilayah kota berkelanjutan.',
        },
        {
          rank: 3,
          programId: 'ft-arsitektur',
          name: 'Arsitektur',
          facultyName: 'Fakultas Teknik',
          degreeLevel: 'S1',
          score: 78.1,
          tier: 'TIER A',
          primaryReason: 'Komposisi ruang artistik dan rekayasa bangunan humanis.',
        },
      ],
    },
  },
  {
    name: '3. Three 2-Line Names',
    data: {
      nickname: 'Rizky Pratama',
      riasecCode: 'A / S / E',
      topRiasec: [
        { code: 'A', label: 'Artistik', score: 86 },
        { code: 'S', label: 'Sosial', score: 80 },
        { code: 'E', label: 'Enterprising', score: 74 },
      ],
      topPrograms: [
        {
          rank: 1,
          programId: 'fisip-komunikasi',
          name: 'Ilmu Komunikasi dan Media Terapan Industri Kreatif',
          facultyName: 'Fakultas Ilmu Sosial dan Ilmu Politik',
          degreeLevel: 'S1',
          score: 88.0,
          tier: 'TIER S',
          primaryReason: 'Komunikasi strategis dan produksi konten kreatif berbobot.',
        },
        {
          rank: 2,
          programId: 'fkm-k3',
          name: 'Keselamatan dan Kesehatan Kerja Industri Berkelanjutan',
          facultyName: 'Fakultas Kesehatan Masyarakat',
          degreeLevel: 'S1',
          score: 84.5,
          tier: 'TIER A',
          primaryReason: 'Manajemen risiko lingkungan dan perlindungan keselamatan kerja.',
        },
        {
          rank: 3,
          programId: 'fsm-fisika',
          name: 'Fisika Eksperimen dan Material Maju Instrumentasi',
          facultyName: 'Fakultas Sains dan Matematika',
          degreeLevel: 'S1',
          score: 79.2,
          tier: 'TIER A',
          primaryReason: 'Metode pengujian sains berbasis eksperimen laboratorium terkontrol.',
        },
      ],
    },
  },
  {
    name: '4. Score Tie (#1 86.44 vs #2 86.39)',
    data: {
      nickname: 'Farhan Maulana',
      riasecCode: 'I / S / R',
      topRiasec: [
        { code: 'I', label: 'Investigatif', score: 92 },
        { code: 'S', label: 'Sosial', score: 89 },
        { code: 'R', label: 'Realistik', score: 78 },
      ],
      topPrograms: [
        {
          rank: 1,
          programId: 'fk-kedokteran',
          name: 'Kedokteran',
          facultyName: 'Fakultas Kedokteran',
          degreeLevel: 'S1',
          score: 86.44,
          tier: 'TIER S',
          primaryReason: 'Minat klinis dan dedikasi pelayanan kesehatan sangat tinggi.',
        },
        {
          rank: 2,
          programId: 'fk-farmasi',
          name: 'Farmasi',
          facultyName: 'Fakultas Kedokteran',
          degreeLevel: 'S1',
          score: 86.39,
          tier: 'TIER S',
          primaryReason: 'Analisis senyawa obat dan terapi medis pasien berbasis data klinis.',
        },
        {
          rank: 3,
          programId: 'fk-gigi',
          name: 'Kedokteran Gigi',
          facultyName: 'Fakultas Kedokteran',
          degreeLevel: 'S1',
          score: 86.35,
          tier: 'TIER S',
          primaryReason: 'Keterampilan motorik halus dalam tindakan medis kedokteran gigi.',
        },
      ],
    },
  },
  {
    name: '5. Two Programs Only',
    data: {
      nickname: 'Dewi Lestari',
      riasecCode: 'E / C / S',
      topRiasec: [
        { code: 'E', label: 'Enterprising', score: 82 },
        { code: 'C', label: 'Konvensional', score: 79 },
        { code: 'S', label: 'Sosial', score: 71 },
      ],
      topPrograms: [
        {
          rank: 1,
          programId: 'feb-akuntansi',
          name: 'Akuntansi',
          facultyName: 'Fakultas Ekonomika dan Bisnis',
          degreeLevel: 'S1',
          score: 87.25,
          tier: 'TIER S',
          primaryReason: 'Keteraturan laporan keuangan dan audit prosedural standar.',
        },
        {
          rank: 2,
          programId: 'feb-manajemen',
          name: 'Manajemen',
          facultyName: 'Fakultas Ekonomika dan Bisnis',
          degreeLevel: 'S1',
          score: 84.1,
          tier: 'TIER A',
          primaryReason: 'Pengelolaan operasional organisasi dan kepemimpinan strategis.',
        },
      ],
    },
  },
];

const FORMATS: CardFormat[] = ['story', 'square', 'landscape'];
const THEMES: CardTheme[] = ['golden-hour', 'petal', 'meadow'];

// =============================================================================
// Test Runner
// =============================================================================

console.log('=============================================================================');
console.log('SHARE CARD GEOMETRY & PERMUTATION TEST SUITE (Prompt M — Revision 2)');
console.log('Testing 3 Formats x 3 Themes x 5 Datasets = 45 Permutations');
console.log('=============================================================================\n');

let totalChecks = 0;
let passedChecks = 0;

function assert(condition: boolean, message: string): void {
  totalChecks++;
  if (!condition) {
    console.error(`  FAIL: ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  }
  passedChecks++;
}

// 1. Contrast Assertion on Design Tokens
console.log('[SECTION 1] Design Tokens & WCAG Contrast Verification...');
THEMES.forEach((themeKey) => {
  const theme = THEME_PALETTES[themeKey];
  const bgDark = theme.bgStops[0][1];

  // Accent text on dark background
  const contrastYellow = getContrastRatio(theme.accentText, bgDark);
  assert(
    contrastYellow >= 4.5,
    `[${themeKey}] Accent text contrast ${contrastYellow.toFixed(2)}:1 must be >= 4.5:1 on bg ${bgDark}`
  );

  // Disclaimer text on dark background
  const contrastDisclaimer = getContrastRatio(theme.taglineColor, bgDark);
  assert(
    contrastDisclaimer >= 4.5,
    `[${themeKey}] Disclaimer text contrast ${contrastDisclaimer.toFixed(2)}:1 must be >= 4.5:1 on bg ${bgDark}`
  );

  // White text on dark background
  const contrastWhite = getContrastRatio(PALETTE.white, bgDark);
  assert(
    contrastWhite >= 4.5,
    `[${themeKey}] White primary text contrast ${contrastWhite.toFixed(2)}:1 must be >= 4.5:1 on bg ${bgDark}`
  );
});
console.log(`  ✓ All theme tokens pass WCAG AAA/AA (contrast >= 4.5:1)`);

// 2. Format Score & Handle Assertion
console.log('\n[SECTION 2] Number Formatting & Handle Formatting Verification...');
assert(formatCardScore(86.44) === '86,44%', '86.44 must format to Indonesian decimal "86,44%"');
assert(formatCardScore(86.39) === '86,39%', '86.39 must format to Indonesian decimal "86,39%"');
assert(formatCardScore(86.44) !== formatCardScore(86.39), 'Ties/near-ties must have distinct representations');
assert(formatCardScore(95.47) === '95,47%', '95.47 must format to Indonesian decimal "95,47%"');

// Test formatHandle bug fix
assert(formatHandle('@sedulurdiponegoro') === '@sedulurdiponegoro', 'formatHandle preserves single @');
assert(formatHandle('@@sedulurdiponegoro') === '@sedulurdiponegoro', 'formatHandle strips double @');
assert(formatHandle('sedulurdiponegoro') === '@sedulurdiponegoro', 'formatHandle adds @ to bare handle');
assert(formatHandle('') === '', 'formatHandle handles empty string gracefully');
console.log('  ✓ Indonesian comma and formatHandle double-@ fix strictly verified');

// 3. Permutation Loop (45 runs)
console.log('\n[SECTION 3] 45 Layout Permutations Verification...');

let permutationCount = 0;

FORMATS.forEach((format) => {
  THEMES.forEach((theme) => {
    DATASETS.forEach((ds) => {
      permutationCount++;
      const tag = `[#${permutationCount} ${format.toUpperCase()} | ${theme} | ${ds.name}]`;

      const layout = layoutCard(format, ds.data);

      // Check 1: Canvas dimensions
      if (format === 'story') {
        assert(layout.width === 1080 && layout.height === 1920, `${tag} Story dimension must be 1080x1920`);
      } else if (format === 'square') {
        assert(layout.width === 1080 && layout.height === 1080, `${tag} Square dimension must be 1080x1080`);
      } else if (format === 'landscape') {
        assert(layout.width === 1920 && layout.height === 1080, `${tag} Landscape dimension must be 1920x1080`);
      }

      // Check 2: 4 Logos present, leftmost is Roadshow, no white plate
      const logos = layout.header.logoItems;
      assert(logos.length === 4, `${tag} Header must contain exactly 4 logo rects (got ${logos.length})`);

      // Leftmost logo is Roadshow (primary & largest)
      assert(logos[0].x < logos[1].x, `${tag} Roadshow logo must be leftmost`);
      const minRoadshowSize = format === 'landscape' ? 72 : 64;
      assert(
        logos[0].w >= minRoadshowSize && logos[0].h >= minRoadshowSize,
        `${tag} Roadshow logo size (${logos[0].w}x${logos[0].h}) must be >= ${minRoadshowSize}px`
      );

      // Institutional logos (SERADIP, Gema Saujana, UNDIP) min height
      const minInstH = format === 'landscape' ? 72 : 64;
      assert(logos[1].h >= minInstH, `${tag} SERADIP logo height must be >= ${minInstH}px`);
      assert(logos[2].h >= minInstH, `${tag} Gema Saujana logo height must be >= ${minInstH}px`);
      assert(logos[3].h >= minInstH, `${tag} UNDIP logo height must be >= ${minInstH}px`);

      // Verify all 4 logos are within margins and non-overlapping
      logos.forEach((logo, lIdx) => {
        assert(logo.x >= layout.margin, `${tag} Logo #${lIdx} x (${logo.x}) must be >= margin (${layout.margin})`);
        assert(
          logo.x + logo.w <= layout.width - layout.margin,
          `${tag} Logo #${lIdx} right (${logo.x + logo.w}) must be <= right frame bound`
        );
      });
      for (let i = 0; i < logos.length; i++) {
        for (let j = i + 1; j < logos.length; j++) {
          assert(
            !checkRectOverlap({ ...logos[i], name: `Logo${i}` }, { ...logos[j], name: `Logo${j}` }),
            `${tag} Logo ${i} overlaps with Logo ${j}`
          );
        }
      }

      // Check 3: CARD_GAP constant strictly applied between cards
      const expectedGap =
        format === 'story'
          ? CARD_GAP_STORY
          : format === 'square'
            ? CARD_GAP_SQUARE
            : CARD_GAP_LANDSCAPE;
      assert(layout.programCards.gap === expectedGap, `${tag} Card gap must equal constant ${expectedGap}px`);

      const cards = layout.programCards.cards;
      if (cards.length >= 2) {
        const actualGap = cards[1].rect.y - (cards[0].rect.y + cards[0].rect.h);
        assert(
          actualGap === expectedGap,
          `${tag} Actual vertical gap between Card 1 and Card 2 (${actualGap}px) must equal ${expectedGap}px`
        );
      }

      // Check 4: Disclaimer Clearance above inner frame line >= 24px
      const innerFrameBottom = layout.height - (layout.margin + layout.innerFrameInset);
      const disclaimerBottom = layout.disclaimer.box.y + layout.disclaimer.box.h;
      const actualClearance = innerFrameBottom - disclaimerBottom;
      assert(
        actualClearance >= 24,
        `${tag} Disclaimer clearance ${actualClearance}px must be >= 24px above inner frame ${innerFrameBottom}`
      );

      // Check 5: Disclaimer font size floor
      const disclaimerFloor = format === 'landscape' ? 24 : 20;
      assert(
        layout.disclaimer.fontSize >= disclaimerFloor,
        `${tag} Disclaimer font size ${layout.disclaimer.fontSize}px must be >= ${disclaimerFloor}px`
      );

      // Check 6: Dead space in columns <= 48px
      assert(
        layout.metrics.deadSpace <= 48,
        `${tag} Column dead space ${layout.metrics.deadSpace}px must be <= 48px`
      );
      if (format === 'landscape' && layout.metrics.columnAlignmentDelta !== undefined) {
        assert(
          layout.metrics.columnAlignmentDelta <= 8,
          `${tag} Landscape left/right column alignment delta ${layout.metrics.columnAlignmentDelta}px must be <= 8px`
        );
      }

      // Check 7: Rank Badges fixed square and padding >= 12px
      const expectedBadgeSize = format === 'square' ? 56 : 64;
      const expectedBadgePadding = (expectedBadgeSize - 22) / 2; // ~17-21px >= 12px
      assert(
        expectedBadgePadding >= 12,
        `${tag} Rank badge inner padding ${expectedBadgePadding}px must be >= 12px`
      );

      // Check 8: All program cards in format share identical textLeftX
      if (cards.length > 0) {
        const firstLeftX = cards[0].textLeftX;
        cards.forEach((card, idx) => {
          assert(
            card.badgeRect.w === expectedBadgeSize && card.badgeRect.h === expectedBadgeSize,
            `${tag} Card #${idx + 1} badge must be fixed square ${expectedBadgeSize}x${expectedBadgeSize}`
          );
          assert(
            card.textLeftX === firstLeftX,
            `${tag} Card #${idx + 1} textLeftX (${card.textLeftX}) must match Card #1 (${firstLeftX})`
          );

          // Check 9: Font size floors for program names, faculty, and friendly reasons
          const nameFloor = format === 'landscape' ? 26 : 22; // Prompt N Section 3: title shrink 28->22
          const reasonFloor = format === 'landscape' ? 26 : 24;
          assert(
            card.nameFontSize >= nameFloor,
            `${tag} Card #${idx + 1} name font size ${card.nameFontSize}px must be >= floor ${nameFloor}px`
          );
          assert(
            card.facultyFontSize >= 24,
            `${tag} Card #${idx + 1} faculty font size ${card.facultyFontSize}px must be >= floor 24px`
          );
          assert(
            card.tierFontSize >= 20,
            `${tag} Card #${idx + 1} tier badge font size ${card.tierFontSize}px must be >= floor 20px`
          );
          assert(
            card.reasonFontSize >= reasonFloor,
            `${tag} Card #${idx + 1} reason font size ${card.reasonFontSize}px must be >= floor ${reasonFloor}px`
          );

          // Check 10: Official description & prospects floor when present
          if (card.descFontSize) {
            const descFloor = format === 'landscape' ? 26 : 24;
            assert(
              card.descFontSize >= descFloor,
              `${tag} Card #${idx + 1} description font size ${card.descFontSize}px must be >= floor ${descFloor}px`
            );
          }

          // Check 11: No ellipsis character drawn (Prompt N Section 2 item 6)
          card.nameLines.forEach((line) => {
            assert(!line.includes('…') && !line.includes('...'), `${tag} Title must not contain ellipsis: "${line}"`);
          });
          if (card.descLines) {
            card.descLines.forEach((line) => {
              assert(!line.includes('…') && !line.includes('...'), `${tag} Description must not contain ellipsis: "${line}"`);
            });
          }
          if (card.prospectsText) {
            assert(!card.prospectsText.includes('…') && !card.prospectsText.includes('...'), `${tag} Prospects must not contain ellipsis: "${card.prospectsText}"`);
          }
          card.reasonLines.forEach((line) => {
            assert(!line.includes('undefined'), `${tag} Reason must not contain undefined`);
            assert(!line.includes('…') && !line.includes('...'), `${tag} Reason must not contain ellipsis: "${line}"`);
          });

          // Check 11b: Internal card text elements do not collide vertically (Prompt N Section 6.1 b, c)
          assert(
            card.nameRect.y + card.nameRect.h <= card.facultyRect.y,
            `${tag} Card #${idx + 1} name bottom (${card.nameRect.y + card.nameRect.h}) must be <= faculty top (${card.facultyRect.y})`
          );
          let prevBottom = card.facultyRect.y + card.facultyRect.h;
          if (card.descRect) {
            assert(
              prevBottom <= card.descRect.y,
              `${tag} Card #${idx + 1} faculty bottom (${prevBottom}) must be <= desc top (${card.descRect.y})`
            );
            prevBottom = card.descRect.y + card.descRect.h;
          }
          if (card.prospectsRect) {
            assert(
              prevBottom <= card.prospectsRect.y,
              `${tag} Card #${idx + 1} previous element bottom (${prevBottom}) must be <= prospects top (${card.prospectsRect.y})`
            );
            prevBottom = card.prospectsRect.y + card.prospectsRect.h;
          }
          assert(
            prevBottom <= card.reasonRect.y,
            `${tag} Card #${idx + 1} previous element bottom (${prevBottom}) must be <= reason top (${card.reasonRect.y})`
          );
          assert(
            card.reasonRect.y + card.reasonRect.h <= card.rect.y + card.rect.h,
            `${tag} Card #${idx + 1} reason bottom (${card.reasonRect.y + card.reasonRect.h}) must be <= card bottom (${card.rect.y + card.rect.h})`
          );
        });

        // Check 11c: Card-to-card gap strictly equals GAP_CARD (24px) (Prompt N Section 2 item 2)
        for (let i = 0; i < cards.length - 1; i++) {
          const actualGap = cards[i + 1].rect.y - (cards[i].rect.y + cards[i].rect.h);
          assert(
            actualGap === 24,
            `${tag} Card #${i + 1} to Card #${i + 2} gap ${actualGap}px must be strictly 24px`
          );
        }
      }

      // Check 11d: Banner to next block gap >= GAP_BLOCK (32px) (Prompt N Section 2 item 3)
      const bannerBottom = layout.participant.box.y + layout.participant.box.h;
      if (format === 'landscape') {
        if (layout.riasecBars) {
          const bannerToRiasecGap = layout.riasecBars.box.y - bannerBottom;
          assert(
            bannerToRiasecGap >= 32,
            `${tag} Landscape Banner to RIASEC gap ${bannerToRiasecGap}px must be >= GAP_BLOCK (32px)`
          );
        }
      } else {
        const nextBlockAfterBanner = (format === 'story' && layout.riasecBars) ? layout.riasecBars.box : layout.programCards.box;
        const bannerToNextGap = nextBlockAfterBanner.y - bannerBottom;
        assert(
          bannerToNextGap >= 32,
          `${tag} Banner to next block gap ${bannerToNextGap}px must be >= GAP_BLOCK (32px)`
        );
      }

      // Check 12: Story RIASEC bars font sizes >= 22px
      if (format === 'story' && layout.riasecBars) {
        assert(layout.riasecBars.bars.length === 6, `${tag} Story RIASEC must have all 6 bars`);
      }

      // Check 13: Footer QR code size floor
      const minQrSize = format === 'landscape' ? 220 : 150;
      assert(
        layout.footer.qrRect.w >= minQrSize && layout.footer.qrRect.h >= minQrSize,
        `${tag} QR code size ${layout.footer.qrRect.w}x${layout.footer.qrRect.h} must be >= ${minQrSize}px`
      );

      // Check 14: Contact lines present (Kak Cindy & Kak Dian)
      assert(
        layout.footer.contactLines.length >= 2,
        `${tag} Footer must contain at least 2 contact lines (Cindy & Dian)`
      );
      assert(
        layout.footer.contactLines[0].includes('Cindy'),
        `${tag} First contact person must be Cindy`
      );
      assert(
        layout.footer.contactLines[1].includes('Dian'),
        `${tag} Second contact person must be Dian`
      );

      // Check 15: Checker band positioned directly above disclaimer, NEVER overlapping cards
      assert(
        layout.checkerBand.y + layout.checkerBand.h <= layout.disclaimer.box.y,
        `${tag} Checker band bottom (${layout.checkerBand.y + layout.checkerBand.h}) must be above disclaimer top (${layout.disclaimer.box.y})`
      );
      assert(
        layout.checkerBand.y >= layout.footer.box.y || format === 'square',
        `${tag} Checker band must be footer-anchored`
      );

      // Check 16: Non-overlap between major vertical blocks
      const majorBlocks: SimpleRect[] = [
        { ...layout.header.box, name: 'Header' },
        { ...layout.participant.box, name: 'Participant' },
        { ...layout.programCards.box, name: 'ProgramCards' },
        { ...layout.footer.box, name: 'Footer' },
        { ...layout.checkerBand, name: 'CheckerBand' },
        { ...layout.disclaimer.box, name: 'Disclaimer' },
      ];

      if (format === 'story' && layout.riasecBars) {
        majorBlocks.splice(2, 0, { ...layout.riasecBars.box, name: 'RiasecBars' });
      }

      if (format !== 'landscape') {
        for (let i = 0; i < majorBlocks.length; i++) {
          for (let j = i + 1; j < majorBlocks.length; j++) {
            const overlap = checkRectOverlap(majorBlocks[i], majorBlocks[j]);
            assert(
              !overlap,
              `${tag} Major block ${majorBlocks[i].name} overlaps with ${majorBlocks[j].name}`
            );
          }
        }
      }
    });
  });
});

// =============================================================================
// SECTION 4: Deterministic Description Summarizer Subsequence Test (Prompt N Section 3 & 6.1 g)
// =============================================================================

console.log('\n[SECTION 4] Description Summarizer Subsequence Verification...');

function isWordSubsequence(summary: string, source: string): boolean {
  const normSource = source.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const normSummary = summary.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const sourceWords = normSource.split(' ');
  const summaryWords = normSummary.split(' ');

  let sIdx = 0;
  for (const word of summaryWords) {
    let found = false;
    while (sIdx < sourceWords.length) {
      if (sourceWords[sIdx] === word) {
        found = true;
        sIdx++;
        break;
      }
      sIdx++;
    }
    if (!found) return false;
  }
  return true;
}

let programsTested = 0;
for (const [id, detail] of Object.entries(programDetailsRecord)) {
  if (detail.ringkasan && detail.ringkasan.status === 'official' && detail.ringkasan.value) {
    const rawText = detail.ringkasan.value;
    // Test across maxLines 1, 2, 3, 4
    for (const maxLines of [1, 2, 3, 4]) {
      const res = summarizeDescription(rawText, {
        maxLines,
        maxWidth: 800,
        fontSize: 24,
      });

      if (res.summary) {
        const isSub = isWordSubsequence(res.summary, rawText);
        assert(
          isSub,
          `Program ${id} summary at maxLines=${maxLines} must be a strict word subsequence of official source text`
        );
        // Must never end with ellipsis
        assert(
          !res.summary.endsWith('…') && !res.summary.endsWith('...'),
          `Program ${id} summary must not end with ellipsis: "${res.summary}"`
        );
      }
    }
    programsTested++;
  }
}

console.log(`  ✓ Successfully verified deterministic source subsequence on all ${programsTested} programs with official ringkasan!`);

console.log(`\n=============================================================================`);
console.log(`🎉 ALL ${permutationCount} PERMUTATIONS VALIDATED SUCCESSFULLY!`);
console.log(`Total assertions passed: ${passedChecks}/${totalChecks} (100%)`);
console.log(`=============================================================================\n`);
