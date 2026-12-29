// Smart Multi-Mode Mandarin Quiz Engine (Hanzi <-> Pinyin+Tones <-> Meaning <-> Audio <-> Sentence)

const VOWEL_TONES = {
  a: ['a', 'ā', 'á', 'ǎ', 'à'],
  e: ['e', 'ē', 'é', 'ě', 'è'],
  i: ['i', 'ī', 'í', 'ǐ', 'ì'],
  o: ['o', 'ō', 'ó', 'ǒ', 'ò'],
  u: ['u', 'ū', 'ú', 'ǔ', 'ù'],
  ü: ['ü', 'ǖ', 'ǘ', 'ǚ', 'ǜ']
};

const CHAR_TO_BASE = {};
for (const [base, forms] of Object.entries(VOWEL_TONES)) {
  forms.forEach((ch, toneIdx) => {
    CHAR_TO_BASE[ch] = { base, tone: toneIdx };
  });
}

function applyToneToSyllable(plainSyl, targetTone) {
  const lower = plainSyl.toLowerCase();
  if (targetTone === 0) return lower;
  // Standard pinyin tone placement rules: a/e > ou(o) > last vowel
  let idx = lower.indexOf('a');
  if (idx === -1) idx = lower.indexOf('e');
  if (idx === -1) {
    const ou = lower.indexOf('ou');
    if (ou !== -1) idx = ou;
  }
  if (idx === -1) {
    for (let i = lower.length - 1; i >= 0; i--) {
      if (VOWEL_TONES[lower[i]]) {
        idx = i;
        break;
      }
    }
  }
  if (idx === -1) return lower;
  const base = lower[idx];
  const accented = VOWEL_TONES[base]?.[targetTone] || base;
  return lower.slice(0, idx) + accented + lower.slice(idx + 1);
}

function mutatePinyinTone(pinyin, seed) {
  // Replace tone on one toned vowel inside the pinyin string
  const chars = [...pinyin];
  const vowelPositions = [];
  for (let i = 0; i < chars.length; i++) {
    const info = CHAR_TO_BASE[chars[i].toLowerCase()];
    if (info && info.tone > 0) {
      vowelPositions.push({ i, base: info.base, tone: info.tone, upper: chars[i] !== chars[i].toLowerCase() });
    }
  }
  if (!vowelPositions.length) return null;

  const target = vowelPositions[seed % vowelPositions.length];
  const altTones = [1, 2, 3, 4].filter((t) => t !== target.tone);
  const newTone = altTones[Math.floor(seed / vowelPositions.length) % altTones.length];
  let replacement = VOWEL_TONES[target.base][newTone];
  if (target.upper) replacement = replacement.toUpperCase();
  chars[target.i] = replacement;
  return chars.join('');
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickHanziDistractors(targetWord, allWords, count = 3) {
  const targetLen = [...targetWord.hz].length;
  const targetChars = new Set([...targetWord.hz]);

  const scored = allWords
    .filter((w) => w.id !== targetWord.id && w.hz !== targetWord.hz)
    .map((w) => {
      let score = Math.random() * 5;
      const wChars = [...w.hz];
      // Same Hanzi family makes the best meaningful recognition challenge
      if (wChars.some((c) => targetChars.has(c))) score += 25;
      if (w.cat === targetWord.cat) score += 14;
      if (wChars.length === targetLen) score += 10;
      return { w, score };
    })
    .sort((a, b) => b.score - a.score);

  const picked = [];
  const seenHz = new Set([targetWord.hz]);
  // Take from top 14 candidates randomly so quiz stays varied across sessions
  const topCandidates = shuffle(scored.slice(0, 14).map((x) => x.w));
  for (const w of topCandidates) {
    if (!seenHz.has(w.hz)) {
      seenHz.add(w.hz);
      picked.push(w);
      if (picked.length >= count) break;
    }
  }
  return picked;
}

function buildToneTrapPinyinOptions(targetWord, allWords) {
  const options = new Set([targetWord.py]);
  const seeds = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);

  // Generate 2–3 tone-trap variants of the exact same syllables
  const maxToneTraps = [...targetWord.hz].length === 1 ? 3 : 2;
  let trapsAdded = 0;
  for (const s of seeds) {
    if (trapsAdded >= maxToneTraps) break;
    const mutated = mutatePinyinTone(targetWord.py, s);
    if (mutated && !options.has(mutated)) {
      options.add(mutated);
      trapsAdded++;
    }
  }

  // Fill remaining slots with real HSK 1 words of similar length/initial
  const firstLetter = targetWord.pyPlain[0] || '';
  const similar = shuffle(
    allWords.filter(
      (w) =>
        w.id !== targetWord.id &&
        !options.has(w.py) &&
        [...w.hz].length === [...targetWord.hz].length &&
        (w.pyPlain[0] === firstLetter || Math.random() < 0.25)
    )
  );
  for (const w of similar) {
    if (options.size >= 4) break;
    options.add(w.py);
  }
  for (const w of shuffle(allWords)) {
    if (options.size >= 4) break;
    options.add(w.py);
  }

  return shuffle([...options]).map((py) => ({
    value: py,
    label: py,
    isCorrect: py === targetWord.py
  }));
}

export const QUIZ_MODES = [
  { id: 'mixed', label: 'Campur Semua', badge: 'MIX', desc: 'Rotasi Hanzi, Pinyin + nada, listening, dan kalimat' },
  { id: 'hanzi_to_pinyin', label: 'Hanzi -> Pinyin & Nada', badge: 'TONE', desc: 'Tebak Pinyin + nada yang tepat dengan jebakan nada' },
  { id: 'meaning_to_hanzi', label: 'Arti -> Pilih Hanzi', badge: 'READ', desc: 'Dari arti Indonesia, pilih Hanzi dari keluarga yang mirip' },
  { id: 'audio_to_hanzi', label: 'Dengar -> Pilih Hanzi', badge: 'EARS', desc: 'Latih listening: dengar suara HD lalu tebak Hanzi' },
  { id: 'fill_sentence', label: 'Lengkapi Kalimat', badge: 'CTX', desc: 'Pilih Hanzi yang pas untuk konteks kalimat sehari-hari' }
];

export function generateQuestion(word, requestedMode, allWords) {
  let mode = requestedMode;
  if (mode === 'mixed') {
    const canFill = word.ex?.zh && word.ex.zh.includes(word.hz);
    const pool = canFill
      ? ['hanzi_to_pinyin', 'meaning_to_hanzi', 'audio_to_hanzi', 'fill_sentence']
      : ['hanzi_to_pinyin', 'meaning_to_hanzi', 'audio_to_hanzi'];
    mode = pool[Math.floor(Math.random() * pool.length)];
  }
  if (mode === 'fill_sentence' && (!word.ex?.zh || !word.ex.zh.includes(word.hz))) {
    mode = 'meaning_to_hanzi';
  }

  if (mode === 'hanzi_to_pinyin') {
    return {
      mode,
      word,
      promptBadge: 'Hanzi → Pinyin & Nada',
      promptHint: 'Pilih Pinyin & nada yang tepat untuk Hanzi ini:',
      options: buildToneTrapPinyinOptions(word, allWords)
    };
  }

  const distractors = pickHanziDistractors(word, allWords, 3);
  const hanziChoices = shuffle([word, ...distractors]).map((w) => ({
    value: String(w.id),
    label: w.hz,
    sub: '',
    wordId: w.id,
    isCorrect: w.id === word.id
  }));

  if (mode === 'meaning_to_hanzi') {
    return {
      mode,
      word,
      promptBadge: 'Arti → Pilih Hanzi',
      promptHint: 'Manakah Hanzi untuk arti berikut?',
      options: hanziChoices
    };
  }

  if (mode === 'audio_to_hanzi') {
    return {
      mode,
      word,
      promptBadge: 'Listening → Pilih Hanzi',
      promptHint: 'Dengarkan audio Mandarin, lalu pilih Hanzi yang tepat:',
      options: hanziChoices
    };
  }

  // fill_sentence
  const blankedSentence = word.ex.zh.replace(word.hz, '＿＿');
  return {
    mode: 'fill_sentence',
    word,
    promptBadge: 'Penggunaan dalam Kalimat',
    promptHint: 'Pilih Hanzi yang tepat untuk melengkapi kalimat ini:',
    blankedSentence,
    options: hanziChoices
  };
}

export function buildQuizPool(allWords, state, getWordStatusFn) {
  let list = allWords;
  if (state.quiz.category !== 'all') {
    list = list.filter((w) => w.cat === state.quiz.category);
  }
  const src = state.quiz.source;
  if (src === 'learning') {
    const rev = list.filter((w) => {
      const s = getWordStatusFn(state, w.id);
      return s === 'learning' || s === 'fuzzy';
    });
    if (rev.length >= 4) list = rev;
  } else if (src === 'mastered') {
    const m = list.filter((w) => getWordStatusFn(state, w.id) === 'mastered');
    if (m.length >= 4) list = m;
  } else if (src === 'focus') {
    const notMastered = list.filter((w) => getWordStatusFn(state, w.id) !== 'mastered');
    if (notMastered.length >= 4) list = notMastered;
  }
  return shuffle(list.length ? list : allWords);
}

// Re-export helper for unit check
export { applyToneToSyllable };
