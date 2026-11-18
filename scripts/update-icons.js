/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const png512 = fs.readFileSync(path.join(rootDir, 'public/icons/icon-512.png')).toString('base64');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <image href="data:image/png;base64,${png512}" width="512" height="512" />
</svg>`;

fs.writeFileSync(path.join(rootDir, 'public/icons/icon.svg'), svg);
console.log('Successfully written public/icons/icon.svg');
