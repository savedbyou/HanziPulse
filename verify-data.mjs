import { ALL_WORDS, CATEGORIES, HANZI_FAMILIES } from './src/data/index.js';
import { generateQuestion } from './src/quiz.js';

const validCats = new Set(CATEGORIES.map((c) => c.id));
const seenIds = new Set();
const errors = [];

if (ALL_WORDS.length !== 500) {
  errors.push(`Expected 500 words, got ${ALL_WORDS.length}`);
}

for (let i = 0; i < ALL_WORDS.length; i++) {
  const w = ALL_WORDS[i];
  if (w.id !== i + 1) errors.push(`Index ${i} has id ${w.id}`);
  if (seenIds.has(w.id)) errors.push(`Duplicate id ${w.id}`);
  seenIds.add(w.id);
  if (!w.hz || !w.py || !w.en || !w.idM) errors.push(`Missing core field at #${w.id}`);
  if (!validCats.has(w.cat)) errors.push(`Invalid category "${w.cat}" at #${w.id}`);
  if (!w.ex || !w.ex.zh || !w.ex.py || !w.ex.id) errors.push(`Missing example at #${w.id}`);
  if (!Array.isArray(w.tones) || w.tones.length !== [...w.hz].length) {
    errors.push(`Tone count mismatch at #${w.id} (${w.hz})`);
  }
}

// Test quiz engine on 我 (#380) and 打车 (#57) across all 4 modes
const wo = ALL_WORDS.find((w) => w.hz === '我');
const dache = ALL_WORDS.find((w) => w.hz === '打车');
for (const m of ['hanzi_to_pinyin', 'meaning_to_hanzi', 'audio_to_hanzi', 'fill_sentence']) {
  for (const sample of [wo, dache]) {
    const q = generateQuestion(sample, m, ALL_WORDS);
    if (q.options.length !== 4) errors.push(`Quiz ${m} for ${sample.hz} did not produce 4 options`);
    if (q.options.filter((o) => o.isCorrect).length !== 1) errors.push(`Quiz ${m} for ${sample.hz} wrong correct count`);
  }
}

const woToneQ = generateQuestion(wo, 'hanzi_to_pinyin', ALL_WORDS);

if (errors.length) {
  console.error('DATA VERIFICATION FAILED:\n' + errors.join('\n'));
  process.exit(1);
}

console.log(`OK: ${ALL_WORDS.length} words verified (IDs 1..500), ${HANZI_FAMILIES.length} Hanzi families generated.`);
console.log('Sample Tone-Trap Quiz for 我:', woToneQ.options.map((o) => o.label).join(' | '));

