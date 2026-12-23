# Round 17 Report - Sponsor Integration (`Student Center`)

## 1. Asset Processing & Opaque-Region Verification
- **Input:** `assets/originals/Sponsor (Student Center).jpeg` (`1204x616`, untouched original).
- **Output:** `public/logos/sponsors/student-center.png` (`512x178`, proportional, transparent background).
- **Method:** Reused Round 14 flood-fill BFS + 2px edge defringing/feathering (`bgCount: 631,175`, enclosed `D`/`R` counters: `2,685` px, preserved white tagline pixels inside dark bar: `983` px, edge-defringed: `8,766` px, trim `[30, 67, 1078x374]` with zero logo cropping). Verification previews saved in `docs/round17/`.
- **Opaque-region check:** At native `1204x616` before scaling, `85,293 / 85,293` interior opaque pixels match original RGB (`maxDiff = 0`, threshold `<= 2`). At `512x178`, comparing against an uncleaned white-background downscale shows up to `58` channel delta (`2,082 / 14,512` `3x3`-eroded pixels > `2`) due to Chromium multi-tap downsampling blending transparent `(0,0,0,0)` vs `#FFFFFF` near thin strokes.

## 2. Legibility Per Placement (WCAG Contrast, No Plate/Outline)
Sampled opaque median colors: black text/bar `[0,0,0]`, red `CENTER` `[197,22,34]`, arcs `[226,111,93]`. **Owner request:** supply a reversed/light version of the Student Center logo for dark placements; dark elements are placed as-is per rules.

| Placement | Background | Black | Red | Arcs | Verdict |
|---|---|---:|---:|---:|---|
| 1. Intro (`PixelIntroOverlay`) | `#1A0E08` | `1.11:1` | `3.16:1` | `6.00:1` | Low contrast on black text (< 3:1) |
| 2. Navbar (`Navbar`) | `#1A0E08` | `1.11:1` | `3.16:1` | `6.00:1` | Low contrast on black text (< 3:1) |
| 3. Tentang Kami (`PixelTentangKamiScene`) | `#24130C` | `1.17:1` | `2.99:1` | `5.68:1` | Low contrast on black/red (< 3:1) |
| 4. Share Card (`golden-hour` / `petal` / `meadow`) | `#2E180B` / `#3A121E` / `#0F2A1A` | `1.25-1.37:1` | `2.57-2.81:1` | `4.88-5.33:1` | Low contrast on black/red (< 3:1) |
| 5. Footer (`Footer`) | `#050A16` | `1.06:1` | `3.31:1` | `6.28:1` | Low contrast on black text (< 3:1) |
| 6. PDF Export Header (`pdfGenerator`) | `#F5EBE1` | `17.85:1` | `5.08:1` | `2.68:1` | Legible text/red; arcs < 3:1 |
| 7. OG Default (`og-default.png`) | `#24130C` | `1.17:1` | `2.99:1` | `5.68:1` | Low contrast on black/red (< 3:1) |

## 3. Navbar Scaling & Breakpoint Rules
- Hidden `< 360px` (`hidden min-[360px]:flex`) so brand text, `MULAI TES`, and hamburger button never overlap or drop below `44px` touch targets.
- Height schedule (`>= 360px`): `13px` (`360-379px`), `18px` (`380-639px`), `24px` (`sm` `640-767px`), `28px` (`md` `768-1023px`), `24px` (`lg` `1024-1279px` to clear desktop nav links), `32px` (`xl` `>= 1280px`).

## 4. Zero-Diff Regression Proofs
- **Share Cards (3 formats x 3 themes):** `outside_diff = 0` on all 9 PNGs; changes strictly within header sponsor rect (`2,153 - 2,740` px; Story `129x45@(152,66)`, Square `129x45@(148,66)`, Landscape `144x50@(156,67)`).
- **PDF Export (`pdftoppm` 150 DPI + `pdftotext`):** `pdftotext` byte-identical (`8,761` bytes). Pages 2-4 `total_diff = 0` px. Page 1 `3,946` px changed (`958,134..1136,196`) strictly inside expected sponsor rect (`958,133..1139,198`), `outside_diff = 0` px.
- **OG Images:** `og-bandingkan.png`, `og-favorit.png`, `og-langkah-selanjutnya.png`, `og-program-studi.png`, `og-results.png` match `origin/main` SHA-256 hashes identically. `og-default.png` same-Chrome `N=0` vs `N=1` diff is `1,219` px strictly within `(585,502..673,531)` (vs `origin/main` Nov-2026 Chrome raster: `427,603` px full-canvas radial-gradient/AA variance, outside mean channel diff `1.005`, max `31`).
- **Web `N=0` vs Baseline (`320, 390, 768, 1440`):** `tentang-kami` (4/4), `footer` (4/4), and `intro-768/1440` = `0` px diff. `navbar-320/390` = `0` px diff inside navbar (`y < 56`; `40`/`120` px delta <= `1` in Hero sky below). `navbar-768/1440` = `109` px in animated Roadshow tile (`x=32..46`/`40..54`) + Hero glow below `y=68`, `0` px elsewhere. `intro-320/390` = `2,814`/`1,385` px in center pulsing glow animation.

## 5. Git Diff & Verification Notes
- **Tracked changes (`git diff --stat origin/main`, 14 files):** `package.json`, `public/og/og-default.png`, `public/sw.js` (`seek-the-unseen-v3`), `scripts/{audit-production-readiness.js,gen-og.js,render-and-verify-cards.js,test-navbar.js,test-share-card-layout.ts}`, `src/components/pixel/{PixelIntroOverlay.tsx,PixelTentangKamiScene.tsx}`, `src/components/ui/{Footer.tsx,Navbar.tsx}`, `src/lib/{canvasCardGenerator.ts,pdfGenerator.ts}`.
- **Added files:** `src/config/sponsors.ts`, `public/logos/sponsors/student-center.png`, `scripts/test-sponsors.ts`, `docs/round17-REPORT.md`, `docs/round17/*` (plus owner input `assets/originals/Sponsor (Student Center).jpeg`; pre-existing untracked `laporan_kurir.csv` untouched).
- **Note on caveats:** Dark placements wait on owner's reversed logo asset; `og-default.png` full-canvas diff vs `origin/main` reflects Chrome version raster differences as isolated above (`N=0` vs `N=1` on current Chrome proves zero outside-box shift).
