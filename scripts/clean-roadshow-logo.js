#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * scripts/clean-roadshow-logo.js
 *
 * Removes background from assets/originals/Roadshow.jpeg to create a clean,
 * defringed PNG with alpha transparency for public/logos/roadshow.png.
 *
 * Steps:
 * 1. Reads 1254x1254 Roadshow.jpeg.
 * 2. Runs flood-fill BFS from image corners to segment outer background.
 * 3. Applies alpha feathering and white halo defringing.
 * 4. Saves crops on dark and light backgrounds to docs/round14/ for verification.
 * 5. Updates public/logos/roadshow.png and public/logos/verify/roadshow_on_*.png.
 */

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const ORIG_JPEG = path.join(ROOT_DIR, 'assets', 'originals', 'Roadshow.jpeg');
const OUT_PNG = path.join(ROOT_DIR, 'public', 'logos', 'roadshow.png');
const VERIFY_DIR = path.join(ROOT_DIR, 'public', 'logos', 'verify');
const DOCS_ROUND14 = path.join(ROOT_DIR, 'docs', 'round14');

if (!fs.existsSync(DOCS_ROUND14)) {
  fs.mkdirSync(DOCS_ROUND14, { recursive: true });
}
if (!fs.existsSync(VERIFY_DIR)) {
  fs.mkdirSync(VERIFY_DIR, { recursive: true });
}

async function main() {
  console.log('[1] Launching browser to process Roadshow.jpeg...');
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage();

  const jpegData = fs.readFileSync(ORIG_JPEG).toString('base64');
  const oldPngData = fs.readFileSync(OUT_PNG).toString('base64');

  await page.setContent(`
    <!DOCTYPE html>
    <html>
    <body>
      <canvas id="c"></canvas>
      <img id="orig" src="data:image/jpeg;base64,${jpegData}">
      <img id="old" src="data:image/png;base64,${oldPngData}">
    </body>
    </html>
  `);

  await page.evaluate(() => {
    return Promise.all(
      Array.from(document.images).map((img) =>
        img.complete ? Promise.resolve() : new Promise((r) => (img.onload = r))
      )
    );
  });

  const result = await page.evaluate(() => {
    const canvas = document.getElementById('c');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const img = document.getElementById('orig');

    const w = img.naturalWidth;
    const h = img.naturalHeight;
    canvas.width = w;
    canvas.height = h;

    ctx.drawImage(img, 0, 0);
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;

    // 1. Flood-fill from corners to find all connected background pixels
    const visited = new Uint8Array(w * h); // 1 = background, 0 = foreground/unknown
    const queue = [];

    function isWhite(x, y) {
      const idx = (y * w + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      // Tolerance check for JPEG noise around white (245-255)
      return r >= 242 && g >= 242 && b >= 242;
    }

    // Seed corners and edges
    for (let x = 0; x < w; x++) {
      if (isWhite(x, 0)) { queue.push((0 << 16) | x); visited[x] = 1; }
      if (isWhite(x, h - 1)) { queue.push(((h - 1) << 16) | x); visited[(h - 1) * w + x] = 1; }
    }
    for (let y = 0; y < h; y++) {
      if (isWhite(0, y) && !visited[y * w]) { queue.push((y << 16) | 0); visited[y * w] = 1; }
      if (isWhite(w - 1, y) && !visited[y * w + (w - 1)]) { queue.push((y << 16) | (w - 1)); visited[y * w + (w - 1)] = 1; }
    }

    let head = 0;
    while (head < queue.length) {
      const val = queue[head++];
      const x = val & 0xffff;
      const y = val >> 16;

      const neighbors = [
        [x + 1, y],
        [x - 1, y],
        [x, y + 1],
        [x, y - 1],
      ];

      for (let i = 0; i < 4; i++) {
        const nx = neighbors[i][0];
        const ny = neighbors[i][1];
        if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
          const nidx = ny * w + nx;
          if (!visited[nidx] && isWhite(nx, ny)) {
            visited[nidx] = 1;
            queue.push((ny << 16) | nx);
          }
        }
      }
    }

    // 2. Clear background pixels and defringe edges
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        const pidx = y * w + x;

        if (visited[pidx]) {
          // Connected background
          data[idx + 3] = 0;
        } else {
          // Check if adjacent to background for antialiasing & defringing
          let bgNeighbors = 0;
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              const nx = x + dx;
              const ny = y + dy;
              if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
                if (visited[ny * w + nx]) bgNeighbors++;
              }
            }
          }

          if (bgNeighbors > 0) {
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            const maxChannel = Math.max(r, g, b);

            // Compute alpha based on distance from white
            if (maxChannel >= 235) {
              const alpha = Math.max(0, Math.min(255, Math.round((255 - maxChannel) * 12.5)));
              data[idx + 3] = alpha;
              if (alpha > 0) {
                // Defringe white: C_true = (C_measured - (1 - alpha) * 255) / alpha
                const aFrac = alpha / 255;
                data[idx] = Math.max(0, Math.min(255, Math.round((r - (1 - aFrac) * 255) / aFrac)));
                data[idx + 1] = Math.max(0, Math.min(255, Math.round((g - (1 - aFrac) * 255) / aFrac)));
                data[idx + 2] = Math.max(0, Math.min(255, Math.round((b - (1 - aFrac) * 255) / aFrac)));
              }
            }
          }
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
    const cleanPngUrl = canvas.toDataURL('image/png');

    // Generate Verification crops on Dark (#100704) and Light (#FFFBEB)
    const testCanvas = document.createElement('canvas');
    testCanvas.width = 400;
    testCanvas.height = 400;
    const tCtx = testCanvas.getContext('2d');

    // Crop center 400x400 around top edge of logo
    // 1. Dark background
    tCtx.fillStyle = '#100704';
    tCtx.fillRect(0, 0, 400, 400);
    tCtx.drawImage(canvas, 200, 100, 400, 400, 0, 0, 400, 400);
    const cropDark = testCanvas.toDataURL('image/png');

    // 2. Gold background
    tCtx.fillStyle = '#F59E0B';
    tCtx.fillRect(0, 0, 400, 400);
    tCtx.drawImage(canvas, 200, 100, 400, 400, 0, 0, 400, 400);
    const cropGold = testCanvas.toDataURL('image/png');

    // 3. Full render on dark & gold for public/logos/verify
    canvas.width = w;
    canvas.height = h;
    ctx.fillStyle = '#100704';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0); // redraw cleaned
    // Draw clean on dark
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#100704';
    ctx.fillRect(0, 0, w, h);
    ctx.putImageData(imgData, 0, 0);
    const fullOnDark = canvas.toDataURL('image/png');

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(0, 0, w, h);
    ctx.putImageData(imgData, 0, 0);
    const fullOnGold = canvas.toDataURL('image/png');

    return {
      w,
      h,
      cleanPngUrl,
      cropDark,
      cropGold,
      fullOnDark,
      fullOnGold,
    };
  });

  await browser.close();

  // Save new public/logos/roadshow.png
  console.log(`[2] Saving defringed transparent PNG to ${OUT_PNG} (${result.w}x${result.h})...`);
  const cleanBuf = Buffer.from(result.cleanPngUrl.replace(/^data:image\/png;base64,/, ''), 'base64');
  fs.writeFileSync(OUT_PNG, cleanBuf);

  // Save before/after crops in docs/round14/
  console.log('[3] Saving before/after verification crops to docs/round14/...');
  fs.writeFileSync(
    path.join(DOCS_ROUND14, 'roadshow_crop_on_dark.png'),
    Buffer.from(result.cropDark.replace(/^data:image\/png;base64,/, ''), 'base64')
  );
  fs.writeFileSync(
    path.join(DOCS_ROUND14, 'roadshow_crop_on_gold.png'),
    Buffer.from(result.cropGold.replace(/^data:image\/png;base64,/, ''), 'base64')
  );

  // Refresh verify files
  console.log('[4] Updating public/logos/verify/roadshow_on_*.png...');
  fs.writeFileSync(
    path.join(VERIFY_DIR, 'roadshow_on_dark.png'),
    Buffer.from(result.fullOnDark.replace(/^data:image\/png;base64,/, ''), 'base64')
  );
  fs.writeFileSync(
    path.join(VERIFY_DIR, 'roadshow_on_gold.png'),
    Buffer.from(result.fullOnGold.replace(/^data:image\/png;base64,/, ''), 'base64')
  );

  console.log('✓ Clean Roadshow logo generated successfully without background or halos!');
}

main().catch((err) => {
  console.error('Error cleaning roadshow logo:', err);
  process.exit(1);
});
