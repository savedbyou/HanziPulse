import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4173);
const TTS_CACHE_DIR = path.join(__dirname, '.tts-cache');

try {
  fs.mkdirSync(TTS_CACHE_DIR, { recursive: true });
} catch {}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.mp3': 'audio/mpeg',
  '.ico': 'image/x-icon'
};

function fetchBuffer(url, maxRedirects = 3) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/125.0.0.0 Safari/537.36',
          'Accept': 'audio/mpeg,audio/*;q=0.9,*/*;q=0.8'
        },
        timeout: 6500
      },
      (resp) => {
        if (resp.statusCode >= 300 && resp.statusCode < 400 && resp.headers.location && maxRedirects > 0) {
          resp.resume();
          const nextUrl = resp.headers.location.startsWith('http')
            ? resp.headers.location
            : new URL(resp.headers.location, url).href;
          fetchBuffer(nextUrl, maxRedirects - 1).then(resolve).catch(reject);
          return;
        }
        if (resp.statusCode !== 200) {
          resp.resume();
          reject(new Error(`HTTP ${resp.statusCode}`));
          return;
        }
        const chunks = [];
        resp.on('data', (c) => chunks.push(c));
        resp.on('end', () => {
          const buf = Buffer.concat(chunks);
          if (buf.length < 300) {
            reject(new Error('Audio payload too small'));
          } else {
            resolve(buf);
          }
        });
      }
    );
    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy(new Error('Timeout'));
    });
  });
}

async function handleTtsRequest(reqUrl, res) {
  const parsed = new URL(reqUrl, `http://localhost:${PORT}`);
  const text = (parsed.searchParams.get('text') || '').trim().slice(0, 120);
  const providerPref = parsed.searchParams.get('provider') || 'auto';

  if (!text) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Missing text' }));
    return;
  }

  const hash = crypto.createHash('sha1').update(`${providerPref}:${text}`).digest('hex');
  const cacheFile = path.join(TTS_CACHE_DIR, `${hash}.mp3`);

  if (fs.existsSync(cacheFile)) {
    const cached = fs.readFileSync(cacheFile);
    res.writeHead(200, {
      'Content-Type': 'audio/mpeg',
      'Cache-Control': 'public, max-age=31536000',
      'X-TTS-Source': 'cache'
    });
    res.end(cached);
    return;
  }

  const encoded = encodeURIComponent(text);
  // Youdao Chinese dictionary voice gives super crisp native Mandarin tones (even on 1-syllable 3rd tone words like 我!)
  const candidates =
    providerPref === 'google'
      ? [
          { name: 'google', url: `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=zh-CN&q=${encoded}` },
          { name: 'youdao', url: `https://dict.youdao.com/dictvoice?le=zh&audio=${encoded}` }
        ]
      : [
          { name: 'youdao', url: `https://dict.youdao.com/dictvoice?le=zh&audio=${encoded}` },
          { name: 'google', url: `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=zh-CN&q=${encoded}` }
        ];

  for (const cand of candidates) {
    try {
      const audioBuf = await fetchBuffer(cand.url);
      try {
        fs.writeFileSync(cacheFile, audioBuf);
      } catch {}
      res.writeHead(200, {
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'public, max-age=31536000',
        'X-TTS-Source': cand.name
      });
      res.end(audioBuf);
      return;
    } catch {
      // try next provider
    }
  }

  res.writeHead(503, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Online TTS unavailable, fallback to device TTS' }));
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/api/tts') {
    handleTtsRequest(req.url, res);
    return;
  }

  let relPath = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  const filePath = path.resolve(__dirname, relPath);

  if (!filePath.startsWith(__dirname)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    res.end(content);
  });
});

function getLocalIPs() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) ips.push(net.address);
    }
  }
  return ips;
}

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\nHanziPulse HSK 3.0 Draft running!`);
  console.log(`  Local:   http://localhost:${PORT}`);
  for (const ip of getLocalIPs()) {
    console.log(`  Android: http://${ip}:${PORT}  (buka di Chrome HP dalam Wi-Fi yang sama)`);
  }
  console.log(`  HD Audio Proxy: /api/tts (auto-cached in .tts-cache/)\n`);
});
