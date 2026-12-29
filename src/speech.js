// Natural HD Mandarin Audio Engine (Youdao/Google Proxy with Local Cache + Smart Web Speech Fallback)
let cachedVoice = null;
let currentAudio = null;
let currentMode = 'hd'; // 'hd' | 'device'
const blobUrlCache = new Map();

export function setAudioMode(mode) {
  currentMode = mode === 'device' ? 'device' : 'hd';
}

export function getAudioMode() {
  return currentMode;
}

function pickChineseVoice() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;

  const score = (v) => {
    const lang = (v.lang || '').toLowerCase();
    const name = (v.name || '').toLowerCase();
    if (!lang.startsWith('zh')) return -1;
    let s = 0;
    if (lang === 'zh-cn' || lang === 'zh_cn' || lang === 'zh-hans-cn') s += 50;
    else if (lang.startsWith('zh-hans')) s += 40;
    else if (lang === 'zh-tw' || lang === 'zh-hk') s += 20;
    else s += 10;
    // Strongly prefer Natural / Online neural voices (Edge Xiaoxiao/Yunxi, Google 普通话)
    if (name.includes('natural') || name.includes('xiaoxiao') || name.includes('yunxi') || name.includes('xiaoyi')) s += 45;
    if (name.includes('google') || name.includes('online')) s += 30;
    if (name.includes('yaoyao') || name.includes('kangkang')) s += 15;
    if (name.includes('huihui')) s += 5;
    return s;
  };

  const sorted = voices
    .map((v) => ({ v, s: score(v) }))
    .filter((x) => x.s >= 0)
    .sort((a, b) => b.s - a.s);

  cachedVoice = sorted.length ? sorted[0].v : null;
  return cachedVoice;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  pickChineseVoice();
  window.speechSynthesis.onvoiceschanged = () => {
    pickChineseVoice();
  };
}

export function getSpeechStatus() {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const v = cachedVoice || pickChineseVoice();
  return {
    supported,
    mode: currentMode,
    hasChineseVoice: Boolean(v),
    voiceName: v ? `${v.name} (${v.lang})` : 'Default zh-CN'
  };
}

export function stopAudio() {
  if (typeof window !== 'undefined' && window.AndroidBridge?.stopAudio) {
    try {
      window.AndroidBridge.stopAudio();
    } catch {}
  }
  if (currentAudio) {
    try {
      currentAudio.pause();
      currentAudio.currentTime = 0;
    } catch {}
    currentAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }
}

async function playHdAudio(text, slow) {
  let blobUrl = blobUrlCache.get(text);
  if (!blobUrl) {
    const resp = await fetch(`/api/tts?text=${encodeURIComponent(text)}`);
    if (!resp.ok) throw new Error('HD TTS unavailable');
    const ctype = resp.headers.get('content-type') || '';
    if (!ctype.includes('audio')) throw new Error('Not audio');
    const blob = await resp.blob();
    blobUrl = URL.createObjectURL(blob);
    blobUrlCache.set(text, blobUrl);
  }

  return new Promise((resolve, reject) => {
    const audio = new Audio(blobUrl);
    currentAudio = audio;
    audio.preservesPitch = true;
    // Slightly clearer speed for single-character tones so 3rd tone dipping contour rings clearly
    const charLen = [...text.replace(/[^\u4e00-\u9fff]/g, '')].length;
    audio.playbackRate = slow ? 0.72 : charLen === 1 ? 0.94 : 1.0;

    audio.onended = () => {
      if (currentAudio === audio) currentAudio = null;
      resolve(true);
    };
    audio.onerror = () => {
      if (currentAudio === audio) currentAudio = null;
      reject(new Error('Audio decode failed'));
    };
    audio.play().catch((err) => {
      if (currentAudio === audio) currentAudio = null;
      reject(err);
    });
  });
}

function playDeviceSpeech(text, { slow = false, onStart, onEnd, onError } = {}) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onError?.('Browser ini tidak mendukung Text-to-Speech.');
    onEnd?.();
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const cleanLen = [...text.replace(/[^\u4e00-\u9fff]/g, '')].length;
    // SAPI / local TTS often clips single 3rd-tone syllables like 我 (wǒ); slowing slightly + full stop helps complete the tone contour
    const utteranceText = cleanLen === 1 ? `${text}。` : text;
    const utter = new SpeechSynthesisUtterance(utteranceText);
    const voice = cachedVoice || pickChineseVoice();
    if (voice) {
      utter.voice = voice;
      utter.lang = voice.lang;
    } else {
      utter.lang = 'zh-CN';
    }
    utter.rate = slow ? 0.62 : cleanLen === 1 ? 0.78 : 0.9;
    utter.pitch = 1.0;

    utter.onstart = () => onStart?.();
    utter.onend = () => onEnd?.();
    utter.onerror = (e) => {
      if (e.error !== 'interrupted' && e.error !== 'canceled') {
        onError?.('Suara device TTS gagal. Coba pakai mode Audio Natural (HD) atau aktifkan paket suara Chinese.');
      }
      onEnd?.();
    };

    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    onError?.('Audio tidak tersedia di perangkat ini.');
    onEnd?.();
    return false;
  }
}

export async function speakMandarin(text, { slow = false, onStart, onEnd, onError } = {}) {
  if (!text) return false;
  stopAudio();
  onStart?.();

  // Native Android APK Bridge (Youdao HD + Android internal cacheDir + Google Neural TTS fallback)
  if (typeof window !== 'undefined' && window.AndroidBridge?.speak) {
    try {
      window.AndroidBridge.speak(text, Boolean(slow), currentMode);
      const estMs = Math.min(4500, Math.max(700, text.length * (slow ? 420 : 280)));
      setTimeout(() => onEnd?.(), estMs);
      return true;
    } catch {}
  }

  if (currentMode === 'hd') {
    try {
      await playHdAudio(text, slow);
      onEnd?.();
      return true;
    } catch {
      // Automatically fall back to device TTS if offline or proxy unreachable
      return playDeviceSpeech(text, { slow, onEnd, onError });
    }
  }

  return playDeviceSpeech(text, { slow, onEnd, onError });
}

export async function speakWordAndSentence(wordObj, { onStart, onEnd, onError } = {}) {
  if (!wordObj) return;
  stopAudio();
  onStart?.();

  if (currentMode === 'hd') {
    try {
      await playHdAudio(wordObj.hz, false);
      await new Promise((r) => setTimeout(r, 260));
      await playHdAudio(wordObj.ex.zh, false);
      onEnd?.();
      return true;
    } catch {
      // fallback below
    }
  }

  const full = `${wordObj.hz}。${wordObj.ex.zh}`;
  return playDeviceSpeech(full, { slow: false, onEnd, onError });
}
