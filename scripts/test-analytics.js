#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * scripts/test-analytics.js
 *
 * Verifies Round 19 privacy-friendly Vercel Web Analytics integration:
 * 1. Dual build: NEXT_PUBLIC_ANALYTICS unset (off) vs NEXT_PUBLIC_ANALYTICS=on
 *    - Off build: exported HTML has 0 /_vercel/insights references, 0 runtime script tags, 0 /_vercel requests, 0 console/page errors
 *    - On build: /_vercel/insights/script.js injected once per page in DOM; footer privacy sentence present; only expected localhost 404 on /_vercel/insights/script.js
 * 2. Service Worker bypass & offline verification:
 *    - SW active on http://localhost:3229 via scripts/serve-out.js
 *    - Request to /_vercel/insights/script.js has fromServiceWorker === false and is absent from all caches.keys()
 *    - Offline navigation still succeeds for /, /questionnaire, /results
 * 3. Restores default OFF build before exit so local out/ never ships analytics enabled.
 */

const assert = require('node:assert/strict');
const { execSync, spawn } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const ROOT_DIR = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT_DIR, 'out');
const PORT = 3229;
const BASE_URL = `http://localhost:${PORT}`;
const PRIVACY_SENTENCE =
  'Jawabanmu hanya tersimpan di perangkatmu; kami hanya menghitung jumlah kunjungan halaman, tanpa cookie dan tanpa data pribadi.';

function walkFiles(dir, extFilter) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, extFilter));
    } else if (!extFilter || extFilter(full)) {
      out.push(full);
    }
  }
  return out;
}

function buildWithAnalytics(enabled) {
  const env = { ...process.env };
  if (enabled) {
    env.NEXT_PUBLIC_ANALYTICS = 'on';
  } else {
    delete env.NEXT_PUBLIC_ANALYTICS;
  }
  console.log(`\n[BUILD] Building production static export (NEXT_PUBLIC_ANALYTICS=${enabled ? 'on' : 'unset'})...`);
  execSync('npm run build', { cwd: ROOT_DIR, env, stdio: 'inherit' });
}

function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const probe = () => {
      const req = http.request(url, { method: 'HEAD', timeout: 500 }, (res) => {
        res.resume();
        resolve();
      });
      req.on('error', () => {
        if (Date.now() - start > timeoutMs) {
          reject(new Error(`Server did not respond within ${timeoutMs}ms`));
        } else {
          setTimeout(probe, 150);
        }
      });
      req.on('timeout', () => {
        req.destroy();
        setTimeout(probe, 150);
      });
      req.end();
    };
    probe();
  });
}

async function startServer() {
  const proc = spawn('node', [path.join(ROOT_DIR, 'scripts', 'serve-out.js'), OUT_DIR, String(PORT)], {
    cwd: ROOT_DIR,
    stdio: 'pipe',
  });
  await waitForServer(`${BASE_URL}/`);
  return proc;
}

async function launchBrowser() {
  try {
    return await chromium.launch({ channel: 'chrome', headless: true });
  } catch {
    return await chromium.launch({ headless: true });
  }
}

async function verifyOffBuild() {
  buildWithAnalytics(false);

  const htmlFiles = walkFiles(OUT_DIR, (f) => f.endsWith('.html'));
  assert.ok(htmlFiles.length > 0, 'Expected exported HTML files in out/');
  for (const file of htmlFiles) {
    const html = fs.readFileSync(file, 'utf8');
    assert.equal(
      html.includes('/_vercel/insights'),
      false,
      `Exported HTML ${path.relative(OUT_DIR, file)} must not contain /_vercel/insights when analytics is off`
    );
  }
  console.log(`✓ [PASS] ${htmlFiles.length} exported HTML files contain 0 /_vercel/insights references (analytics off)`);

  const srv = await startServer();
  const browser = await launchBrowser();
  try {
    const ctx = await browser.newContext();
    await ctx.addInitScript(() => sessionStorage.setItem('undip_intro_seen', 'true'));
    const page = await ctx.newPage();

    const pageErrors = [];
    const consoleErrors = [];
    const vercelRequests = [];
    const badResponses = [];

    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('request', (req) => {
      if (req.url().includes('/_vercel/')) vercelRequests.push(req.url());
    });
    page.on('response', (res) => {
      if (res.url().startsWith(BASE_URL) && res.status() >= 400) {
        badResponses.push(`${res.status()} ${res.url()}`);
      }
    });

    for (const route of ['/', '/questionnaire', '/results']) {
      await page.goto(`${BASE_URL}${route}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(200);
      const count = await page.evaluate(
        () => document.querySelectorAll('script[src*="/_vercel/insights"]').length
      );
      assert.equal(count, 0, `Expected 0 analytics script tags on ${route} in off mode`);

      if (route !== '/results') {
        const footerText = await page.locator('footer').innerText();
        assert.ok(
          footerText.includes(PRIVACY_SENTENCE),
          `Footer on ${route} missing privacy disclaimer sentence`
        );
      }
    }

    assert.equal(vercelRequests.length, 0, `Expected 0 /_vercel/ requests in off mode: ${vercelRequests}`);
    assert.equal(pageErrors.length, 0, `Unexpected page errors in off mode: ${pageErrors}`);
    assert.equal(consoleErrors.length, 0, `Unexpected console errors in off mode: ${consoleErrors}`);
    assert.equal(badResponses.length, 0, `Unexpected >=400 responses in off mode: ${badResponses}`);
    console.log('✓ [PASS] Analytics OFF build: 0 scripts, 0 /_vercel requests, 0 console/page errors, footer sentence present');
  } finally {
    await browser.close();
    srv.kill();
  }
}

async function verifyOnBuildAndSw() {
  buildWithAnalytics(true);

  const jsFiles = walkFiles(OUT_DIR, (f) => f.endsWith('.js'));
  const jsRefs = jsFiles.filter((f) => fs.readFileSync(f, 'utf8').includes('/_vercel/insights/script.js'));
  assert.ok(jsRefs.length >= 1, 'Expected ON build JS bundle to contain /_vercel/insights/script.js reference');
  console.log(`✓ [PASS] Analytics ON build bundles /_vercel/insights/script.js (${jsRefs.length} chunk reference(s))`);

  const srv = await startServer();
  const browser = await launchBrowser();
  try {
    const ctx = await browser.newContext();
    await ctx.addInitScript(() => sessionStorage.setItem('undip_intro_seen', 'true'));
    const page = await ctx.newPage();

    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Network.enable');
    const cdpVercelResponses = [];
    cdp.on('Network.responseReceived', (evt) => {
      if (evt.response.url.includes('/_vercel/insights/script.js')) {
        cdpVercelResponses.push({
          url: evt.response.url,
          status: evt.response.status,
          fromServiceWorker: Boolean(evt.response.fromServiceWorker),
        });
      }
    });

    const pageErrors = [];
    const unexpectedConsoleErrors = [];
    const unexpectedBadResponses = [];

    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() !== 'error') return;
      const text = msg.text();
      // Expected only on localhost static server in NEXT_PUBLIC_ANALYTICS=on mode because /_vercel/insights/script.js is served only by Vercel edge
      if (text.includes('status of 404') || text.includes('/_vercel/insights/script.js')) return;
      unexpectedConsoleErrors.push(text);
    });
    page.on('response', (res) => {
      if (!res.url().startsWith(BASE_URL)) return;
      if (res.url().includes('/_vercel/insights/script.js') && res.status() === 404) return;
      if (res.status() >= 400) {
        unexpectedBadResponses.push(`${res.status()} ${res.url()}`);
      }
    });

    // Wait for SW registration on / and reload so SW controls the client
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    const swRegistered = await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready;
      return Boolean(reg && reg.active);
    });
    assert.ok(swRegistered, 'Service Worker must reach active state');

    // Reload so navigator.serviceWorker.controller controls requests
    await page.reload({ waitUntil: 'networkidle' });
    const hasController = await page.evaluate(() => Boolean(navigator.serviceWorker.controller));
    assert.ok(hasController, 'Service Worker must control page after reload');

    for (const route of ['/', '/questionnaire', '/results']) {
      await page.goto(`${BASE_URL}${route}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(300);
      const scriptCount = await page.evaluate(
        () => document.querySelectorAll('script[src*="/_vercel/insights/script.js"]').length
      );
      assert.equal(scriptCount, 1, `Expected /_vercel/insights/script.js injected once on ${route}, found ${scriptCount}`);
    }

    assert.equal(pageErrors.length, 0, `Unexpected page errors in on mode: ${pageErrors}`);
    assert.equal(
      unexpectedConsoleErrors.length,
      0,
      `Unexpected non-404 console errors in on mode: ${unexpectedConsoleErrors}`
    );
    assert.equal(
      unexpectedBadResponses.length,
      0,
      `Unexpected non-/_vercel 4xx/5xx responses in on mode: ${unexpectedBadResponses}`
    );
    assert.ok(
      cdpVercelResponses.length >= 3,
      `Expected /_vercel/insights/script.js network responses across 3 routes, got ${cdpVercelResponses.length}`
    );
    assert.ok(
      cdpVercelResponses.every((r) => r.fromServiceWorker === false),
      `SW must bypass /_vercel/insights/script.js (got fromServiceWorker=true): ${JSON.stringify(cdpVercelResponses)}`
    );
    console.log(
      `✓ [PASS] Analytics ON mode: script present once per page (/ , /questionnaire, /results), fromServiceWorker=false (${cdpVercelResponses.length} requests)`
    );

    // Check Cache Storage contents for seek-the-unseen-v3 and absence of /_vercel/
    const cacheAudit = await page.evaluate(async () => {
      const names = await caches.keys();
      const entries = [];
      for (const name of names) {
        const cache = await caches.open(name);
        const reqs = await cache.keys();
        entries.push({ name, urls: reqs.map((r) => r.url) });
      }
      return entries;
    });

    assert.ok(
      cacheAudit.some((c) => c.name === 'seek-the-unseen-v3'),
      `Expected seek-the-unseen-v3 in caches.keys(), got ${cacheAudit.map((c) => c.name)}`
    );
    const cachedVercel = cacheAudit.flatMap((c) => c.urls).filter((u) => u.includes('/_vercel/'));
    assert.equal(
      cachedVercel.length,
      0,
      `SW caches must contain 0 /_vercel/ URLs, found ${cachedVercel}`
    );
    console.log('✓ [PASS] Cache Storage contains seek-the-unseen-v3 and 0 /_vercel/ entries');

    // Verify offline mode: /_vercel/insights/script.js must NOT be answered by SW, while key pages remain available offline
    await ctx.setOffline(true);
    const offlineVercelFailed = await page.evaluate(async () => {
      try {
        await fetch('/_vercel/insights/script.js');
        return false;
      } catch {
        return true;
      }
    });
    assert.ok(offlineVercelFailed, 'Offline fetch to /_vercel/insights/script.js must reject (not answered from SW)');

    for (const route of ['/', '/questionnaire', '/results']) {
      const res = await page.goto(`${BASE_URL}${route}`, { waitUntil: 'domcontentloaded' });
      assert.ok(res && res.status() === 200, `Offline navigation to ${route} must return 200 from SW cache`);
      const textLen = await page.evaluate(() => document.body.innerText.trim().length);
      assert.ok(textLen > 20, `Offline ${route} rendered empty body`);
    }
    console.log('✓ [PASS] Offline SW bypass confirmed for /_vercel/insights/script.js, and /, /questionnaire, /results work offline');
  } finally {
    await browser.close();
    srv.kill();
  }
}

async function main() {
  console.log('==================================================================');
  console.log('SEEK THE UNSEEN — ROUND 19 ANALYTICS & SERVICE WORKER TEST SUITE');
  console.log('==================================================================');

  try {
    await verifyOffBuild();
    await verifyOnBuildAndSw();
    console.log('\n🎉 ALL ANALYTICS & SERVICE WORKER VERIFICATION TESTS PASSED!');
  } finally {
    // Always restore default OFF build so out/ matches default production config
    buildWithAnalytics(false);
  }
}

main().catch((err) => {
  console.error('\n❌ Analytics test suite failed:', err);
  process.exit(1);
});
