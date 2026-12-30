// Persistent LocalStorage State for HanziPulse
const STORAGE_KEY = 'hanzipulse_state_v1';

const DEFAULT_STATE = {
  // wordId -> { status: 'mastered' | 'fuzzy' | 'learning', reviews: number, lastSeen: number }
  progress: {},
  prefs: {
    showPinyin: true,
    toneColors: true,
    audioMode: 'hd', // 'hd' | 'device'
    sfxEnabled: true,
    palette: 'soda', // 'oolong' | 'matcha' | 'soda' | 'peach' | 'blueberry'
    bianForm: 'giant', // 'giant' (大熊猫) | 'red' (小熊猫)
    darkMode: false,
    exploreLayout: 'grid', // 'grid' | 'list'
    studyFilter: 'focus', // 'focus' | 'unseen' | 'learning' | 'mastered' | 'all'
    studyCategory: 'all'
  },
  profile: {
    onboarded: false,
    name: '',
    level: 'continuing', // 'beginner' | 'basic' | 'continuing' | 'review'
    startDate: '2026-12-30',
    endDate: '2027-01-30',
    focusOnline: true,
    focusSpeak: true,
    noPinyinChallenge: false
  },
  widget: {
    source: 'review', // 'review' | 'unseen' | 'all'
    showPinyin: true,
    showSentence: true,
    toneColors: true,
    size: '4x2', // '4x2' | '2x2'
    theme: 'paper', // 'paper' | 'dark' | 'vermilion'
    interval: '1h', // '30m' | '1h' | '2h' | 'unlock'
    previewWordId: 57
  },
  plan: {
    dailyMode: 'normal', // 'busy' | 'normal' | 'deep'
    checkedByDate: {}, // 'YYYY-MM-DD_mode' -> { [idx]: true }
    // 'YYYY-MM-DD' -> { status: 'complete' | 'partial', mode: 'busy'|'normal'|'deep', note: string, confirmedAt: number, tasksDone: number, tasksTotal: number }
    dailyLogs: {},
    streakDays: []
  },
  quiz: {
    mode: 'mixed', // 'mixed' | 'hanzi_to_pinyin' | 'meaning_to_hanzi' | 'audio_to_hanzi' | 'fill_sentence'
    source: 'focus', // 'focus' | 'all' | 'mastered' | 'learning'
    category: 'all',
    length: 10, // 10 | 20 | 0 (endless)
    autoMarkWrong: true,
    totalAnswered: 0,
    totalCorrect: 0,
    bestStreak: 0
  }
};

export function formatDateKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function mergeWithDefaults(parsed) {
  if (!parsed || typeof parsed !== 'object') return structuredClone(DEFAULT_STATE);
  return {
    progress: parsed.progress && typeof parsed.progress === 'object' ? parsed.progress : {},
    prefs: { ...DEFAULT_STATE.prefs, ...(parsed.prefs || {}) },
    profile: { ...DEFAULT_STATE.profile, ...(parsed.profile || {}) },
    widget: { ...DEFAULT_STATE.widget, ...(parsed.widget || {}) },
    plan: {
      ...DEFAULT_STATE.plan,
      ...(parsed.plan || {}),
      checkedByDate: (parsed.plan && parsed.plan.checkedByDate) || {},
      dailyLogs: (parsed.plan && parsed.plan.dailyLogs) || {},
      streakDays: (parsed.plan && parsed.plan.streakDays) || []
    },
    quiz: { ...DEFAULT_STATE.quiz, ...(parsed.quiz || {}) }
  };
}

export function loadState() {
  try {
    let raw = localStorage.getItem(STORAGE_KEY);
    if (!raw && typeof window !== 'undefined' && window.AndroidBridge?.loadAppState) {
      const nativeRaw = window.AndroidBridge.loadAppState();
      if (nativeRaw && nativeRaw.startsWith('{')) {
        raw = nativeRaw;
        try { localStorage.setItem(STORAGE_KEY, raw); } catch {}
      }
    }
    if (!raw) return structuredClone(DEFAULT_STATE);
    return mergeWithDefaults(JSON.parse(raw));
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

export function saveState(state) {
  try {
    const serialized = JSON.stringify(state);
    localStorage.setItem(STORAGE_KEY, serialized);
    if (typeof window !== 'undefined' && window.AndroidBridge?.saveAppState) {
      window.AndroidBridge.saveAppState(serialized);
    }
  } catch {}
}

export function exportStateBackup(state) {
  return JSON.stringify(
    {
      app: 'HanziPulse',
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      state
    },
    null,
    2
  );
}

export function parseStateBackup(rawText) {
  const parsed = JSON.parse(String(rawText || '').trim());
  const payload = parsed && parsed.app === 'HanziPulse' && parsed.state ? parsed.state : parsed;
  if (!payload || typeof payload !== 'object' || (!payload.progress && !payload.profile && !payload.plan)) {
    throw new Error('Format backup HanziPulse tidak valid.');
  }
  return mergeWithDefaults(payload);
}

// Push live widget state (review words + theme + settings) to native Android AppWidget & Lockscreen Notification
export function syncAndroidWidgetBridge(state, allWords) {
  if (typeof window === 'undefined' || !window.AndroidBridge?.syncWidgetData) return;
  try {
    const feed = buildAndroidWidgetFeed(state, allWords);
    feed.palette = state.prefs.palette || 'soda';
    feed.darkMode = Boolean(state.prefs.darkMode);
    feed.bianForm = state.prefs.bianForm || 'giant';
    window.AndroidBridge.syncWidgetData(JSON.stringify(feed));
  } catch {}
}

export function markWord(state, wordId, status) {
  const prev = state.progress[wordId] || { reviews: 0 };
  state.progress[wordId] = {
    status,
    reviews: prev.reviews + 1,
    lastSeen: Date.now()
  };
  const today = formatDateKey();
  if (!state.plan.streakDays.includes(today)) {
    state.plan.streakDays.push(today);
  }
  saveState(state);
}

export function getWordStatus(state, wordId) {
  return state.progress[wordId]?.status || 'unseen';
}

export function getStats(state, totalWords) {
  let mastered = 0;
  let fuzzy = 0;
  let learning = 0;
  for (const entry of Object.values(state.progress)) {
    if (entry.status === 'mastered') mastered++;
    else if (entry.status === 'fuzzy') fuzzy++;
    else if (entry.status === 'learning') learning++;
  }
  const unseen = Math.max(0, totalWords - mastered - fuzzy - learning);
  return { mastered, fuzzy, learning, unseen, total: totalWords };
}

export function toggleDailyTask(state, dateKey, modeId, taskIdx) {
  const key = `${dateKey}_${modeId}`;
  if (!state.plan.checkedByDate[key]) state.plan.checkedByDate[key] = {};
  state.plan.checkedByDate[key][taskIdx] = !state.plan.checkedByDate[key][taskIdx];
  saveState(state);
}

export function isDailyTaskChecked(state, dateKey, modeId, taskIdx) {
  const key = `${dateKey}_${modeId}`;
  return Boolean(state.plan.checkedByDate[key]?.[taskIdx]);
}

export function countCheckedTasks(state, dateKey, modeId, totalTasks) {
  let count = 0;
  for (let i = 0; i < totalTasks; i++) {
    if (isDailyTaskChecked(state, dateKey, modeId, i)) count++;
  }
  return count;
}

export function confirmDayLog(state, dateKey, { status, mode, note = '', tasksDone = 0, tasksTotal = 0 }) {
  state.plan.dailyLogs[dateKey] = {
    status, // 'complete' | 'partial'
    mode,
    note: note.trim(),
    tasksDone,
    tasksTotal,
    confirmedAt: Date.now()
  };
  if (!state.plan.streakDays.includes(dateKey)) {
    state.plan.streakDays.push(dateKey);
  }
  saveState(state);
}

export function clearDayLog(state, dateKey) {
  delete state.plan.dailyLogs[dateKey];
  saveState(state);
}

export function getDayLog(state, dateKey) {
  return state.plan.dailyLogs[dateKey] || null;
}

export function getSprintCalendarSummary(state, sprintDates, todayKey) {
  let complete = 0;
  let partial = 0;
  let missed = 0;
  for (const dk of sprintDates) {
    const log = state.plan.dailyLogs[dk];
    if (log?.status === 'complete') complete++;
    else if (log?.status === 'partial') partial++;
    else if (dk < todayKey) missed++;
  }
  // Compute consecutive confirmed streak up to today or yesterday
  const confirmedSet = new Set(
    Object.entries(state.plan.dailyLogs)
      .filter(([, v]) => v.status === 'complete' || v.status === 'partial')
      .map(([k]) => k)
  );
  let streak = 0;
  const cursor = new Date();
  if (!confirmedSet.has(formatDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (confirmedSet.has(formatDateKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return { complete, partial, missed, streak };
}

export function resetProgress(state) {
  state.progress = {};
  saveState(state);
}

export function buildAndroidWidgetFeed(state, allWords) {
  let pool = allWords;
  if (state.widget.source === 'review') {
    const rev = allWords.filter((w) => {
      const st = getWordStatus(state, w.id);
      return st === 'learning' || st === 'fuzzy';
    });
    pool = rev.length ? rev : allWords.filter((w) => getWordStatus(state, w.id) !== 'mastered');
  } else if (state.widget.source === 'unseen') {
    pool = allWords.filter((w) => getWordStatus(state, w.id) === 'unseen');
  }
  if (!pool.length) pool = allWords;

  return {
    app: 'HanziPulse',
    version: 'HSK-3.0-Level-1',
    generatedAt: new Date().toISOString(),
    widgetConfig: {
      showPinyin: state.widget.showPinyin,
      showSentence: state.widget.showSentence,
      toneColors: state.widget.toneColors,
      interval: state.widget.interval,
      theme: state.widget.theme
    },
    count: pool.length,
    words: pool.map((w) => ({
      id: w.id,
      hanzi: w.hz,
      pinyin: w.py,
      meaning_id: w.idM,
      meaning_en: w.en,
      tones: w.tones,
      sentence_zh: w.ex.zh,
      sentence_py: w.ex.py,
      sentence_id: w.ex.id
    }))
  };
}
