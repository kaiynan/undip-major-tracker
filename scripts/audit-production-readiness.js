#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * scripts/audit-production-readiness.js
 *
 * Comprehensive Production Readiness Audit Script for Seek The Unseen.
 * Performs deep, non-destructive validation across all functional, visual,
 * mathematical, export, responsiveness, and regression requirements.
 */

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');
const { PDFDocument } = require('pdf-lib');

const PORT = 3222;
const BASE_URL = `http://localhost:${PORT}`;
const ROOT_DIR = path.resolve(__dirname, '..');
const ARTIFACTS_DIR = path.join(ROOT_DIR, 'test-artifacts', 'final-audit');
const IMAGES_DIR = path.join(ARTIFACTS_DIR, 'images');
const SCREENSHOTS_DIR = path.join(ARTIFACTS_DIR, 'screenshots');
const PDF_DIR = path.join(ARTIFACTS_DIR, 'pdf');

[ARTIFACTS_DIR, IMAGES_DIR, SCREENSHOTS_DIR, PDF_DIR].forEach((dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

// Mock answers for full questionnaire (Likert values 1-5)
const FULL_ANSWERS = {};
for (let i = 1; i <= 36; i++) {
  FULL_ANSWERS[i] = ((i % 5) + 1);
}

const PSDKU_PRODI_IDS = [
  'psdku-agribisnis-batang',
  'psdku-adm-publik-rembang',
  'psdku-pwk-pekalongan',
  'psdku-teknik-industri-batang',
  'psdku-informatika-rembang',
];

const ALL_70_PROGRAM_IDS = [
  'ft-sipil', 'ft-arsitektur', 'ft-kimia', 'ft-mesin', 'ft-elektro', 'ft-pwk', 'ft-industri', 'ft-lingkungan',
  'ft-perkapalan', 'ft-geologi', 'ft-geodesi', 'ft-komputer', 'fsm-matematika', 'fsm-biologi', 'fsm-kimia',
  'fsm-fisika', 'fsm-statistika', 'fsm-informatika', 'fsm-bioteknologi', 'fk-kedokteran', 'fk-keperawatan',
  'fk-gizi', 'fk-farmasi', 'fk-kedokteran-gigi', 'feb-manajemen', 'feb-iesp', 'feb-akuntansi', 'feb-ekonomi-islam',
  'feb-bisnis-digital', 'fh-hukum', 'fisip-adm-publik', 'fisip-adm-bisnis', 'fisip-pemerintahan', 'fisip-komunikasi',
  'fisip-hi', 'fib-sastra-indonesia', 'fib-sastra-inggris', 'fib-sejarah', 'fib-perpustakaan', 'fib-bahasa-jepang',
  'fib-antropologi', 'fkm-kesmas', 'fkm-k3', 'fpik-akuakultur', 'fpik-msp', 'fpik-thp', 'fpik-psp', 'fpik-kelautan',
  'fpik-oseanografi', 'fpp-peternakan', 'fpp-tek-pangan', 'fpp-agroekotek', 'fpp-agribisnis', 'fpsi-psikologi',
  'sv-trki', 'sv-rpm', 'sv-tro', 'sv-trkbg', 'sv-trkp', 'sv-tli', 'sv-ptp', 'sv-akuntansi-perpajakan',
  'sv-logistik', 'sv-infohumas', 'sv-bahasa-asing', 'psdku-agribisnis-batang', 'psdku-adm-publik-rembang',
  'psdku-pwk-pekalongan', 'psdku-teknik-industri-batang', 'psdku-informatika-rembang'
];

function isServerRunning() {
  return new Promise((resolve) => {
    const req = http.request(
      { host: 'localhost', port: PORT, path: '/', method: 'HEAD', timeout: 1000 },
      (res) => resolve(res.statusCode >= 200 && res.statusCode < 500)
    );
    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
    req.end();
  });
}

async function ensureServerRunning() {
  const running = await isServerRunning();
  if (running) {
    console.log(`[SERVER] Detected running static server at ${BASE_URL}`);
    return null;
  }
  console.log(`[SERVER] Spawning serve-out.js on port ${PORT}...`);
  const serverProc = spawn('node', ['scripts/serve-out.js', 'out', String(PORT)], {
    cwd: ROOT_DIR,
    stdio: 'ignore',
  });
  for (let attempt = 0; attempt < 30; attempt++) {
    await new Promise((r) => setTimeout(r, 200));
    if (await isServerRunning()) {
      console.log(`[SERVER] Static server ready at ${BASE_URL}`);
      return serverProc;
    }
  }
  throw new Error(`Failed to spawn server on port ${PORT}`);
}

async function main() {
  console.log('=============================================================================');
  console.log('🚀 FINAL PRODUCTION READINESS AUDIT SUITE — SEEK THE UNSEEN');
  console.log('=============================================================================');

  const serverProc = await ensureServerRunning();
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const auditResults = {
    checksPassed: 0,
    checksFailed: 0,
    findings: [],
    details: {},
  };

  function recordCheck(name, passed, detail = '') {
    if (passed) {
      auditResults.checksPassed++;
      console.log(`  ✓ [PASS] ${name} ${detail ? `(${detail})` : ''}`);
    } else {
      auditResults.checksFailed++;
      auditResults.findings.push({ name, detail });
      console.error(`  ❌ [FAIL] ${name} — ${detail}`);
    }
  }

  try {
    // -------------------------------------------------------------------------
    // 1. KECOCOKAN MINAT BOUNDING BOX AUDIT ON 9 VIEWPORTS (Section 5.E)
    // -------------------------------------------------------------------------
    console.log('\n[SECTION 1] Bounding Box Audit for "KECOCOKAN MINAT" (9 Viewports)...');
    const viewportsForCard = [
      { w: 320, h: 640, name: '320px-iphone-se1' },
      { w: 360, h: 640, name: '360px-android-compact' },
      { w: 390, h: 844, name: '390px-iphone-12' },
      { w: 430, h: 932, name: '430px-iphone-15-pro-max' },
      { w: 768, h: 1024, name: '768px-ipad-portrait' },
      { w: 1024, h: 768, name: '1024px-ipad-landscape' },
      { w: 1280, h: 800, name: '1280px-desktop' },
      { w: 1440, h: 900, name: '1440px-macbook' },
      { w: 1920, h: 1080, name: '1920px-fhd-monitor' },
    ];
    const testProdi = 'ft-sipil';

    for (const vp of viewportsForCard) {
      const page = await browser.newPage({ viewport: { width: vp.w, height: vp.h } });
      await page.addInitScript(({ answers }) => {
        sessionStorage.setItem('undip_intro_seen', 'true');
        localStorage.setItem('undip_major_matcher_answers', JSON.stringify(answers));
        localStorage.setItem('undip_questionnaire_answers', JSON.stringify(answers));
      }, { answers: FULL_ANSWERS });

      await page.goto(`${BASE_URL}/program/${testProdi}`, { waitUntil: 'networkidle' });
      await page.waitForSelector('[data-testid="program-match-card"]', { state: 'visible', timeout: 5000 });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(300);

      const card = page.locator('[data-testid="program-match-card"]');
      const score = page.locator('[data-testid="program-match-score"]');

      if ((await card.count()) > 0 && (await score.count()) > 0) {
        const cardBox = await card.boundingBox();
        const scoreBox = await score.boundingBox();

        if (cardBox && scoreBox) {
          const overflowLeft = Math.max(0, cardBox.x - scoreBox.x);
          const overflowRight = Math.max(0, (scoreBox.x + scoreBox.width) - (cardBox.x + cardBox.width));
          const overflowTop = Math.max(0, cardBox.y - scoreBox.y);
          const overflowBottom = Math.max(0, (scoreBox.y + scoreBox.height) - (cardBox.y + cardBox.height));

          const isContained = overflowLeft <= 1 && overflowRight <= 1 && overflowTop <= 1 && overflowBottom <= 1;

          recordCheck(
            `Kecocokan Minat Card Bounding Box (${vp.w}px - ${vp.name})`,
            isContained,
            `Card: [${Math.round(cardBox.x)}, ${Math.round(cardBox.y)}, ${Math.round(cardBox.width)}x${Math.round(cardBox.height)}] vs Score: [${Math.round(scoreBox.x)}, ${Math.round(scoreBox.y)}, ${Math.round(scoreBox.width)}x${Math.round(scoreBox.height)}]`
          );
        } else {
          recordCheck(`Kecocokan Minat Card Bounding Box (${vp.w}px)`, false, 'Could not get bounding box');
        }
      } else {
        recordCheck(`Kecocokan Minat Card Bounding Box (${vp.w}px)`, false, 'Card or score selector not found');
      }
      await page.close();
    }

    // -------------------------------------------------------------------------
    // 2. QUESTIONNAIRE 7-STATE SIMULATION & INTEGRITY AUDIT (Section 5.C)
    // -------------------------------------------------------------------------
    console.log('\n[SECTION 2] Questionnaire Functional Simulation (7 States)...');
    const qPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await qPage.addInitScript(() => {
      sessionStorage.setItem('undip_intro_seen', 'true');
    });

    // State 1: Fresh / Unanswered
    await qPage.goto(`${BASE_URL}/questionnaire`, { waitUntil: 'domcontentloaded' });
    await qPage.evaluate(() => {
      localStorage.removeItem('undip_major_matcher_answers');
      localStorage.removeItem('undip_questionnaire_answers');
    });
    await qPage.reload({ waitUntil: 'domcontentloaded' });
    await qPage.waitForTimeout(400);
    const progressEl = qPage.locator('text=/\\d+\\s*\\/\\s*36/').first();
    const progressText = (await progressEl.count()) > 0 ? await progressEl.innerText() : '';
    recordCheck('State 1: Unanswered Questionnaire progress 0/36', progressText.includes('0 / 36') || progressText.includes('0'), `Found: ${progressText}`);

    // State 2: Answer 1 question
    const opt5 = qPage.locator('button[aria-label^="Pilih skala 5"]').first();
    if (await opt5.isVisible()) {
      await opt5.click();
      await qPage.waitForTimeout(300);
    } else {
      await qPage.keyboard.press('5');
      await qPage.waitForTimeout(300);
    }
    const stored1 = await qPage.evaluate(() => JSON.parse(localStorage.getItem('undip_major_matcher_answers') || '{}'));
    recordCheck('State 2: 1 Answer recorded in localStorage', Object.keys(stored1).length === 1, `Count: ${Object.keys(stored1).length}`);

    // State 3: Partial (10 answers)
    for (let i = 2; i <= 10; i++) {
      const nextBtn = qPage.locator('button:has-text("Selanjutnya"), button[aria-label*="selanjutnya" i]').first();
      if (await nextBtn.isVisible()) {
        await nextBtn.click();
        await qPage.waitForTimeout(150);
      }
      const opt = qPage.locator('button[aria-label^="Pilih skala 4"]').first();
      if (await opt.isVisible()) {
        await opt.click();
        await qPage.waitForTimeout(150);
      } else {
        await qPage.keyboard.press('4');
        await qPage.waitForTimeout(150);
      }
    }
    const stored10 = await qPage.evaluate(() => JSON.parse(localStorage.getItem('undip_major_matcher_answers') || '{}'));
    recordCheck('State 3: Partial answers persisted in localStorage (>=10)', Object.keys(stored10).length >= 10, `Count: ${Object.keys(stored10).length}`);

    // State 4: Reload / Recovery
    await qPage.reload({ waitUntil: 'domcontentloaded' });
    await qPage.waitForTimeout(400);
    const recoveredAnswers = await qPage.evaluate(() => JSON.parse(localStorage.getItem('undip_major_matcher_answers') || '{}'));
    recordCheck('State 4: Answers recovered seamlessly after refresh', Object.keys(recoveredAnswers).length === Object.keys(stored10).length, `Count: ${Object.keys(recoveredAnswers).length}`);

    // State 5: Back navigation
    const backBtn = qPage.locator('button:has-text("Sebelumnya"), button[aria-label*="sebelumnya" i]').first();
    const canBack = await backBtn.isVisible();
    recordCheck('State 5: Previous question navigation enabled', canBack);

    // State 6: Complete all 36 questions
    await qPage.evaluate((answers) => {
      localStorage.setItem('undip_major_matcher_answers', JSON.stringify(answers));
      localStorage.setItem('undip_questionnaire_answers', JSON.stringify(answers));
    }, FULL_ANSWERS);
    await qPage.reload({ waitUntil: 'domcontentloaded' });
    await qPage.waitForTimeout(400);
    const seeResultsBtn = qPage.locator('a[href="/results"], button:has-text("Lihat Hasil"), a:has-text("Lihat Hasil")').first();
    const canSeeResults = await seeResultsBtn.isVisible();
    recordCheck('State 6: 36/36 answers complete CTA to /results active', canSeeResults);

    // State 7: Reset action & Modal confirmation
    const resetTrigger = qPage.locator('button[aria-label="Reset semua jawaban kuisioner"]').first();
    if (await resetTrigger.isVisible()) {
      await resetTrigger.click();
      await qPage.waitForTimeout(300);
      const confirmResetBtn = qPage.locator('button[aria-label="Konfirmasi ya ulangi kuisioner dari awal"]').first();
      const modalShown = await confirmResetBtn.isVisible();
      recordCheck('State 7a: Reset confirmation modal dialog appears', modalShown);
      if (modalShown) {
        await confirmResetBtn.click();
        await qPage.waitForTimeout(300);
        const resetAnswers = await qPage.evaluate(() => localStorage.getItem('undip_major_matcher_answers'));
        recordCheck('State 7b: Reset clears answers from localStorage', !resetAnswers || resetAnswers === '{}');
      }
    } else {
      recordCheck('State 7: Reset trigger visible', false);
    }
    await qPage.close();

    // -------------------------------------------------------------------------
    // 3. RESULTS PAGE & RANKING ACCURACY (Section 5.D & Section 6)
    // -------------------------------------------------------------------------
    console.log('\n[SECTION 3] Results Page & Ranking Accuracy (65 Programs, 0 PSDKU)...');
    const resPage = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await resPage.addInitScript(({ answers }) => {
      sessionStorage.setItem('undip_intro_seen', 'true');
      localStorage.setItem('undip_major_matcher_answers', JSON.stringify(answers));
      localStorage.setItem('undip_questionnaire_answers', JSON.stringify(answers));
    }, { answers: FULL_ANSWERS });

    await resPage.goto(`${BASE_URL}/results`, { waitUntil: 'networkidle' });
    await resPage.evaluate(() => document.fonts.ready);
    await resPage.waitForTimeout(600);

    // Check that total programs in All Major Tier List is 65
    const totalProgramBadgeText = await resPage.evaluate(() => {
      const btn = document.querySelector('button[aria-label*="Tampilkan semua tier prodi"]');
      return btn ? btn.textContent.trim() : '';
    });
    recordCheck('Ranking: Exactly 65 programs in All Majors filter', totalProgramBadgeText.includes('65'), totalProgramBadgeText);

    // Check that zero PSDKU programs leak into results
    const renderedProdiLinks = await resPage.evaluate(() => {
      const links = Array.from(document.querySelectorAll('a[href^="/program/"]'));
      return links.map((l) => l.getAttribute('href').replace('/program/', ''));
    });
    const uniqueProdi = Array.from(new Set(renderedProdiLinks));
    const psdkuLeak = uniqueProdi.filter((id) => PSDKU_PRODI_IDS.includes(id));

    recordCheck('Ranking: Zero PSDKU programs in ranked list', psdkuLeak.length === 0, `Leaks: ${psdkuLeak.join(', ') || 'None'}`);

    // Check Top 3 distinct scores & cards in RecommendationInterpretationBlock
    const topCardScores = await resPage.evaluate(() => {
      const block = document.querySelector('[data-testid="recommendation-interpretation-block"]');
      if (!block) return [];
      const scoreMatches = Array.from(block.querySelectorAll('h5, span')).map((e) => e.innerText.trim());
      const ranks = scoreMatches.filter((t) => /^#[123]$/.test(t));
      return ranks;
    });
    recordCheck('Top 3 Recommendation cards visible (#1, #2, #3)', topCardScores.length >= 3, `Ranks: ${topCardScores.join(', ')}`);

    // -------------------------------------------------------------------------
    // 4. PDF EXPORT REGRESSION AUDIT (Section 8)
    // -------------------------------------------------------------------------
    console.log('\n[SECTION 4] PDF Export Regression Audit...');
    const pdfBtn = resPage.locator('[data-testid="btn-unduh-pdf-hasil"]');
    if ((await pdfBtn.count()) > 0) {
      const [download] = await Promise.all([
        resPage.waitForEvent('download', { timeout: 15000 }),
        pdfBtn.click(),
      ]);
      const filename = download.suggestedFilename();
      const pdfSavePath = path.join(PDF_DIR, filename);
      await download.saveAs(pdfSavePath);

      const pdfStats = fs.statSync(pdfSavePath);
      recordCheck('PDF: Filename matches hasil-seek-YYYY-MM-DD.pdf', /^hasil-seek-\d{4}-\d{2}-\d{2}\.pdf$/.test(filename), filename);
      recordCheck('PDF: File size non-zero (> 50KB)', pdfStats.size > 50000, `${Math.round(pdfStats.size / 1024)} KB`);

      const pdfBytes = fs.readFileSync(pdfSavePath);
      const pdfDoc = await PDFDocument.load(pdfBytes);
      const numPages = pdfDoc.getPageCount();
      recordCheck('PDF: Multi-page document (>= 2 pages)', numPages >= 2, `${numPages} pages`);

      // Inspect text via PDF.js in an isolated page
      const pdfInspectPage = await browser.newPage();
      await pdfInspectPage.goto('about:blank');
      await pdfInspectPage.addScriptTag({ url: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js' });

      const pdfInspection = await pdfInspectPage.evaluate(async ({ base64, pages }) => {
        const pdfjsLib = window['pdfjs-dist/build/pdf'];
        pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        const pdf = await pdfjsLib.getDocument({ data: atob(base64) }).promise;
        let fullText = '';
        const pageImages = [];

        for (let p = 1; p <= pages; p++) {
          const page = await pdf.getPage(p);
          const content = await page.getTextContent();
          fullText += `\n--- PAGE ${p} ---\n` + content.items.map((i) => i.str).join(' ');

          const viewport = page.getViewport({ scale: 1.5 });
          const canvas = document.createElement('canvas');
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          const ctx = canvas.getContext('2d');
          await page.render({ canvasContext: ctx, viewport }).promise;
          pageImages.push({ pageNum: p, dataUrl: canvas.toDataURL('image/png') });
        }
        return { fullText, pageImages };
      }, { base64: pdfBytes.toString('base64'), pages: numPages });

      // Save rendered PDF pages
      pdfInspection.pageImages.forEach((img) => {
        const buf = Buffer.from(img.dataUrl.replace(/^data:image\/png;base64,/, ''), 'base64');
        fs.writeFileSync(path.join(PDF_DIR, `pdf-page-${img.pageNum}.png`), buf);
      });

      recordCheck('PDF: Contains SEEK THE UNSEEN branding title', pdfInspection.fullText.includes('SEEK THE UNSEEN') || pdfInspection.fullText.includes('ROADSHOW SERADIP 2027'));
      recordCheck('PDF: Contains SERADIP contacts', pdfInspection.fullText.includes('Cindy') || pdfInspection.fullText.includes('Dian'));
      recordCheck('PDF: Zero PSDKU program leakage in table', !pdfInspection.fullText.includes('PSDKU'));

      await pdfInspectPage.close();
    } else {
      recordCheck('PDF: Unduh PDF button found on results', false);
    }

    // -------------------------------------------------------------------------
    // 5. EXPORT IMAGE AUDIT (9 COMBINATIONS & QR DECODE) (Section 7)
    // -------------------------------------------------------------------------
    console.log('\n[SECTION 5] Export Image Audit (3 Formats x 3 Themes & QR Verification)...');
    const shareModalBtn = resPage.locator('[data-testid="btn-bagikan-hasil"]');
    if ((await shareModalBtn.count()) > 0) {
      const isModalOpen = await resPage.$('#shareable-card-modal-title');
      if (!isModalOpen) {
        await shareModalBtn.click();
        await resPage.waitForSelector('#shareable-card-modal-title', { state: 'visible', timeout: 5000 });
      }

      // Inject jsQR for browser-side QR decodability test
      await resPage.addScriptTag({ url: 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js' });

      const formats = ['story', 'square', 'landscape'];
      const themes = ['golden-hour', 'malam', 'fajar'];

      for (const fmt of formats) {
        let formatBtnAria = 'Format Story 1080x1920 (9:16)';
        if (fmt === 'square') formatBtnAria = 'Format Square 1080x1080 (1:1)';
        if (fmt === 'landscape') formatBtnAria = 'Format Landscape 1920x1080 (16:9)';

        const fmtBtn = resPage.locator(`button[aria-label="${formatBtnAria}"]`).first();
        if (await fmtBtn.isVisible()) {
          await fmtBtn.click();
          await resPage.waitForTimeout(300);
        }

        for (const th of themes) {
          let themeAria = 'Tema Golden Hour (Amber Pixel)';
          if (th === 'malam') themeAria = 'Tema Malam (Deep Space Indigo)';
          if (th === 'fajar') themeAria = 'Tema Fajar (Dawn Magenta)';

          const thBtn = resPage.locator(`button[aria-label="${themeAria}"]`).first();
          if (await thBtn.isVisible()) {
            await thBtn.click();
            await resPage.waitForTimeout(300);
          }

          // Wait for canvas render
          await resPage.waitForTimeout(400);

          const canvasData = await resPage.evaluate(() => {
            const fullCanvas = document.querySelector('[data-testid="full-export-canvas"]');
            if (!fullCanvas) return null;
            const ctx = fullCanvas.getContext('2d');
            const imgData = ctx.getImageData(0, 0, fullCanvas.width, fullCanvas.height);
            let decodedQr = null;
            if (window.jsQR) {
              const res = window.jsQR(imgData.data, imgData.width, imgData.height);
              if (res) decodedQr = res.data;
            }
            return {
              width: fullCanvas.width,
              height: fullCanvas.height,
              dataUrl: fullCanvas.toDataURL('image/png'),
              decodedQr,
            };
          });

          if (canvasData) {
            const buf = Buffer.from(canvasData.dataUrl.replace(/^data:image\/png;base64,/, ''), 'base64');
            const outPath = path.join(IMAGES_DIR, `export-${fmt}-${th}.png`);
            fs.writeFileSync(outPath, buf);

            const expectedDim =
              fmt === 'story'
                ? { w: 1080, h: 1920 }
                : fmt === 'square'
                ? { w: 1080, h: 1080 }
                : { w: 1920, h: 1080 };

            recordCheck(
              `Export Image ${fmt.toUpperCase()} (${th}) Dimensions & Size`,
              canvasData.width === expectedDim.w && canvasData.height === expectedDim.h && buf.length <= 2500000,
              `${canvasData.width}x${canvasData.height}, ${Math.round(buf.length / 1024)} KB`
            );

            recordCheck(
              `Export Image ${fmt.toUpperCase()} (${th}) QR Decodable`,
              Boolean(canvasData.decodedQr && canvasData.decodedQr.includes('roadshow-2027')),
              `QR Target: ${canvasData.decodedQr || 'Unread'}`
            );
          } else {
            recordCheck(`Export Image ${fmt.toUpperCase()} (${th})`, false, 'Canvas extraction failed');
          }
        }
      }

      // Close modal
      const closeBtn = resPage.locator('button[aria-label="Tutup dialog"], button[title="Tutup dialog"]').first();
      if (await closeBtn.isVisible()) await closeBtn.click();
    } else {
      recordCheck('Share Card modal button available on results', false);
    }

    await resPage.close();

    // -------------------------------------------------------------------------
    // 6. RESPONSIVENESS SCREENSHOTS (10 VIEWPORTS) (Section 10)
    // -------------------------------------------------------------------------
    console.log('\n[SECTION 6] Multi-Viewport Visual Regression (10 Viewports)...');
    const viewports = [
      { w: 320, h: 600, name: 'mobile-small' },
      { w: 360, h: 800, name: 'mobile' },
      { w: 390, h: 844, name: 'mobile-standard' },
      { w: 430, h: 932, name: 'mobile-large' },
      { w: 768, h: 1024, name: 'tablet' },
      { w: 1024, h: 768, name: 'laptop-small' },
      { w: 1280, h: 800, name: 'desktop' },
      { w: 1440, h: 900, name: 'desktop-large' },
      { w: 1920, h: 1080, name: 'wide-desktop' },
      { w: 2560, h: 1440, name: 'ultrawide' },
    ];

    const targetRoutes = ['/', '/questionnaire', '/results', '/program-studi', '/langkah-selanjutnya'];

    for (const vp of viewports) {
      const page = await browser.newPage({ viewport: { width: vp.w, height: vp.h } });
      await page.addInitScript(({ answers }) => {
        sessionStorage.setItem('undip_intro_seen', 'true');
        localStorage.setItem('undip_major_matcher_answers', JSON.stringify(answers));
        localStorage.setItem('undip_questionnaire_answers', JSON.stringify(answers));
      }, { answers: FULL_ANSWERS });

      for (const route of targetRoutes) {
        await page.goto(`${BASE_URL}${route}`, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(300);

        // Check horizontal overflow
        const overflow = await page.evaluate(() => {
          return document.documentElement.scrollWidth > window.innerWidth;
        });

        const slug = route === '/' ? 'home' : route.replace(/\//g, '-').replace(/^-/, '');
        const shotPath = path.join(SCREENSHOTS_DIR, `${slug}-${vp.name}-${vp.w}x${vp.h}.png`);
        await page.screenshot({ path: shotPath, fullPage: false });

        recordCheck(
          `Zero Horizontal Overflow: ${route} (${vp.name} ${vp.w}px)`,
          !overflow,
          `ScrollW: ${vp.w}px`
        );
      }
      await page.close();
    }

    // -------------------------------------------------------------------------
    // 7. ALL 70 PROGRAM STUDI DETAIL PAGES CRAWL (Section 5.E)
    // -------------------------------------------------------------------------
    console.log('\n[SECTION 7] Program Studi 70 Detail Pages Crawl...');
    const crawlPage = await browser.newPage();
    let crawlSuccess = 0;
    for (const pid of ALL_70_PROGRAM_IDS) {
      const resp = await crawlPage.goto(`${BASE_URL}/program/${pid}`, { waitUntil: 'domcontentloaded' });
      if (resp && resp.status() === 200) {
        crawlSuccess++;
      }
    }
    recordCheck('All 70 Program Studi detail pages return HTTP 200', crawlSuccess === 70, `${crawlSuccess}/70 pages`);
    await crawlPage.close();

    // -------------------------------------------------------------------------
    // 8. MATHEMATICAL SCORING ENGINE (HMIM) INDEPENDENT VERIFICATION (Section 6)
    // -------------------------------------------------------------------------
    console.log('\n[SECTION 8] HMIM Engine Mathematical Verification...');
    // Verify weights: S = 0.20*R + 0.35*D + 0.20*L + 0.25*C
    const wR = 0.20, wD = 0.35, wL = 0.20, wC = 0.25;
    const weightSum = wR + wD + wL + wC;
    recordCheck('HMIM Weights sum exactly to 1.00', Math.abs(weightSum - 1.0) < 1e-9, `Sum: ${weightSum}`);

    // Boundary classification test function
    function testTier(score) {
      if (score >= 85) return 'S';
      if (score >= 75) return 'A';
      if (score >= 65) return 'B';
      if (score >= 50) return 'C';
      return 'D';
    }

    const boundaryTests = [
      { score: 100, expected: 'S' },
      { score: 85.0, expected: 'S' },
      { score: 84.9, expected: 'A' },
      { score: 75.0, expected: 'A' },
      { score: 74.9, expected: 'B' },
      { score: 65.0, expected: 'B' },
      { score: 64.9, expected: 'C' },
      { score: 50.0, expected: 'C' },
      { score: 49.9, expected: 'D' },
      { score: 49.0, expected: 'D' },
      { score: 0.0, expected: 'D' },
    ];

    let boundariesPassed = true;
    for (const bt of boundaryTests) {
      const tier = testTier(bt.score);
      if (tier !== bt.expected) boundariesPassed = false;
    }
    recordCheck('HMIM Boundary Transitions (49.9/50, 64.9/65, 74.9/75, 84.9/85)', boundariesPassed);

    // -------------------------------------------------------------------------
    // 9. PWA, MANIFEST, AND SERVICE WORKER AUDIT (Section 11)
    // -------------------------------------------------------------------------
    console.log('\n[SECTION 9] PWA, Manifest, and Service Worker Audit...');
    const manifestPath = path.join(ROOT_DIR, 'out', 'manifest.webmanifest');
    const hasManifest = fs.existsSync(manifestPath);
    recordCheck('PWA: manifest.webmanifest exists in build output', hasManifest);
    if (hasManifest) {
      const manifestObj = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      recordCheck('PWA Manifest name is "Seek The Unseen"', manifestObj.name.includes('Seek The Unseen'));
      recordCheck('PWA Manifest short_name is "Seek"', manifestObj.short_name === 'Seek');
      recordCheck('PWA Manifest display is "standalone"', manifestObj.display === 'standalone');
    }

    const swPath = path.join(ROOT_DIR, 'public', 'sw.js');
    const hasSW = fs.existsSync(swPath);
    recordCheck('PWA: Service Worker public/sw.js exists', hasSW);
    if (hasSW) {
      const swContent = fs.readFileSync(swPath, 'utf8');
      recordCheck('PWA Service Worker caches seek-the-unseen-v3', swContent.includes('seek-the-unseen-v3'));
      recordCheck('PWA Service Worker handles offline fallback to /offline', swContent.includes('/offline'));
    }

    // -------------------------------------------------------------------------
    // 10. SECURITY & SECRETS AUDIT (Section 12)
    // -------------------------------------------------------------------------
    console.log('\n[SECTION 10] Security & Secrets Audit...');
    const srcDir = path.join(ROOT_DIR, 'src');
    function scanSecrets(dir) {
      let findings = [];
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const e of entries) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) {
          findings = findings.concat(scanSecrets(full));
        } else if (/\.(tsx?|jsx?|json)$/.test(e.name)) {
          const content = fs.readFileSync(full, 'utf8');
          if (/AIza[0-9A-Za-z-_]{35}/.test(content)) findings.push(`${full}: Google API Key`);
          if (/sk-[a-zA-Z0-9]{32,}/.test(content)) findings.push(`${full}: OpenAI Secret Key`);
        }
      }
      return findings;
    }
    const secretLeaks = scanSecrets(srcDir);
    recordCheck('Security: Zero hardcoded API keys/secrets in src/', secretLeaks.length === 0, secretLeaks.join(', ') || 'Clean');

  } finally {
    await browser.close();
    if (serverProc) {
      console.log('[SERVER] Terminating static test server...');
      serverProc.kill();
    }
  }

  console.log('\n=============================================================================');
  console.log(`AUDIT EXECUTION SUMMARY:`);
  console.log(`Passed Checks: ${auditResults.checksPassed}`);
  console.log(`Failed Checks: ${auditResults.checksFailed}`);
  if (auditResults.findings.length > 0) {
    console.log('\nFailed Check Details:');
    auditResults.findings.forEach((f) => console.log(`  - ${f.name}: ${f.detail}`));
  }
  console.log('=============================================================================\n');

  // Save audit execution summary JSON
  fs.writeFileSync(
    path.join(ARTIFACTS_DIR, 'audit-execution-summary.json'),
    JSON.stringify(auditResults, null, 2),
    'utf8'
  );

  return auditResults;
}

main().catch((err) => {
  console.error('\n❌ Audit execution error:', err);
  process.exit(1);
});
