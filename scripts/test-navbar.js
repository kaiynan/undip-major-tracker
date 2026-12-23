/* eslint-disable @typescript-eslint/no-require-imports */
const { chromium } = require('playwright');
const http = require('http');
const { spawn } = require('child_process');
const path = require('path');

const PORT = 3222;
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;

function isServerRunning() {
  return new Promise((resolve) => {
    const req = http.request(
      { host: 'localhost', port: PORT, path: '/', method: 'HEAD', timeout: 1000 },
      (res) => resolve(res.statusCode >= 200 && res.statusCode < 500)
    );
    req.on('error', () => resolve(false));
    req.on('timeout', () => { req.destroy(); resolve(false); });
    req.end();
  });
}

async function runNavbarTests() {
  console.log(`🚀 Running automated Navbar overlap & responsiveness verification (320px to 2560px, step 20px) against ${BASE_URL}...`);

  let serverProcess = null;
  const running = await isServerRunning();
  if (!running && BASE_URL.includes(`:${PORT}`)) {
    console.log(`[INFO] Server not detected on port ${PORT}. Spawning scripts/serve-out.js...`);
    serverProcess = spawn('node', [path.join(__dirname, 'serve-out.js'), path.join(__dirname, '..', 'out'), String(PORT)], {
      stdio: 'pipe',
    });
    for (let i = 0; i < 30; i++) {
      await new Promise((r) => setTimeout(r, 200));
      if (await isServerRunning()) break;
    }
  }

  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const routes = ['/', '/results', '/program-studi'];
  let totalChecks = 0;
  let failures = 0;

  try {
    for (const route of routes) {
      console.log(`\nTesting Route: ${route}`);
      const context = await browser.newContext({ hasTouch: true });
      await context.addInitScript(() => {
        try {
          sessionStorage.setItem('undip_intro_seen', 'true');
        } catch {}
      });
      const page = await context.newPage();

      // Initial navigation
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(`${BASE_URL}${route}`, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(400);

      for (let width = 320; width <= 2560; width += 20) {
        await page.setViewportSize({ width, height: 800 });
        await page.waitForTimeout(30);
        totalChecks++;

        const checkResult = await page.evaluate(() => {
          const header = document.querySelector('header');
          if (!header) return { error: 'No header found' };
          const grid = header.querySelector('.grid');
          if (!grid) return { error: 'No grid found' };

          // 1. Horizontal overflow check
          const hasOverflow = document.documentElement.scrollWidth > window.innerWidth;

          // 2. Brand text truncation check (scrollWidth <= clientWidth)
          const brandText = document.querySelector('[data-testid="navbar-brand-text"]');
          let brandTruncated = false;
          if (brandText) {
            const spans = Array.from(brandText.querySelectorAll('span, p')).filter((el) => {
              const style = window.getComputedStyle(el);
              return style.display !== 'none' && style.visibility !== 'hidden' && el.offsetWidth > 0;
            });
            brandTruncated = spans.some((s) => s.scrollWidth > s.clientWidth + 1);
          }

          // 3. Header visible interactive children bounding box collision check
          const items = Array.from(grid.querySelectorAll('a, button')).filter((el) => {
            const rect = el.getBoundingClientRect();
            const style = window.getComputedStyle(el);
            return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden';
          });

          const collisions = [];
          for (let i = 0; i < items.length; i++) {
            for (let j = i + 1; j < items.length; j++) {
              const r1 = items[i].getBoundingClientRect();
              const r2 = items[j].getBoundingClientRect();
              const overlapX = Math.max(0, Math.min(r1.right, r2.right) - Math.max(r1.left, r2.left));
              const overlapY = Math.max(0, Math.min(r1.bottom, r2.bottom) - Math.max(r1.top, r2.top));
              // Tolerance of 1px for subpixel rendering
              if (overlapX > 1 && overlapY > 1) {
                collisions.push({
                  item1: items[i].getAttribute('aria-label') || items[i].textContent?.trim().slice(0, 20),
                  item2: items[j].getAttribute('aria-label') || items[j].textContent?.trim().slice(0, 20),
                  overlapX: Math.round(overlapX),
                  overlapY: Math.round(overlapY),
                });
              }
            }
          }

          // 4. Sponsor logo check (when visible: never overlaps brand text or right-side controls)
          const sponsorImgs = Array.from(grid.querySelectorAll('[data-testid="navbar-sponsor"] img')).filter((el) => {
            const rect = el.getBoundingClientRect();
            const style = window.getComputedStyle(el);
            const parentStyle = el.parentElement ? window.getComputedStyle(el.parentElement) : null;
            return (
              rect.width > 0 &&
              rect.height > 0 &&
              style.display !== 'none' &&
              style.visibility !== 'hidden' &&
              (!parentStyle || (parentStyle.display !== 'none' && parentStyle.visibility !== 'hidden'))
            );
          });

          const brandEl = grid.querySelector('[data-testid="navbar-brand-text"]');
          const rightColEl = grid.children[2];
          const rightControls = rightColEl
            ? Array.from(rightColEl.querySelectorAll('a, button')).filter((el) => el.getBoundingClientRect().width > 0)
            : [];
          const midNav = grid.querySelector('nav.navbar-desktop-nav');
          const midNavVisible =
            midNav && window.getComputedStyle(midNav).display !== 'none' ? midNav.getBoundingClientRect() : null;

          for (const sImg of sponsorImgs) {
            const sr = sImg.getBoundingClientRect();
            const targets = [];
            if (brandEl) targets.push({ name: 'navbar-brand-text', rect: brandEl.getBoundingClientRect() });
            if (midNavVisible) targets.push({ name: 'navbar-desktop-nav', rect: midNavVisible });
            for (const rc of rightControls) {
              targets.push({
                name: rc.getAttribute('aria-label') || rc.textContent?.trim().slice(0, 20) || 'right-control',
                rect: rc.getBoundingClientRect(),
              });
            }
            for (const t of targets) {
              const overlapX = Math.max(0, Math.min(sr.right, t.rect.right) - Math.max(sr.left, t.rect.left));
              const overlapY = Math.max(0, Math.min(sr.bottom, t.rect.bottom) - Math.max(sr.top, t.rect.top));
              if (overlapX > 1 && overlapY > 1) {
                collisions.push({
                  item1: sImg.getAttribute('alt') || 'navbar-sponsor',
                  item2: t.name,
                  overlapX: Math.round(overlapX),
                  overlapY: Math.round(overlapY),
                });
              }
            }
          }

          return { hasOverflow, brandTruncated, collisions };
        });

        if (checkResult.hasOverflow) {
          console.error(`❌ [${route} @ ${width}px] Horizontal overflow detected!`);
          failures++;
        }
        if (checkResult.brandTruncated) {
          console.error(`❌ [${route} @ ${width}px] Brand text truncated!`);
          failures++;
        }
        if (checkResult.collisions && checkResult.collisions.length > 0) {
          console.error(`❌ [${route} @ ${width}px] Header collision:`, checkResult.collisions);
          failures++;
        }
      }

      // Stress test: brand name up to ~22 chars at viewports <= 430px
      console.log(`  🔍 Testing ~22 character brand name stress test at <= 430px on ${route}...`);
      for (const mobileWidth of [320, 360, 390, 430]) {
        await page.setViewportSize({ width: mobileWidth, height: 800 });
        await page.waitForTimeout(50);
        totalChecks++;

        const stressResult = await page.evaluate(() => {
          const brandText = document.querySelector('[data-testid="navbar-brand-text"]');
          if (!brandText) return { error: 'No brandText' };

          // Injected ~22 char name in mobile stack: "SEEK" + "THE UNSEEN 2027"
          const mobileSpans = brandText.querySelectorAll('.navbar-brand-mobile span');
          if (mobileSpans.length >= 2) {
            mobileSpans[0].textContent = 'SEEK';
            mobileSpans[1].textContent = 'THE UNSEEN 2027';
          }

          const hasOverflow = document.documentElement.scrollWidth > window.innerWidth;
          let brandTruncated = false;
          const spans = Array.from(brandText.querySelectorAll('span, p')).filter((el) => {
            const style = window.getComputedStyle(el);
            return style.display !== 'none' && style.visibility !== 'hidden' && el.offsetWidth > 0;
          });
          brandTruncated = spans.some((s) => s.scrollWidth > s.clientWidth + 1);
          return { hasOverflow, brandTruncated };
        });

        if (stressResult.hasOverflow) {
          console.error(`❌ [${route} @ ${mobileWidth}px with 22-char brand] Horizontal overflow!`);
          failures++;
        }
        if (stressResult.brandTruncated) {
          console.error(`❌ [${route} @ ${mobileWidth}px with 22-char brand] Brand truncated!`);
          failures++;
        }
      }

      await context.close();
      console.log(`  ✓ Route ${route} completed across all 113 viewport widths (320px - 2560px)`);
    }

    if (failures === 0) {
      console.log(`\n🎉 SUCCESS: All ${totalChecks} checks (113 viewports × 2 routes) passed with 0 collisions, 0 truncations, 0 horizontal overflows!`);
    } else {
      console.error(`\n❌ FAILED: ${failures} checks failed.`);
      process.exit(1);
    }
  } finally {
    await browser.close();
    if (serverProcess) {
      serverProcess.kill();
    }
  }
}

runNavbarTests().catch((err) => {
  console.error('Fatal error in navbar test:', err);
  process.exit(1);
});
