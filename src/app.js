import {
  ALL_WORDS,
  CATEGORIES,
  HANZI_FAMILIES,
  buildAdaptivePlan,
  buildDynamicCalendar,
  stripPinyin
} from './data/index.js';
import { speakMandarin, speakWordAndSentence, setAudioMode } from './speech.js';
import { QUIZ_MODES, generateQuestion, buildQuizPool } from './quiz.js';
import { ICONS, renderToneGlyph, renderBian } from './icons.js';
import { SFX, setSfxEnabled } from './sfx.js';
import {
  loadState,
  saveState,
  markWord,
  getWordStatus,
  getStats,
  formatDateKey,
  toggleDailyTask,
  isDailyTaskChecked,
  countCheckedTasks,
  confirmDayLog,
  clearDayLog,
  getDayLog,
  getSprintCalendarSummary,
  resetProgress,
  buildAndroidWidgetFeed,
  syncAndroidWidgetBridge,
  exportStateBackup,
  parseStateBackup
} from './store.js';

const appEl = document.getElementById('app');
const toastEl = document.getElementById('toast');

appEl.innerHTML = `<div id="fieldRoot"></div><div id="viewRoot"></div><div id="modalRoot"></div>`;
const fieldRoot = document.getElementById('fieldRoot');
const viewRoot = document.getElementById('viewRoot');
const modalRoot = document.getElementById('modalRoot');

const PALETTES = [
  { id: 'soda', label: 'Soda', swatch: 'oklch(0.76 0.11 190)' },
  { id: 'matcha', label: 'Matcha', swatch: 'oklch(0.74 0.12 140)' },
  { id: 'oolong', label: 'Oolong', swatch: 'oklch(0.78 0.13 58)' },
  { id: 'peach', label: 'Peach', swatch: 'oklch(0.77 0.13 12)' },
  { id: 'blueberry', label: 'Berry', swatch: 'oklch(0.72 0.13 268)' }
];

const LEVEL_SHORT = [
  { id: 'beginner', label: 'Mulai dari nol' },
  { id: 'basic', label: 'Tahu dasar' },
  { id: 'continuing', label: 'Lanjut lagi' },
  { id: 'review', label: 'Mau poles' }
];

const WORD_BY_ID = new Map(ALL_WORDS.map((w) => [w.id, w]));
const WORD_BY_HZ = new Map();
for (const w of ALL_WORDS) {
  if (!WORD_BY_HZ.has(w.hz)) WORD_BY_HZ.set(w.hz, w);
}

let state = loadState();
saveState(state);
setAudioMode(state.prefs.audioMode || 'hd');
setSfxEnabled(state.prefs.sfxEnabled !== false);

function applyThemeToDocument() {
  const palette = state.prefs.palette || 'soda';
  const dark = Boolean(state.prefs.darkMode);
  document.documentElement.dataset.palette = palette;
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  if (typeof window !== 'undefined' && window.AndroidBridge?.setStatusBarTheme) {
    const lightFieldHex = {
      soda: '#BEE9E4',
      matcha: '#CBE8CE',
      oolong: '#F0E4BE',
      peach: '#F6D3CC',
      blueberry: '#D6D4F4'
    };
    const darkFieldHex = {
      soda: '#2A4E4B',
      matcha: '#2D4D33',
      oolong: '#4F4428',
      peach: '#54312C',
      blueberry: '#363358'
    };
    try {
      window.AndroidBridge.setStatusBarTheme(!dark, (dark ? darkFieldHex : lightFieldHex)[palette] || '#BEE9E4');
    } catch {}
  }
}
applyThemeToDocument();

let activeTab = 'study'; // 'study' | 'quiz' | 'explore' | 'widget' | 'plan'
let exploreSubTab = 'search'; // 'search' | 'families'
let widgetSubTab = 'lockscreen'; // 'lockscreen' | 'home' | 'config'
let planSubTab = 'punch'; // 'punch' | 'calendar' | 'progress' | 'roadmap'
let searchQuery = '';
let exploreStatusFilter = 'all';
let currentDeckIndex = 0;
let revealPinyinOnce = false;
let isSpeakingKey = null;
let showFilterDrawer = false;
let showThemeDrawer = false;
let showCustomDatePicker = false;
let inspectedWordId = null;
let showBackupModal = false;
let mascotMoodOverride = null;
let mascotTimer = null;
let toastTimer = null;
let onboardingStep = 0;
let selectedPlanDate = formatDateKey();
let dailyNoteDraft = '';
let quizSession = null;

function formatReadableDate(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  return `${days[dt.getDay()]}, ${d} ${months[m - 1]}`;
}

function addDaysToIso(iso, deltaDays) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + deltaDays);
  return formatDateKey(dt);
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2500);
}

function persistAndSync() {
  saveState(state);
  syncAndroidWidgetBridge(state, ALL_WORDS);
}

function updateBianInPlace() {
  const btn = document.getElementById('petMascotBtn');
  if (!btn) return;
  const width = !state.profile.onboarded ? (onboardingStep === 0 ? 106 : 100) : 86;
  const mood = !state.profile.onboarded
    ? mascotMoodOverride || (onboardingStep === 0 ? 'idle' : 'curious')
    : getCurrentBianMood();
  btn.innerHTML = renderBian({
    mood,
    palette: state.prefs.palette || 'soda',
    form: state.prefs.bianForm || 'giant',
    width
  });
}

function pulseMascot(mood, durationMs = 1000) {
  mascotMoodOverride = mood;
  updateBianInPlace();
  clearTimeout(mascotTimer);
  mascotTimer = setTimeout(() => {
    mascotMoodOverride = null;
    updateBianInPlace();
  }, durationMs);
}

function flipBian() {
  SFX.mascotBoop();
  const nextForm = state.prefs.bianForm === 'red' ? 'giant' : 'red';
  state.prefs.bianForm = nextForm;
  persistAndSync();
  pulseMascot('flip', 620);
  if (nextForm === 'red') {
    showToast('大熊猫 → 小熊猫，变变变！(Red Panda Bian!)');
  } else {
    showToast('小熊猫 → 大熊猫，变变变！(Giant Panda Bian!)');
  }
  if (!state.profile.onboarded && onboardingStep === 0) {
    render();
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderToneHanzi(word, useToneColors) {
  const chars = [...word.hz];
  if (!useToneColors) return escapeHtml(word.hz);
  return chars
    .map((ch, idx) => {
      const t = word.tones[idx] || 5;
      return `<span class="tone-${t}">${escapeHtml(ch)}</span>`;
    })
    .join('');
}

function renderTappableSentence(sentence, highlightHz = '', blankMarker = '') {
  const chars = [...sentence];
  let out = '';
  let i = 0;
  while (i < chars.length) {
    if (blankMarker && sentence.slice(i).startsWith(blankMarker)) {
      out += '<span class="quiz-blank">?</span>';
      i += blankMarker.length;
      continue;
    }
    let matched = null;
    let matchLen = 0;
    for (let len = 3; len >= 1; len--) {
      if (i + len <= chars.length) {
        const sub = chars.slice(i, i + len).join('');
        if (WORD_BY_HZ.has(sub)) {
          matched = WORD_BY_HZ.get(sub);
          matchLen = len;
          break;
        }
      }
    }
    if (matched) {
      const inner = matched.hz === highlightHz ? `<mark>${escapeHtml(matched.hz)}</mark>` : escapeHtml(matched.hz);
      out += `<span class="tap-hanzi-word" data-inspect-word="${matched.id}" title="Tap untuk detail">${inner}</span>`;
      i += matchLen;
    } else {
      out += escapeHtml(chars[i]);
      i++;
    }
  }
  return out;
}

function renderFieldBackdrop() {
  return `
    <div class="field-backdrop" aria-hidden="true">
      <span class="float-hz" style="top:14px;left:18px;font-size:48px;">变</span>
      <span class="float-hz" style="top:42px;left:34%;font-size:36px;">茶</span>
      <span class="float-hz" style="top:10px;right:24%;font-size:44px;">猫</span>
      <span class="float-hz" style="top:68px;right:14px;font-size:40px;">听</span>
      <span class="float-hz" style="top:90px;left:12%;font-size:36px;">读</span>
      <span class="float-hz" style="top:110px;left:58%;font-size:34px;">学</span>
    </div>
  `;
}

function getCategoryMeta(catId) {
  return CATEGORIES.find((c) => c.id === catId) || CATEGORIES[0];
}

function getFilterLabel(f) {
  const map = {
    focus: 'Fokus Baru',
    unseen: 'Belum Dinilai',
    learning: 'Perlu Diulang',
    mastered: 'Sudah Hafal',
    all: 'Semua 500'
  };
  return map[f] || 'Fokus Baru';
}

function getStudyDeck() {
  let list = ALL_WORDS;
  if (state.prefs.studyCategory !== 'all') {
    list = list.filter((w) => w.cat === state.prefs.studyCategory);
  }
  const f = state.prefs.studyFilter;
  if (f === 'focus') {
    const learning = list.filter((w) => getWordStatus(state, w.id) === 'learning');
    const fuzzy = list.filter((w) => getWordStatus(state, w.id) === 'fuzzy');
    const unseen = list.filter((w) => getWordStatus(state, w.id) === 'unseen');
    list = [...learning, ...fuzzy, ...unseen];
  } else if (f === 'unseen') {
    list = list.filter((w) => getWordStatus(state, w.id) === 'unseen');
  } else if (f === 'learning') {
    list = list.filter((w) => {
      const s = getWordStatus(state, w.id);
      return s === 'learning' || s === 'fuzzy';
    });
  } else if (f === 'mastered') {
    list = list.filter((w) => getWordStatus(state, w.id) === 'mastered');
  }
  return list;
}

function getRelatedWords(word) {
  const chars = [...new Set([...word.hz])].filter((c) => /[\u4e00-\u9fff]/.test(c));
  const related = [];
  const seen = new Set([word.id]);
  for (const ch of chars) {
    for (const other of ALL_WORDS) {
      if (!seen.has(other.id) && other.hz.includes(ch)) {
        seen.add(other.id);
        related.push(other);
        if (related.length >= 6) return related;
      }
    }
  }
  return related;
}

function getWidgetPool() {
  let pool = ALL_WORDS;
  if (state.widget.source === 'review') {
    const rev = ALL_WORDS.filter((w) => {
      const st = getWordStatus(state, w.id);
      return st === 'learning' || st === 'fuzzy';
    });
    pool = rev.length ? rev : ALL_WORDS.filter((w) => getWordStatus(state, w.id) !== 'mastered');
  } else if (state.widget.source === 'unseen') {
    pool = ALL_WORDS.filter((w) => getWordStatus(state, w.id) === 'unseen');
  }
  return pool.length ? pool : ALL_WORDS;
}

function getPreviewWord() {
  const pool = getWidgetPool();
  const found = pool.find((w) => w.id === state.widget.previewWordId);
  return found || pool[0] || ALL_WORDS[0];
}

function cycleWidgetWord() {
  SFX.pop();
  const pool = getWidgetPool();
  const idx = pool.findIndex((w) => w.id === state.widget.previewWordId);
  const next = pool[(idx + 1) % pool.length];
  state.widget.previewWordId = next.id;
  persistAndSync();
  render();
}

function openWordModal(wordId, autoSpeak = false) {
  const w = WORD_BY_ID.get(Number(wordId));
  if (!w) return;
  SFX.pop();
  inspectedWordId = w.id;
  renderModalOnly();
  if (autoSpeak) {
    speakMandarin(w.hz, { onError: showToast });
  }
}

function closeWordModal() {
  inspectedWordId = null;
  showBackupModal = false;
  modalRoot.innerHTML = '';
}

function jumpToWordInStudy(wordId) {
  SFX.pop();
  closeWordModal();
  state.prefs.studyFilter = 'all';
  state.prefs.studyCategory = 'all';
  persistAndSync();
  const idx = ALL_WORDS.findIndex((w) => w.id === wordId);
  currentDeckIndex = idx >= 0 ? idx : 0;
  revealPinyinOnce = false;
  activeTab = 'study';
  render();
  const w = ALL_WORDS[currentDeckIndex];
  if (w) triggerSpeak(w.hz, 'word', false);
}

function syncSpeakingButtons() {
  const map = {
    word: 'speakWordBtn',
    'word-slow': 'speakWordSlowBtn',
    sent: 'speakSentBtn',
    'sent-slow': 'speakSentSlowBtn',
    'quiz-audio': 'quizPlayAudioBtn',
    'quiz-audio-slow': 'quizPlaySlowBtn'
  };
  for (const [key, id] of Object.entries(map)) {
    document.getElementById(id)?.classList.toggle('speaking', isSpeakingKey === key);
  }
  updateBianInPlace();
}

function triggerSpeak(text, key, slow = false) {
  isSpeakingKey = key;
  syncSpeakingButtons();
  speakMandarin(text, {
    slow,
    onEnd: () => {
      isSpeakingKey = null;
      syncSpeakingButtons();
    },
    onError: (msg) => {
      isSpeakingKey = null;
      showToast(msg);
      syncSpeakingButtons();
    }
  });
}

// Quiz helpers
function startQuizSession(customWords = null) {
  SFX.pop();
  const pool = customWords && customWords.length ? customWords : buildQuizPool(ALL_WORDS, state, getWordStatus);
  const maxQ = state.quiz.length === 0 ? 9999 : Math.min(state.quiz.length, pool.length);
  const queue = pool.slice(0, maxQ);
  const firstQ = generateQuestion(queue[0], state.quiz.mode, ALL_WORDS);
  quizSession = {
    queue,
    index: 0,
    total: state.quiz.length === 0 ? 0 : queue.length,
    currentQ: firstQ,
    answered: null,
    results: [],
    score: 0,
    streak: 0,
    missedWords: [],
    finished: false
  };
  render();
  if (firstQ.mode === 'audio_to_hanzi') {
    setTimeout(() => speakMandarin(firstQ.word.hz, { onError: showToast }), 180);
  }
}

function answerQuizOption(selectedValue) {
  if (!quizSession || quizSession.answered || quizSession.finished) return;
  const q = quizSession.currentQ;
  const chosen = q.options.find((o) => o.value === selectedValue);
  if (!chosen) return;

  const isCorrect = chosen.isCorrect;
  quizSession.answered = { selectedValue, isCorrect };
  quizSession.results[quizSession.index] = isCorrect ? 'ok' : 'bad';
  state.quiz.totalAnswered++;

  if (isCorrect) {
    quizSession.score++;
    quizSession.streak++;
    state.quiz.totalCorrect++;
    if (quizSession.streak > state.quiz.bestStreak) state.quiz.bestStreak = quizSession.streak;
    SFX.correct();
    pulseMascot('happy', 1000);
  } else {
    quizSession.streak = 0;
    SFX.wrong();
    if (!quizSession.missedWords.some((w) => w.id === q.word.id)) {
      quizSession.missedWords.push(q.word);
    }
    if (state.quiz.autoMarkWrong) {
      markWord(state, q.word.id, 'learning');
    }
  }
  persistAndSync();
  render();

  setTimeout(() => {
    if (q.mode === 'fill_sentence') {
      speakMandarin(q.word.ex.zh, { onError: showToast });
    } else {
      speakMandarin(q.word.hz, { onError: showToast });
    }
  }, 240);
}

function nextQuizQuestion() {
  if (!quizSession) return;
  const nextIdx = quizSession.index + 1;
  if (quizSession.total > 0 && nextIdx >= quizSession.total) {
    quizSession.finished = true;
    SFX.fanfare();
    pulseMascot('happy', 1400);
    render();
    return;
  }
  SFX.pop();
  if (nextIdx >= quizSession.queue.length) {
    quizSession.queue = buildQuizPool(ALL_WORDS, state, getWordStatus);
    quizSession.index = 0;
  } else {
    quizSession.index = nextIdx;
  }
  const nextWord = quizSession.queue[quizSession.index];
  const nextQ = generateQuestion(nextWord, state.quiz.mode, ALL_WORDS);
  quizSession.currentQ = nextQ;
  quizSession.answered = null;
  render();

  if (nextQ.mode === 'audio_to_hanzi') {
    setTimeout(() => speakMandarin(nextQ.word.hz, { onError: showToast }), 180);
  }
}

// 2-Screen Onboarding (Cleanly padded, 100dvh single screen!)
function renderOnboarding() {
  const prof = state.profile;
  const plan = buildAdaptivePlan(prof);
  const isDark = Boolean(state.prefs.darkMode);
  const palette = state.prefs.palette || 'soda';
  const form = state.prefs.bianForm || 'giant';
  const mood = mascotMoodOverride || (onboardingStep === 0 ? 'idle' : 'curious');

  if (onboardingStep === 0) {
    return `
      <div class="onb-hero-band">
        <div class="onb-top-bar">
          <div class="brand-pill">
            <span class="brand-seal">汉</span>
            <span class="brand-name">HanziPulse</span>
          </div>
          <div class="topbar-capsule">
            <button class="cap-btn" id="toggleDarkBtn" title="Mode gelap / terang">${isDark ? ICONS.sun(15) : ICONS.moon(15)}</button>
            <button class="cap-btn" id="skipOnbBtn">Lewati</button>
          </div>
        </div>

        <h1 class="onb-display">Baca & dengar Mandarin, bareng Bian.</h1>
        <p class="onb-sub">500 kata HSK 3.0 lengkap dengan nada, suara HD, kuis interaktif, dan jadwal yang bisa kamu atur sendiri.</p>
      </div>

      <section class="onb-sheet">
        <button class="onb-bian-center" id="petMascotBtn" title="Tap Bian: biàn biàn biàn!">
          ${renderBian({ mood, palette, form, width: 106 })}
        </button>

        <div class="screen-top" style="gap:14px;">
          <div>
            <div class="soft-title">Pilih warna & kostum Bian</div>
            <div class="soft-sub">Tap Bian di atas untuk lihat trik <em>biàn biàn biàn!</em></div>
          </div>

          <div class="onb-theme-row">
            ${PALETTES.map(
              (p) => `
              <button class="theme-chip-btn ${palette === p.id ? 'active' : ''}" data-set-palette="${p.id}">
                <span class="theme-dot" style="background:${p.swatch};"></span>
                <span>${p.label}</span>
              </button>
            `
            ).join('')}
          </div>

          <div class="callout-soft">
            <strong>${form === 'red' ? '小熊猫 (Red Panda)' : '大熊猫 (Giant Panda)'}</strong> ·
            ${
              palette === 'soda'
                ? 'Kacamata soda siap nemenin latihan dengar!'
                : palette === 'matcha'
                ? 'Baret matcha biar belajar berasa di kafe tenang.'
                : palette === 'oolong'
                ? 'Kacamata & pucuk teh oolong buat fokus baca.'
                : palette === 'peach'
                ? 'Pita peach ceria biar semangat tiap hari.'
                : 'Headphone berry buat maraton listening.'
            }
          </div>
        </div>

        <div class="thumb-zone">
          <button class="primary-action-btn" id="onbNextBtn">
            <span>Atur target belajarku</span>
            ${ICONS.chevRight(17)}
          </button>
        </div>
      </section>
    `;
  }

  return `
    <div class="onb-hero-band" style="padding-bottom:44px;">
      <div class="onb-top-bar">
        <button class="cap-btn" id="onbBackBtn" style="background:color-mix(in oklab, var(--sheet) 88%, transparent);">
          ${ICONS.chevLeft(15)}<span>Kembali</span>
        </button>
        <div class="topbar-capsule">
          <button class="cap-btn" id="toggleDarkBtn" title="Mode gelap / terang">${isDark ? ICONS.sun(15) : ICONS.moon(15)}</button>
        </div>
      </div>
      <h1 class="onb-display" style="font-size:clamp(26px,7.5vw,34px);">Sesuaikan dengan ritmemu.</h1>
      <p class="onb-sub">Bisa diubah kapan saja — gampang juga kalau nanti mau kamu share ke teman.</p>
    </div>

    <section class="onb-sheet">
      <button class="onb-bian-center" id="petMascotBtn" title="Tap Bian: biàn biàn biàn!">
        ${renderBian({ mood, palette, form, width: 100 })}
      </button>

      <div class="scroll-pane" style="gap:15px;">
        <div class="madlib-block">
          <div class="madlib-q">Sekarang aku di level...</div>
          <div class="pill-group">
            ${LEVEL_SHORT.map(
              (l) => `<button class="opt-pill tint ${prof.level === l.id ? 'active' : ''}" data-onb-level="${l.id}">${l.label}</button>`
            ).join('')}
          </div>
          <div style="font-size:12px;color:var(--ink-muted);">${escapeHtml(plan.level.desc)}</div>
        </div>

        <div class="madlib-block">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <div class="madlib-q">Mau sprint selama...</div>
            <button class="mini-btn" id="toggleCustomDateBtn" style="background:var(--card-tint);">
              ${showCustomDatePicker ? 'Tutup' : 'Ubah tanggal'}
            </button>
          </div>
          <div class="pill-group">
            ${[
              [13, '14 hari'],
              [31, '1 bulan'],
              [44, '45 hari'],
              [59, '60 hari']
            ]
              .map(
                ([delta, lbl]) =>
                  `<button class="opt-pill tint ${plan.totalDays === delta + 1 ? 'active' : ''}" data-onb-preset="${delta}">${lbl}</button>`
              )
              .join('')}
          </div>
          ${
            showCustomDatePicker
              ? `
            <div class="date-pair">
              <input type="date" class="date-input" id="onbStartDate" value="${escapeHtml(prof.startDate)}" />
              <input type="date" class="date-input" id="onbEndDate" value="${escapeHtml(prof.endDate)}" />
            </div>
          `
              : ''
          }
        </div>

        <div class="madlib-block">
          <div class="madlib-q">Tiap hari kira-kira sempat...</div>
          <div class="pill-group">
            ${plan.dailyModes
              .map(
                (m) =>
                  `<button class="opt-pill tint ${state.plan.dailyMode === m.id ? 'active' : ''}" data-onb-mode="${m.id}">${m.duration}</button>`
              )
              .join('')}
          </div>
        </div>

        <div class="callout-soft" style="background:var(--lemon);color:var(--lemon-ink);">
          Pas! Target santai <strong>~${plan.dailyPace} kata baru/hari</strong> · <strong>${escapeHtml(plan.dateRange)}</strong>.
        </div>
      </div>

      <div class="thumb-zone">
        <button class="primary-action-btn" id="onbFinishBtn">
          ${ICONS.spark(16)}
          <span>Mulai bareng Bian</span>
        </button>
      </div>
    </section>
  `;
}

function renderTopbar(stats) {
  const isHd = state.prefs.audioMode !== 'device';
  const isDark = Boolean(state.prefs.darkMode);
  const sfxOn = state.prefs.sfxEnabled !== false;
  const padNum = String(stats.mastered).padStart(3, '0');

  return `
    <header class="topbar">
      <div class="brand-pill">
        <span class="brand-seal">汉</span>
        <span class="brand-name">HanziPulse</span>
      </div>
      <div class="topbar-capsule">
        <button class="cap-btn ${isHd ? 'active' : ''}" id="toggleAudioModeBtn" title="Suara HD / Device TTS">
          ${ICONS.wave(12)}<span>${isHd ? 'HD' : 'TTS'}</span>
        </button>
        <button class="cap-btn ${showThemeDrawer ? 'active' : ''}" id="toggleThemeDrawerBtn" title="Tema & Sound FX">
          ${ICONS.palette(14)}
        </button>
        <button class="cap-btn" id="toggleDarkBtn" title="Gelap / Terang">
          ${isDark ? ICONS.sun(14) : ICONS.moon(14)}
        </button>
        <span class="cap-btn num" style="cursor:default;color:var(--ink);">
          <span class="led mastered"></span>${padNum}
        </span>
      </div>
    </header>
    ${
      showThemeDrawer
        ? `
      <div class="theme-drawer">
        <div class="theme-swatches">
          ${PALETTES.map(
            (p) => `
            <button
              class="swatch-btn ${state.prefs.palette === p.id ? 'active' : ''}"
              data-set-palette="${p.id}"
              style="background:${p.swatch};"
              title="${p.label}"
            ></button>
          `
          ).join('')}
        </div>
        <button class="opt-pill tint ${sfxOn ? 'active' : ''}" id="toggleSfxBtn" style="display:inline-flex;align-items:center;gap:4px;">
          ${sfxOn ? ICONS.bell(13) : ICONS.bellOff(13)}<span>SFX</span>
        </button>
      </div>
    `
        : ''
    }
  `;
}

function getCurrentBianMood() {
  if (mascotMoodOverride) return mascotMoodOverride;
  if (isSpeakingKey) return 'listen';
  if (activeTab === 'quiz' && quizSession) {
    if (quizSession.finished) return 'happy';
    if (quizSession.answered) return quizSession.answered.isCorrect ? 'happy' : 'idle';
    return quizSession.currentQ.mode === 'audio_to_hanzi' ? 'listen' : 'curious';
  }
  if (activeTab === 'plan') {
    const log = getDayLog(state, selectedPlanDate);
    if (log?.status === 'complete') return 'stamped';
  }
  return 'idle';
}

// TAB 1: KARTU — 100% Zero-Scroll Single Screen!
function renderStudyTab() {
  const deck = getStudyDeck();
  if (currentDeckIndex >= deck.length) currentDeckIndex = 0;
  const word = deck[currentDeckIndex];
  const catMeta = getCategoryMeta(state.prefs.studyCategory);

  const filterSummary =
    state.prefs.studyCategory === 'all'
      ? getFilterLabel(state.prefs.studyFilter)
      : `${getFilterLabel(state.prefs.studyFilter)} · ${catMeta.name}`;

  const filterDrawerHtml = showFilterDrawer
    ? `
      <div class="filter-drawer">
        <select class="clean-select" id="studyFilterSelect">
          <option value="focus" ${state.prefs.studyFilter === 'focus' ? 'selected' : ''}>Fokus Baru & Ulangi</option>
          <option value="unseen" ${state.prefs.studyFilter === 'unseen' ? 'selected' : ''}>Belum Dinilai</option>
          <option value="learning" ${state.prefs.studyFilter === 'learning' ? 'selected' : ''}>Perlu Diulang</option>
          <option value="mastered" ${state.prefs.studyFilter === 'mastered' ? 'selected' : ''}>Sudah Hafal</option>
          <option value="all" ${state.prefs.studyFilter === 'all' ? 'selected' : ''}>Semua 500</option>
        </select>
        <select class="clean-select" id="studyCatSelect">
          ${CATEGORIES.map(
            (c) => `<option value="${c.id}" ${state.prefs.studyCategory === c.id ? 'selected' : ''}>${c.name}</option>`
          ).join('')}
        </select>
        <button class="opt-pill ${state.prefs.toneColors ? 'active' : ''}" id="toggleToneBtn" style="grid-column:1 / -1;">
          Warna Nada: ${state.prefs.toneColors ? 'Aktif' : 'Mati'}
        </button>
      </div>
    `
    : '';

  if (!word) {
    return `
      <div class="screen-fit">
        <div class="screen-top" style="justify-content:center;">
          <div class="empty-box">
            <div class="soft-title">Deck ini sudah beres!</div>
            <p class="soft-sub" style="margin:6px 0 16px;">Semua kartu di filter ini selesai. Ganti filter di bawah atau buka semua 500 kata.</p>
            <button class="primary-action-btn" id="resetFilterBtn">Lihat Semua 500 Kata</button>
          </div>
        </div>
        <div class="thumb-zone">
          ${filterDrawerHtml}
          <button class="icon-pill" id="toggleFilterBtn">${ICONS.sliders(14)}<span>${escapeHtml(filterSummary)}</span></button>
        </div>
      </div>
    `;
  }

  const st = getWordStatus(state, word.id);
  const stLabel = st === 'mastered' ? 'Hafal' : st === 'fuzzy' ? 'Ragu' : st === 'learning' ? 'Ulangi' : 'Baru';
  const wordCat = getCategoryMeta(word.cat);
  const showPy = state.prefs.showPinyin || revealPinyinOnce;
  const related = getRelatedWords(word);

  return `
    <div class="screen-fit">
      <div class="screen-top">
        <div class="meta-row">
          <div style="display:inline-flex;align-items:center;gap:7px;">
            <span class="meta-pill">${escapeHtml(wordCat.name)}</span>
            <span class="soft-label num">#${String(word.id).padStart(3, '0')}</span>
          </div>
          <span class="led-pill"><span class="led ${st}"></span>${stLabel}</span>
        </div>

        <div class="hanzi-stage">
          ${
            currentDeckIndex === 0 && st === 'unseen'
              ? `<span class="hand-note" style="margin-bottom:-4px;">tap hanzi untuk dengar ${ICONS.arrowCurve()}</span>`
              : ''
          }
          <div class="hanzi-word" id="hanziTapSpeak">${renderToneHanzi(word, state.prefs.toneColors)}</div>
          ${word.alt ? `<div class="hanzi-alt">singkat: ${escapeHtml(word.alt)}</div>` : ''}

          <div class="pinyin-row-inline">
            ${
              showPy
                ? `
                  <span class="pinyin-text">${escapeHtml(word.py)}</span>
                  <div class="tone-beads">${word.tones.map((t) => `<span class="tone-bead">${renderToneGlyph(t)}</span>`).join('')}</div>
                `
                : `<button class="peek-btn" id="peekPinyinBtn">Intip Pinyin</button>`
            }
          </div>

          <div class="meaning-line" style="margin-top:4px;">
            <div class="meaning-id">${escapeHtml(word.idM)}</div>
            <div class="meaning-en">${escapeHtml(word.en)}</div>
          </div>
        </div>

        <div class="sentence-well">
          <div class="sentence-top">
            <span class="soft-label">Contoh kalimat</span>
            <div style="display:flex;gap:5px;">
              <button class="mini-btn ${isSpeakingKey === 'sent' ? 'speaking' : ''}" id="speakSentBtn">${ICONS.volume(12)}<span>Baca</span></button>
              <button class="mini-btn ${isSpeakingKey === 'sent-slow' ? 'speaking' : ''}" id="speakSentSlowBtn">${ICONS.slow(12)}<span>0.7x</span></button>
            </div>
          </div>
          <div class="sentence-zh">${renderTappableSentence(word.ex.zh, word.hz)}</div>
          ${showPy ? `<div class="sentence-py">${escapeHtml(word.ex.py)}</div>` : ''}
          <div class="sentence-id">${escapeHtml(word.ex.id)}</div>
        </div>

        ${
          related.length
            ? `
          <div class="family-row-scroll">
            <span class="soft-label" style="flex-shrink:0;">Terkait:</span>
            ${related
              .map(
                (r) => `
              <button class="sibling-chip" data-inspect-word="${r.id}">
                <span class="hz">${escapeHtml(r.hz)}</span>
                <span class="m">${escapeHtml(r.idM.split(';')[0])}</span>
              </button>
            `
              )
              .join('')}
          </div>
        `
            : ''
        }
      </div>

      <div class="thumb-zone">
        ${filterDrawerHtml}

        <div class="thumb-action-row">
          <div class="thumb-cluster">
            <button class="btn-pill primary ${isSpeakingKey === 'word' ? 'speaking' : ''}" id="speakWordBtn">
              ${ICONS.volume(14)}<span>Dengar</span>
            </button>
            <button class="btn-pill ${isSpeakingKey === 'word-slow' ? 'speaking' : ''}" id="speakWordSlowBtn" style="padding:0 11px;">
              ${ICONS.slow(13)}<span>0.7x</span>
            </button>
          </div>
          <div class="thumb-cluster">
            <button class="icon-pill ${state.prefs.showPinyin ? 'active' : ''}" id="togglePinyinBtn">
              ${state.prefs.showPinyin ? ICONS.eye(14) : ICONS.eyeOff(14)}<span>Py</span>
            </button>
            <button class="icon-pill ${showFilterDrawer ? 'active' : ''}" id="toggleFilterBtn">${ICONS.sliders(14)}</button>
            <button class="icon-pill" id="shuffleBtn">${ICONS.shuffle(14)}</button>
          </div>
        </div>

        <div class="srs-bar">
          <button class="srs-pill hard" id="markHardBtn">
            <span class="btn-top-row"><span class="led learning"></span>Ulangi</span>
            <small>Widget</small>
          </button>
          <button class="srs-pill fuzzy" id="markFuzzyBtn">
            <span class="btn-top-row"><span class="led fuzzy"></span>Ragu</span>
            <small>Tinjau</small>
          </button>
          <button class="srs-pill easy" id="markEasyBtn">
            <span class="btn-top-row"><span class="led mastered"></span>Hafal</span>
            <small>Lewati</small>
          </button>
        </div>

        <div class="deck-stepper">
          <button class="step-btn" id="prevCardBtn">${ICONS.chevLeft(13)}<span>Prev</span></button>
          <span class="num">${escapeHtml(filterSummary)} · ${currentDeckIndex + 1}/${deck.length}</span>
          <button class="step-btn" id="nextCardBtn"><span>Next</span>${ICONS.chevRight(13)}</button>
        </div>
      </div>
    </div>
  `;
}

// TAB 2: KUIS — Zero-scroll live question, clean scrollable setup if small phone!
function renderQuizTab() {
  if (!quizSession) {
    const acc =
      state.quiz.totalAnswered > 0 ? Math.round((state.quiz.totalCorrect / state.quiz.totalAnswered) * 100) : 0;

    return `
      <div class="screen-fit">
        <div class="scroll-pane">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <div>
              <h2 class="soft-title">Kuis Aktif</h2>
              <p class="soft-sub">Tap Hanzi setelah menjawab untuk pop-up detail.</p>
            </div>
            ${state.quiz.totalAnswered > 0 ? `<span class="week-badge num">${acc}% · Best ${state.quiz.bestStreak}</span>` : ''}
          </div>

          <div class="quiz-mode-list">
            ${QUIZ_MODES.map(
              (m) => `
              <button class="quiz-mode-item ${state.quiz.mode === m.id ? 'active' : ''}" data-quiz-mode="${m.id}">
                <div>
                  <div class="quiz-mode-title">${escapeHtml(m.label)}</div>
                  <div class="quiz-mode-desc">${escapeHtml(m.desc)}</div>
                </div>
              </button>
            `
            ).join('')}
          </div>

          <div class="soft-panel">
            <div class="setting-row" style="padding-top:0;">
              <span>Sumber</span>
              <select class="clean-select" id="quizSourceSelect" style="width:170px;">
                <option value="focus" ${state.quiz.source === 'focus' ? 'selected' : ''}>Baru & Ulangi</option>
                <option value="learning" ${state.quiz.source === 'learning' ? 'selected' : ''}>Khusus Salah</option>
                <option value="all" ${state.quiz.source === 'all' ? 'selected' : ''}>Semua 500</option>
                <option value="mastered" ${state.quiz.source === 'mastered' ? 'selected' : ''}>Uji Hafal</option>
              </select>
            </div>
            <div class="setting-row">
              <span>Tema</span>
              <select class="clean-select" id="quizCatSelect" style="width:170px;">
                ${CATEGORIES.map(
                  (c) => `<option value="${c.id}" ${state.quiz.category === c.id ? 'selected' : ''}>${c.name}</option>`
                ).join('')}
              </select>
            </div>
            <div class="setting-row" style="padding-bottom:0;">
              <span>Jumlah</span>
              <div class="pill-group">
                ${[
                  [10, '10'],
                  [20, '20'],
                  [0, 'Bebas']
                ]
                  .map(
                    ([val, lbl]) =>
                      `<button class="opt-pill ${state.quiz.length === val ? 'active' : ''}" data-quiz-len="${val}">${lbl}</button>`
                  )
                  .join('')}
              </div>
            </div>
          </div>
        </div>

        <div class="thumb-zone">
          <button class="primary-action-btn" id="startQuizBtn">${ICONS.spark(15)}<span>Mulai Kuis</span></button>
        </div>
      </div>
    `;
  }

  if (quizSession.finished) {
    const pct = Math.round((quizSession.score / Math.max(1, quizSession.total)) * 100);
    return `
      <div class="screen-fit">
        <div class="scroll-pane">
          <div class="soft-panel" style="text-align:center;">
            <h2 class="soft-title" style="font-size:22px;">Sesi Selesai!</h2>
            <p class="soft-sub">Skor kamu <strong class="num">${quizSession.score}/${quizSession.total}</strong> (${pct}%)</p>
            <div class="stat-strip" style="grid-template-columns:repeat(3,1fr);">
              <div class="stat-tile"><div class="stat-val" style="color:var(--ok)">${quizSession.score}</div><div class="stat-lbl">Benar</div></div>
              <div class="stat-tile"><div class="stat-val" style="color:var(--danger)">${quizSession.missedWords.length}</div><div class="stat-lbl">Ulangi</div></div>
              <div class="stat-tile"><div class="stat-val" style="color:var(--accent)">${pct}%</div><div class="stat-lbl">Akurasi</div></div>
            </div>
          </div>

          ${
            quizSession.missedWords.length
              ? `
            <span class="soft-label">Masih keliru · tap untuk detail</span>
            <div class="word-list">
              ${quizSession.missedWords
                .map(
                  (w) => `
                <div class="word-row" data-inspect-word="${w.id}">
                  <div class="word-row-left">
                    <div class="word-row-hz">${renderToneHanzi(w, true)}</div>
                    <div class="word-row-info">
                      <div class="word-row-py">${escapeHtml(w.py)}</div>
                      <div class="word-row-meaning">${escapeHtml(w.idM)}</div>
                    </div>
                  </div>
                  <button class="circle-btn" data-quick-speak="${escapeHtml(w.hz)}">${ICONS.volume(14)}</button>
                </div>
              `
                )
                .join('')}
            </div>
          `
              : `<div class="callout-soft" style="text-align:center;">Sempurna — semua soal dijawab benar!</div>`
          }
        </div>

        <div class="thumb-zone">
          ${
            quizSession.missedWords.length
              ? `<button class="primary-action-btn" id="retryMissedBtn">${ICONS.rotate(14)}<span>Ulangi ${quizSession.missedWords.length} Kata Salah</span></button>`
              : ''
          }
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <button class="primary-action-btn" id="playAgainQuizBtn">Main Lagi</button>
            <button class="secondary-action-btn" id="exitQuizBtn">Ganti Mode</button>
          </div>
        </div>
      </div>
    `;
  }

  const q = quizSession.currentQ;
  const w = q.word;
  const ans = quizSession.answered;
  const isHanziChoice = q.mode !== 'hanzi_to_pinyin';

  let promptBody = '';
  if (q.mode === 'hanzi_to_pinyin') {
    promptBody = ans
      ? `<div class="quiz-prompt-hanzi tap-hanzi-word" data-inspect-word="${w.id}">${renderToneHanzi(w, true)}</div>`
      : `<div class="quiz-prompt-hanzi">${escapeHtml(w.hz)}</div>`;
  } else if (q.mode === 'meaning_to_hanzi') {
    promptBody = `
      <div class="quiz-prompt-meaning">${escapeHtml(w.idM)}</div>
      <div style="font-size:13px;color:var(--ink-muted);text-align:center;">${escapeHtml(w.en)}</div>
    `;
  } else if (q.mode === 'audio_to_hanzi') {
    promptBody = `
      <div style="font-size:13px;color:var(--ink-secondary);text-align:center;padding:4px 0;">
        ${ans ? `<span class="quiz-prompt-hanzi tap-hanzi-word" style="font-size:44px;" data-inspect-word="${w.id}">${renderToneHanzi(w, true)}</span>` : 'Dengarkan audio lewat tombol di bawah'}
      </div>
    `;
  } else if (q.mode === 'fill_sentence') {
    const sentenceHtml = ans
      ? renderTappableSentence(w.ex.zh, w.hz)
      : renderTappableSentence(q.blankedSentence, '', '＿＿');
    promptBody = `
      <div class="quiz-prompt-sentence">${sentenceHtml}</div>
      <div style="font-size:12.5px;color:var(--ink-secondary);font-weight:600;text-align:center;">"${escapeHtml(w.ex.id)}"</div>
    `;
  }

  return `
    <div class="screen-fit">
      <div class="screen-top">
        <div class="quiz-hud">
          <button class="step-btn" id="exitQuizBtn">${ICONS.x(13)}<span>Keluar</span></button>
          ${
            quizSession.total > 0
              ? `<div class="dot-progress">${Array.from({ length: quizSession.total }, (_, i) => {
                  const r = quizSession.results[i];
                  const cls = r ? r : i === quizSession.index ? 'cur' : '';
                  return `<span class="prog-dot ${cls}"></span>`;
                }).join('')}</div>`
              : `<span class="soft-label num">#${quizSession.index + 1}</span>`
          }
          <span class="soft-label num" style="color:var(--ink);">${quizSession.score} pts</span>
        </div>

        <div class="soft-panel" style="flex:1;justify-content:center;padding:14px;">
          <div style="display:flex;justify-content:center;">
            <span class="meta-pill" style="background:var(--sheet);">${escapeHtml(q.promptBadge)}</span>
          </div>
          ${promptBody}
        </div>

        ${
          ans
            ? `
          <div class="quiz-reveal ${ans.isCorrect ? 'ok' : 'bad'}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <span style="font-family:var(--font-display);font-size:13.5px;font-weight:700;color:${ans.isCorrect ? 'var(--ok)' : 'var(--danger)'};">
                ${ans.isCorrect ? 'Tepat sekali!' : 'Belum tepat · masuk Ulangi'}
              </span>
              <div style="display:flex;gap:5px;">
                <button class="mini-btn" id="quizRevealSpeakWord">${ICONS.volume(12)}<span>Kata</span></button>
                <button class="mini-btn" id="quizRevealSpeakSent">${ICONS.volume(12)}<span>Kalimat</span></button>
              </div>
            </div>
            <div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;cursor:pointer;" data-inspect-word="${w.id}">
              <span style="font-family:var(--font-zh);font-size:22px;font-weight:700;">${renderToneHanzi(w, true)}</span>
              <span style="font-family:var(--font-display);font-size:14.5px;font-weight:600;">${escapeHtml(w.py)}</span>
              <span style="font-size:13px;color:var(--ink-secondary);">${escapeHtml(w.idM)}</span>
            </div>
            <div style="font-size:13px;color:var(--ink-secondary);">
              <span style="font-family:var(--font-zh);font-weight:600;color:var(--ink);">${renderTappableSentence(w.ex.zh, w.hz)}</span>
              <span style="display:block;font-size:11.5px;color:var(--ink-muted);">${escapeHtml(w.ex.id)}</span>
            </div>
          </div>
        `
            : ''
        }
      </div>

      <div class="thumb-zone">
        ${
          q.mode === 'audio_to_hanzi' && !ans
            ? `
          <div style="display:flex;justify-content:center;gap:8px;">
            <button class="btn-pill primary ${isSpeakingKey === 'quiz-audio' ? 'speaking' : ''}" id="quizPlayAudioBtn">${ICONS.volume(14)}<span>Putar Audio</span></button>
            <button class="btn-pill ${isSpeakingKey === 'quiz-audio-slow' ? 'speaking' : ''}" id="quizPlaySlowBtn">${ICONS.slow(13)}<span>0.7x</span></button>
          </div>
        `
            : ''
        }

        ${ans && isHanziChoice ? `<div style="text-align:center;"><span class="soft-label">Tap Hanzi di bawah untuk pop-up detail</span></div>` : ''}

        <div class="quiz-grid">
          ${q.options
            .map((opt, idx) => {
              let cls = isHanziChoice ? 'quiz-tile hanzi' : 'quiz-tile';
              if (ans) {
                if (opt.isCorrect) cls += ' correct';
                else if (opt.value === ans.selectedValue) cls += ' wrong';
                else cls += ' dimmed';
                if (isHanziChoice && opt.wordId) cls += ' inspectable';
              }
              const inspectAttr = ans && isHanziChoice && opt.wordId ? `data-inspect-word="${opt.wordId}"` : '';
              const optAttr = !ans ? `data-quiz-opt="${escapeHtml(opt.value)}"` : '';
              const disabledAttr = ans && !(isHanziChoice && opt.wordId) ? 'disabled' : '';
              return `
                <button class="${cls}" ${optAttr} ${inspectAttr} ${disabledAttr}>
                  ${!ans ? `<span class="quiz-key-idx">${idx + 1}</span>` : ''}
                  ${ans && isHanziChoice && opt.wordId ? `<span class="quiz-tile-inspect">${ICONS.info(12)}</span>` : ''}
                  <span>${escapeHtml(opt.label)}</span>
                </button>
              `;
            })
            .join('')}
        </div>

        ${
          ans
            ? `
          <button class="primary-action-btn" id="nextQuizBtn">
            <span>${quizSession.total > 0 && quizSession.index + 1 >= quizSession.total ? 'Lihat Ringkasan' : 'Soal Berikutnya'}</span>
            ${ICONS.chevRight(15)}
          </button>
        `
            : ''
        }
      </div>
    </div>
  `;
}

// TAB 3: KAMUS — ONLY the word list/grid scrolls; Search + Filter STAY PINNED at bottom!
function renderExploreTab() {
  const layout = state.prefs.exploreLayout || 'grid';
  const q = searchQuery.trim().toLowerCase();
  const qPlain = stripPinyin(q);

  let listHtml = '';
  let countText = '';

  if (exploreSubTab === 'families') {
    const families = q
      ? HANZI_FAMILIES.filter(
          (f) =>
            f.char.includes(q) ||
            f.meaning.toLowerCase().includes(q) ||
            stripPinyin(f.pinyin).includes(q) ||
            f.words.some((w) => w.hz.includes(q) || w.idM.toLowerCase().includes(q))
        )
      : HANZI_FAMILIES;
    countText = `${families.length} keluarga`;

    listHtml = families
      .slice(0, 50)
      .map((fam) => {
        const done = fam.words.filter((w) => getWordStatus(state, w.id) === 'mastered').length;
        return `
        <div class="family-card">
          <div class="family-root">
            <div class="family-char">${escapeHtml(fam.char)}</div>
            <div>
              <div style="font-family:var(--font-display);font-size:15px;font-weight:700;">${escapeHtml(fam.pinyin || fam.char)} · ${escapeHtml(fam.meaning)}</div>
              <div class="soft-label num">${done}/${fam.count} dikuasai</div>
            </div>
          </div>
          <div class="chip-row">
            ${fam.words
              .map((w) => {
                const st = getWordStatus(state, w.id);
                return `
                <button class="sibling-chip" style="background:var(--sheet);" data-inspect-word="${w.id}">
                  <span class="led ${st}"></span>
                  <span class="hz">${escapeHtml(w.hz)}</span>
                  <span class="m">${escapeHtml(w.idM.split(';')[0])}</span>
                </button>
              `;
              })
              .join('')}
          </div>
        </div>
      `;
      })
      .join('');
  } else {
    const filtered = ALL_WORDS.filter((w) => {
      if (exploreStatusFilter !== 'all' && getWordStatus(state, w.id) !== exploreStatusFilter) return false;
      if (!q) return true;
      return (
        w.hz.includes(q) ||
        w.py.toLowerCase().includes(q) ||
        w.pyPlain.includes(qPlain) ||
        w.idM.toLowerCase().includes(q) ||
        w.en.toLowerCase().includes(q)
      );
    });
    countText = `${filtered.length} kata`;

    if (layout === 'grid') {
      listHtml = `
        <div class="word-grid">
          ${filtered
            .slice(0, 120)
            .map((w) => {
              const st = getWordStatus(state, w.id);
              return `
              <div class="word-tile" data-inspect-word="${w.id}">
                <div class="word-tile-top">
                  <span class="led-pill num"><span class="led ${st}"></span>#${String(w.id).padStart(3, '0')}</span>
                  <button class="circle-btn" style="width:26px;height:26px;" data-quick-speak="${escapeHtml(w.hz)}">${ICONS.volume(12)}</button>
                </div>
                <div class="word-tile-hz">${renderToneHanzi(w, state.prefs.toneColors)}</div>
                <div class="word-tile-py">${escapeHtml(w.py)}</div>
                <div class="word-tile-meaning">${escapeHtml(w.idM)}</div>
              </div>
            `;
            })
            .join('')}
        </div>
      `;
    } else {
      listHtml = `
        <div class="word-list">
          ${filtered
            .slice(0, 120)
            .map((w) => {
              const st = getWordStatus(state, w.id);
              return `
              <div class="word-row" data-inspect-word="${w.id}">
                <div class="word-row-left">
                  <div class="word-row-hz">${renderToneHanzi(w, state.prefs.toneColors)}</div>
                  <div class="word-row-info">
                    <div class="word-row-py num">#${String(w.id).padStart(3, '0')} · ${escapeHtml(w.py)}</div>
                    <div class="word-row-meaning">${escapeHtml(w.idM)}</div>
                  </div>
                </div>
                <div style="display:flex;align-items:center;gap:7px;flex-shrink:0;">
                  <span class="led ${st}"></span>
                  <button class="circle-btn" data-quick-speak="${escapeHtml(w.hz)}">${ICONS.volume(13)}</button>
                </div>
              </div>
            `;
            })
            .join('')}
        </div>
      `;
    }
  }

  return `
    <div class="screen-fit">
      <!-- Fixed Submenu Header -->
      <div style="flex-shrink:0;display:flex;flex-direction:column;gap:8px;">
        <div style="display:flex;align-items:baseline;justify-content:space-between;">
          <h2 class="soft-title">Kamus HSK 3.0</h2>
          <span class="soft-label num">${countText}</span>
        </div>
        <div class="submenu-bar">
          <button class="sub-tab-btn ${exploreSubTab === 'search' ? 'active' : ''}" id="subSearchBtn">500 Kata</button>
          <button class="sub-tab-btn ${exploreSubTab === 'families' ? 'active' : ''}" id="subFamiliesBtn">Keluarga (${HANZI_FAMILIES.length})</button>
        </div>
      </div>

      <!-- ONLY THIS AREA SCROLLS! -->
      <div class="scroll-pane">
        ${listHtml || '<div class="empty-box">Tidak ada kata yang cocok.</div>'}
      </div>

      <!-- ALWAYS PINNED AT BOTTOM (Zero scrolling to reach Search!) -->
      <div class="kamus-fixed-dock">
        <div class="kamus-dock-top">
          <div class="search-wrap" style="flex:1;">
            ${ICONS.search(14)}
            <input type="search" class="search-input" id="exploreSearch" placeholder="${exploreSubTab === 'families' ? 'Cari akar Hanzi...' : 'Cari Hanzi, Pinyin, arti...'}" value="${escapeHtml(searchQuery)}" />
          </div>
          ${
            exploreSubTab === 'search'
              ? `<button class="icon-pill active" id="toggleExploreLayoutBtn" title="Ganti Grid / List">
                  ${layout === 'grid' ? ICONS.list(15) : ICONS.grid(15)}
                </button>`
              : ''
          }
        </div>

        ${
          exploreSubTab === 'search'
            ? `
          <div class="pill-group">
            ${[
              ['all', 'Semua'],
              ['unseen', 'Baru'],
              ['learning', 'Ulangi'],
              ['fuzzy', 'Ragu'],
              ['mastered', 'Hafal']
            ]
              .map(
                ([val, lbl]) =>
                  `<button class="opt-pill ${exploreStatusFilter === val ? 'active' : ''}" data-exp-status="${val}">${lbl}</button>`
              )
              .join('')}
          </div>
        `
            : ''
        }
      </div>
    </div>
  `;
}

// TAB 4: WIDGET — Clean 3-Submenu Switcher (Lockscreen | Home | Atur), Zero Long Scroll!
function renderWidgetTab() {
  const w = getPreviewWord();
  const cfg = state.widget;
  const widgetThemeClass = cfg.theme === 'vermilion' ? 'accent' : cfg.theme;
  const now = new Date();
  const clockStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const isLockOn = Boolean(window.AndroidBridge?.isLockscreenEnabled?.());

  let subHtml = '';
  if (widgetSubTab === 'lockscreen') {
    subHtml = `
      <div class="screen-top" style="justify-content:center;">
        <div class="android-lockscreen">
          <div class="android-status-bar">
            <span>5G</span>
            <span style="display:inline-flex;align-items:center;gap:5px;">${ICONS.lock(11)} 88%</span>
          </div>
          <div class="lock-clock">
            <div class="lock-clock-time">${clockStr}</div>
            <div class="lock-clock-date">${formatReadableDate(formatDateKey())} · HSK 3.0</div>
          </div>
          <div class="lock-notif">
            <div class="lock-notif-top">
              <span class="lock-notif-app"><span class="lock-notif-badge">汉</span> HanziPulse · #${String(w.id).padStart(3, '0')}</span>
              <span style="font-size:10px;">${cfg.interval === 'unlock' ? 'on unlock' : cfg.interval}</span>
            </div>
            <div class="lock-notif-main">
              <span class="lock-notif-hz">${escapeHtml(w.hz)}</span>
              ${cfg.showPinyin ? `<span class="lock-notif-py">${escapeHtml(w.py)}</span>` : ''}
            </div>
            <div class="lock-notif-meaning">${escapeHtml(w.idM)}</div>
            ${
              cfg.showSentence
                ? `<div class="lock-notif-ex">
                    <div style="font-family:var(--font-zh);font-size:13.5px;color:#fff;">${escapeHtml(w.ex.zh)}</div>
                    <div style="opacity:0.86;">${escapeHtml(w.ex.id)}</div>
                  </div>`
                : ''
            }
            <div class="lock-notif-actions">
              <button class="lock-btn accent" id="lockSpeakBtn">${ICONS.volume(13)}<span>Dengar</span></button>
              <button class="lock-btn" id="lockNextBtn">${ICONS.skip(12)}<span>Berikutnya</span></button>
            </div>
          </div>
        </div>
      </div>

      <div class="thumb-zone">
        <button class="primary-action-btn" id="toggleNativeLockBtn">
          ${ICONS.lock(15)}<span>${isLockOn ? 'Matikan Notifikasi Lockscreen' : 'Aktifkan Notifikasi Lockscreen'}</span>
        </button>
      </div>
    `;
  } else if (widgetSubTab === 'home') {
    subHtml = `
      <div class="screen-top" style="justify-content:center;">
        <div class="home-wallpaper">
          <div class="android-widget size-${cfg.size} theme-${widgetThemeClass}">
            <div class="widget-top">
              <span>HANZIPULSE</span>
              <span>#${String(w.id).padStart(3, '0')}</span>
            </div>
            <div class="widget-hz">${widgetThemeClass === 'accent' ? escapeHtml(w.hz) : renderToneHanzi(w, cfg.toneColors)}</div>
            ${cfg.showPinyin ? `<div class="widget-py">${escapeHtml(w.py)}</div>` : ''}
            <div class="widget-meaning">${escapeHtml(w.idM)}</div>
            ${
              cfg.showSentence && cfg.size === '4x2'
                ? `<div class="widget-ex">
                    <div style="font-family:var(--font-zh);font-size:13.5px;font-weight:600;">${escapeHtml(w.ex.zh)}</div>
                    <div>${escapeHtml(w.ex.id)}</div>
                  </div>`
                : ''
            }
            <div class="widget-footer">
              <button class="widget-mini-btn" id="widgetSpeakBtn">${ICONS.volume(12)}<span>Audio</span></button>
              <button class="widget-mini-btn" id="widgetNextBtn">${ICONS.rotate(12)}<span>Ganti</span></button>
            </div>
          </div>
        </div>
      </div>

      <div class="thumb-zone">
        <div class="soft-panel">
          <div class="setting-row" style="padding-top:0;">
            <span>Ukuran</span>
            <div class="pill-group">
              <button class="opt-pill ${cfg.size === '4x2' ? 'active' : ''}" data-w-set="size:4x2">4×2</button>
              <button class="opt-pill ${cfg.size === '2x2' ? 'active' : ''}" data-w-set="size:2x2">2×2</button>
            </div>
          </div>
          <div class="setting-row" style="padding-bottom:0;">
            <span>Tampilan</span>
            <div class="pill-group">
              <button class="opt-pill ${widgetThemeClass === 'paper' ? 'active' : ''}" data-w-set="theme:paper">Paper</button>
              <button class="opt-pill ${widgetThemeClass === 'dark' ? 'active' : ''}" data-w-set="theme:dark">Dark</button>
              <button class="opt-pill ${widgetThemeClass === 'accent' ? 'active' : ''}" data-w-set="theme:accent">Accent</button>
            </div>
          </div>
        </div>
      </div>
    `;
  } else {
    subHtml = `
      <div class="screen-top">
        <div class="soft-panel">
          <div class="setting-row" style="padding-top:0;">
            <span>Sumber Kata</span>
            <div class="pill-group">
              ${[
                ['review', 'Ulangi'],
                ['unseen', 'Baru'],
                ['all', 'Semua']
              ]
                .map(([v, l]) => `<button class="opt-pill ${cfg.source === v ? 'active' : ''}" data-w-set="source:${v}">${l}</button>`)
                .join('')}
            </div>
          </div>
          <div class="setting-row">
            <span>Pinyin di Widget</span>
            <button class="opt-pill ${cfg.showPinyin ? 'active' : ''}" data-w-toggle="showPinyin">${cfg.showPinyin ? 'Tampil' : 'Sembunyi'}</button>
          </div>
          <div class="setting-row">
            <span>Contoh Kalimat</span>
            <button class="opt-pill ${cfg.showSentence ? 'active' : ''}" data-w-toggle="showSentence">${cfg.showSentence ? 'Tampil' : 'Sembunyi'}</button>
          </div>
          <div class="setting-row" style="padding-bottom:0;">
            <span>Interval</span>
            <div class="pill-group">
              ${[
                ['30m', '30m'],
                ['1h', '1j'],
                ['2h', '2j'],
                ['unlock', 'Unlock']
              ]
                .map(([v, l]) => `<button class="opt-pill ${cfg.interval === v ? 'active' : ''}" data-w-set="interval:${v}">${l}</button>`)
                .join('')}
            </div>
          </div>
        </div>
        <div class="callout-soft">
          Untuk memasang di layar utama Android: tekan lama wallpaper → pilih <strong>Widgets</strong> → cari <strong>HanziPulse HSK 3.0</strong>.
        </div>
      </div>
      <div class="thumb-zone">
        <button class="secondary-action-btn" id="exportWidgetJsonBtn">${ICONS.download(14)}<span>Export JSON Feed</span></button>
      </div>
    `;
  }

  return `
    <div class="screen-fit">
      <div class="submenu-bar">
        <button class="sub-tab-btn ${widgetSubTab === 'lockscreen' ? 'active' : ''}" data-w-sub="lockscreen">Lockscreen</button>
        <button class="sub-tab-btn ${widgetSubTab === 'home' ? 'active' : ''}" data-w-sub="home">Home Widget</button>
        <button class="sub-tab-btn ${widgetSubTab === 'config' ? 'active' : ''}" data-w-sub="config">Atur</button>
      </div>
      ${subHtml}
    </div>
  `;
}

// TAB 5: PLAN — Clean 4-Submenu Switcher (Absen | Kalender | Progress | Roadmap), ZERO long scroll!
function renderPlanTab(stats) {
  const plan = buildAdaptivePlan(state.profile);
  const calendarDays = buildDynamicCalendar(plan.startDate, plan.endDate);
  const sprintDateKeys = calendarDays.filter((d) => d.inSprint).map((d) => d.key);
  const todayKey = formatDateKey();
  const calSummary = getSprintCalendarSummary(state, sprintDateKeys, todayKey);
  const activeLog = getDayLog(state, selectedPlanDate);
  const activeModeId = activeLog?.mode || state.plan.dailyMode;
  const mode = plan.dailyModes.find((m) => m.id === activeModeId) || plan.dailyModes[1];
  const checkedCount = countCheckedTasks(state, selectedPlanDate, mode.id, mode.tasks.length);
  const noteValue = dailyNoteDraft || activeLog?.note || '';

  let bodyHtml = '';

  if (planSubTab === 'punch') {
    bodyHtml = `
      <div class="scroll-pane">
        <section class="punch-card">
          <div class="punch-header">
            <div>
              <span class="soft-label">Kartu Absen Belajar</span>
              <h2 class="soft-title" style="margin-top:2px;">${formatReadableDate(selectedPlanDate)}</h2>
              <div style="display:flex;align-items:center;gap:7px;margin-top:4px;">
                <span class="soft-label num">${checkedCount}/${mode.tasks.length} selesai</span>
                ${
                  selectedPlanDate !== todayKey
                    ? `<button class="mini-btn" id="jumpTodayBtn">Ke Hari Ini</button>`
                    : `<span class="week-badge">Hari Ini</span>`
                }
              </div>
            </div>
            <div class="punch-hole-badge ${activeLog?.status || ''}">
              ${activeLog?.status === 'complete' ? ICONS.check(19) : activeLog?.status === 'partial' ? '~' : 'IN'}
            </div>
          </div>

          ${
            activeLog
              ? `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:var(--sheet);padding:9px 12px;border-radius:14px;">
              <div style="font-size:12px;">
                <strong style="font-family:var(--font-display);">${activeLog.status === 'complete' ? 'Tercatat Tuntas!' : 'Tercatat Belum Cukup'}</strong>
                <div style="color:var(--ink-muted);">Mode ${mode.label} · ${activeLog.tasksDone}/${activeLog.tasksTotal}${activeLog.note ? ` · "${escapeHtml(activeLog.note)}"` : ''}</div>
              </div>
              <button class="mini-btn" id="clearDayLogBtn" style="background:var(--card-tint);">Ubah</button>
            </div>
          `
              : ''
          }

          <div class="pill-group">
            ${plan.dailyModes
              .map(
                (m) => `
              <button class="opt-pill ${m.id === mode.id ? 'active' : ''}" data-plan-mode="${m.id}">
                ${m.label} · ${m.duration}
              </button>
            `
              )
              .join('')}
          </div>

          <div class="checklist">
            ${mode.tasks
              .map((task, idx) => {
                const done = isDailyTaskChecked(state, selectedPlanDate, mode.id, idx);
                return `
                <div class="check-row ${done ? 'done' : ''}" data-check-task="${mode.id}:${idx}">
                  <div class="check-dot">${ICONS.check(11)}</div>
                  <div>${escapeHtml(task)}</div>
                </div>
              `;
              })
              .join('')}
          </div>

          <input type="text" class="note-input" id="dailyNoteInput" placeholder="Catatan singkat sesi hari ini (opsional)..." value="${escapeHtml(noteValue)}" />
        </section>
      </div>

      <div class="thumb-zone">
        <div class="punch-actions">
          <button class="btn-punch-primary" id="confirmFullDayBtn">
            ${ICONS.stamp(15)}<span>${activeLog?.status === 'complete' ? 'Perbarui Stamp' : 'Punch Tuntas'}</span>
          </button>
          <button class="btn-punch-partial" id="confirmPartialDayBtn">Belum Cukup</button>
        </div>
      </div>
    `;
  } else if (planSubTab === 'calendar') {
    bodyHtml = `
      <div class="scroll-pane">
        <div class="soft-panel">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <div>
              <h2 class="soft-title">${escapeHtml(plan.dateRange)}</h2>
              <p class="soft-sub">Level: ${escapeHtml(plan.level.label)}</p>
            </div>
            <button class="mini-btn" id="openOnboardingBtn">${ICONS.settings(13)}<span>Atur</span></button>
          </div>

          <div class="stat-strip">
            <div class="stat-tile"><div class="stat-val" style="color:var(--ok)">${calSummary.complete}</div><div class="stat-lbl">Tuntas</div></div>
            <div class="stat-tile"><div class="stat-val" style="color:var(--warn)">${calSummary.partial}</div><div class="stat-lbl">Parsial</div></div>
            <div class="stat-tile"><div class="stat-val" style="color:var(--danger)">${calSummary.missed}</div><div class="stat-lbl">Lewat</div></div>
            <div class="stat-tile"><div class="stat-val" style="color:var(--accent)">${calSummary.streak}d</div><div class="stat-lbl">Streak</div></div>
          </div>

          <div class="cal-weekdays">
            <span>Sen</span><span>Sel</span><span>Rab</span><span>Kam</span><span>Jum</span><span>Sab</span><span>Min</span>
          </div>
          <div class="cal-grid">
            ${calendarDays
              .map((d, idx) => {
                const log = getDayLog(state, d.key);
                let statusCls = '';
                let ledCls = '';
                if (log?.status === 'complete') {
                  statusCls = 'complete';
                  ledCls = 'complete';
                } else if (log?.status === 'partial') {
                  statusCls = 'partial';
                  ledCls = 'partial';
                } else if (d.inSprint && d.key < todayKey) {
                  statusCls = 'missed';
                  ledCls = 'missed';
                }
                const isToday = d.key === todayKey;
                const isSel = d.key === selectedPlanDate;
                const showMonthTag = d.dayNum === 1 || idx === 0 || d.key === plan.startDate;
                return `
                <button class="cal-cell ${statusCls} ${!d.inSprint ? 'outside' : ''} ${isToday ? 'today' : ''} ${isSel ? 'selected' : ''}" data-select-date="${d.key}">
                  <span class="cal-mon">${showMonthTag ? d.monthLabel : ''}</span>
                  <span class="cal-num">${d.dayNum}</span>
                  ${ledCls ? `<span class="led ${ledCls}" style="width:5px;height:5px;"></span>` : '<span style="height:5px;"></span>'}
                </button>
              `;
              })
              .join('')}
          </div>
        </div>
      </div>

      <div class="thumb-zone">
        <button class="primary-action-btn" id="goSelectedPunchBtn">
          ${ICONS.stamp(15)}<span>Buka Absen · ${formatReadableDate(selectedPlanDate)}</span>
        </button>
      </div>
    `;
  } else if (planSubTab === 'progress') {
    const pctMastered = Math.round((stats.mastered / stats.total) * 100);
    const pctFuzzy = Math.round((stats.fuzzy / stats.total) * 100);
    const pctLearning = Math.round((stats.learning / stats.total) * 100);
    const themeStats = CATEGORIES.filter((c) => c.id !== 'all').map((c) => {
      const inCat = ALL_WORDS.filter((w) => w.cat === c.id);
      const done = inCat.filter((w) => getWordStatus(state, w.id) === 'mastered').length;
      return { name: c.name, done, total: inCat.length, pct: Math.round((done / Math.max(1, inCat.length)) * 100) };
    });

    bodyHtml = `
      <div class="scroll-pane">
        <div class="soft-panel">
          <div style="display:flex;justify-content:space-between;align-items:baseline;">
            <h2 class="soft-title">Kosakata HSK 3.0</h2>
            <span class="week-badge num">${pctMastered}%</span>
          </div>
          <div class="bar-track">
            <div class="bar-seg-mastered" style="width:${pctMastered}%"></div>
            <div class="bar-seg-fuzzy" style="width:${pctFuzzy}%"></div>
            <div class="bar-seg-learning" style="width:${pctLearning}%"></div>
          </div>
          <div class="stat-strip">
            <div class="stat-tile"><div class="stat-val" style="color:var(--ok)">${stats.mastered}</div><div class="stat-lbl">Hafal</div></div>
            <div class="stat-tile"><div class="stat-val" style="color:var(--warn)">${stats.fuzzy}</div><div class="stat-lbl">Ragu</div></div>
            <div class="stat-tile"><div class="stat-val" style="color:var(--danger)">${stats.learning}</div><div class="stat-lbl">Ulangi</div></div>
            <div class="stat-tile"><div class="stat-val" style="color:var(--ink-muted)">${stats.unseen}</div><div class="stat-lbl">Baru</div></div>
          </div>
        </div>

        <div class="soft-panel">
          <span class="soft-label">Progress per Tema</span>
          ${themeStats
            .map(
              (t) => `
            <div style="display:flex;flex-direction:column;gap:4px;">
              <div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:600;">
                <span>${escapeHtml(t.name)}</span>
                <span class="soft-label num">${t.done}/${t.total}</span>
              </div>
              <div class="bar-track" style="height:7px;">
                <div class="bar-seg-mastered" style="width:${t.pct}%"></div>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>

      <div class="thumb-zone">
        <div style="display:grid;grid-template-columns:1.35fr 1fr;gap:8px;">
          <button class="primary-action-btn" id="openBackupModalBtn">${ICONS.download(14)}<span>Backup / Pulihkan</span></button>
          <button class="secondary-action-btn" id="resetProgressBtn">Reset Kartu</button>
        </div>
      </div>
    `;
  } else {
    bodyHtml = `
      <div class="scroll-pane">
        <div class="soft-panel">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <div>
              <h2 class="soft-title">Roadmap 4 Fase</h2>
              <p class="soft-sub">${escapeHtml(plan.level.label)} · ~${plan.dailyPace} kata/hari</p>
            </div>
            <button class="mini-btn" id="openOnboardingBtn">${ICONS.settings(13)}<span>Ubah</span></button>
          </div>
          ${plan.weeks
            .map(
              (wk) => `
            <div class="week-card">
              <div class="week-head">
                <span class="week-badge">${wk.week} · ${wk.dates}</span>
                <span class="soft-label num">${wk.targetWords}/500</span>
              </div>
              <div style="font-family:var(--font-display);font-size:14.5px;font-weight:700;">${escapeHtml(wk.title)}</div>
              <ul class="week-list">
                ${wk.focus.map((f) => `<li>${escapeHtml(f)}</li>`).join('')}
              </ul>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    `;
  }

  return `
    <div class="screen-fit">
      <div class="submenu-bar">
        <button class="sub-tab-btn ${planSubTab === 'punch' ? 'active' : ''}" data-plan-sub="punch">Absen</button>
        <button class="sub-tab-btn ${planSubTab === 'calendar' ? 'active' : ''}" data-plan-sub="calendar">Kalender</button>
        <button class="sub-tab-btn ${planSubTab === 'progress' ? 'active' : ''}" data-plan-sub="progress">Progress</button>
        <button class="sub-tab-btn ${planSubTab === 'roadmap' ? 'active' : ''}" data-plan-sub="roadmap">Roadmap</button>
      </div>
      ${bodyHtml}
    </div>
  `;
}

function renderWordModal() {
  if (!inspectedWordId) return '';
  const w = WORD_BY_ID.get(inspectedWordId);
  if (!w) return '';
  const cat = getCategoryMeta(w.cat);

  return `
    <div class="modal-backdrop" id="modalBackdrop">
      <div class="word-modal" role="dialog" aria-modal="true">
        <div class="modal-head">
          <div style="display:flex;align-items:center;gap:8px;">
            <span class="meta-pill">${escapeHtml(cat.name)}</span>
            <span class="soft-label num">#${String(w.id).padStart(3, '0')}</span>
          </div>
          <button class="circle-btn" id="closeModalBtn" style="background:var(--card-tint);">${ICONS.x(15)}</button>
        </div>

        <div style="text-align:center;">
          <div class="hanzi-word" style="font-size:52px;" id="modalSpeakWord">${renderToneHanzi(w, true)}</div>
          <div class="pinyin-row-inline" style="margin-top:4px;">
            <span class="pinyin-text">${escapeHtml(w.py)}</span>
            <div class="tone-beads">${w.tones.map((t) => `<span class="tone-bead">${renderToneGlyph(t)}</span>`).join('')}</div>
          </div>
          <div class="meaning-line" style="margin-top:8px;">
            <div class="meaning-id">${escapeHtml(w.idM)}</div>
            <div class="meaning-en">${escapeHtml(w.en)}</div>
          </div>
          <div style="display:flex;justify-content:center;gap:8px;margin-top:10px;">
            <button class="btn-pill primary" id="modalAudioBtn">${ICONS.volume(14)}<span>Dengar</span></button>
            <button class="btn-pill" id="modalAudioSlowBtn">${ICONS.slow(14)}<span>0.7x</span></button>
          </div>
        </div>

        <div class="sentence-well">
          <div class="sentence-top">
            <span class="soft-label">Contoh kalimat</span>
            <button class="mini-btn" id="modalSentSpeakBtn">${ICONS.volume(12)}<span>Baca</span></button>
          </div>
          <div class="sentence-zh" style="font-size:16.5px;">${renderTappableSentence(w.ex.zh, w.hz)}</div>
          <div class="sentence-py">${escapeHtml(w.ex.py)}</div>
          <div class="sentence-id">${escapeHtml(w.ex.id)}</div>
        </div>

        <div class="srs-bar">
          <button class="srs-pill hard" data-modal-mark="learning" style="padding:9px 6px;"><span class="btn-top-row"><span class="led learning"></span>Ulangi</span></button>
          <button class="srs-pill fuzzy" data-modal-mark="fuzzy" style="padding:9px 6px;"><span class="btn-top-row"><span class="led fuzzy"></span>Ragu</span></button>
          <button class="srs-pill easy" data-modal-mark="mastered" style="padding:9px 6px;"><span class="btn-top-row"><span class="led mastered"></span>Hafal</span></button>
        </div>

        <button class="secondary-action-btn" id="modalJumpStudyBtn">Buka di Kartu Belajar</button>
      </div>
    </div>
  `;
}

function renderBottomDock() {
  const tabs = [
    { id: 'study', icon: ICONS.cards(18), label: 'Kartu' },
    { id: 'quiz', icon: ICONS.quiz(18), label: 'Kuis' },
    { id: 'explore', icon: ICONS.book(18), label: 'Kamus' },
    { id: 'widget', icon: ICONS.widget(18), label: 'Widget' },
    { id: 'plan', icon: ICONS.calendar(18), label: 'Plan' }
  ];
  return `
    <footer class="bottom-dock-wrap">
      <nav class="floating-nav" aria-label="Navigasi utama">
        ${tabs
          .map(
            (t) => `
          <button class="nav-pill ${activeTab === t.id ? 'active' : ''}" data-tab="${t.id}">
            ${t.icon}
            <span>${t.label}</span>
          </button>
        `
          )
          .join('')}
      </nav>
    </footer>
  `;
}

function bindEvents() {
  if (!state.profile.onboarded) {
    document.getElementById('petMascotBtn')?.addEventListener('click', flipBian);
    document.getElementById('toggleDarkBtn')?.addEventListener('click', () => {
      SFX.pop();
      state.prefs.darkMode = !state.prefs.darkMode;
      applyThemeToDocument();
      persistAndSync();
      render();
    });
    document.querySelectorAll('[data-set-palette]').forEach((btn) => {
      btn.addEventListener('click', () => {
        SFX.pop();
        state.prefs.palette = btn.dataset.setPalette;
        applyThemeToDocument();
        persistAndSync();
        pulseMascot('happy', 650);
        render();
      });
    });
    document.querySelectorAll('[data-onb-level]').forEach((btn) => {
      btn.addEventListener('click', () => {
        SFX.pop();
        state.profile.level = btn.dataset.onbLevel;
        persistAndSync();
        render();
      });
    });
    document.getElementById('toggleCustomDateBtn')?.addEventListener('click', () => {
      SFX.pop();
      showCustomDatePicker = !showCustomDatePicker;
      render();
    });
    document.getElementById('onbStartDate')?.addEventListener('change', (e) => {
      if (!e.target.value) return;
      state.profile.startDate = e.target.value;
      if (state.profile.endDate < state.profile.startDate) {
        state.profile.endDate = addDaysToIso(state.profile.startDate, 31);
      }
      persistAndSync();
      render();
    });
    document.getElementById('onbEndDate')?.addEventListener('change', (e) => {
      if (!e.target.value) return;
      state.profile.endDate = e.target.value;
      persistAndSync();
      render();
    });
    document.querySelectorAll('[data-onb-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        SFX.pop();
        state.profile.endDate = addDaysToIso(state.profile.startDate || formatDateKey(), Number(btn.dataset.onbPreset));
        persistAndSync();
        render();
      });
    });
    document.querySelectorAll('[data-onb-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        SFX.pop();
        state.plan.dailyMode = btn.dataset.onbMode;
        persistAndSync();
        render();
      });
    });
    document.getElementById('onbBackBtn')?.addEventListener('click', () => {
      SFX.softTap();
      onboardingStep = 0;
      render();
    });
    document.getElementById('onbNextBtn')?.addEventListener('click', () => {
      SFX.pop();
      onboardingStep = 1;
      render();
    });
    document.getElementById('onbFinishBtn')?.addEventListener('click', () => {
      state.profile.onboarded = true;
      selectedPlanDate = formatDateKey();
      persistAndSync();
      SFX.fanfare();
      showToast('Siap belajar bareng Bian! 加油!');
      render();
    });
    document.getElementById('skipOnbBtn')?.addEventListener('click', () => {
      SFX.pop();
      state.profile.onboarded = true;
      persistAndSync();
      render();
    });
    return;
  }

  document.getElementById('petMascotBtn')?.addEventListener('click', flipBian);

  document.getElementById('toggleAudioModeBtn')?.addEventListener('click', () => {
    SFX.pop();
    const next = state.prefs.audioMode === 'device' ? 'hd' : 'device';
    state.prefs.audioMode = next;
    setAudioMode(next);
    persistAndSync();
    showToast(next === 'hd' ? 'Suara: Natural HD' : 'Suara: Device TTS Offline');
    render();
  });

  document.getElementById('toggleThemeDrawerBtn')?.addEventListener('click', () => {
    SFX.pop();
    showThemeDrawer = !showThemeDrawer;
    render();
  });

  document.getElementById('toggleDarkBtn')?.addEventListener('click', () => {
    SFX.pop();
    state.prefs.darkMode = !state.prefs.darkMode;
    applyThemeToDocument();
    persistAndSync();
    render();
  });

  document.getElementById('toggleSfxBtn')?.addEventListener('click', () => {
    const next = state.prefs.sfxEnabled === false;
    state.prefs.sfxEnabled = next;
    setSfxEnabled(next);
    persistAndSync();
    if (next) SFX.mascotBoop();
    showToast(next ? 'Sound FX: Aktif' : 'Sound FX: Mati');
    render();
  });

  document.querySelectorAll('[data-set-palette]').forEach((btn) => {
    btn.addEventListener('click', () => {
      SFX.pop();
      state.prefs.palette = btn.dataset.setPalette;
      applyThemeToDocument();
      persistAndSync();
      pulseMascot('happy', 650);
      render();
    });
  });

  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (activeTab !== btn.dataset.tab) SFX.pop();
      activeTab = btn.dataset.tab;
      showThemeDrawer = false;
      render();
    });
  });

  viewRoot.querySelectorAll('[data-inspect-word]').forEach((el) => {
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-quick-speak]')) return;
      e.stopPropagation();
      openWordModal(Number(el.dataset.inspectWord), false);
    });
  });

  viewRoot.querySelectorAll('[data-quick-speak]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      speakMandarin(btn.dataset.quickSpeak, { onError: showToast });
    });
  });

  // Study controls
  document.getElementById('toggleFilterBtn')?.addEventListener('click', () => {
    SFX.pop();
    showFilterDrawer = !showFilterDrawer;
    render();
  });
  document.getElementById('studyFilterSelect')?.addEventListener('change', (e) => {
    state.prefs.studyFilter = e.target.value;
    currentDeckIndex = 0;
    revealPinyinOnce = false;
    persistAndSync();
    render();
  });
  document.getElementById('studyCatSelect')?.addEventListener('change', (e) => {
    state.prefs.studyCategory = e.target.value;
    currentDeckIndex = 0;
    revealPinyinOnce = false;
    persistAndSync();
    render();
  });
  document.getElementById('togglePinyinBtn')?.addEventListener('click', () => {
    SFX.pop();
    state.prefs.showPinyin = !state.prefs.showPinyin;
    revealPinyinOnce = false;
    persistAndSync();
    render();
  });
  document.getElementById('toggleToneBtn')?.addEventListener('click', () => {
    SFX.pop();
    state.prefs.toneColors = !state.prefs.toneColors;
    persistAndSync();
    render();
  });
  document.getElementById('shuffleBtn')?.addEventListener('click', () => {
    SFX.pop();
    const deck = getStudyDeck();
    if (deck.length > 1) {
      currentDeckIndex = Math.floor(Math.random() * deck.length);
      revealPinyinOnce = false;
      render();
    }
  });
  document.getElementById('resetFilterBtn')?.addEventListener('click', () => {
    SFX.pop();
    state.prefs.studyFilter = 'all';
    state.prefs.studyCategory = 'all';
    currentDeckIndex = 0;
    persistAndSync();
    render();
  });

  const deck = getStudyDeck();
  const word = deck[currentDeckIndex];

  document.getElementById('prevCardBtn')?.addEventListener('click', () => {
    if (!deck.length) return;
    SFX.softTap();
    currentDeckIndex = (currentDeckIndex - 1 + deck.length) % deck.length;
    revealPinyinOnce = false;
    render();
  });
  document.getElementById('nextCardBtn')?.addEventListener('click', () => {
    if (!deck.length) return;
    SFX.softTap();
    currentDeckIndex = (currentDeckIndex + 1) % deck.length;
    revealPinyinOnce = false;
    render();
  });
  document.getElementById('peekPinyinBtn')?.addEventListener('click', () => {
    SFX.pop();
    revealPinyinOnce = true;
    render();
  });

  if (word) {
    document.getElementById('hanziTapSpeak')?.addEventListener('click', () => triggerSpeak(word.hz, 'word', false));
    document.getElementById('speakWordBtn')?.addEventListener('click', () => triggerSpeak(word.hz, 'word', false));
    document.getElementById('speakWordSlowBtn')?.addEventListener('click', () => triggerSpeak(word.hz, 'word-slow', true));
    document.getElementById('speakSentBtn')?.addEventListener('click', () => triggerSpeak(word.ex.zh, 'sent', false));
    document.getElementById('speakSentSlowBtn')?.addEventListener('click', () => triggerSpeak(word.ex.zh, 'sent-slow', true));

    const handleMark = (status, label) => {
      markWord(state, word.id, status);
      syncAndroidWidgetBridge(state, ALL_WORDS);
      if (status === 'mastered') {
        SFX.mastered();
        pulseMascot('happy', 900);
      } else {
        SFX.softTap();
      }
      revealPinyinOnce = false;
      const newDeck = getStudyDeck();
      if (state.prefs.studyFilter === 'all' || state.prefs.studyFilter === 'mastered') {
        currentDeckIndex = (currentDeckIndex + 1) % Math.max(1, newDeck.length);
      } else if (currentDeckIndex >= newDeck.length) {
        currentDeckIndex = 0;
      }
      showToast(`${word.hz} -> ${label}`);
      render();
    };

    document.getElementById('markHardBtn')?.addEventListener('click', () => handleMark('learning', 'Ulangi'));
    document.getElementById('markFuzzyBtn')?.addEventListener('click', () => handleMark('fuzzy', 'Ragu'));
    document.getElementById('markEasyBtn')?.addEventListener('click', () => handleMark('mastered', 'Hafal'));
  }

  // Quiz controls
  document.querySelectorAll('[data-quiz-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      SFX.pop();
      state.quiz.mode = btn.dataset.quizMode;
      persistAndSync();
      render();
    });
  });
  document.getElementById('quizSourceSelect')?.addEventListener('change', (e) => {
    state.quiz.source = e.target.value;
    persistAndSync();
    render();
  });
  document.getElementById('quizCatSelect')?.addEventListener('change', (e) => {
    state.quiz.category = e.target.value;
    persistAndSync();
    render();
  });
  document.querySelectorAll('[data-quiz-len]').forEach((btn) => {
    btn.addEventListener('click', () => {
      SFX.pop();
      state.quiz.length = Number(btn.dataset.quizLen);
      persistAndSync();
      render();
    });
  });
  document.getElementById('startQuizBtn')?.addEventListener('click', () => startQuizSession());
  document.getElementById('playAgainQuizBtn')?.addEventListener('click', () => startQuizSession());
  document.getElementById('retryMissedBtn')?.addEventListener('click', () => {
    if (quizSession?.missedWords?.length) startQuizSession([...quizSession.missedWords]);
  });
  document.getElementById('exitQuizBtn')?.addEventListener('click', () => {
    SFX.softTap();
    quizSession = null;
    render();
  });
  document.querySelectorAll('[data-quiz-opt]').forEach((btn) => {
    btn.addEventListener('click', () => answerQuizOption(btn.dataset.quizOpt));
  });
  document.getElementById('nextQuizBtn')?.addEventListener('click', nextQuizQuestion);

  if (quizSession?.currentQ) {
    const qw = quizSession.currentQ.word;
    document.getElementById('quizPlayAudioBtn')?.addEventListener('click', () => triggerSpeak(qw.hz, 'quiz-audio', false));
    document.getElementById('quizPlaySlowBtn')?.addEventListener('click', () => triggerSpeak(qw.hz, 'quiz-audio-slow', true));
    document.getElementById('quizRevealSpeakWord')?.addEventListener('click', () => speakMandarin(qw.hz, { onError: showToast }));
    document.getElementById('quizRevealSpeakSent')?.addEventListener('click', () => speakMandarin(qw.ex.zh, { onError: showToast }));
  }

  // Kamus controls
  document.getElementById('toggleExploreLayoutBtn')?.addEventListener('click', () => {
    SFX.pop();
    state.prefs.exploreLayout = state.prefs.exploreLayout === 'grid' ? 'list' : 'grid';
    persistAndSync();
    render();
  });
  document.getElementById('subSearchBtn')?.addEventListener('click', () => {
    SFX.pop();
    exploreSubTab = 'search';
    render();
  });
  document.getElementById('subFamiliesBtn')?.addEventListener('click', () => {
    SFX.pop();
    exploreSubTab = 'families';
    render();
  });
  const searchEl = document.getElementById('exploreSearch');
  if (searchEl) {
    searchEl.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const refocused = document.getElementById('exploreSearch');
      if (refocused) {
        refocused.focus();
        refocused.setSelectionRange(pos, pos);
      }
    });
  }
  document.querySelectorAll('[data-exp-status]').forEach((btn) => {
    btn.addEventListener('click', () => {
      SFX.softTap();
      exploreStatusFilter = btn.dataset.expStatus;
      render();
    });
  });

  // Widget submenu & controls
  document.querySelectorAll('[data-w-sub]').forEach((btn) => {
    btn.addEventListener('click', () => {
      SFX.pop();
      widgetSubTab = btn.dataset.wSub;
      render();
    });
  });

  const previewWord = getPreviewWord();
  document.getElementById('lockSpeakBtn')?.addEventListener('click', () => {
    speakWordAndSentence(previewWord, { onError: showToast });
  });
  document.getElementById('widgetSpeakBtn')?.addEventListener('click', () => {
    speakMandarin(previewWord.hz, { onError: showToast });
  });
  document.getElementById('lockNextBtn')?.addEventListener('click', cycleWidgetWord);
  document.getElementById('widgetNextBtn')?.addEventListener('click', cycleWidgetWord);

  document.querySelectorAll('[data-w-set]').forEach((btn) => {
    btn.addEventListener('click', () => {
      SFX.pop();
      const [key, val] = btn.dataset.wSet.split(':');
      state.widget[key] = val;
      persistAndSync();
      render();
    });
  });
  document.querySelectorAll('[data-w-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      SFX.pop();
      const key = btn.dataset.wToggle;
      state.widget[key] = !state.widget[key];
      persistAndSync();
      render();
    });
  });
  document.getElementById('toggleNativeLockBtn')?.addEventListener('click', () => {
    SFX.pop();
    if (window.AndroidBridge?.setLockscreenEnabled) {
      const cur = Boolean(window.AndroidBridge.isLockscreenEnabled?.());
      window.AndroidBridge.setLockscreenEnabled(!cur);
      syncAndroidWidgetBridge(state, ALL_WORDS);
      showToast(!cur ? 'Notifikasi Lockscreen aktif!' : 'Notifikasi Lockscreen dimatikan.');
      render();
    } else {
      showToast('Otomatis aktif saat dibuka dari APK Android!');
    }
  });
  document.getElementById('exportWidgetJsonBtn')?.addEventListener('click', () => {
    SFX.mastered();
    const feed = buildAndroidWidgetFeed(state, ALL_WORDS);
    const blob = new Blob([JSON.stringify(feed, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hanzipulse-widget-feed.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${feed.count} kata`);
  });

  // Plan submenu & Punch-Card controls
  document.querySelectorAll('[data-plan-sub]').forEach((btn) => {
    btn.addEventListener('click', () => {
      SFX.pop();
      planSubTab = btn.dataset.planSub;
      render();
    });
  });
  document.getElementById('openOnboardingBtn')?.addEventListener('click', () => {
    SFX.pop();
    onboardingStep = 0;
    state.profile.onboarded = false;
    persistAndSync();
    render();
  });
  document.querySelectorAll('[data-select-date]').forEach((btn) => {
    btn.addEventListener('click', () => {
      SFX.softTap();
      selectedPlanDate = btn.dataset.selectDate;
      dailyNoteDraft = getDayLog(state, selectedPlanDate)?.note || '';
      render();
    });
  });
  document.getElementById('goSelectedPunchBtn')?.addEventListener('click', () => {
    SFX.pop();
    planSubTab = 'punch';
    render();
  });
  document.getElementById('jumpTodayBtn')?.addEventListener('click', () => {
    SFX.pop();
    selectedPlanDate = formatDateKey();
    dailyNoteDraft = getDayLog(state, selectedPlanDate)?.note || '';
    render();
  });
  document.querySelectorAll('[data-plan-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      SFX.pop();
      state.plan.dailyMode = btn.dataset.planMode;
      persistAndSync();
      render();
    });
  });
  document.querySelectorAll('[data-check-task]').forEach((el) => {
    el.addEventListener('click', () => {
      const [modeId, idxStr] = el.dataset.checkTask.split(':');
      const wasDone = isDailyTaskChecked(state, selectedPlanDate, modeId, Number(idxStr));
      toggleDailyTask(state, selectedPlanDate, modeId, Number(idxStr));
      SFX.check(!wasDone);
      render();
    });
  });
  const noteInput = document.getElementById('dailyNoteInput');
  if (noteInput) {
    noteInput.addEventListener('input', (e) => {
      dailyNoteDraft = e.target.value;
    });
  }

  const plan = buildAdaptivePlan(state.profile);

  document.getElementById('confirmFullDayBtn')?.addEventListener('click', () => {
    const modeObj = plan.dailyModes.find((m) => m.id === state.plan.dailyMode) || plan.dailyModes[1];
    modeObj.tasks.forEach((_, idx) => {
      if (!isDailyTaskChecked(state, selectedPlanDate, modeObj.id, idx)) {
        toggleDailyTask(state, selectedPlanDate, modeObj.id, idx);
      }
    });
    confirmDayLog(state, selectedPlanDate, {
      status: 'complete',
      mode: modeObj.id,
      note: dailyNoteDraft,
      tasksDone: modeObj.tasks.length,
      tasksTotal: modeObj.tasks.length
    });
    SFX.stamp();
    pulseMascot('stamped', 1200);
    showToast(`Stamped! ${formatReadableDate(selectedPlanDate)} tuntas.`);
    render();
  });

  document.getElementById('confirmPartialDayBtn')?.addEventListener('click', () => {
    const modeObj = plan.dailyModes.find((m) => m.id === state.plan.dailyMode) || plan.dailyModes[1];
    const doneCount = countCheckedTasks(state, selectedPlanDate, modeObj.id, modeObj.tasks.length);
    confirmDayLog(state, selectedPlanDate, {
      status: 'partial',
      mode: modeObj.id,
      note: dailyNoteDraft,
      tasksDone: doneCount,
      tasksTotal: modeObj.tasks.length
    });
    SFX.stamp();
    showToast(`${formatReadableDate(selectedPlanDate)} dicatat belum cukup.`);
    render();
  });

  document.getElementById('clearDayLogBtn')?.addEventListener('click', () => {
    SFX.softTap();
    clearDayLog(state, selectedPlanDate);
    showToast('Stamp dibuka lagi untuk diubah.');
    render();
  });

  document.getElementById('openBackupModalBtn')?.addEventListener('click', () => {
    SFX.pop();
    inspectedWordId = null;
    showBackupModal = true;
    renderModalOnly();
  });

  document.getElementById('resetProgressBtn')?.addEventListener('click', () => {
    if (confirm('Reset semua status hafalan 500 kata?')) {
      resetProgress(state);
      currentDeckIndex = 0;
      showToast('Progress kartu direset.');
      render();
    }
  });
}

function renderBackupModal() {
  if (!showBackupModal) return '';
  const backupJson = exportStateBackup(state);
  return `
    <div class="modal-backdrop" id="modalBackdrop">
      <div class="word-modal" role="dialog" aria-modal="true">
        <div class="modal-head">
          <div>
            <div class="soft-title">Backup & Pulihkan</div>
            <div class="soft-sub">Simpan atau pindahkan progress 500 kata & kalender.</div>
          </div>
          <button class="circle-btn" id="closeModalBtn" style="background:var(--card-tint);">${ICONS.x(15)}</button>
        </div>

        <div class="callout-soft">
          Di Android, update APK resmi berikutnya otomatis menjaga semua progress kamu. Fitur ini ekstra aman kalau mau pindah HP atau simpan cadangan.
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <button class="primary-action-btn" id="copyBackupBtn" style="height:40px;font-size:13px;">Salin Backup</button>
          <button class="secondary-action-btn" id="downloadBackupBtn" style="height:40px;font-size:13px;">Unduh .json</button>
        </div>

        <div style="display:flex;flex-direction:column;gap:6px;">
          <span class="soft-label">Tempel teks backup untuk pulihkan</span>
          <textarea id="backupJsonBox" class="note-input" rows="5" style="font-family:monospace;font-size:11px;resize:vertical;background:var(--card-tint);">${escapeHtml(backupJson)}</textarea>
        </div>

        <div style="display:grid;grid-template-columns:1.25fr 1fr;gap:8px;">
          <button class="primary-action-btn" id="restoreBackupTextBtn" style="height:42px;font-size:13px;">Pulihkan dari Teks</button>
          <label class="secondary-action-btn" style="height:42px;font-size:13px;cursor:pointer;">
            Pilih .json
            <input type="file" id="restoreBackupFileInput" accept=".json,application/json" style="display:none;" />
          </label>
        </div>
      </div>
    </div>
  `;
}

function bindModalEvents() {
  if (showBackupModal) {
    document.getElementById('modalBackdrop')?.addEventListener('click', (e) => {
      if (e.target.id === 'modalBackdrop') closeWordModal();
    });
    document.getElementById('closeModalBtn')?.addEventListener('click', closeWordModal);
    document.getElementById('copyBackupBtn')?.addEventListener('click', async () => {
      const box = document.getElementById('backupJsonBox');
      const txt = exportStateBackup(state);
      if (box) {
        box.value = txt;
        box.select();
      }
      try {
        await navigator.clipboard.writeText(txt);
        SFX.correct();
        showToast('Backup JSON tersalin ke clipboard!');
      } catch {
        try {
          document.execCommand('copy');
          SFX.correct();
          showToast('Backup JSON tersalin!');
        } catch {
          showToast('Pilih teks di kotak lalu salin manual.');
        }
      }
    });
    document.getElementById('downloadBackupBtn')?.addEventListener('click', () => {
      const txt = exportStateBackup(state);
      const blob = new Blob([txt], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `hanzipulse-backup-${formatDateKey()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      SFX.pop();
      showToast('File backup diunduh.');
    });
    const applyImportedJson = (rawText) => {
      try {
        const nextState = parseStateBackup(rawText);
        state = nextState;
        saveState(state);
        setAudioMode(state.prefs.audioMode || 'hd');
        setSfxEnabled(state.prefs.sfxEnabled !== false);
        applyThemeToDocument();
        closeWordModal();
        SFX.fanfare();
        showToast('Progress berhasil dipulihkan!');
        render();
      } catch (err) {
        SFX.wrong();
        showToast(err?.message || 'Backup JSON tidak valid.');
      }
    };
    document.getElementById('restoreBackupTextBtn')?.addEventListener('click', () => {
      const raw = document.getElementById('backupJsonBox')?.value || '';
      applyImportedJson(raw);
    });
    document.getElementById('restoreBackupFileInput')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => applyImportedJson(String(reader.result || ''));
      reader.readAsText(file);
    });
    return;
  }

  const modalWord = inspectedWordId ? WORD_BY_ID.get(inspectedWordId) : null;
  if (!modalWord) return;
  document.getElementById('modalBackdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'modalBackdrop') closeWordModal();
  });
  document.getElementById('closeModalBtn')?.addEventListener('click', closeWordModal);
  document.getElementById('modalSpeakWord')?.addEventListener('click', () => speakMandarin(modalWord.hz, { onError: showToast }));
  document.getElementById('modalAudioBtn')?.addEventListener('click', () => speakMandarin(modalWord.hz, { onError: showToast }));
  document.getElementById('modalAudioSlowBtn')?.addEventListener('click', () => speakMandarin(modalWord.hz, { slow: true, onError: showToast }));
  document.getElementById('modalSentSpeakBtn')?.addEventListener('click', () => speakMandarin(modalWord.ex.zh, { onError: showToast }));
  document.getElementById('modalJumpStudyBtn')?.addEventListener('click', () => jumpToWordInStudy(modalWord.id));
  modalRoot.querySelectorAll('[data-inspect-word]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      openWordModal(Number(el.dataset.inspectWord), false);
    });
  });
  modalRoot.querySelectorAll('[data-modal-mark]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const st = btn.dataset.modalMark;
      markWord(state, modalWord.id, st);
      syncAndroidWidgetBridge(state, ALL_WORDS);
      if (st === 'mastered') SFX.mastered();
      else SFX.softTap();
      showToast(`${modalWord.hz} -> ${st === 'mastered' ? 'Hafal' : st === 'fuzzy' ? 'Ragu' : 'Ulangi'}`);
      render();
      renderModalOnly();
    });
  });
}

function renderModalOnly() {
  modalRoot.innerHTML = showBackupModal ? renderBackupModal() : renderWordModal();
  bindModalEvents();
}

window.addEventListener('keydown', (e) => {
  if (!state.profile.onboarded) return;
  if (e.key === 'Escape' && inspectedWordId) {
    closeWordModal();
    return;
  }
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;

  if (activeTab === 'quiz' && quizSession && !quizSession.finished) {
    if (!quizSession.answered && ['1', '2', '3', '4'].includes(e.key)) {
      const opt = quizSession.currentQ.options[Number(e.key) - 1];
      if (opt) answerQuizOption(opt.value);
    } else if (quizSession.answered && (e.key === 'Enter' || e.code === 'Space')) {
      e.preventDefault();
      nextQuizQuestion();
    }
    return;
  }

  if (activeTab !== 'study') return;
  const deck = getStudyDeck();
  const word = deck[currentDeckIndex];
  if (!word) return;

  if (e.code === 'Space') {
    e.preventDefault();
    triggerSpeak(word.hz, 'word', false);
  } else if (e.key.toLowerCase() === 's') {
    triggerSpeak(word.ex.zh, 'sent', false);
  } else if (e.key.toLowerCase() === 'p') {
    state.prefs.showPinyin = !state.prefs.showPinyin;
    persistAndSync();
    render();
  } else if (e.key === '1') {
    document.getElementById('markHardBtn')?.click();
  } else if (e.key === '2') {
    document.getElementById('markFuzzyBtn')?.click();
  } else if (e.key === '3') {
    document.getElementById('markEasyBtn')?.click();
  } else if (e.key === 'ArrowRight') {
    document.getElementById('nextCardBtn')?.click();
  } else if (e.key === 'ArrowLeft') {
    document.getElementById('prevCardBtn')?.click();
  }
});

function render() {
  if (!fieldRoot.hasChildNodes()) {
    fieldRoot.innerHTML = renderFieldBackdrop();
  }

  if (!state.profile.onboarded) {
    viewRoot.innerHTML = renderOnboarding();
    bindEvents();
    return;
  }

  const stats = getStats(state, ALL_WORDS.length);
  let mainHtml = '';
  if (activeTab === 'study') mainHtml = renderStudyTab();
  else if (activeTab === 'quiz') mainHtml = renderQuizTab();
  else if (activeTab === 'explore') mainHtml = renderExploreTab();
  else if (activeTab === 'widget') mainHtml = renderWidgetTab();
  else mainHtml = renderPlanTab(stats);

  const bianSvg = renderBian({
    mood: getCurrentBianMood(),
    palette: state.prefs.palette || 'soda',
    form: state.prefs.bianForm || 'giant',
    width: 86
  });

  viewRoot.innerHTML = `
    ${renderTopbar(stats)}
    <main class="sheet-stage-shell">
      <button class="bian-seam-btn" id="petMascotBtn" title="Tap Bian: 大熊猫 ↔ 小熊猫, 变变变!">${bianSvg}</button>
      ${mainHtml}
    </main>
    ${renderBottomDock()}
  `;
  bindEvents();
  syncAndroidWidgetBridge(state, ALL_WORDS);
}

render();
