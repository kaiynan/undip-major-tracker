# Round 19 Report - Privacy-Friendly Visit Counter (Vercel Web Analytics)

## 1. What Changed
- **Dependency:** added exact `@vercel/analytics@2.0.1` (`package.json`, `package-lock.json`), verified `0` extra runtime dependencies via `npm ls`.
- **Filter & Gate:** added pure `filterAnalyticsEvent` (`src/lib/analyticsFilter.ts`), client component `AnalyticsGate` (`src/components/ui/AnalyticsGate.tsx`, active only when `NEXT_PUBLIC_ANALYTICS === 'on'`), and mounted `<AnalyticsGate />` in `src/app/layout.tsx` (1 import + 1 JSX line after `<PwaRegistrar />`).
- **Service Worker (`public/sw.js`):** bumped `CACHE_NAME` (`seek-the-unseen-v2` -> `seek-the-unseen-v3`) and added `url.pathname.startsWith('/_vercel/')` to the fetch bypass guard; aligned cache name assertion in `scripts/audit-production-readiness.js`.
- **Footer (`src/components/ui/Footer.tsx`):** appended exact sentence inside `"DISCLAIMER RESMI PLATFORM"`:
  `"Jawabanmu hanya tersimpan di perangkatmu; kami hanya menghitung jumlah kunjungan halaman, tanpa cookie dan tanpa data pribadi."`
- **Docs & Tests:** added `docs/analytics.md` (Indonesian owner guide), `src/lib/analyticsFilter.test.ts` (in `npm test`), and `scripts/test-analytics.js` (`npm run test:analytics`).

## 2. Allowlist & Privacy Filtering (`src/lib/analyticsFilter.ts`)
- **Allowed normalized paths:** `/`, `/questionnaire`, `/results`, `/langkah-selanjutnya` (`trailing slash` normalized; query string and `#hash` stripped before sending).
- **Dropped:** all sub-pages and other routes (`/program-studi/*`, `/program/*`, `/langkah-selanjutnya/*`, `/bandingkan`, `/favorit`, `/admin`, `/intro`, `/offline`, 404/unknown), non-pageview events (`type !== 'pageview'`), and any visit where `navigator.doNotTrack === '1'` or `globalThis.doNotTrack === '1'`.

## 3. Hobby Budget Estimate & Assumptions
- **Vercel Hobby facts:** `50,000` events/month shared across all projects in the same team/account, page views only (no custom events), `1`-month reporting window, no overage fees (collection continues 3 days past limit, then pauses 7 days).
- **Estimate:** unfiltered browsing (`6-10` pages/student) limits a month to `~4,000-11,000` students. Restricting to the 4 allowlisted paths cuts collection to `~3-4` events/student (`~12,500-16,600` students per `50,000` events on a solo project, before `DNT=1` exclusions).

## 4. Owner Checklist (`docs/analytics.md` Steps a-f)
- `(a)` Enable **Web Analytics** in Vercel Project -> **Analytics**.
- `(b)` Add env var `NEXT_PUBLIC_ANALYTICS=on` for **Production only** under **Settings -> Environment Variables**, then redeploy.
- `(c)` Read **Visitors per day**, **Pages** funnel (`/` -> `/questionnaire` -> `/results`; note `/results` counts every page view/reload, not unique completions), and **Devices**.
- `(d)` Capture screenshots / export numbers at the end of the roadshow before the **1-month** reporting window rolls over.
- `(e)` Watch usage notifications near `50,000`: drop `'/langkah-selanjutnya'` from `ALLOWED_ANALYTICS_PATHS` first, or switch to Plan B (**Cloudflare Web Analytics** / **GoatCounter**).
- `(f)` Review Vercel Hobby **non-commercial use** terms given sponsor branding on the site.

## 5. Verification & Unverified Scope
- **Local checks verified:** scoped `eslint` on all Round 19 files (`0` errors, `0` warnings; repo-wide `npm run lint` exits `1` solely due to `7` pre-existing `no-explicit-any` errors in untouched `origin/main` `scripts/test-share-card-layout.ts` and `3` `no-unused-vars` warnings in untouched `src/lib/canvasCardGenerator.ts`), `npm test` (incl. `analyticsFilter.test.ts`), `npm run build`, `npm run test:analytics` (`84` HTML files clean in OFF build; script injected once per page in ON mode; `/_vercel/insights/script.js` served `fromServiceWorker=false` with `0` `/_vercel/` entries in `seek-the-unseen-v3`; `/`, `/questionnaire`, `/results` work offline), `npm run test:navbar`, `npm run test:card`, `node scripts/check-og-tags.js`, `npx tsx scripts/check-map.ts`, `node scripts/test-map-production.js`, `node scripts/test-round7-exports.js`, `node scripts/audit-production-readiness.js`, and `node scripts/run-all-prod-tests.js`.
- **Expected localhost exception:** when `NEXT_PUBLIC_ANALYTICS=on` locally, `/_vercel/insights/script.js` returns HTTP `404` on `scripts/serve-out.js` because Vercel edge injects that route only on Vercel deployments (`test-analytics.js` documents and exempts this `404`; default OFF build emits `0` requests and `0` console/page errors across all prod checks).
- **Not verified (requires live deployment):** real event ingestion cannot run locally. Confirm post-deploy by visiting `/`, `/questionnaire`, and `/results` on the live Production URL and verifying counts appear in the Vercel **Analytics** tab.
