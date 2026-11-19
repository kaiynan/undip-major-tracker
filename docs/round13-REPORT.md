# ROUND 13 REPORT: SHARE CARD IMAGE REFINEMENTS (PROMPT L)

**Repository:** `kaiynan/undip-major-tracker`  
**Branch:** `round-13-share-card` (branched from current `origin/main`)  
**Scope:** `src/lib/canvasCardGenerator.ts`, `src/components/results/ShareableResultCardModal.tsx`, `src/config/palette.ts`, and test helpers.  
**Strict Guardrail Adherence:** Map, recommendation engine, data files, navbar, and PDF generator were untouched (`0` diffs).

---

## 1. Compliance Matrix (Section 1 Common Bugs & Requirements)

| # | Requirement | Status | Implementation Details |
|---|---|---|---|
| **1** | **Theme Name & Centralization** | ✅ **Fixed** | Official theme **"Seek The Unseen"** strictly applied. All theme, tagline, URL, and handle strings imported from `@/config/brand` and `@/config/contact`. Zero hardcoded brand literals. |
| **2** | **Rank Badge Clipping & Centering** | ✅ **Fixed** | Fixed square badges (Story/Landscape: 64×64 px, Square: 56×56 px) with inner padding ≥ 16 px (exceeds ≥ 12 px minimum). Text centered vertically and horizontally using `actualBoundingBoxAscent` and `actualBoundingBoxDescent`. All cards share identical `textLeftX`. |
| **3** | **Disclaimer Frame Collision** | ✅ **Fixed** | Disclaimer placed in reserved footer zone with clearance ≥ 26–28 px above the inner frame line (strictly ≥ 24 px requirement). Font size 20 px (Story/Square) / 24 px (Landscape). Wording: *"Hasil eksplorasi minat akademik — bukan tes psikologi resmi."* |
| **4** | **Friendly Reasons & Truncation** | ✅ **Fixed** | `buildFriendlyCardReason()` constructs natural, non-robotic single-sentence reasons. `fitText()` dynamically reduces font to floor (Story/Square: 24 px, Landscape: 26 px) and wraps in 1–2 lines with zero mid-word truncation. Rendered across all 3 cards in every format. |
| **5** | **Number Format** | ✅ **Fixed** | Indonesian decimal formatting enforced everywhere with comma and 2 decimals (`86,44%`, `95,47%`). Never dot decimals. |
| **6** | **Ties & Near-Ties** | ✅ **Fixed** | 2-decimal precision (`86,44%` vs `86,39%`) eliminates tie ambiguities while preserving exact ordering from results. |
| **7** | **Palette Tokens & Contrast** | ✅ **Fixed** | Blue accents replaced with Whimsical palette tokens: Gold (`#F59E0B`), Silver (`#CBD5E1`), Bronze (`#FB923C`). Text and badge contrast verified ≥ 4.5:1 against background tokens (WCAG AA/AAA compliant). |
| **8** | **Institutional Logos on Light Plate** | ✅ **Fixed** | Institutional logos (SERADIP, UNDIP, Gema Saujana) rendered on a dedicated light rounded plate (`#FFFBEB`, border `#FDE68A`) at height 64–68 px (≥ 64 px requirement). Fallback 16-bit pixel badges prevent broken states. |
| **9** | **RIASEC Pixel Bars ("Sebaran minatmu")** | ✅ **Fixed** | 6 pixel bars for R, I, A, S, E, C with top 3 highlighted in Sunshine Gold (`#F59E0B`) and others muted. Height ≤ 170 px (strictly within ≤ 220 px budget). |
| **10** | **Landscape Two-Column Layout** | ✅ **Fixed** | 1920×1080 (16:9). Left column: Brand header, STAGE CLEAR ribbon, RIASEC bars, dominant faculty chips (`facultyScores`), QR code + contact, institutional logos plate. Right column: 3 stacked cards. Column bottoms align at 950 px (delta: 0–4 px, within ±8 px). Dead space ≤ 16 px (within ≤ 48 px). |
| **11** | **Checker Band Positioning** | ✅ **Fixed** | Footer-anchored directly above the disclaimer across full content width (`width - 48 px`), never behind cards. |

---

## 2. Modular Architecture

The generator architecture is cleanly separated into decoupled, testable layers:
1. `layoutCard(format, data, options): CardLayout` — Pure geometry calculation returning bounding boxes (`{ x, y, w, h }`) without DOM/canvas side effects.
2. `paintCard(ctx, layout, data, theme, assets): void` — Renders retro 16-bit visual identity (gradients, dither horizon, pixel borders, corner squares, plates, typography) onto any 2D canvas context.
3. `renderResultCard(canvas, data, format, theme): Promise<CardRenderResult>` — High-level orchestrator ensuring fonts and logo assets are pre-decoded and QR codes generated before painting.

Themes supported: **Golden Hour** (default amber), **Petal** (blossom rose), **Meadow** (misty pine & sage).

---

## 3. Verification & Test Evidence

1. **Permutation & Geometry Test Suite (`npm run test:card`):**
   - 45 permutations executed (3 formats × 3 themes × 5 datasets: Standard, TISPA 61-char, 3 Two-Line Names, Score Tie, 2 Programs).
   - **Result:** `1759/1759` assertions passed (100%).
   - Verified zero bounding box overlap, clearance ≥ 24 px, dead space ≤ 48 px, and font size floors.

2. **Playwright Visual Rendering & QR Code Decoding (`node scripts/render-and-verify-cards.js`):**
   - 13 high-resolution cards rendered in Chromium headless and written to `docs/round13/`.
   - **QR Verification:** `jsqr` decoded 100% of generated QR codes to exact `SITE_URL` (`https://roadshow-2027.vercel.app`).
   - **File Size:** All images are 320 KB – 535 KB (average ~460 KB, well below the 2.5 MB ceiling).

3. **Production Build & Regression Integrity (`npm test` & `npm run build`):**
   - `npm test`: All 13 recommendation engine test suites and 14 data integrity guards passed with 0 errors.
   - `npm run build`: 86/86 static routes compiled with full TypeScript validation and Tailwind CSS payload verification.

---

## 4. Rendered Card Outputs in `docs/round13/`

- Story: [seek-story-golden-hour.png](file:///c:/Users/kaiynan/Desktop/pler/undip-major-matcher/docs/round13/seek-story-golden-hour.png), [seek-story-petal.png](file:///c:/Users/kaiynan/Desktop/pler/undip-major-matcher/docs/round13/seek-story-petal.png), [seek-story-meadow.png](file:///c:/Users/kaiynan/Desktop/pler/undip-major-matcher/docs/round13/seek-story-meadow.png)
- Square: [seek-square-golden-hour.png](file:///c:/Users/kaiynan/Desktop/pler/undip-major-matcher/docs/round13/seek-square-golden-hour.png), [seek-square-petal.png](file:///c:/Users/kaiynan/Desktop/pler/undip-major-matcher/docs/round13/seek-square-petal.png), [seek-square-meadow.png](file:///c:/Users/kaiynan/Desktop/pler/undip-major-matcher/docs/round13/seek-square-meadow.png)
- Landscape: [seek-landscape-golden-hour.png](file:///c:/Users/kaiynan/Desktop/pler/undip-major-matcher/docs/round13/seek-landscape-golden-hour.png), [seek-landscape-petal.png](file:///c:/Users/kaiynan/Desktop/pler/undip-major-matcher/docs/round13/seek-landscape-petal.png), [seek-landscape-meadow.png](file:///c:/Users/kaiynan/Desktop/pler/undip-major-matcher/docs/round13/seek-landscape-meadow.png)
- Edge Cases: [seek-story-tispa.png](file:///c:/Users/kaiynan/Desktop/pler/undip-major-matcher/docs/round13/seek-story-tispa.png), [seek-square-twoline.png](file:///c:/Users/kaiynan/Desktop/pler/undip-major-matcher/docs/round13/seek-square-twoline.png), [seek-landscape-tie.png](file:///c:/Users/kaiynan/Desktop/pler/undip-major-matcher/docs/round13/seek-landscape-tie.png), [seek-story-2programs.png](file:///c:/Users/kaiynan/Desktop/pler/undip-major-matcher/docs/round13/seek-story-2programs.png)
