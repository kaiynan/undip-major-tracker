import assert from 'node:assert/strict';
import type { BeforeSendEvent } from '@vercel/analytics';
import { ALLOWED_ANALYTICS_PATHS, filterAnalyticsEvent } from './analyticsFilter';

console.log('===========================================================');
console.log('ANALYTICS FILTER UNIT TESTS (Privacy & Hobby Quota Guard)');
console.log('===========================================================');

const originalGlobalDnt = (globalThis as { doNotTrack?: string | null }).doNotTrack;
const originalNavDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');

function resetDnt() {
  (globalThis as { doNotTrack?: string | null }).doNotTrack = undefined;
  if (originalNavDescriptor) {
    Object.defineProperty(globalThis, 'navigator', originalNavDescriptor);
  }
}

try {
  // 1. Exact allowlist check
  assert.deepEqual([...ALLOWED_ANALYTICS_PATHS], [
    '/',
    '/questionnaire',
    '/results',
    '/langkah-selanjutnya',
  ]);
  console.log('✓ [PASS] Allowlist matches exact 4 key routes');

  // 2. Allowed paths (with/without trailing slash, query/hash stripped)
  const allowedCases: Array<[string, string]> = [
    ['https://roadshow-2027.vercel.app/', 'https://roadshow-2027.vercel.app/'],
    ['https://roadshow-2027.vercel.app/?utm_source=ig#hero', 'https://roadshow-2027.vercel.app/'],
    ['https://roadshow-2027.vercel.app/questionnaire', 'https://roadshow-2027.vercel.app/questionnaire'],
    ['https://roadshow-2027.vercel.app/questionnaire/?step=3#top', 'https://roadshow-2027.vercel.app/questionnaire'],
    ['https://roadshow-2027.vercel.app/results', 'https://roadshow-2027.vercel.app/results'],
    ['https://roadshow-2027.vercel.app/results/?token=secret#rank-1', 'https://roadshow-2027.vercel.app/results'],
    ['https://roadshow-2027.vercel.app/langkah-selanjutnya/', 'https://roadshow-2027.vercel.app/langkah-selanjutnya'],
    ['/', '/'],
    ['/?a=1#b', '/'],
    ['/questionnaire/', '/questionnaire'],
    ['/results/?foo=bar#baz', '/results'],
    ['/langkah-selanjutnya?ref=1#cards', '/langkah-selanjutnya'],
  ];

  for (const [inputUrl, expectedUrl] of allowedCases) {
    const res = filterAnalyticsEvent({ type: 'pageview', url: inputUrl });
    assert.ok(res !== null, `Expected allowed event for ${inputUrl}`);
    assert.equal(res.type, 'pageview');
    assert.equal(res.url, expectedUrl, `Expected sanitized url ${expectedUrl} for ${inputUrl}`);
  }
  console.log(`✓ [PASS] All ${allowedCases.length} allowed path & query/hash stripping cases passed`);

  // 3. Denied paths (sub-pages, comparison, favorites, admin, unknown, invalid)
  const deniedUrls = [
    'https://roadshow-2027.vercel.app/program-studi',
    'https://roadshow-2027.vercel.app/program-studi/teknik-sipil',
    'https://roadshow-2027.vercel.app/program/ft-sipil',
    'https://roadshow-2027.vercel.app/langkah-selanjutnya/beasiswa',
    'https://roadshow-2027.vercel.app/langkah-selanjutnya/biaya-ukt',
    'https://roadshow-2027.vercel.app/langkah-selanjutnya/jadwal-seleksi',
    'https://roadshow-2027.vercel.app/bandingkan',
    'https://roadshow-2027.vercel.app/favorit',
    'https://roadshow-2027.vercel.app/admin',
    'https://roadshow-2027.vercel.app/intro',
    'https://roadshow-2027.vercel.app/offline',
    'https://roadshow-2027.vercel.app/404',
    'https://roadshow-2027.vercel.app/tidak-ditemukan',
    '/program-studi/teknik-sipil',
    '//evil.example/questionnaire',
    'javascript:alert(1)',
    '',
  ];

  for (const url of deniedUrls) {
    const res = filterAnalyticsEvent({ type: 'pageview', url });
    assert.equal(res, null, `Expected null for denied URL ${url}`);
  }
  console.log(`✓ [PASS] All ${deniedUrls.length} denied path & malformed URL cases dropped`);

  // 4. Custom events dropped (Hobby plan = pageviews only)
  const customEvt: BeforeSendEvent = {
    type: 'event',
    url: 'https://roadshow-2027.vercel.app/results',
  };
  assert.equal(filterAnalyticsEvent(customEvt), null, 'Custom event must return null');
  console.log('✓ [PASS] Non-pageview event dropped');

  // 5. Do-Not-Track checks
  (globalThis as { doNotTrack?: string | null }).doNotTrack = '0';
  assert.ok(
    filterAnalyticsEvent({ type: 'pageview', url: 'https://roadshow-2027.vercel.app/results' }) !== null,
    'DNT=0 should allow allowed path'
  );

  (globalThis as { doNotTrack?: string | null }).doNotTrack = '1';
  assert.equal(
    filterAnalyticsEvent({ type: 'pageview', url: 'https://roadshow-2027.vercel.app/' }),
    null,
    'globalThis.doNotTrack=1 must drop event'
  );

  (globalThis as { doNotTrack?: string | null }).doNotTrack = undefined;
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { doNotTrack: '1' },
  });
  assert.equal(
    filterAnalyticsEvent({ type: 'pageview', url: 'https://roadshow-2027.vercel.app/questionnaire' }),
    null,
    'navigator.doNotTrack=1 must drop event'
  );

  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { doNotTrack: '0' },
  });
  assert.equal(
    filterAnalyticsEvent({ type: 'pageview', url: 'https://roadshow-2027.vercel.app/questionnaire' })?.url,
    'https://roadshow-2027.vercel.app/questionnaire',
    'navigator.doNotTrack=0 should allow event'
  );
  console.log('✓ [PASS] Do-Not-Track on/off (globalThis & navigator) verified');
} finally {
  resetDnt();
  (globalThis as { doNotTrack?: string | null }).doNotTrack = originalGlobalDnt;
}

console.log('\n🎉 ALL ANALYTICS FILTER UNIT TESTS PASSED!');
