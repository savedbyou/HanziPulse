import { WORDS_1 } from './words-1.js';
import { WORDS_2 } from './words-2.js';
import { WORDS_3 } from './words-3.js';
import { WORDS_4 } from './words-4.js';
import { WORDS_5 } from './words-5.js';

export const CATEGORIES = [
  { id: 'all', name: 'Semua Kata', desc: 'Seluruh 500 kata HSK 3.0 Level 1' },
  { id: 'verbs', name: 'Aktivitas Harian', desc: 'Kata kerja inti percakapan' },
  { id: 'social', name: 'Sapaan & Sosial', desc: 'Ungkapan & kata ganti harian' },
  { id: 'people', name: 'Orang & Keluarga', desc: 'Keluarga, teman, profesi' },
  { id: 'food', name: 'Makan & Minum', desc: 'Kuliner, pesan makan, minuman' },
  { id: 'time', name: 'Waktu & Cuaca', desc: 'Jam, tanggal, hari, cuaca' },
  { id: 'places', name: 'Tempat & Arah', desc: 'Lokasi, ruang, arah jalan' },
  { id: 'travel', name: 'Transport & Jalan', desc: 'Kendaraan, tiket, stasiun' },
  { id: 'tech', name: 'Online & Hiburan', desc: 'HP, internet, film, lagu, hobi' },
  { id: 'study', name: 'Belajar & Kerja', desc: 'Kelas, ujian, kantor, bahasa' },
  { id: 'feelings', name: 'Sifat & Kondisi', desc: 'Kata sifat, rasa, kesehatan' },
  { id: 'numbers', name: 'Angka & Satuan', desc: 'Angka, uang, kata satuan' },
  { id: 'grammar', name: 'Partikel & Hubung', desc: 'Struktur kalimat & kata tanya' }
];

const TONE_MAP = {
  'ā': 1, 'ē': 1, 'ī': 1, 'ō': 1, 'ū': 1, 'ǖ': 1,
  'á': 2, 'é': 2, 'í': 2, 'ó': 2, 'ú': 2, 'ǘ': 2,
  'ǎ': 3, 'ě': 3, 'ǐ': 3, 'ǒ': 3, 'ǔ': 3, 'ǚ': 3,
  'à': 4, 'è': 4, 'ì': 4, 'ò': 4, 'ù': 4, 'ǜ': 4
};

const STRIP_MAP = {
  'ā': 'a', 'á': 'a', 'ǎ': 'a', 'à': 'a',
  'ē': 'e', 'é': 'e', 'ě': 'e', 'è': 'e',
  'ī': 'i', 'í': 'i', 'ǐ': 'i', 'ì': 'i',
  'ō': 'o', 'ó': 'o', 'ǒ': 'o', 'ò': 'o',
  'ū': 'u', 'ú': 'u', 'ǔ': 'u', 'ù': 'u',
  'ǖ': 'v', 'ǘ': 'v', 'ǚ': 'v', 'ǜ': 'v', 'ü': 'v'
};

export function stripPinyin(py) {
  return py
    .toLowerCase()
    .split('')
    .map(ch => STRIP_MAP[ch] || ch)
    .join('')
    .replace(/[^a-z0-9]/g, '');
}

// Heuristic tone extractor per Hanzi character from pinyin string
export function extractTones(hanzi, pinyin) {
  const chars = [...hanzi];
  const lower = pinyin.toLowerCase();
  // Split pinyin into syllables roughly matching vowels/apostrophes/spaces
  const syllableRegex = /[bcdfghjklmnpqrstwxyz]*[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]+(?:ng|n|r(?![a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]))?/gi;
  const rawSyllables = lower.split(/[\s']+/).flatMap(part => {
    // Handle erhua separately if hanzi ends in 儿
    const matches = part.match(syllableRegex);
    return matches || [];
  });

  const tones = [];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === '儿' && i === chars.length - 1 && rawSyllables.length < chars.length) {
      tones.push(5);
      continue;
    }
    const syl = rawSyllables[i] || '';
    let tone = 5;
    for (const c of syl) {
      if (TONE_MAP[c]) {
        tone = TONE_MAP[c];
        break;
      }
    }
    tones.push(tone);
  }
  return tones;
}

export const ALL_WORDS = [
  ...WORDS_1,
  ...WORDS_2,
  ...WORDS_3,
  ...WORDS_4,
  ...WORDS_5
].map(w => ({
  ...w,
  tones: extractTones(w.hz, w.py),
  pyPlain: stripPinyin(w.py)
}));

// Compute Hanzi families (characters appearing in >= 3 HSK 3.0 Level 1 words)
export function buildHanziFamilies(words = ALL_WORDS) {
  const map = new Map();
  for (const w of words) {
    const uniqueChars = [...new Set([...w.hz])].filter(c => /[\u4e00-\u9fff]/.test(c));
    for (const ch of uniqueChars) {
      if (!map.has(ch)) map.set(ch, []);
      map.get(ch).push(w);
    }
  }
  const families = [];
  for (const [char, list] of map.entries()) {
    if (list.length >= 3) {
      const rootWord = list.find(w => w.hz === char);
      families.push({
        char,
        meaning: rootWord ? rootWord.idM : list[0].idM,
        pinyin: rootWord ? rootWord.py : '',
        count: list.length,
        words: list
      });
    }
  }
  families.sort((a, b) => b.count - a.count);
  return families;
}

export const HANZI_FAMILIES = buildHanziFamilies(ALL_WORDS);

export const LEVEL_PROFILES = [
  {
    id: 'beginner',
    label: 'Pemula dari Nol',
    tag: '0 kata',
    estKnown: 0,
    desc: 'Baru mulai kenal Pinyin, 4 nada, dan kosakata dasar Mandarin.'
  },
  {
    id: 'basic',
    label: 'Tahu Dasar',
    tag: '~80–150 kata',
    estKnown: 100,
    desc: 'Sudah paham Pinyin & kalimat perkenalan, mau naik ke HSK 3.0.'
  },
  {
    id: 'continuing',
    label: 'Lanjut / Berkarat',
    tag: '~150–220 kata',
    estKnown: 180,
    desc: 'Pernah belajar / sedang di HelloChinese Elem 1–2, mau tuntaskan 500 kata.'
  },
  {
    id: 'review',
    label: 'Review & Poles',
    tag: '300+ kata',
    estKnown: 320,
    desc: 'Sudah kenal banyak kosakata, fokus lepas Pinyin, listening & kuis cepat.'
  }
];

function parseIsoDate(iso) {
  const [y, m, d] = (iso || '2026-12-30').split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function toIsoDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function fmtShortDate(d) {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  return `${d.getDate()} ${months[d.getMonth()]}`;
}

export function buildDynamicCalendar(startIso, endIso) {
  let start = parseIsoDate(startIso);
  let end = parseIsoDate(endIso);
  if (end < start) {
    const tmp = start;
    start = end;
    end = tmp;
  }
  const sKey = toIsoDate(start);
  const eKey = toIsoDate(end);

  // Align grid to Monday of start's week -> Sunday of end's week
  const gridStart = new Date(start);
  const startDow = (gridStart.getDay() + 6) % 7; // Mon=0..Sun=6
  gridStart.setDate(gridStart.getDate() - startDow);

  const gridEnd = new Date(end);
  const endDow = (gridEnd.getDay() + 6) % 7;
  gridEnd.setDate(gridEnd.getDate() + (6 - endDow));

  // Cap at 70 cells (10 weeks) for compact mobile UI if user picks huge range
  const monthsShort = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const days = [];
  const cur = new Date(gridStart);
  while (cur <= gridEnd && days.length < 70) {
    const key = toIsoDate(cur);
    days.push({
      key,
      dayNum: cur.getDate(),
      monthLabel: monthsShort[cur.getMonth()],
      inSprint: key >= sKey && key <= eKey
    });
    cur.setDate(cur.getDate() + 1);
  }
  return days;
}

export function buildAdaptivePlan(profile = {}) {
  const levelId = profile.level || 'continuing';
  const lvl = LEVEL_PROFILES.find((l) => l.id === levelId) || LEVEL_PROFILES[2];

  let start = parseIsoDate(profile.startDate || '2026-12-30');
  let end = parseIsoDate(profile.endDate || '2027-01-30');
  if (end < start) {
    const tmp = start;
    start = end;
    end = tmp;
  }
  const totalDays = Math.max(1, Math.round((end - start) / 86400000) + 1);
  const remainingWords = Math.max(60, 500 - lvl.estKnown);
  const dailyPace = Math.max(5, Math.ceil(remainingWords / totalDays));

  // Split totalDays into 4 balanced phases
  const phasesDates = [];
  for (let i = 0; i < 4; i++) {
    const offsetStart = Math.floor((totalDays * i) / 4);
    const offsetEnd = i === 3 ? totalDays - 1 : Math.max(offsetStart, Math.floor((totalDays * (i + 1)) / 4) - 1);
    const d1 = new Date(start);
    d1.setDate(start.getDate() + offsetStart);
    const d2 = new Date(start);
    d2.setDate(start.getDate() + offsetEnd);
    phasesDates.push(`${fmtShortDate(d1)} – ${fmtShortDate(d2)}`);
  }

  const dailyModes = [
    {
      id: 'busy',
      label: 'Santai / Sibuk',
      duration: '20–30 mnt',
      tasks: [
        `Review ${Math.min(15, dailyPace)} kartu di tab Kartu + dengar audio HD & tirukan keras`,
        'Main 1 ronde pendek Kuis (10 soal) untuk jaga ingatan nada',
        'Ucapkan 3 kalimat Mandarin sederhana tentang aktivitas hari ini'
      ]
    },
    {
      id: 'normal',
      label: 'Normal',
      duration: '45–60 mnt',
      tasks: [
        `15 mnt — Triage & pelajari ~${dailyPace} kata HSK 3.0 di HanziPulse (tandai Hafal / Ulangi)`,
        levelId === 'beginner'
          ? '25 mnt — Latihan Pinyin, 4 nada & unit awal aplikasi belajar (speaking ON, skip tulis tangan)'
          : '25 mnt — Lanjut 1–2 unit kursus utama (mis. HelloChinese / buku HSK 3.0), speaking ON',
        '15 mnt — Input Listen + Read: Graded Stories / MandarinBean / YouTube Comprehensible Input',
        '5 mnt — Shadowing 5 kalimat + tes pengucapan via Voice-to-Text Mandarin'
      ]
    },
    {
      id: 'deep',
      label: 'Fokus Penuh',
      duration: '90–120 mnt',
      tasks: [
        `20 mnt — Review SRS + kuasai 2 Keluarga Hanzi sekaligus (~${dailyPace + 8} kata)`,
        '35 mnt — Selesaikan 2–3 section kursus + 20 soal Kuis Campur Semua',
        '25 mnt — Tonton 1–2 video Mandarin (Lazy Chinese / Comprehensible Chinese): 1x Pinyin, 1x Hanzi saja',
        '15 mnt — Baca dialog HSK 3.0 & rekam suara 1–2 menit bercerita dalam Mandarin'
      ]
    }
  ];

  const roadmapByLevel = {
    beginner: [
      { title: 'Fondasi Pinyin, 4 Nada & Survival', targetWords: 120, focus: ['Kuasai Pinyin + kontur 4 nada (pakai Tone Beads & audio HD 0.7x).', 'Pasang keyboard Pinyin di HP, fokus baca & dengar (skip tulis tangan).', 'Mulai 100+ kata sapaan, angka, makanan, dan kata ganti inti.'] },
      { title: 'Kalimat Harian & Kuis Nada', targetWords: 250, focus: ['Kuasai pola dasar 是 / 有 / 不 / 很 / 在 / 想 / 会.', 'Latih Kuis "Hanzi -> Pinyin & Nada" tiap hari untuk menaklukkan jebakan nada.', 'Mulai baca cerita pendek level pemula sambil dengar audionya.'] },
      { title: 'Keluarga Hanzi & Input Online', targetWords: 380, focus: ['Pakai tab Kamus -> Keluarga Hanzi (车, 电, 上, 下, 回, 好) untuk hafalan cepat.', 'Mulai tonton video Comprehensible Input Mandarin di YouTube.', 'Latihan shadowing 5–10 kalimat sehari-hari dengan suara lantang.'] },
      { title: 'Konsolidasi 500 Kata & Uji Mandiri', targetWords: 500, focus: ['Habiskan antrean "Perlu Diulang" lewat Kuis Campur Semua.', 'Coba matikan Pinyin saat membaca kalimat contoh & cerita pendek.', 'Evaluasi akhir Listening + Reading HSK 3.0 dan susun target berikutnya!'] }
    ],
    basic: [
      { title: 'Triage Kata Dasar & Kalibrasi Nada', targetWords: 180, focus: ['Lakukan Rapid Triage 500 kata: klik Hafal pada kosakata dasar yang sudah dikenal.', 'Kalibrasi ulang nada 3 & pasangan nada lewat Kuis Jebakan Nada.', 'Biasakan mengetik Mandarin dengan keyboard Pinyin tanpa melihat catatan.'] },
      { title: 'Ekspansi via Keluarga Hanzi', targetWords: 300, focus: ['Tuntaskan 15 keluarga akar Hanzi teratas untuk lonjakan vocab cepat.', 'Mulai matikan Pinyin di putaran ke-2 saat membaca cerita/dialog.', 'Lakukan Kuis "Lengkapi Kalimat" agar kata menempel dalam konteks nyata.'] },
      { title: 'Fokus Input Listen + Read Online', targetWords: 410, focus: ['Naikkan porsi input: MandarinBean HSK 1, podcast pemula, dan vlog lambat.', 'Fokuskan Widget Android hanya pada kata berstatus "Ulangi".', 'Latih micro-speaking 1–2 menit setiap hari tentang keseharianmu.'] },
      { title: 'Tuntas 500 Kata & Konten Asli', targetWords: 500, focus: ['Bersihkan semua kata Ragu/Ulangi hingga >=90% dikenali saat baca & dengar.', 'Mulai nikmati klip pendek asli (YouTube / Xiaohongshu) pakai subtitle Hanzi.', 'Simulasi akhir Listening + Reading HSK 3.0 Level 1!'] }
    ],
    continuing: [
      { title: 'Rapid Triage & Tutup Fondasi Lama', targetWords: 220, focus: ['Lakukan Rapid Triage di tab Kartu: langsung tandai ~150–200 kata lama sebagai Hafal.', 'Tutup unit fondasi yang tersisa (mis. HelloChinese Elem 1 -> 20/20).', 'Kalibrasi nada lewat audio HD + Kuis Jebakan Nada.'] },
      { title: 'Ledakan Vocab via Keluarga Hanzi', targetWords: 330, focus: ['Gunakan tab Keluarga Hanzi (上, 学, 下, 天, 车, 电, 回, 好) untuk kuasai kata majemuk HSK 3.0.', 'Aktifkan mode Sembunyikan Pinyin saat review & baca Graded Stories.', 'Gas lanjut unit menengah awal (mis. HelloChinese Elem 2).'] },
      { title: 'Immersion Konten Online (Listen + Read)', targetWords: 430, focus: ['Porsi input naik 40%: MandarinBean HSK 1, Immersion, dan YouTube CI.', 'Pakai Kuis Listening & Lengkapi Kalimat untuk uji pemahaman tanpa Pinyin.', 'Latihan ngomong spontan 1–2 menit setiap hari tentang aktivitasmu.'] },
      { title: 'Kunci 500 Kata & Uji Konten Asli', targetWords: 500, focus: ['Tutup sisa antrean Ulangi hingga >=90% dari 500 kata dikuasai baca & dengar.', 'Konsumsi klip pendek asli (YouTube / Xiaohongshu / Douyin) dengan subtitle Hanzi.', 'Evaluasi akhir HSK 3.0 Level 1 & siap naik ke HSK 2!'] }
    ],
    review: [
      { title: 'Audit Cepat 500 Kata Tanpa Pinyin', targetWords: 350, focus: ['Aktifkan "Sembunyikan Pinyin" sejak hari pertama untuk uji baca murni.', 'Saring seluruh 500 kata: tandai hanya yang masih ragu/lupa ke antrean Ulangi.', 'Uji akurasi nada lewat Kuis "Hanzi -> Pinyin & Nada" (20 soal/sesi).'] },
      { title: 'Poles Listening & Kecepatan Baca', targetWords: 420, focus: ['Fokus Kuis "Dengar -> Pilih Hanzi" dan "Lengkapi Kalimat" tiap hari.', 'Tonton konten YouTube/podcast Mandarin kecepatan normal tanpa Pinyin.', 'Perbaiki kata-kata mirip di Keluarga Hanzi yang sering tertukar.'] },
      { title: 'Output Aktif & Percakapan Harian', targetWords: 470, focus: ['Latihan shadowing kalimat penuh kecepatan natural 1.0x.', 'Tulis komentar/chat singkat pakai keyboard Pinyin & bicara 2–3 menit/hari.', 'Pasang Widget Android dalam mode "Pinyin Sembunyi" sebagai pengingat harian.'] },
      { title: 'Simulasi Penuh & Transisi HSK 2', targetWords: 500, focus: ['Pastikan akurasi Kuis Campur Semua di atas 90%.', 'Tes simulasi lengkap HSK 3.0 Level 1 Listening + Reading.', 'Siap lanjut ke kosakata HSK 2!'] }
    ]
  };

  const phases = (roadmapByLevel[levelId] || roadmapByLevel.continuing).map((p, idx) => ({
    week: `Fase ${idx + 1}`,
    dates: phasesDates[idx],
    title: p.title,
    targetWords: p.targetWords,
    focus: p.focus
  }));

  return {
    startDate: toIsoDate(start),
    endDate: toIsoDate(end),
    totalDays,
    dailyPace,
    level: lvl,
    dateRange: `${fmtShortDate(start)} – ${fmtShortDate(end)} (${totalDays} Hari)`,
    dailyModes,
    weeks: phases
  };
}

// Keep backward-compatible default export
export const STUDY_PLAN = buildAdaptivePlan();

