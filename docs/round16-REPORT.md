# Round 16 Report: Card Text Overflow Hotfix & Pixel-Diff Test Suite

**Date**: 2026-11-21  
**Scope**: `src/lib/canvasCardGenerator.ts`, `scripts/test-share-card-layout.ts`, `scripts/render-and-verify-cards.js`  
**Target Output**: `docs/round16/`

---

## 1. Root Cause Analysis

In `canvasCardGenerator.ts`, `evaluateCardsLadder` calculated the description and content wrap width as `contentW - padCard * 2 - 32` (yielding ~896 px in story format) without subtracting the left indentation of the text (`textLeftX = cardX + padCard + badgeSize + 20` ≈ 160 px). The actual available width inside the card container was `containerRight - padCard - textLeftX = 1024 - 20 - 160 = 844 px`. Because the wrapping engine was passed an 896 px budget starting at $x = 160$, text lines were allowed to span up to $x = 160 + 896 = 1056\text{ px}$, causing words at the end of lines (such as "identifikasi bahaya" in Card #1 and "sensori organoleptik" in Card #3) to cross the card's right border ($x \approx 1024$) and bleed into the frame margin ($x \approx 1054$). 

**Why the previous tests missed it:** Prompt N's test suite strictly checked vertical collision intervals (`prevBottom <= nextTop`) and outer component bounding boxes against canvas margins, but contained zero horizontal right-edge assertions for text elements inside cards (`card.descRect.x + card.descRect.w <= card.rect.x + card.rect.w - PAD_CARD`). Furthermore, the unit test invoked `summarizeDescription` with a hardcoded `maxWidth: 800` rather than the runtime card layout width, tested with a dummy context lacking loaded browser fonts (falling back to character heuristics), and the Playwright verification script only checked QR code string decoding and file size limits without validating pixel containment.

---

## 2. What Changed

1. **Universal `drawWrappedText` Engine (`src/lib/canvasCardGenerator.ts`)**:
   - Single source of truth for text measurement, wrapping at a `maxWidth - 4 px` sub-pixel safety margin, and drawing with identical context state (`ctx.font`, `letterSpacing`, `textAlign`, `textBaseline`).
   - Ad-hoc wrapping and measurement code paths deleted.
   - Built-in font shrink fallback: if measured width ever exceeds `maxWidth`, it automatically ladder-shrinks the font rather than drawing beyond container boundaries.
   - Integrated test recording hooks (`startRecordingDrawCalls`, `getRecordedDrawCalls`, `clearRecordedDrawCalls`) to audit line widths against maximum widths.

2. **Strict Container-Relative Wrapping Widths**:
   - `maxWidth` for any text inside a container is now computed as `container.right - PAD_CARD - text.x` (accounting for the rank badge indentation).
   - In Story format, description and reason wrap width is now strictly 844 px ($x \in [160, 1004]$), leaving a 20 px inner margin before the card's border ($x = 1024$).

3. **Equal Vertical Rhythm & Bottom Alignment**:
   - Anchored "Kenapa cocok" (reason) to `finalCardH - padCard - c.reasonH` across all cards.
   - Any extra height slack in cards #2 and #3 is absorbed in the flexible middle gap rather than creating 70–90 px empty dead space at the bottom edge.

4. **Last-Resort Canvas Clip Guard**:
   - Every program card text drawing is wrapped in `ctx.save(); ctx.beginPath(); ctx.rect(innerCardX, innerCardY, innerCardW, innerCardH); ctx.clip(); ... ctx.restore();`.
   - Instrumented with `clipEngagedCounter` to guarantee that cards stay within bounds naturally without relying on clipping (`clipEngagedCount === 0`).

5. **Comprehensive Font Preloading (`ensureFontsLoaded`)**:
   - Explicitly loads and awaits normal, bold, and italic font variants (`italic 10px..34px "Geist Sans"`, `Press Start 2P`, `Silkscreen`, `Geist Mono`) before text measurement.

6. **Header Geometry Synchronization**:
   - Synchronized `headerH` in Story, Square, and Landscape layouts to fully bound the title, subtitle, and tagline, eliminating tagline collision into `participant.box`.

7. **Pixel-Based Test Suite (`scripts/test-share-card-layout.ts`)**:
   - Added horizontal bounding assertions (`card.nameRect.x + card.nameRect.w <= cardRight - padCard`, etc.) to Section 3.
   - Added Section 5: renders each permutation twice in Playwright Chromium — (A) normal, (B) with `fillText`/`strokeText` no-op'd.
   - Diffs Canvas A vs Canvas B over the entire canvas outside container interiors. Any differing pixel outside container interiors triggers immediate failure with exact coordinates `(x, y)`.
   - Audits 54 permutations across 6 stress datasets (Owner K3/Gizi/Tekpan, Longest Ringkasan, Longest Title, Longest Prospek, RIASEC 25/25/8/50/5/5, RIASEC 100/88/75/33/31/27) x 3 formats x 3 themes.

8. **Verification Artifacts (`scripts/render-and-verify-cards.js`)**:
   - Output directory pointed to `docs/round16/`.
   - Added owner cases across all 3 formats x all 3 themes (9 cards) + core permutations + stress edge cases (total 26 PNGs).

---

## 3. Test & Verification Results

1. **`npm run test:card`**:
   - **Section 1**: WCAG contrast ratio $\ge 4.5:1$ passed for all themes.
   - **Section 2**: Number formatting (Indonesian decimal comma `86,44%`) and handle formatting (`@` preservation) passed.
   - **Section 3**: 5,386/5,386 pure geometry assertions passed (100%), including vertical clearance and horizontal bounding checks.
   - **Section 4**: Deterministic description subsequence verified on all 70 programs.
   - **Section 5**: 54/54 pixel-diff & boundary runs passed (100%):
     - 0 differing pixels outside container interiors across all runs.
     - 100% of `drawWrappedText` calls have measured line width $\le$ `maxWidth`.
     - `clipEngagedCount === 0` across all runs.

2. **`node scripts/render-and-verify-cards.js`**:
   - Rendered 26 PNGs to `docs/round16/`.
   - 100% of QR codes decoded by `jsQR` and matched `https://roadshow-2027.vercel.app`.
   - All card file sizes $\le 2.5\text{ MB}$ (range: 320 KB – 760 KB).

3. **`npm test`**:
   - All 13 test suites and 14 data integrity guards passed with 0 errors.

4. **`npm run build`**:
   - Production Next.js 16.4.5 Turbopack build succeeded with 86 static routes generated.
   - Post-build CSS check passed: 122.1 KB payload, all Tailwind v4 utilities verified.

5. **Visual Inspection of `docs/round16/`**:
   - `seek-story-owner-meadow.png`: Card #1 (K3) description wraps cleanly to line 2; "identifikasi" and "industri" end with generous margin inside the card boundary. Reason line anchored to bottom with 20 px padding.
   - Cards #2 (Gizi) and #3 (Tekpan): zero bottom dead space, uniform 20 px bottom padding, identical card heights.
   - Square and Landscape formats: cards, headers, ribbons, and footers maintain proportional balance and zero text overflow.

---

## 4. Items Not Run

None. All required unit tests, geometry assertions, pixel-diff tests, production builds, and visual PNG inspections were completed.
