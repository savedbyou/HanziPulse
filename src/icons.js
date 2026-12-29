// Minimal uniform-stroke SVG icon set (zero emojis) + Reversible Mascot "Bian" (大熊猫 <-> 小熊猫!)

const svg = (inner, size = 18, cls = '') =>
  `<svg class="ic ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;

export const ICONS = {
  cards: (s = 19) => svg('<rect x="3" y="5" width="14" height="14" rx="3.2"/><path d="M9 5V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-1"/>', s),
  quiz: (s = 19) => svg('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 0 1 4.8.8c0 1.7-2.3 2-2.3 3.7"/><circle cx="12" cy="17.2" r=".75" fill="currentColor" stroke="none"/>', s),
  book: (s = 19) => svg('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>', s),
  widget: (s = 19) => svg('<rect x="3" y="3" width="8" height="8" rx="2.4"/><rect x="13" y="3" width="8" height="5" rx="2.2"/><rect x="13" y="10" width="8" height="11" rx="2.4"/><rect x="3" y="13" width="8" height="8" rx="2.4"/>', s),
  calendar: (s = 19) => svg('<rect x="3" y="4.5" width="18" height="16.5" rx="3.2"/><path d="M16 2.5v4M8 2.5v4M3 9.5h18"/>', s),

  volume: (s = 16) => svg('<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.8a9 9 0 0 1 0 12.4"/>', s),
  slow: (s = 15) => svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', s),
  eye: (s = 15) => svg('<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.8"/>', s),
  eyeOff: (s = 15) => svg('<path d="M3 3l18 18"/><path d="M10.6 10.6a2.5 2.5 0 0 0 2.8 2.8"/><path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c6.5 0 10 7 10 7a16.5 16.5 0 0 1-3.3 4.1"/><path d="M6.6 6.6C4 8.3 2 12 2 12s3.5 7 10 7c1.4 0 2.7-.3 3.9-.8"/>', s),
  shuffle: (s = 15) => svg('<path d="M16 3h5v5"/><path d="M4 20L21 3"/><path d="M21 16v5h-5"/><path d="M15 15l6 6"/><path d="M4 4l5 5"/>', s),
  sliders: (s = 15) => svg('<line x1="4" y1="6" x2="20" y2="6"/><circle cx="9" cy="6" r="2.1" fill="var(--sheet)"/><line x1="4" y1="12" x2="20" y2="12"/><circle cx="15" cy="12" r="2.1" fill="var(--sheet)"/><line x1="4" y1="18" x2="20" y2="18"/><circle cx="11" cy="18" r="2.1" fill="var(--sheet)"/>', s),
  sun: (s = 16) => svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2.2M12 19.8V22M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2 12h2.2M19.8 12H22M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/>', s),
  moon: (s = 16) => svg('<path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a6.8 6.8 0 0 0 11 11z"/>', s),
  palette: (s = 15) => svg('<circle cx="12" cy="12" r="9"/><circle cx="9" cy="9.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="14.5" cy="8.8" r="1.2" fill="currentColor" stroke="none"/><circle cx="16.2" cy="13.2" r="1.2" fill="currentColor" stroke="none"/><circle cx="10.2" cy="15.2" r="1.2" fill="currentColor" stroke="none"/>', s),
  chevLeft: (s = 16) => svg('<path d="M15 18l-6-6 6-6"/>', s),
  chevRight: (s = 16) => svg('<path d="M9 18l6-6-6-6"/>', s),
  check: (s = 15) => svg('<path d="M5 12.5l4.2 4.2L19 7"/>', s),
  rotate: (s = 15) => svg('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>', s),
  wave: (s = 15) => svg('<path d="M3 12h3l2.5-6 4 12 2.5-6H21"/>', s),
  search: (s = 16) => svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.8-3.8"/>', s),
  download: (s = 15) => svg('<path d="M12 3v12"/><path d="M7 11l5 5 5-5"/><path d="M4 20h16"/>', s),
  lock: (s = 14) => svg('<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', s),
  stamp: (s = 16) => svg('<path d="M5 20h14"/><path d="M6 17h12v-1a3 3 0 0 0-3-3h-1V9a2.5 2.5 0 1 0-4 0v4H9a3 3 0 0 0-3 3v1z"/>', s),
  x: (s = 15) => svg('<path d="M18 6L6 18M6 6l12 12"/>', s),
  spark: (s = 15) => svg('<path d="M12 3l2.2 6.2L20 11l-5.8 2.2L12 19.5l-2.2-6.3L4 11l5.8-1.8z"/>', s),
  skip: (s = 15) => svg('<polygon points="5 4 14 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/>', s),
  tree: (s = 15) => svg('<circle cx="12" cy="5" r="2.5"/><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M12 7.5V12m0 0L7.5 16m4.5-4l4.5 4"/>', s),
  grid: (s = 15) => svg('<rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/>', s),
  list: (s = 15) => svg('<line x1="8" y1="6" x2="20" y2="6"/><line x1="8" y1="12" x2="20" y2="12"/><line x1="8" y1="18" x2="20" y2="18"/><circle cx="4.5" cy="6" r="1" fill="currentColor" stroke="none"/><circle cx="4.5" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="4.5" cy="18" r="1" fill="currentColor" stroke="none"/>', s),
  info: (s = 13) => svg('<circle cx="12" cy="12" r="9"/><line x1="12" y1="11" x2="12" y2="16"/><circle cx="12" cy="8" r=".7" fill="currentColor" stroke="none"/>', s),
  bell: (s = 14) => svg('<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>', s),
  bellOff: (s = 14) => svg('<path d="M3 3l18 18"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/><path d="M18.63 13A17.9 17.9 0 0 1 18 8A6 6 0 0 0 9.3 2.7"/><path d="M6.26 6.26A5.86 5.86 0 0 0 6 8c0 7-3 9-3 9h14"/>', s),
  settings: (s = 15) => svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>', s),
  arrowCurve: () => `<svg class="hand-arrow" width="32" height="20" viewBox="0 0 38 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3 4c8 1 17 5 23 15"/><path d="M21 18l5.5 1.5L28 14"/></svg>`
};

// Tiny tone contour glyph (Jisho Lens pitch-bead inspired)
export function renderToneGlyph(tone) {
  const paths = {
    1: '<path d="M3 5h14"/>',
    2: '<path d="M3 13L17 4"/>',
    3: '<path d="M3 9l6 6 8-9"/>',
    4: '<path d="M3 4l14 10"/>',
    5: '<circle cx="10" cy="9" r="2.2" fill="currentColor" stroke="none"/>'
  };
  return `<svg class="tone-glyph tone-${tone}" width="18" height="16" viewBox="0 0 20 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[tone] || paths[5]}</svg>`;
}

// Theme-specific cute ornaments worn by Bian!
function renderBianAccessory(palette, mood) {
  // Always show studio headphones if actively listening to audio
  if (mood === 'listen') {
    return `
      <path d="M16 32c0-14 12-23 32-23s32 9 32 23" stroke="var(--accent)" stroke-width="4" stroke-linecap="round" fill="none"/>
      <rect x="11" y="29" width="8" height="15" rx="4" fill="var(--accent)" stroke="var(--mascot-dark)" stroke-width="1.4"/>
      <rect x="77" y="29" width="8" height="15" rx="4" fill="var(--accent)" stroke="var(--mascot-dark)" stroke-width="1.4"/>
    `;
  }

  switch (palette) {
    case 'matcha':
      // Cozy artist beret + tiny stem (Jisho Lens inspired!)
      return `
        <path d="M31 20c3-9 29-12 37-3 3 3.5-2 8-19 8.5-15 .4-20-1.5-18-5.5z" fill="#4E9F65" stroke="var(--mascot-dark)" stroke-width="2"/>
        <path d="M49 12c1-4 4-6 6-5" stroke="var(--mascot-dark)" stroke-width="2.2" stroke-linecap="round"/>
      `;
    case 'soda':
      // Cool retro tinted soda sunglasses!
      return `
        <g>
          <circle cx="37" cy="40" r="8.2" fill="#38BDF8" fill-opacity="0.72" stroke="var(--mascot-dark)" stroke-width="2"/>
          <circle cx="59" cy="40" r="8.2" fill="#38BDF8" fill-opacity="0.72" stroke="var(--mascot-dark)" stroke-width="2"/>
          <path d="M45.2 40h5.6" stroke="var(--mascot-dark)" stroke-width="2"/>
          <path d="M33.5 36.5l3-2.5M55.5 36.5l3-2.5" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity="0.85"/>
        </g>
      `;
    case 'peach':
      // Sweet peach ribbon bow tucked by the right ear!
      return `
        <g transform="translate(65 20) rotate(16)">
          <path d="M0 0c-6-5-11-2-10 3s6 6 10 1z" fill="#F472B6" stroke="var(--mascot-dark)" stroke-width="1.8"/>
          <path d="M0 0c6-5 11-2 10 3s-6 6-10 1z" fill="#FB7185" stroke="var(--mascot-dark)" stroke-width="1.8"/>
          <circle cx="0" cy="2" r="2.8" fill="#FDE047" stroke="var(--mascot-dark)" stroke-width="1.6"/>
        </g>
      `;
    case 'blueberry':
      // Cozy periwinkle headphones!
      return `
        <path d="M16 33c0-14 12-23 32-23s32 9 32 23" stroke="#7C6BF0" stroke-width="3.8" stroke-linecap="round" fill="none"/>
        <rect x="11" y="30" width="8" height="14" rx="4" fill="#7C6BF0" stroke="var(--mascot-dark)" stroke-width="1.5"/>
        <rect x="77" y="30" width="8" height="14" rx="4" fill="#7C6BF0" stroke="var(--mascot-dark)" stroke-width="1.5"/>
      `;
    case 'oolong':
    default:
      // Tiny green tea sprout on top + round golden scholar glasses!
      return `
        <g>
          <path d="M48 21v-7" stroke="#4D8B55" stroke-width="2.2" stroke-linecap="round"/>
          <path d="M48 15c-6-5-11-2-9 2s7 2 9-2z" fill="#74B97B" stroke="var(--mascot-dark)" stroke-width="1.4"/>
          <path d="M48 14c5-6 11-3 9 1s-7 2-9-1z" fill="#5CA364" stroke="var(--mascot-dark)" stroke-width="1.4"/>
          <circle cx="37" cy="40" r="7.8" fill="none" stroke="#D9822B" stroke-width="1.9"/>
          <circle cx="59" cy="40" r="7.8" fill="none" stroke="#D9822B" stroke-width="1.9"/>
          <path d="M44.8 40h6.4" stroke="#D9822B" stroke-width="1.9"/>
        </g>
      `;
  }
}

// Peeking reversible mascot "Bian" (变 — Da Xiongmao Giant Panda <-> Xiao Xiongmao Red Panda!)
// form: 'giant' | 'red'
// mood: 'idle' | 'happy' | 'listen' | 'curious' | 'stamped' | 'flip'
export function renderBian({ mood = 'idle', palette = 'oolong', form = 'giant', width = 96 } = {}) {
  const isRed = form === 'red';
  const height = Math.round((width * 62) / 96);
  const accessory = renderBianAccessory(palette, mood);
  const hideEyesUnderShades = palette === 'soda' && mood !== 'listen';

  if (isRed) {
    // 小熊猫 (Xiao Xiongmao — Red Panda!)
    const eyes = hideEyesUnderShades
      ? ''
      : mood === 'happy' || mood === 'stamped' || mood === 'flip'
      ? `
        <path d="M33.5 40c2-2.6 5-2.6 7 0" stroke="#2A1D18" stroke-width="2.3" stroke-linecap="round" fill="none"/>
        <path d="M55.5 40c2-2.6 5-2.6 7 0" stroke="#2A1D18" stroke-width="2.3" stroke-linecap="round" fill="none"/>
      `
      : `
        <circle cx="37" cy="39.5" r="2.7" fill="#2A1D18"/>
        <circle cx="59" cy="39.5" r="2.7" fill="#2A1D18"/>
        <circle cx="37.9" cy="38.5" r=".95" fill="#FFF"/>
        <circle cx="59.9" cy="38.5" r=".95" fill="#FFF"/>
      `;

    const mouth =
      mood === 'happy' || mood === 'stamped' || mood === 'flip'
        ? '<path d="M44 48c2.2 2.6 5.8 2.6 8 0" stroke="#2A1D18" stroke-width="2" stroke-linecap="round" fill="none"/>'
        : mood === 'curious'
        ? '<circle cx="48" cy="48.5" r="2.2" fill="#2A1D18"/>'
        : '<path d="M45 48c1.6 1.6 4.4 1.6 6 0" stroke="#2A1D18" stroke-width="1.9" stroke-linecap="round" fill="none"/>';

    return `
      <svg class="mascot-svg form-red mood-${mood}" width="${width}" height="${height}" viewBox="0 0 96 62" fill="none" aria-hidden="true">
        <!-- Pointy Red Panda Ears with cream inner trim -->
        <path d="M22 33L19 14l16 9z" fill="#D96838" stroke="var(--mascot-dark)" stroke-width="2.1" stroke-linejoin="round"/>
        <path d="M23.5 28L22 18l9.5 5.5z" fill="#FFF4E6"/>
        <path d="M74 33l3-19-16 9z" fill="#D96838" stroke="var(--mascot-dark)" stroke-width="2.1" stroke-linejoin="round"/>
        <path d="M72.5 28L74 18l-9.5 5.5z" fill="#FFF4E6"/>

        <!-- Cinnamon-rust Red Panda Head -->
        <path d="M18 62c0-19 12.5-36 30-36s30 17 30 36H18z" fill="#DE6B3B" stroke="var(--mascot-dark)" stroke-width="2.2"/>

        <!-- Cream eyebrow dots & fluffy white red-panda cheeks + muzzle -->
        <ellipse cx="37" cy="33.5" rx="3.8" ry="2.2" fill="#FFF4E6"/>
        <ellipse cx="59" cy="33.5" rx="3.8" ry="2.2" fill="#FFF4E6"/>
        <path d="M21 53c1-7 7-10 14-8 4 1 6 5 13 5s9-4 13-5c7-2 13 1 14 8v9H21v-9z" fill="#FFF5E9"/>
        <!-- Signature dark cinnamon tear stripes -->
        <path d="M35 45c-1.5 3.5-2 6-1.5 9" stroke="#8C381B" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M61 45c1.5 3.5 2 6 1.5 9" stroke="#8C381B" stroke-width="2.6" stroke-linecap="round"/>

        ${eyes}
        <ellipse cx="48" cy="44.5" rx="3" ry="2" fill="#2A1D18"/>
        ${mouth}

        <!-- Accessory / Costume -->
        ${accessory}

        <!-- Little dark paws resting on sheet rim -->
        <ellipse cx="26" cy="59" rx="6.5" ry="4" fill="#3B231A" stroke="var(--mascot-rim)" stroke-width="1.4"/>
        <ellipse cx="70" cy="59" rx="6.5" ry="4" fill="#3B231A" stroke="var(--mascot-rim)" stroke-width="1.4"/>
      </svg>
    `;
  }

  // 大熊猫 (Da Xiongmao — Giant Panda!)
  const eyes = hideEyesUnderShades
    ? ''
    : mood === 'happy' || mood === 'stamped' || mood === 'flip'
    ? `
      <path d="M33.5 40c2-2.6 5-2.6 7 0" stroke="#FAF8F5" stroke-width="2.3" stroke-linecap="round" fill="none"/>
      <path d="M55.5 40c2-2.6 5-2.6 7 0" stroke="#FAF8F5" stroke-width="2.3" stroke-linecap="round" fill="none"/>
    `
    : `
      <circle cx="37" cy="39.5" r="2.5" fill="#FAF8F5"/>
      <circle cx="59" cy="39.5" r="2.5" fill="#FAF8F5"/>
      <circle cx="38" cy="38.5" r=".9" fill="var(--accent-soft)"/>
      <circle cx="60" cy="38.5" r=".9" fill="var(--accent-soft)"/>
    `;

  const mouth =
    mood === 'happy' || mood === 'stamped' || mood === 'flip'
      ? '<path d="M44 48c2.2 2.6 5.8 2.6 8 0" stroke="var(--mascot-dark)" stroke-width="2" stroke-linecap="round" fill="none"/>'
      : mood === 'curious'
      ? '<circle cx="48" cy="48.5" r="2.2" fill="var(--mascot-dark)"/>'
      : '<path d="M45 48c1.6 1.6 4.4 1.6 6 0" stroke="var(--mascot-dark)" stroke-width="1.9" stroke-linecap="round" fill="none"/>';

  return `
    <svg class="mascot-svg form-giant mood-${mood}" width="${width}" height="${height}" viewBox="0 0 96 62" fill="none" aria-hidden="true">
      <!-- Round Giant Panda Ears -->
      <circle cx="25" cy="24" r="9.2" fill="var(--mascot-dark)" stroke="var(--mascot-rim)" stroke-width="1.6"/>
      <circle cx="71" cy="24" r="9.2" fill="var(--mascot-dark)" stroke="var(--mascot-rim)" stroke-width="1.6"/>
      <!-- Warm cream Giant Panda Head -->
      <path d="M18 62c0-19 12.5-36 30-36s30 17 30 36H18z" fill="var(--mascot-face)" stroke="var(--mascot-dark)" stroke-width="2.2"/>
      <!-- Iconic tilted panda eye patches -->
      <ellipse cx="37" cy="40" rx="7.2" ry="6" transform="rotate(-12 37 40)" fill="var(--mascot-dark)"/>
      <ellipse cx="59" cy="40" rx="7.2" ry="6" transform="rotate(12 59 40)" fill="var(--mascot-dark)"/>
      ${eyes}
      <!-- Soft rosy blush cheeks -->
      <ellipse cx="28" cy="47.5" rx="4.2" ry="2.4" fill="var(--accent)" opacity="0.4"/>
      <ellipse cx="68" cy="47.5" rx="4.2" ry="2.4" fill="var(--accent)" opacity="0.4"/>
      <!-- Nose & mouth -->
      <ellipse cx="48" cy="44.5" rx="2.9" ry="1.9" fill="var(--mascot-dark)"/>
      ${mouth}
      <!-- Theme Costume / Accessory -->
      ${accessory}
      <!-- Little paws resting on sheet rim -->
      <ellipse cx="26" cy="59" rx="6.5" ry="4" fill="var(--mascot-dark)" stroke="var(--mascot-rim)" stroke-width="1.4"/>
      <ellipse cx="70" cy="59" rx="6.5" ry="4" fill="var(--mascot-dark)" stroke="var(--mascot-rim)" stroke-width="1.4"/>
    </svg>
  `;
}

// Keep backward-compatible alias
export function renderMascot(mood = 'idle') {
  return renderBian({ mood });
}
