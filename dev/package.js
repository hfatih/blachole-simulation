// Temiz statik yayın paketi oluşturur: node dev/package.js
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const VERSION = 'v2.0.0';
const PKG_NAME = `kerr-black-hole-${VERSION}`;
const DIST = path.join(ROOT, 'dist');
const STAGE = path.join(DIST, PKG_NAME);
const ZIP_PATH = path.join(DIST, `${PKG_NAME}.zip`);
const SUMS_PATH = path.join(DIST, 'SHA256SUMS.txt');

const FILES = [
  'index.html',
  'favicon.svg',
  'LICENSE',
  'licenses/previous-license.txt',
  'README.md',
  'README.tr.md',
  'js/physics.js',
  'js/shaders.js',
  'js/gw.js',
  'js/i18n.js',
  'js/main.js',
  'assets/preview.png',
  'assets/loader.png',
];

fs.rmSync(STAGE, { recursive: true, force: true });
fs.rmSync(ZIP_PATH, { force: true });
fs.mkdirSync(STAGE, { recursive: true });

const lines = [];
for (const rel of FILES) {
  const src = path.join(ROOT, rel);
  if (!fs.existsSync(src)) throw new Error('Eksik dosya: ' + rel);
  const dst = path.join(STAGE, rel);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
  const hash = crypto.createHash('sha256').update(fs.readFileSync(dst)).digest('hex');
  lines.push(`${hash}  ${rel}`);
}

if (process.platform === 'win32') {
  execFileSync('powershell', [
    '-NoProfile', '-Command',
    `Compress-Archive -Path '${STAGE.replace(/'/g, "''")}' -DestinationPath '${ZIP_PATH.replace(/'/g, "''")}' -Force`
  ], { stdio: 'inherit' });
} else {
  execFileSync('zip', ['-r', ZIP_PATH, PKG_NAME], { cwd: DIST, stdio: 'inherit' });
}

const zipHash = crypto.createHash('sha256').update(fs.readFileSync(ZIP_PATH)).digest('hex');
lines.push(`${zipHash}  ${path.basename(ZIP_PATH)}`);
fs.writeFileSync(SUMS_PATH, lines.join('\n') + '\n', 'utf8');

const sizeKb = (fs.statSync(ZIP_PATH).size / 1024).toFixed(1);
console.log(`Paket hazır: ${ZIP_PATH} (${sizeKb} KB, sha256=${zipHash.slice(0, 12)}...)`);
