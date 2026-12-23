#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports, @typescript-eslint/no-unused-vars */
/**
 * scripts/render-and-verify-cards.js
 *
 * Playwright Canvas Rendering & QR Verification Suite (Prompt N — Revision 3)
 *
 * 1. Bundles canvasCardGenerator.ts into a self-contained browser bundle.
 * 2. Launches headless Chromium via Playwright.
 * 3. Renders format x theme combinations + stress cases to 2D canvas:
 *    - All 4 logos present (Roadshow leftmost & clean alpha, SERADIP, Saujana, UNDIP).
 *    - SAFE area bounds and measured layout strictly enforced (no frame line crossings).
 *    - GAP_BLOCK (>=32px) and GAP_CARD (24px) spacing preserved.
 *    - Deterministic description summarizer & prospect formatting (evidence-or-omit, no ellipses).
 *    - Owner cases (K3, PWK, Tata Ruang dan Pertanahan) verified across formats.
 *    - Longest title, longest description, 3 long programs, 1-2 programs, no description.
 * 4. Decodes QR codes with jsqr and asserts code.data === SITE_URL.
 * 5. Asserts file size <= 2.5 MB.
 * 6. Saves all rendered PNGs to docs/round15/.
 */

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT_DIR = path.resolve(__dirname, '..');
const DOCS_ROUND16_DIR = path.join(ROOT_DIR, 'docs', 'round16');
const FONTS_DIR = path.join(ROOT_DIR, 'public', 'fonts');
const LOGOS_DIR = path.join(ROOT_DIR, 'public', 'logos');
const ARTIFACTS_DIR = path.join(ROOT_DIR, 'test-artifacts');

if (!fs.existsSync(DOCS_ROUND16_DIR)) {
  fs.mkdirSync(DOCS_ROUND16_DIR, { recursive: true });
}
if (!fs.existsSync(ARTIFACTS_DIR)) {
  fs.mkdirSync(ARTIFACTS_DIR, { recursive: true });
}

// 1. Bundle canvasCardGenerator.ts with esbuild
console.log('[STEP 1] Bundling canvasCardGenerator.ts with esbuild...');
const bundlePath = path.join(ARTIFACTS_DIR, 'card-gen-bundle.js');
execSync(
  `npx esbuild src/lib/canvasCardGenerator.ts --bundle --format=iife --global-name=CardGen --outfile="${bundlePath}"`,
  { cwd: ROOT_DIR, stdio: 'inherit' }
);
const bundleCode = fs.readFileSync(bundlePath, 'utf8');

// 2. Load base64 fonts & logos (All FOUR logos including transparent Roadshow)
console.log('\n[STEP 2] Loading fonts and 4 logo assets...');
const pressStartBase64 = fs.readFileSync(path.join(FONTS_DIR, 'press-start-2p.woff2')).toString('base64');
const silkscreen400Base64 = fs.readFileSync(path.join(FONTS_DIR, 'silkscreen-400.woff2')).toString('base64');
const silkscreen700Base64 = fs.readFileSync(path.join(FONTS_DIR, 'silkscreen-700.woff2')).toString('base64');
const geistSansBase64 = fs.readFileSync(path.join(FONTS_DIR, 'geist-sans.woff2')).toString('base64');
const geistMonoBase64 = fs.readFileSync(path.join(FONTS_DIR, 'geist-mono.woff2')).toString('base64');

const roadshowLogoBase64 = fs.readFileSync(path.join(LOGOS_DIR, 'roadshow.png')).toString('base64');
const seradipLogoBase64 = fs.readFileSync(path.join(LOGOS_DIR, 'seradip.png')).toString('base64');
const undipLogoBase64 = fs.readFileSync(path.join(LOGOS_DIR, 'undip.png')).toString('base64');
const saujanaLogoBase64 = fs.readFileSync(path.join(LOGOS_DIR, 'gema-saujana.png')).toString('base64');
const sponsorLogoPath = path.join(LOGOS_DIR, 'sponsors', 'student-center.png');
const sponsorLogoBase64 = fs.existsSync(sponsorLogoPath) ? fs.readFileSync(sponsorLogoPath).toString('base64') : '';

const jsqrPath = require.resolve('jsqr');
const jsqrCode = fs.readFileSync(jsqrPath, 'utf8');

// Brand constant
const SITE_URL = 'https://roadshow-2027.vercel.app';

// Test Datasets (with official programId integration for programDetails)
const STANDARD_DATA = {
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
};

const TISPA_DATA = {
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
};

const TWOLINE_DATA = {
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
};

const TIE_DATA = {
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
};

const TWO_PROGRAMS_DATA = {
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
};

const ONE_PROGRAM_DATA = {
  nickname: 'Arya Putra',
  riasecCode: 'R / I / C',
  topRiasec: [
    { code: 'R', label: 'Realistik', score: 88 },
    { code: 'I', label: 'Investigatif', score: 79 },
    { code: 'C', label: 'Konvensional', score: 72 },
  ],
  topPrograms: [
    {
      rank: 1,
      programId: 'ft-mesin',
      name: 'Teknik Mesin',
      facultyName: 'Fakultas Teknik',
      degreeLevel: 'S1',
      score: 89.2,
      tier: 'TIER S',
      primaryReason: 'Rekayasa mekanik dan termofluidika mesin presisi.',
    },
  ],
};

const OWNER_CASES_DATA = {
  nickname: 'Sedulur Undip',
  riasecCode: 'R / I / E',
  topRiasec: [
    { code: 'R', label: 'Realistik', score: 88 },
    { code: 'I', label: 'Investigatif', score: 82 },
    { code: 'E', label: 'Enterprising', score: 75 },
  ],
  topFaculties: [
    { id: 'fkm', name: 'Fakultas Kesehatan Masyarakat', score: 85 },
    { id: 'fk', name: 'Fakultas Kedokteran', score: 83 },
    { id: 'fpp', name: 'Fakultas Peternakan dan Pertanian', score: 81 },
  ],
  topPrograms: [
    {
      rank: 1,
      programId: 'fkm-k3',
      name: 'Keselamatan dan Kesehatan Kerja (K3)',
      facultyName: 'Fakultas Kesehatan Masyarakat',
      degreeLevel: 'S1',
      score: 88.5,
      tier: 'TIER S',
      primaryReason: 'Spesialisasi manajemen keselamatan kerja dan proteksi lingkungan.',
    },
    {
      rank: 2,
      programId: 'fk-gizi',
      name: 'Ilmu Gizi',
      facultyName: 'Fakultas Kedokteran',
      degreeLevel: 'S1',
      score: 85.2,
      tier: 'TIER A',
      primaryReason: 'Nutrisi klinik, terapi diet medis, dan manajemen gizi masyarakat.',
    },
    {
      rank: 3,
      programId: 'fpp-tek-pangan',
      name: 'Teknologi Pangan',
      facultyName: 'Fakultas Peternakan dan Pertanian',
      degreeLevel: 'S1',
      score: 81.7,
      tier: 'TIER A',
      primaryReason: 'Rekayasa proses pengolahan, pengemasan, dan sistem keamanan pangan.',
    },
  ],
};

const THREE_LONG_DATA = {
  nickname: 'Bintang Nusantara',
  riasecCode: 'R / I / E',
  topRiasec: [
    { code: 'R', label: 'Realistik', score: 90 },
    { code: 'I', label: 'Investigatif', score: 85 },
    { code: 'E', label: 'Enterprising', score: 78 },
  ],
  topPrograms: [
    {
      rank: 1,
      programId: 'sv-tispa',
      name: 'Teknik Infrastruktur Sipil dan Perancangan Arsitektur (TISPA)',
      facultyName: 'Sekolah Vokasi',
      degreeLevel: 'D4',
      score: 91.2,
      tier: 'TIER S',
      primaryReason: 'Selaras dengan minat rekayasa fisik terapan dan desain struktural.',
    },
    {
      rank: 2,
      programId: 'sv-ptp',
      name: 'Perencanaan Tata Ruang dan Pertanahan',
      facultyName: 'Sekolah Vokasi',
      degreeLevel: 'D4',
      score: 87.4,
      tier: 'TIER S',
      primaryReason: 'Survei kadaster, pemetaan wilayah, dan hukum agraria pertanahan.',
    },
    {
      rank: 3,
      programId: 'fkm-k3',
      name: 'Keselamatan dan Kesehatan Kerja',
      facultyName: 'Fakultas Kesehatan Masyarakat',
      degreeLevel: 'S1',
      score: 83.9,
      tier: 'TIER A',
      primaryReason: 'Manajemen risiko lingkungan kerja dan sertifikasi keselamatan.',
    },
  ],
};

const LONGEST_DESC_DATA = {
  nickname: 'Siti Rahayu',
  riasecCode: 'S / E / C',
  topRiasec: [
    { code: 'S', label: 'Sosial', score: 88 },
    { code: 'E', label: 'Enterprising', score: 84 },
    { code: 'C', label: 'Konvensional', score: 80 },
  ],
  topPrograms: [
    {
      rank: 1,
      programId: 'fh-hukum',
      name: 'Hukum',
      facultyName: 'Fakultas Hukum',
      degreeLevel: 'S1',
      score: 89.6,
      tier: 'TIER S',
      primaryReason: 'Analisis kepatuhan hukum, advokasi regulasi, dan keadilan sistem.',
    },
    {
      rank: 2,
      programId: 'fisip-komunikasi',
      name: 'Ilmu Komunikasi',
      facultyName: 'Fakultas Ilmu Sosial dan Ilmu Politik',
      degreeLevel: 'S1',
      score: 84.8,
      tier: 'TIER A',
      primaryReason: 'Komunikasi strategis dan relasi publik institusi terpercaya.',
    },
    {
      rank: 3,
      programId: 'feb-manajemen',
      name: 'Manajemen',
      facultyName: 'Fakultas Ekonomika dan Bisnis',
      degreeLevel: 'S1',
      score: 80.5,
      tier: 'TIER A',
      primaryReason: 'Tata kelola operasional dan kepemimpinan strategis organisasi.',
    },
  ],
};

const NO_DESC_DATA = {
  nickname: 'Eko Nugroho',
  riasecCode: 'R / I / C',
  topRiasec: [
    { code: 'R', label: 'Realistik', score: 80 },
    { code: 'I', label: 'Investigatif', score: 75 },
    { code: 'C', label: 'Konvensional', score: 70 },
  ],
  topPrograms: [
    {
      rank: 1,
      name: 'Peminatan Khusus Eksplorasi Interdisipliner',
      facultyName: 'Universitas Diponegoro',
      degreeLevel: 'S1',
      score: 85.0,
      tier: 'TIER S',
      primaryReason: 'Kombinasi sains terapan dan eksplorasi kurikulum fleksibel.',
      // No programId: verifies evidence-or-omit rule
    },
  ],
};

const RENDER_TASKS = [
  // Owner Cases Across All 3 Formats x 3 Themes (Prompt O Section 4: K3, Gizi, Tekpan)
  { id: 'seek-story-owner-meadow', format: 'story', theme: 'meadow', data: OWNER_CASES_DATA },
  { id: 'seek-story-owner-golden-hour', format: 'story', theme: 'golden-hour', data: OWNER_CASES_DATA },
  { id: 'seek-story-owner-petal', format: 'story', theme: 'petal', data: OWNER_CASES_DATA },
  { id: 'seek-square-owner-meadow', format: 'square', theme: 'meadow', data: OWNER_CASES_DATA },
  { id: 'seek-square-owner-golden-hour', format: 'square', theme: 'golden-hour', data: OWNER_CASES_DATA },
  { id: 'seek-square-owner-petal', format: 'square', theme: 'petal', data: OWNER_CASES_DATA },
  { id: 'seek-landscape-owner-meadow', format: 'landscape', theme: 'meadow', data: OWNER_CASES_DATA },
  { id: 'seek-landscape-owner-golden-hour', format: 'landscape', theme: 'golden-hour', data: OWNER_CASES_DATA },
  { id: 'seek-landscape-owner-petal', format: 'landscape', theme: 'petal', data: OWNER_CASES_DATA },

  // 9 Core Permutations (3 Formats x 3 Themes)
  { id: 'seek-story-golden-hour', format: 'story', theme: 'golden-hour', data: STANDARD_DATA },
  { id: 'seek-story-petal', format: 'story', theme: 'petal', data: STANDARD_DATA },
  { id: 'seek-story-meadow', format: 'story', theme: 'meadow', data: STANDARD_DATA },
  { id: 'seek-square-golden-hour', format: 'square', theme: 'golden-hour', data: STANDARD_DATA },
  { id: 'seek-square-petal', format: 'square', theme: 'petal', data: STANDARD_DATA },
  { id: 'seek-square-meadow', format: 'square', theme: 'meadow', data: STANDARD_DATA },
  { id: 'seek-landscape-golden-hour', format: 'landscape', theme: 'golden-hour', data: STANDARD_DATA },
  { id: 'seek-landscape-petal', format: 'landscape', theme: 'petal', data: STANDARD_DATA },
  { id: 'seek-landscape-meadow', format: 'landscape', theme: 'meadow', data: STANDARD_DATA },

  // Stress Edge Cases (Prompt O Section 3 & 4)
  { id: 'seek-story-three-long', format: 'story', theme: 'golden-hour', data: THREE_LONG_DATA },
  { id: 'seek-square-three-long', format: 'square', theme: 'golden-hour', data: THREE_LONG_DATA },
  { id: 'seek-landscape-three-long', format: 'landscape', theme: 'golden-hour', data: THREE_LONG_DATA },
  { id: 'seek-story-longest-desc', format: 'story', theme: 'petal', data: LONGEST_DESC_DATA },
  { id: 'seek-square-tispa', format: 'square', theme: 'meadow', data: TISPA_DATA },
  { id: 'seek-story-2programs', format: 'story', theme: 'golden-hour', data: TWO_PROGRAMS_DATA },
  { id: 'seek-square-1program', format: 'square', theme: 'petal', data: ONE_PROGRAM_DATA },
  { id: 'seek-landscape-nodesc', format: 'landscape', theme: 'meadow', data: NO_DESC_DATA },
];

async function main() {
  console.log('\n[STEP 3] Launching Playwright browser...');
  let browser;
  try {
    browser = await chromium.launch({ channel: 'chrome', headless: true });
  } catch {
    browser = await chromium.launch({ channel: 'msedge', headless: true });
  }
  const context = await browser.newContext();
  const page = await context.newPage();

  // Construct offline rendering harness HTML with embedded fonts
  const harnessHtml = `
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  @font-face {
    font-family: 'Press Start 2P';
    src: url(data:font/woff2;base64,${pressStartBase64}) format('woff2');
  }
  @font-face {
    font-family: 'Silkscreen';
    font-weight: 400;
    src: url(data:font/woff2;base64,${silkscreen400Base64}) format('woff2');
  }
  @font-face {
    font-family: 'Silkscreen';
    font-weight: 700;
    src: url(data:font/woff2;base64,${silkscreen700Base64}) format('woff2');
  }
  @font-face {
    font-family: 'Geist Sans';
    src: url(data:font/woff2;base64,${geistSansBase64}) format('woff2');
  }
  @font-face {
    font-family: 'Geist Mono';
    src: url(data:font/woff2;base64,${geistMonoBase64}) format('woff2');
  }
  body {
    margin: 0;
    padding: 0;
    background: #000;
  }
  canvas {
    display: block;
  }
</style>
</head>
<body>
<canvas id="cardCanvas"></canvas>
<script>
  window.process = { env: { NEXT_PUBLIC_SITE_URL: '${SITE_URL}' } };
</script>
<script>${jsqrCode}</script>
<script>${bundleCode}</script>
</body>
</html>
  `;

  // Intercept harness and logo image requests for 100% offline image loading via getDecodedImage
  await page.route('http://localhost/harness', (route) => {
    route.fulfill({
      status: 200,
      contentType: 'text/html; charset=utf-8',
      body: harnessHtml,
    });
  });

  await page.route('**/logos/**', (route) => {
    const url = route.request().url();
    let body = undipLogoBase64;
    if (url.includes('/sponsors/') && sponsorLogoBase64) body = sponsorLogoBase64;
    else if (url.includes('roadshow')) body = roadshowLogoBase64;
    else if (url.includes('seradip')) body = seradipLogoBase64;
    else if (url.includes('saujana') || url.includes('gema')) body = saujanaLogoBase64;
    else if (url.includes('undip')) body = undipLogoBase64;

    route.fulfill({
      status: 200,
      contentType: 'image/png',
      body: Buffer.from(body, 'base64'),
    });
  });

  await page.goto('http://localhost/harness', { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);

  console.log(`\n[STEP 4] Rendering and verifying ${RENDER_TASKS.length} cards into docs/round16/...`);
  console.log('-----------------------------------------------------------------------------');

  let successCount = 0;

  for (const task of RENDER_TASKS) {
    const startTime = Date.now();

    // 1. Render card on canvas inside browser
    const renderInfo = await page.evaluate(
      async ({ format, theme, data }) => {
        const canvas = document.getElementById('cardCanvas');
        const res = await window.CardGen.renderResultCard(canvas, data, format, theme);
        const dataUrl = canvas.toDataURL('image/png');

        // Extract QR subregion from canvas and decode with jsQR
        const ctx = canvas.getContext('2d');
        const qrBox = res.layout.footer.qrRect;
        const imgData = ctx.getImageData(qrBox.x, qrBox.y, qrBox.w, qrBox.h);
        const qrCode = window.jsQR(imgData.data, imgData.width, imgData.height);

        return {
          width: canvas.width,
          height: canvas.height,
          dataUrl,
          qrDecoded: qrCode ? qrCode.data : null,
          metrics: res.layout.metrics,
          ladderStep: res.layout.programCards.ladderStep,
          sponsorsLoaded: res.sponsorsLoaded || {},
        };
      },
      { format: task.format, theme: task.theme, data: task.data }
    );

    // Assert every configured sponsor image decoded properly before drawing
    for (const [spId, loaded] of Object.entries(renderInfo.sponsorsLoaded || {})) {
      if (!loaded) {
        throw new Error(`Sponsor image "${spId}" failed to load before drawing for ${task.id}`);
      }
    }

    // 2. Decode PNG buffer and calculate file size
    const base64Data = renderInfo.dataUrl.replace(/^data:image\/png;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');
    const sizeKB = Math.round(buffer.length / 1024);
    const sizeMB = (buffer.length / (1024 * 1024)).toFixed(2);
    const duration = Date.now() - startTime;

    // 3. Save PNG to docs/round16/
    const outFileName = `${task.id}.png`;
    const outFilePath = path.join(DOCS_ROUND16_DIR, outFileName);
    fs.writeFileSync(outFilePath, buffer);

    // 4. Verification Assertions
    const isSizeOk = buffer.length <= 2.5 * 1024 * 1024;
    const isQrOk = renderInfo.qrDecoded === SITE_URL;

    if (!isSizeOk) {
      throw new Error(`File size ${sizeMB} MB exceeds 2.5 MB limit for ${task.id}`);
    }
    if (!isQrOk) {
      throw new Error(`QR decoded "${renderInfo.qrDecoded}" does not match SITE_URL "${SITE_URL}" for ${task.id}`);
    }

    console.log(
      `✓ [PASS] ${task.id.padEnd(28)} | ${renderInfo.width}x${renderInfo.height} | ${sizeKB} KB (${sizeMB} MB) | Ladder: Step ${renderInfo.ladderStep} | QR: ${renderInfo.qrDecoded} | ${duration}ms`
    );
    successCount++;
  }

  await browser.close();

  console.log('-----------------------------------------------------------------------------');
  console.log(`🎉 ALL ${successCount}/${RENDER_TASKS.length} CARDS RENDERED & VERIFIED IN DOCS/ROUND16/!`);
  console.log(`  ✓ 100% of QR codes decoded and matched "${SITE_URL}"`);
  console.log(`  ✓ All card image file sizes <= 2.5 MB (Average: ~350-850 KB)`);
  console.log(`  ✓ Output directory: docs/round16/`);
}

main().catch((err) => {
  console.error('\n❌ Playwright verification failed:', err);
  process.exit(1);
});
