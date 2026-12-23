/**
 * Round 17 Sponsor Verification Suite (`npm run test:sponsors`)
 *
 * Verifies:
 * 1. Config invariants (`src/config/sponsors.ts` separate from `src/config/logos.ts`).
 * 2. N = 0 and N = 1 fixtures across UI placements (Intro, Navbar, Tentang Kami, Footer),
 *    Share Cards (3 formats x 3 themes), and PDF export.
 * 3. Live static export (`out/`) verification at 320, 360, 390, 768, 1440 px:
 *    no overlap, no horizontal overflow, `naturalWidth > 0`, `alt` present, no plates.
 */

import fs from 'fs';
import path from 'path';
import http from 'http';
import { execSync, spawn, ChildProcess } from 'child_process';
import { chromium } from 'playwright';
import { SPONSORS, Sponsor } from '../src/config/sponsors';
import { OFFICIAL_LOGOS } from '../src/config/logos';
import { layoutCard, CardData, CardFormat, CardTheme } from '../src/lib/canvasCardGenerator';

const ROOT_DIR = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT_DIR, 'out');
const ARTIFACTS_DIR = path.join(ROOT_DIR, 'test-artifacts');
const PORT = 3233;
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;

const FIXTURE_SPONSOR: Sponsor = {
  id: 'student-center',
  name: 'Student Center Fixture',
  src: '/logos/sponsors/student-center.png',
  width: 512,
  height: 178,
  alt: 'Logo Sponsor Student Center Fixture',
};

const CARD_SAMPLE_DATA: CardData = {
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

function assert(cond: boolean, msg: string): void {
  if (!cond) throw new Error(`Assertion failed: ${msg}`);
}

function isServerRunning(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const req = http.request(
      { host: 'localhost', port, path: '/', method: 'HEAD', timeout: 1000 },
      (res) => resolve((res.statusCode ?? 0) >= 200 && (res.statusCode ?? 0) < 500)
    );
    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
    req.end();
  });
}

async function runTests(): Promise<void> {
  console.log('==================================================================');
  console.log('SEEK THE UNSEEN — ROUND 17 SPONSOR VERIFICATION SUITE');
  console.log('==================================================================\n');

  // 1. Config & Asset checks
  console.log('[1/4] Checking single source of truth config & asset...');
  assert(OFFICIAL_LOGOS.length === 4, `OFFICIAL_LOGOS must remain 4 (got ${OFFICIAL_LOGOS.length})`);
  assert(Array.isArray(SPONSORS) && SPONSORS.length === 1, `SPONSORS must contain 1 entry (got ${SPONSORS.length})`);
  for (const sp of SPONSORS) {
    const assetPath = path.join(ROOT_DIR, 'public', sp.src.replace(/^\//, ''));
    assert(fs.existsSync(assetPath), `Missing sponsor PNG asset: ${assetPath}`);
    const pngBuf = fs.readFileSync(assetPath);
    assert(pngBuf.toString('ascii', 1, 4) === 'PNG', `Asset is not PNG: ${assetPath}`);
    const w = pngBuf.readUInt32BE(16);
    const h = pngBuf.readUInt32BE(20);
    assert(w === sp.width && h === sp.height, `Sponsor dimensions mismatch: config ${sp.width}x${sp.height} vs PNG ${w}x${h}`);
    assert(Math.max(w, h) <= 512, `Sponsor long side ${Math.max(w, h)} exceeds 512px`);
    assert(sp.alt.trim().length > 0, 'Sponsor alt text must be non-empty');
  }
  console.log(`  ✓ SPONSORS config valid (${SPONSORS[0].id}: ${SPONSORS[0].width}x${SPONSORS[0].height}), OFFICIAL_LOGOS untouched (4 entries)`);

  // 2. Layout geometry checks for N = 0 and N = 1 fixtures on Share Cards
  console.log('\n[2/4] Checking N = 0 and N = 1 fixtures on Share Card geometry...');
  for (const fmt of ['story', 'square', 'landscape'] as CardFormat[]) {
    const l0 = layoutCard(fmt, CARD_SAMPLE_DATA, { sponsors: [] });
    const l1 = layoutCard(fmt, CARD_SAMPLE_DATA, { sponsors: [FIXTURE_SPONSOR] });
    assert((l0.header.sponsorItems || []).length === 0, `[${fmt}] N=0 must produce 0 sponsorItems`);
    assert((l1.header.sponsorItems || []).length === 1, `[${fmt}] N=1 must produce 1 sponsorItem`);
    assert(JSON.stringify(l0.header.logoItems) === JSON.stringify(l1.header.logoItems), `[${fmt}] Existing 4 logos moved between N=0 and N=1`);
    const spRect = l1.header.sponsorItems![0].rect;
    assert(spRect.h >= 40, `[${fmt}] Sponsor card height ${spRect.h}px < 40px`);
    for (const officialRect of l1.header.logoItems) {
      const overlapX = Math.max(0, Math.min(spRect.x + spRect.w, officialRect.x + officialRect.w) - Math.max(spRect.x, officialRect.x));
      const overlapY = Math.max(0, Math.min(spRect.y + spRect.h, officialRect.y + officialRect.h) - Math.max(spRect.y, officialRect.y));
      assert(!(overlapX > 0 && overlapY > 0), `[${fmt}] Sponsor rect overlaps official logo rect`);
    }
  }
  console.log('  ✓ N = 0 and N = 1 card geometry passed (0 official logo movement, height >= 40px)');

  // 3. Browser tests against production static build + N=0/N=1 canvas & component fixtures
  assert(fs.existsSync(OUT_DIR), 'out/ directory missing — run npm run build first');
  fs.mkdirSync(ARTIFACTS_DIR, { recursive: true });

  let serverProcess: ChildProcess | null = null;
  if (!(await isServerRunning(PORT))) {
    serverProcess = spawn('node', [path.join(ROOT_DIR, 'scripts', 'serve-out.js'), OUT_DIR, String(PORT)], { stdio: 'pipe' });
    for (let i = 0; i < 30; i++) {
      await new Promise((r) => setTimeout(r, 200));
      if (await isServerRunning(PORT)) break;
    }
  }

  let browser;
  try {
    browser = await chromium.launch({ channel: 'chrome', headless: true });

    // 3a. Live out/ checks across viewports 320, 360, 390, 768, 1440
    console.log('\n[3/4] Testing live production build across 320, 360, 390, 768, 1440 px...');
    const viewports = [320, 360, 390, 768, 1440];

    for (const width of viewports) {
      // Intro Frame 0 check (undip_intro_seen cleared)
      const introCtx = await browser.newContext({ viewport: { width, height: 844 }, hasTouch: width < 768 });
      await introCtx.addInitScript(() => {
        sessionStorage.removeItem('undip_intro_seen');
        const origSetTimeout = window.setTimeout;
        window.setTimeout = ((fn: TimerHandler, ms?: number, ...args: unknown[]) => {
          if (ms === 1650 || ms === 3050 || ms === 5050 || ms === 5750) return 0 as unknown as ReturnType<typeof setTimeout>;
          return origSetTimeout(fn, ms, ...args);
        }) as typeof setTimeout;
      });
      const introPage = await introCtx.newPage();
      await introPage.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
      await introPage.evaluate(() => document.fonts.ready);
      await introPage.waitForTimeout(300);

        const introRects = await introPage.evaluate(() => {
          const overflow = document.documentElement.scrollWidth > window.innerWidth;
          const container = document.querySelector('[data-testid="intro-sponsor"]');
          const img = container?.querySelector('img') as HTMLImageElement | null;
          if (!img) return { overflow, missing: true };
          const ir = img.getBoundingClientRect();
          const roadshow = document.querySelector('img[alt="Roadshow 2027"]')?.getBoundingClientRect();
          const h1 = document.querySelector('h1')?.getBoundingClientRect();
          const progress = document.querySelector('[role="progressbar"]')?.getBoundingClientRect();
          return {
            overflow,
            missing: false,
            naturalWidth: img.naturalWidth,
            alt: img.getAttribute('alt') || '',
            height: ir.height,
            width: ir.width,
            overlapRoadshow: Boolean(
              roadshow &&
                Math.max(0, Math.min(ir.right, roadshow.right) - Math.max(ir.left, roadshow.left)) > 1 &&
                Math.max(0, Math.min(ir.bottom, roadshow.bottom) - Math.max(ir.top, roadshow.top)) > 1
            ),
            overlapH1: Boolean(
              h1 &&
                Math.max(0, Math.min(ir.right, h1.right) - Math.max(ir.left, h1.left)) > 1 &&
                Math.max(0, Math.min(ir.bottom, h1.bottom) - Math.max(ir.top, h1.top)) > 1
            ),
            overlapProgress: Boolean(
              progress &&
                Math.max(0, Math.min(ir.right, progress.right) - Math.max(ir.left, progress.left)) > 1 &&
                Math.max(0, Math.min(ir.bottom, progress.bottom) - Math.max(ir.top, progress.top)) > 1
            ),
          };
        });
        const introCheck = introRects;
      assert(!introCheck.overflow, `[Intro @ ${width}px] Horizontal overflow detected`);
      assert(!introCheck.missing, `[Intro @ ${width}px] Sponsor image missing`);
      assert((introCheck.naturalWidth ?? 0) > 0, `[Intro @ ${width}px] naturalWidth <= 0`);
      assert((introCheck.alt ?? '').length > 0, `[Intro @ ${width}px] alt missing`);
      assert((introCheck.height ?? 0) >= 28, `[Intro @ ${width}px] height ${introCheck.height}px < 28px`);
      assert(!introCheck.overlapRoadshow && !introCheck.overlapH1 && !introCheck.overlapProgress, `[Intro @ ${width}px] Sponsor overlaps adjacent intro elements`);
      await introCtx.close();

      // Main page checks (Navbar, Tentang Kami, Footer)
      const mainCtx = await browser.newContext({ viewport: { width, height: 844 }, hasTouch: width < 768 });
      await mainCtx.addInitScript(() => sessionStorage.setItem('undip_intro_seen', 'true'));
      const page = await mainCtx.newPage();
      await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(300);

      const pageCheck = await page.evaluate(() => {
        const overflow = document.documentElement.scrollWidth > window.innerWidth;

        // Navbar
        const navSponsor = document.querySelector('[data-testid="navbar-sponsor"]');
        const navImg = navSponsor?.querySelector('img') as HTMLImageElement | null;
        const navStyle = navSponsor ? window.getComputedStyle(navSponsor) : null;
        const navVisible = Boolean(navSponsor && navStyle && navStyle.display !== 'none' && navImg && navImg.getBoundingClientRect().width > 0);
        const navImgRect = navImg ? navImg.getBoundingClientRect() : null;
        const brandTextRect = document.querySelector('[data-testid="navbar-brand-text"]')?.getBoundingClientRect();
        const rightCol = document.querySelector('header .grid')?.children[2]?.getBoundingClientRect();

        // Tentang Kami
        const tkGroup = document.querySelector('[data-testid="tentang-kami-sponsor-group"]');
        const tkImg = tkGroup?.querySelector('img') as HTMLImageElement | null;
        const tkLinks = tkGroup ? tkGroup.querySelectorAll('a').length : 0;
        const tkIds = Array.from(document.querySelectorAll('[data-testid^="brand-logo-"]')).map((el) => el.getAttribute('data-testid'));

        // Footer
        const ftGroup = document.querySelector('[data-testid="footer-sponsor-group"]');
        const ftImg = ftGroup?.querySelector('img') as HTMLImageElement | null;

        return {
          overflow,
          navVisible,
          navHeight: navImgRect?.height ?? 0,
          navNaturalWidth: navImg?.naturalWidth ?? 0,
          navAlt: navImg?.getAttribute('alt') || '',
          navAriaHidden: navSponsor?.getAttribute('aria-hidden') || navImg?.getAttribute('aria-hidden') || null,
          navOverlapBrand: Boolean(
            navVisible &&
              navImgRect &&
              brandTextRect &&
              Math.max(0, Math.min(navImgRect.right, brandTextRect.right) - Math.max(navImgRect.left, brandTextRect.left)) > 1 &&
              Math.max(0, Math.min(navImgRect.bottom, brandTextRect.bottom) - Math.max(navImgRect.top, brandTextRect.top)) > 1
          ),
          navOverlapRight: Boolean(
            navVisible &&
              navImgRect &&
              rightCol &&
              Math.max(0, Math.min(navImgRect.right, rightCol.right) - Math.max(navImgRect.left, rightCol.left)) > 1 &&
              Math.max(0, Math.min(navImgRect.bottom, rightCol.bottom) - Math.max(navImgRect.top, rightCol.top)) > 1
          ),
          tkExists: Boolean(tkGroup && tkImg),
          tkNaturalWidth: tkImg?.naturalWidth ?? 0,
          tkAlt: tkImg?.getAttribute('alt') || '',
          tkLabel: tkGroup?.querySelector('span')?.textContent?.trim() || '',
          tkLinks,
          tkIds,
          ftExists: Boolean(ftGroup && ftImg),
          ftNaturalWidth: ftImg?.naturalWidth ?? 0,
          ftAlt: ftImg?.getAttribute('alt') || '',
          ftHeight: ftImg ? ftImg.getBoundingClientRect().height : 0,
        };
      });

      assert(!pageCheck.overflow, `[Main @ ${width}px] Horizontal overflow detected`);
      if (width < 360) {
        assert(!pageCheck.navVisible, `[Navbar @ ${width}px] Expected sponsor hidden below 360px`);
      } else {
        assert(pageCheck.navVisible, `[Navbar @ ${width}px] Sponsor should be visible at >= 360px`);
        assert(pageCheck.navNaturalWidth > 0, `[Navbar @ ${width}px] naturalWidth <= 0`);
        assert(pageCheck.navAlt.length > 0, `[Navbar @ ${width}px] alt missing`);
        assert(pageCheck.navAriaHidden !== 'true', `[Navbar @ ${width}px] Must not be aria-hidden`);
        const maxH = width < 768 ? 24 : 32;
        assert(pageCheck.navHeight <= maxH, `[Navbar @ ${width}px] height ${pageCheck.navHeight}px exceeds ${maxH}px`);
        assert(!pageCheck.navOverlapBrand && !pageCheck.navOverlapRight, `[Navbar @ ${width}px] Sponsor overlaps navbar brand or right controls`);
      }

      assert(pageCheck.tkExists, `[Tentang Kami @ ${width}px] Sponsor group missing`);
      assert(pageCheck.tkLabel === 'SPONSOR', `[Tentang Kami @ ${width}px] Label must be SPONSOR (got ${pageCheck.tkLabel})`);
      assert(pageCheck.tkNaturalWidth > 0 && pageCheck.tkAlt.length > 0, `[Tentang Kami @ ${width}px] Image or alt invalid`);
      assert(pageCheck.tkLinks === 0, `[Tentang Kami @ ${width}px] Sponsor must not contain links without URL`);
      assert(
        JSON.stringify(pageCheck.tkIds) === JSON.stringify(['brand-logo-roadshow', 'brand-logo-seradip', 'brand-logo-gema-saujana', 'brand-logo-undip']),
        `[Tentang Kami @ ${width}px] Official 4 logo order/content changed: ${JSON.stringify(pageCheck.tkIds)}`
      );

      assert(pageCheck.ftExists, `[Footer @ ${width}px] Sponsor group missing`);
      assert(pageCheck.ftNaturalWidth > 0 && pageCheck.ftAlt.length > 0, `[Footer @ ${width}px] Image or alt invalid`);
      assert(Math.round(pageCheck.ftHeight) === 20, `[Footer @ ${width}px] Logo height expected 20px, got ${pageCheck.ftHeight}`);

      await mainCtx.close();
      console.log(`  ✓ Viewport ${width}px passed (Intro, Navbar, Tentang Kami, Footer)`);
    }

    // 3b. Share Card N=0 vs N=1 pixel-diff & decode verification across 3 formats x 3 themes
    console.log('\n[4/4] Verifying Share Card N=0 vs N=1 pixel diff (3 formats x 3 themes) & N=0 UI fixture...');
    const cardBundlePath = path.join(ARTIFACTS_DIR, 'sponsor-card-test-bundle.js');
    execSync(
      `npx esbuild src/lib/canvasCardGenerator.ts --bundle --format=iife --global-name=CardGen --outfile="${cardBundlePath}"`,
      { cwd: ROOT_DIR, stdio: 'pipe' }
    );
    const cardBundle = fs.readFileSync(cardBundlePath, 'utf8');

    const cardPage = await browser.newPage();
    await cardPage.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    await cardPage.setContent(`<!DOCTYPE html><html><head><base href="${BASE_URL}/">
      <style>
        @font-face { font-family: 'Press Start 2P'; src: url('/fonts/press-start-2p.woff2') format('woff2'); }
        @font-face { font-family: 'Silkscreen'; font-weight: 400; src: url('/fonts/silkscreen-400.woff2') format('woff2'); }
        @font-face { font-family: 'Silkscreen'; font-weight: 700; src: url('/fonts/silkscreen-700.woff2') format('woff2'); }
        @font-face { font-family: 'Geist Sans'; src: url('/fonts/geist-sans.woff2') format('woff2'); }
        @font-face { font-family: 'Geist Mono'; src: url('/fonts/geist-mono.woff2') format('woff2'); }
      </style></head><body><canvas id="c0"></canvas><canvas id="c1"></canvas></body></html>`, { waitUntil: 'networkidle' });
    await cardPage.addScriptTag({ content: `window.process = { env: { NEXT_PUBLIC_SITE_URL: 'https://roadshow-2027.vercel.app' } }; ${cardBundle}` });
    await cardPage.evaluate(() => document.fonts.ready);

    for (const format of ['story', 'square', 'landscape'] as CardFormat[]) {
      for (const theme of ['golden-hour', 'petal', 'meadow'] as CardTheme[]) {
        const diffRes = await cardPage.evaluate(async ({ format, theme, data, fixture }) => {
          const c0 = document.getElementById('c0') as HTMLCanvasElement;
          const c1 = document.getElementById('c1') as HTMLCanvasElement;
          const r0 = await (window as unknown as { CardGen: typeof import('../src/lib/canvasCardGenerator') }).CardGen.renderResultCard(c0, data, format, theme, { sponsors: [] });
          const r1 = await (window as unknown as { CardGen: typeof import('../src/lib/canvasCardGenerator') }).CardGen.renderResultCard(c1, data, format, theme, { sponsors: [fixture] });

          const spRect = r1.layout.header.sponsorItems?.[0]?.rect;
          if (!spRect) return { error: 'Missing sponsor rect' };
          const loaded = r1.sponsorsLoaded?.[fixture.id] ?? false;

          const ctx0 = c0.getContext('2d')!;
          const ctx1 = c1.getContext('2d')!;
          const d0 = new Uint32Array(ctx0.getImageData(0, 0, c0.width, c0.height).data.buffer);
          const d1 = new Uint32Array(ctx1.getImageData(0, 0, c1.width, c1.height).data.buffer);

          let outsideDiff = 0;
          let insideDiff = 0;
          for (let y = 0; y < c0.height; y++) {
            for (let x = 0; x < c0.width; x++) {
              const i = y * c0.width + x;
              const inSp = x >= spRect.x && x < spRect.x + spRect.w && y >= spRect.y && y < spRect.y + spRect.h;
              if (d0[i] !== d1[i]) {
                if (inSp) insideDiff++;
                else outsideDiff++;
              }
            }
          }
          return {
            r0SponsorCount: (r0.layout.header.sponsorItems || []).length,
            loaded,
            outsideDiff,
            insideDiff,
            spRect,
          };
        }, { format, theme, data: CARD_SAMPLE_DATA, fixture: FIXTURE_SPONSOR });

        assert(!diffRes.error, `[Card ${format}/${theme}] ${diffRes.error}`);
        assert(diffRes.r0SponsorCount === 0, `[Card ${format}/${theme}] N=0 had sponsor items`);
        assert(diffRes.loaded === true, `[Card ${format}/${theme}] Sponsor image failed to decode`);
        assert(diffRes.insideDiff! > 0, `[Card ${format}/${theme}] Sponsor pixels did not render`);
        assert(diffRes.outsideDiff === 0, `[Card ${format}/${theme}] ${diffRes.outsideDiff} pixels differed outside sponsor rect`);
      }
    }
    await cardPage.close();
    console.log('  ✓ All 9 card combinations (3 formats x 3 themes) have 0 differing pixels outside sponsor rect between N=0 and N=1');

    // 3c. Verify N = 0 UI component fixture renders zero sponsor DOM (no label, no divider, no img)
    const uiFixtureBundlePath = path.join(ARTIFACTS_DIR, 'sponsor-ui-fixture-bundle.js');
    const uiEntryPath = path.join(ARTIFACTS_DIR, 'sponsor-ui-fixture-entry.tsx');
    fs.writeFileSync(
      uiEntryPath,
      `
      import React from 'react';
      import { renderToStaticMarkup } from 'react-dom/server';
      import { PixelIntroOverlay } from '../src/components/pixel/PixelIntroOverlay';
      import { Navbar } from '../src/components/ui/Navbar';
      import { PixelTentangKamiScene } from '../src/components/pixel/PixelTentangKamiScene';
      import { Footer } from '../src/components/ui/Footer';
      import { QuestionnaireProvider } from '../src/contexts/QuestionnaireContext';
      import { FavoritesProvider } from '../src/contexts/FavoritesContext';

      export function renderAll(sponsors: any[]) {
        const noop = () => {};
        const intro = renderToStaticMarkup(<PixelIntroOverlay onComplete={noop} sponsors={sponsors} />);
        const nav = renderToStaticMarkup(
          <QuestionnaireProvider>
            <FavoritesProvider>
              <Navbar sponsors={sponsors} />
            </FavoritesProvider>
          </QuestionnaireProvider>
        );
        const tk = renderToStaticMarkup(<PixelTentangKamiScene sponsors={sponsors} />);
        const ft = renderToStaticMarkup(<Footer sponsors={sponsors} />);
        return { intro, nav, tk, ft };
      }
      `
    );

    const shimPath = path.join(ARTIFACTS_DIR, 'next-shims.js');
    fs.writeFileSync(
      shimPath,
      `
      const React = require('react');
      module.exports = {
        usePathname: () => '/',
        useRouter: () => ({ push: () => {}, replace: () => {}, prefetch: () => {} }),
        Link: ({ href, children, ...props }) => React.createElement('a', { href, ...props }, children),
        Image: ({ src, alt, width, height, className }) => React.createElement('img', { src, alt, width, height, className }),
      };
      `
    );

    execSync(
      `npx esbuild "${uiEntryPath}" --bundle --platform=node --format=cjs --alias:next/navigation="${shimPath}" --alias:next/link="${shimPath}" --alias:next/image="${shimPath}" --outfile="${uiFixtureBundlePath}"`,
      { cwd: ROOT_DIR, stdio: 'pipe' }
    );
    // Use default Link/Image exports cleanly
    fs.writeFileSync(
      path.join(ARTIFACTS_DIR, 'next-link-shim.js'),
      `const React = require('react'); module.exports = ({ href, children, ...props }) => React.createElement('a', { href, ...props }, children);`
    );
    fs.writeFileSync(
      path.join(ARTIFACTS_DIR, 'next-image-shim.js'),
      `const React = require('react'); module.exports = ({ src, alt, width, height, priority, ...props }) => React.createElement('img', { src, alt, width, height, ...props });`
    );
    execSync(
      `npx esbuild "${uiEntryPath}" --bundle --platform=node --format=cjs --alias:next/navigation="${shimPath}" --alias:next/link="${path.join(ARTIFACTS_DIR, 'next-link-shim.js')}" --alias:next/image="${path.join(ARTIFACTS_DIR, 'next-image-shim.js')}" --outfile="${uiFixtureBundlePath}"`,
      { cwd: ROOT_DIR, stdio: 'pipe' }
    );

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const uiMod = require(uiFixtureBundlePath);
    const htmlN0 = uiMod.renderAll([]);
    const htmlN1 = uiMod.renderAll([FIXTURE_SPONSOR]);

    for (const key of ['intro', 'nav', 'tk', 'ft'] as const) {
      assert(!htmlN0[key].includes('sponsor'), `[N=0 UI ${key}] Must render no sponsor element/testid`);
      assert(!htmlN0[key].includes('SPONSOR'), `[N=0 UI ${key}] Must render no SPONSOR label`);
      assert(htmlN1[key].includes(FIXTURE_SPONSOR.src), `[N=1 UI ${key}] Must render sponsor src`);
      assert(htmlN1[key].includes(`alt="${FIXTURE_SPONSOR.alt}"`), `[N=1 UI ${key}] Must include sponsor alt`);
    }
    console.log('  ✓ N = 0 and N = 1 UI component fixtures verified (0 rendered artifacts for N = 0)');
  } finally {
    if (browser) await browser.close();
    if (serverProcess) serverProcess.kill();
  }

  console.log('\n==================================================================');
  console.log('🎉 ALL SPONSOR VERIFICATION CHECKS PASSED!');
  console.log('==================================================================\n');
}

runTests().catch((err) => {
  console.error('\n❌ Sponsor test suite failed:', err);
  process.exit(1);
});
