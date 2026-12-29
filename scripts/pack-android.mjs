// Zero-dependency production asset packer for Android WebView (app/src/main/assets/www)
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { ALL_WORDS } from '../src/data/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

function minifyCss(css) {
  // Safe CSS minifier: NEVER strip spaces around + or - (required inside calc()!)
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,>~])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
}

function minifyJsLight(js) {
  // Safe line-comment & blank-line trimmer (preserves strings/URLs/template literals)
  return js
    .split('\n')
    .map((line) => {
      const trimmed = line.trim();
      if (trimmed.startsWith('//')) return '';
      return trimmed;
    })
    .filter(Boolean)
    .join('\n');
}

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(path.join(DIST, 'src', 'data'), { recursive: true });

// 1. Pack all 500 words into compact tuple array: [id, hz, py, en, idM, cat, exZh, exPy, exId, alt?]
const packedTuples = ALL_WORDS.map((w) => {
  const row = [w.id, w.hz, w.py, w.en, w.idM, w.cat, w.ex.zh, w.ex.py, w.ex.id];
  if (w.alt) row.push(w.alt);
  return row;
});

const packedWordsModule = `export const PACKED_WORDS=${JSON.stringify(packedTuples)};`;
fs.writeFileSync(path.join(DIST, 'src', 'data', 'packed-words.js'), packedWordsModule, 'utf8');

// 2. Patch data/index.js to unpack tuples instead of 5 separate word files
let dataIndex = fs.readFileSync(path.join(ROOT, 'src', 'data', 'index.js'), 'utf8');
dataIndex = dataIndex
  .replace(/import \{ WORDS_1 \} from '\.\/words-1\.js';[\s\S]*?import \{ WORDS_5 \} from '\.\/words-5\.js';/, "import { PACKED_WORDS } from './packed-words.js';")
  .replace(
    /export const ALL_WORDS = \[\s*\.\.\.WORDS_1,\s*\.\.\.WORDS_2,\s*\.\.\.WORDS_3,\s*\.\.\.WORDS_4,\s*\.\.\.WORDS_5\s*\]\.map\(w => \(\{/,
    `export const ALL_WORDS = PACKED_WORDS.map(t => ({ id: t[0], hz: t[1], py: t[2], en: t[3], idM: t[4], cat: t[5], ex: { zh: t[6], py: t[7], id: t[8] }, ...(t[9] ? { alt: t[9] } : {}) })).map(w => ({`
  );
fs.writeFileSync(path.join(DIST, 'src', 'data', 'index.js'), minifyJsLight(dataIndex), 'utf8');

// 3. Copy & minify CSS + JS modules
fs.writeFileSync(
  path.join(DIST, 'src', 'styles.css'),
  minifyCss(fs.readFileSync(path.join(ROOT, 'src', 'styles.css'), 'utf8')),
  'utf8'
);

for (const file of ['app.js', 'icons.js', 'quiz.js', 'sfx.js', 'speech.js', 'store.js']) {
  const raw = fs.readFileSync(path.join(ROOT, 'src', file), 'utf8');
  fs.writeFileSync(path.join(DIST, 'src', file), minifyJsLight(raw), 'utf8');
}

for (const file of ['index.html', 'manifest.webmanifest', 'icon.svg']) {
  fs.copyFileSync(path.join(ROOT, file), path.join(DIST, file));
}

// 4. Sync packed dist/ straight into Android assets/www/
const ANDROID_WWW = path.join(ROOT, 'android', 'app', 'src', 'main', 'assets', 'www');
fs.rmSync(ANDROID_WWW, { recursive: true, force: true });
fs.cpSync(DIST, ANDROID_WWW, { recursive: true });

// 5. Measure packed sizes (raw vs APK DEFLATE!)
let rawBytes = 0;
let zipBytes = 0;
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else {
      const buf = fs.readFileSync(full);
      rawBytes += buf.length;
      zipBytes += zlib.deflateRawSync(buf, { level: 9 }).length;
    }
  }
};
walk(DIST);

console.log(`PACKED dist/ -> android/app/src/main/assets/www/ READY!`);
console.log(`  Raw web payload:      ${(rawBytes / 1024).toFixed(1)} KB`);
console.log(`  Compressed inside APK: ${(zipBytes / 1024).toFixed(1)} KB (${(zipBytes / (1024 * 1024)).toFixed(3)} MB)`);
