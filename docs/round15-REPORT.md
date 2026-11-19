# Prompt N Verification Report: Share Card Measured Layout & Defect Resolution

## 1. Defect Resolution Table (Owner's 11 Reported Defects)

Every single defect observed in the 2026-11-20 exports has been visually inspected on rendered PNGs in `docs/round15/` and verified resolved:

| # | Format | Defect Description | Status | Verification & Resolution Details |
|---|---|---|---|---|
| 1 | Square | Banner starts at y≈182 covering tagline & event line; "STAGE CLEAR" overlaps "Profil: …" | **Fixed** | Measured layout calculates exact header bottom. Banner starts ≥ 32px (`GAP_BLOCK`) below tagline; 2 text lines measured with independent y-baselines. |
| 2 | Square | Banner → card #1 gap only ~12 px | **Fixed** | Enforced strict `GAP_BLOCK = 32px` clearance between banner bottom and Card #1 top. |
| 3 | Square | Cards span x≈24–1056 crossing gold frame line (inner frame x=32, 1048) | **Fixed** | All cards strictly bounded within `SAFE` rect ($x \in [56, 1024]$), maintaining 24px inner clearance from gold frame lines. |
| 4 | Square | Program titles cut with "…", descriptions single line cut with "…" | **Fixed** | Titles wrapped to ≤ 2 lines shrinking 28→22px (with Silkscreen fallback). Descriptions summarized at clause boundaries without "...". |
| 5 | Landscape | Banner covers tagline in left column | **Fixed** | Left column layout computes measured header bounds, ensuring banner starts ≥ 32px below tagline. |
| 6 | Landscape | "Prospek" drawn on top of reason; prospek runs off canvas right edge | **Fixed** | Vertical stacking pass computes non-overlapping y-coordinates; prospects formatted via `formatProspectsLine` bounded by card inner width or dropped via ladder. |
| 7 | Landscape | Cards right edge (x≈1895) crosses frame line (≈1888) | **Fixed** | Right cards column strictly bounded to `SAFE` rect ($x \in [803, 1864]$), ending 24px before inner frame line at x=1888. |
| 8 | Landscape | "Pindai untuk Mulai Eksplorasi" runs to x≈865 colliding with right col; chips 14px | **Fixed** | CTA text wrapped to 2 lines ($w \le 707\text{px}$) leaving full 40px gutter; dominant faculty chips enlarged to 20px with measured bounding boxes. |
| 9 | Landscape | Descriptions cut with "…"; reason & prospek collide vertically | **Fixed** | Deterministic summarizer produces complete clauses ending in periods; vertical stacking pass guarantees strict vertical separation. |
| 10 | Story | Cards cross frame line; "Prospek" lines run off canvas | **Fixed** | Story cards strictly confined to `SAFE.w = 968px`; prospects bounded to max 2 role-shortened items or omitted. |
| 11 | Story | Reason cut with "…"; tagline→banner gap ~6px; banner/RIASEC→card gap ~36px | **Fixed** | Reasons wrap to ≤ 2 lines or use short clause without "…"; tagline→banner gap $\ge 32\text{px}$; RIASEC→card #1 gap $\ge 32\text{px}$. |

---

## 2. Degradation Ladder Steps Used in Stress & Permutation Testcases

| Test Case | Format | Theme | Ladder Step | Description / Prospects State |
|---|---|---|---|---|
| `seek-story-owner-cases` | Story (1080×1920) | golden-hour | **Step 3** | Desc 2 lines, prospek dropped to preserve 32px block gaps |
| `seek-square-owner-cases` | Square (1080×1080) | petal | **Step 4** | Desc 1st sentence only, single-line reason, no footer overlap |
| `seek-landscape-owner-cases` | Landscape (1920×1080) | meadow | **Step 3** | Desc 2 lines, prospek dropped, perfect column alignment ($\Delta \le 8\text{px}$) |
| `seek-story-golden-hour` | Story | golden-hour | **Step 1** | Desc 3 lines, full prospects shown |
| `seek-story-petal` | Story | petal | **Step 1** | Desc 3 lines, full prospects shown |
| `seek-story-meadow` | Story | meadow | **Step 1** | Desc 3 lines, full prospects shown |
| `seek-square-golden-hour` | Square | golden-hour | **Step 1** | Desc 1 line, prospek dropped |
| `seek-square-petal` | Square | petal | **Step 1** | Desc 1 line, prospek dropped |
| `seek-square-meadow` | Square | meadow | **Step 1** | Desc 1 line, prospek dropped |
| `seek-landscape-golden-hour` | Landscape | golden-hour | **Step 1** | Desc 3 lines, full prospects shown |
| `seek-landscape-petal` | Landscape | petal | **Step 1** | Desc 3 lines, full prospects shown |
| `seek-landscape-meadow` | Landscape | meadow | **Step 1** | Desc 3 lines, full prospects shown |
| `seek-story-three-long` | Story | golden-hour | **Step 2** | Desc 2 lines, full prospects shown |
| `seek-square-three-long` | Square | golden-hour | **Step 4** | Desc 1st sentence only, single-line reason |
| `seek-landscape-three-long` | Landscape | golden-hour | **Step 3** | Desc 2 lines, prospek dropped |
| `seek-story-longest-desc` | Story | petal | **Step 0** | Full description (4 lines) and full prospects shown |
| `seek-square-tispa` | Square | meadow | **Step 4** | 61-char title wrapped in 2 lines with Silkscreen, no ellipsis |
| `seek-story-2programs` | Story | golden-hour | **Step 0** | 2 programs, generous card padding |
| `seek-square-1program` | Square | petal | **Step 0** | 1 program, generous card padding |
| `seek-landscape-nodesc` | Landscape | meadow | **Step 0** | Program without official ID omits desc cleanly (evidence-or-omit) |

---

## 3. Test & Verification Summary

1. **Geometry & Permutation Suite (`npm run test:card`):**
   - 45 permutations (3 formats × 3 themes × 5 datasets) + 70 program description subsequence unit tests.
   - **4,924 / 4,924 assertions passed (100%)**.
   - Verified: 0 ellipses drawn, 0 text rectangle collisions, 0 container boundary crossings, strict font floors (titles $\ge 22\text{px}$, body $\ge 24\text{px}$ story/square, $\ge 26\text{px}$ landscape, labels $\ge 20\text{px}$).
2. **Visual & QR Rendering Suite (`node scripts/render-and-verify-cards.js`):**
   - 20 rendered high-resolution PNGs generated into `docs/round15/`.
   - 100% of QR codes decoded via `jsQR` matching `https://roadshow-2027.vercel.app`.
   - All image file sizes strictly $\le 2.5\text{MB}$ (range: 317 KB to 755 KB).
   - Confirmed by manual image inspection of rendered PNGs.
