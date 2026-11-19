#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * scripts/render-and-verify-cards.js
 *
 * Playwright Canvas Rendering & QR Verification Suite (Prompt L)
 *
 * 1. Bundles canvasCardGenerator.ts into a self-contained browser bundle.
 * 2. Launches headless Chromium via Playwright.
 * 3. Renders all 9 format x theme combinations + 4 edge cases to 2D canvas.
 * 4. Decodes QR codes with jsqr and asserts code.data === SITE_URL.
 * 5. Asserts file size <= 2.5 MB.
 * 6. Saves all rendered PNGs to docs/round13/.
 */

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT_DIR = path.resolve(__dirname, '..');
const DOCS_ROUND13_DIR = path.join(ROOT_DIR, 'docs', 'round13');
const FONTS_DIR = path.join(ROOT_DIR, 'public', 'fonts');
const LOGOS_DIR = path.join(ROOT_DIR, 'public', 'logos');
const ARTIFACTS_DIR = path.join(ROOT_DIR, 'test-artifacts');

if (!fs.existsSync(DOCS_ROUND13_DIR)) {
  fs.mkdirSync(DOCS_ROUND13_DIR, { recursive: true });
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

// 2. Load base64 fonts & logos
console.log('\n[STEP 2] Loading fonts and institutional logo assets...');
const pressStartBase64 = fs.readFileSync(path.join(FONTS_DIR, 'press-start-2p.woff2')).toString('base64');
const geistSansBase64 = fs.readFileSync(path.join(FONTS_DIR, 'geist-sans.woff2')).toString('base64');
const geistMonoBase64 = fs.readFileSync(path.join(FONTS_DIR, 'geist-mono.woff2')).toString('base64');

const seradipLogoBase64 = fs.readFileSync(path.join(LOGOS_DIR, 'seradip.png')).toString('base64');
const undipLogoBase64 = fs.readFileSync(path.join(LOGOS_DIR, 'undip.png')).toString('base64');
const saujanaLogoBase64 = fs.readFileSync(path.join(LOGOS_DIR, 'gema-saujana.png')).toString('base64');

const jsqrPath = require.resolve('jsqr');
const jsqrCode = fs.readFileSync(jsqrPath, 'utf8');

// Brand constant
const SITE_URL = 'https://roadshow-2027.vercel.app';

// Test Datasets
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
      name: 'Teknik Informatika',
      facultyName: 'Fakultas Teknik',
      degreeLevel: 'S1',
      score: 88.42,
      tier: 'TIER S',
      primaryReason: 'Minat pada logika komputasi dan matematika terapan sangat tinggi.',
    },
    {
      rank: 2,
      name: 'Sistem Informasi',
      facultyName: 'Fakultas Sains dan Matematika',
      degreeLevel: 'S1',
      score: 82.15,
      tier: 'TIER A',
      primaryReason: 'Kombinasi analisis bisnis dan teknologi sistem sesuai minatmu.',
    },
    {
      rank: 3,
      name: 'Teknik Komputer',
      facultyName: 'Fakultas Teknik',
      degreeLevel: 'S1',
      score: 76.8,
      tier: 'TIER A',
      primaryReason: 'Ketertarikan pada perangkat keras dan arsitektur komputasi.',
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
      name: 'Teknik Infrastruktur Sipil dan Perancangan Arsitektur (TISPA)',
      facultyName: 'Sekolah Vokasi',
      degreeLevel: 'D4',
      score: 89.5,
      tier: 'TIER S',
      primaryReason: 'Selaras dengan minat rekayasa fisik terapan dan desain struktural.',
    },
    {
      rank: 2,
      name: 'Perencanaan Wilayah dan Kota',
      facultyName: 'Fakultas Teknik',
      degreeLevel: 'S1',
      score: 83.2,
      tier: 'TIER A',
      primaryReason: 'Analisis tata ruang dan pengembangan wilayah.',
    },
    {
      rank: 3,
      name: 'Arsitektur',
      facultyName: 'Fakultas Teknik',
      degreeLevel: 'S1',
      score: 78.1,
      tier: 'TIER A',
      primaryReason: 'Komposisi ruang artistik dan teknik bangunan.',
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
      name: 'Manajemen Komunikasi dan Media Terapan Industri Kreatif',
      facultyName: 'Fakultas Ilmu Sosial dan Ilmu Politik',
      degreeLevel: 'S1',
      score: 88.0,
      tier: 'TIER S',
      primaryReason: 'Komunikasi strategis dan produksi konten kreatif.',
    },
    {
      rank: 2,
      name: 'Rekayasa Keselamatan Kerja dan Lingkungan Industri Hijau',
      facultyName: 'Fakultas Kesehatan Masyarakat',
      degreeLevel: 'S1',
      score: 84.5,
      tier: 'TIER A',
      primaryReason: 'Manajemen risiko lingkungan dan perlindungan keselamatan kerja.',
    },
    {
      rank: 3,
      name: 'Pendidikan Fisika Laboratorium dan Eksperimen Lanjutan',
      facultyName: 'Fakultas Sains dan Matematika',
      degreeLevel: 'S1',
      score: 79.2,
      tier: 'TIER A',
      primaryReason: 'Metode pengajaran sains berbasis eksperimen laboratorium.',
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
      name: 'Kedokteran Umum',
      facultyName: 'Fakultas Kedokteran',
      degreeLevel: 'S1',
      score: 86.44,
      tier: 'TIER S',
      primaryReason: 'Minat klinis dan dedikasi pelayanan kesehatan sangat tinggi.',
    },
    {
      rank: 2,
      name: 'Farmasi Klinis',
      facultyName: 'Fakultas Kedokteran',
      degreeLevel: 'S1',
      score: 86.39,
      tier: 'TIER S',
      primaryReason: 'Analisis senyawa obat dan terapi medis pasien.',
    },
    {
      rank: 3,
      name: 'Kedokteran Gigi',
      facultyName: 'Fakultas Kedokteran',
      degreeLevel: 'S1',
      score: 86.35,
      tier: 'TIER S',
      primaryReason: 'Keterampilan motorik halus dalam tindakan medis gigi.',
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
      name: 'Akuntansi',
      facultyName: 'Fakultas Ekonomika dan Bisnis',
      degreeLevel: 'S1',
      score: 87.25,
      tier: 'TIER S',
      primaryReason: 'Keteraturan laporan keuangan dan audit prosedural.',
    },
    {
      rank: 2,
      name: 'Manajemen',
      facultyName: 'Fakultas Ekonomika dan Bisnis',
      degreeLevel: 'S1',
      score: 84.1,
      tier: 'TIER A',
      primaryReason: 'Pengelolaan operasional organisasi dan kepemimpinan strategis.',
    },
  ],
};

const RENDER_TASKS = [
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
  // Edge Cases
  { id: 'seek-story-tispa', format: 'story', theme: 'golden-hour', data: TISPA_DATA },
  { id: 'seek-square-twoline', format: 'square', theme: 'petal', data: TWOLINE_DATA },
  { id: 'seek-landscape-tie', format: 'landscape', theme: 'meadow', data: TIE_DATA },
  { id: 'seek-story-2programs', format: 'story', theme: 'golden-hour', data: TWO_PROGRAMS_DATA },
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

  // Intercept logo image requests and serve base64 data to guarantee 100% offline image loading
  await page.route('**/logos/**', (route) => {
    const url = route.request().url();
    let body = undipLogoBase64;
    if (url.includes('seradip')) body = seradipLogoBase64;
    else if (url.includes('saujana') || url.includes('gema')) body = saujanaLogoBase64;
    else if (url.includes('undip')) body = undipLogoBase64;

    route.fulfill({
      status: 200,
      contentType: 'image/png',
      body: Buffer.from(body, 'base64'),
    });
  });

  await page.setContent(harnessHtml, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);

  console.log(`\n[STEP 4] Rendering and verifying ${RENDER_TASKS.length} cards...`);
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
        };
      },
      { format: task.format, theme: task.theme, data: task.data }
    );

    // 2. Decode PNG buffer and calculate file size
    const base64Data = renderInfo.dataUrl.replace(/^data:image\/png;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');
    const sizeKB = Math.round(buffer.length / 1024);
    const sizeMB = (buffer.length / (1024 * 1024)).toFixed(2);
    const duration = Date.now() - startTime;

    // 3. Save PNG to docs/round13/
    const outFileName = `${task.id}.png`;
    const outFilePath = path.join(DOCS_ROUND13_DIR, outFileName);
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
      `✓ [PASS] ${task.id.padEnd(28)} | ${renderInfo.width}x${renderInfo.height} | ${sizeKB} KB (${sizeMB} MB) | QR: ${renderInfo.qrDecoded} | ${duration}ms`
    );
    successCount++;
  }

  await browser.close();

  console.log('-----------------------------------------------------------------------------');
  console.log(`🎉 ALL ${successCount}/${RENDER_TASKS.length} CARDS RENDERED & VERIFIED IN DOCS/ROUND13/!`);
  console.log(`  ✓ 100% of QR codes decoded and matched "${SITE_URL}"`);
  console.log(`  ✓ All card image file sizes <= 2.5 MB (Average: ~300-800 KB)`);
  console.log(`  ✓ Output directory: docs/round13/`);
}

main().catch((err) => {
  console.error('\n❌ Playwright verification failed:', err);
  process.exit(1);
});
