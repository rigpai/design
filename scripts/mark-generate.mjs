// Official marks and wordmarks live here. --studies writes only the design explorations.
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { openSync } from 'fontkit';

const BOX = 24;
const INK = '#181614';
const assets = {};

const svg = (w, h, body, extra = '', height = h) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${height === h ? w : w * height / h}" height="${height}" viewBox="0 0 ${w} ${h}"` +
  `${extra}>\n${body}\n</svg>\n`;

// ── RigpAI ─────────────────────────────────────────────────────────────────
// Current. The space between the two curves must stay open at 16px.
const CURRENT = 'M1 16C1 9 5 2 12 2H20C12 4 13 16 1 16ZM23 8C23 15 19 22 12 22H4C12 20 11 8 23 8Z';

// Signature uses Source Serif 4 semibold outlines at 100 units per em.
// Custom R, diamond dot and joined AI. Baseline at zero, bounds x 1..315, y -75..23.3.
const SIGNATURE = [
  'M1 0V-3L10 -5L16 -63L7 -64V-67H40C59 -67 66 -60 65 -51C64 -39 54 -34 39 -32C54 -29 51 -10 64 3Q72 11 91 8L91 11C69 20 51 12 45 0C38 -15 42 -30 29 -30H27L24 -5L34 -3V0ZM27.4 -34H33C45 -34 50 -41 51 -52C52 -62 46 -64 39 -64H30.5Z',
  'M72.6 0V-5.3L83.2 -6.3H88.5L99.1 -5.3V0ZM79.5 0Q79.6 -3 79.6 -6.7Q79.6 -10.4 79.65 -14.3Q79.7 -18.2 79.7 -21.5V-26.7Q79.7 -30.4 79.65 -33.35Q79.6 -36.3 79.5 -39.5L72 -39.9V-44.7L89.1 -50.2L92.4 -49.7L92.2 -36.6V-21.5Q92.2 -18.2 92.25 -14.3Q92.3 -10.4 92.3 -6.7Q92.3 -3 92.4 0ZM76 -65L86 -75L96 -65L86 -55Z',
  'M125.1 23.3Q117.8 23.3 112.95 21.75Q108.1 20.2 105.6 17.5Q103.1 14.8 103.1 11.2Q103.1 8.4 104.7 6.2Q106.3 4 109.55 2.45Q112.8 0.9 117.8 -0.2L118.6 0.5Q117.1 1.6 116 3Q114.9 4.4 114.35 5.9Q113.8 7.4 113.8 9.3Q113.8 11.8 115.15 13.65Q116.5 15.5 119.45 16.55Q122.4 17.6 127 17.6Q132.3 17.6 135.9 16.35Q139.5 15.1 141.35 13Q143.2 10.9 143.2 8.4Q143.2 5.4 141.15 3.55Q139.1 1.7 134.4 1.7H121.5Q119.6 1.7 117.95 1.65Q116.3 1.6 114.8 1.4V-0.7Q110.8 -1.4 108.35 -3.3Q105.9 -5.2 105.9 -8.8Q105.9 -12.1 108.3 -14.5Q110.7 -16.9 115.2 -18.8V-21.4L120.1 -20.5Q118.1 -18.7 117.05 -17.2Q116 -15.7 116 -13.8Q116 -11.4 117.7 -10.15Q119.4 -8.9 123.1 -8.9H135.7Q142 -8.9 146 -7.2Q150 -5.5 151.9 -2.45Q153.8 0.6 153.8 4.6Q153.8 8.5 151.7 11.9Q149.6 15.3 145.75 17.85Q141.9 20.4 136.65 21.85Q131.4 23.3 125.1 23.3ZM126 -17.6Q119.7 -17.6 115.05 -19.6Q110.4 -21.6 107.9 -25.3Q105.4 -29 105.4 -34.1Q105.4 -39.1 107.9 -42.9Q110.4 -46.7 115 -48.8Q119.6 -50.9 125.9 -50.9Q130.2 -50.9 133.5 -49.9Q136.8 -48.9 139.1 -47.2Q141.4 -45.5 142.6 -43.2L143.7 -43.1Q145 -41.4 145.7 -39.25Q146.4 -37.1 146.4 -34.3Q146.4 -29.3 143.95 -25.55Q141.5 -21.8 136.9 -19.7Q132.3 -17.6 126 -17.6ZM126 -22.6Q128.8 -22.6 130.75 -24.05Q132.7 -25.5 133.7 -28.1Q134.7 -30.7 134.7 -34.4Q134.7 -38 133.7 -40.55Q132.7 -43.1 130.75 -44.5Q128.8 -45.9 126.1 -45.9Q123.3 -45.9 121.35 -44.5Q119.4 -43.1 118.35 -40.45Q117.3 -37.8 117.3 -34.2Q117.3 -30.6 118.3 -28Q119.3 -25.4 121.2 -24Q123.1 -22.6 126 -22.6ZM139.9 -41.2V-44.3H142.5L151.7 -51.4L155.3 -50.9V-41.2Z',
  'M159.2 22.8V17.5L170.1 16.5H175.8L187.5 17.5V22.8ZM166.3 22.8Q166.4 19.2 166.4 15.7Q166.4 12.2 166.45 8.85Q166.5 5.5 166.5 2.1V-26.9Q166.5 -29.4 166.45 -31.5Q166.4 -33.6 166.4 -35.5Q166.4 -37.4 166.3 -39.5L158.8 -39.9V-44.7L174.2 -50.2L177.2 -49.7L178.4 -40.6L179 -40.1V-8.8L178.5 -8.4L178.9 2.8Q178.9 5.9 178.9 9.25Q178.9 12.6 178.95 15.95Q179 19.3 179 22.8ZM193.9 1.3Q190.2 1.3 187.45 0.15Q184.7 -1 182.6 -3.2Q180.5 -5.4 178.7 -8.5H174.7L175.2 -15.5Q178.7 -11.1 181.9 -8.8Q185.1 -6.5 189.2 -6.5Q192.7 -6.5 195.45 -8.4Q198.2 -10.3 199.8 -14.25Q201.4 -18.2 201.4 -24.5Q201.4 -33.8 198.1 -38.25Q194.8 -42.7 189.6 -42.7Q186.9 -42.7 184.5 -41.6Q182.1 -40.5 179.75 -38.5Q177.4 -36.5 175 -33.6L174.6 -40.6H178.7Q180.7 -43.7 182.95 -46Q185.2 -48.3 188.05 -49.6Q190.9 -50.9 194.7 -50.9Q200.4 -50.9 204.9 -47.85Q209.4 -44.8 212.05 -39.05Q214.7 -33.3 214.7 -24.9Q214.7 -16.6 211.9 -10.75Q209.1 -4.9 204.45 -1.8Q199.8 1.3 193.9 1.3Z',
  'M215 0V-3L223 -5L247 -67H255L278 -5H291V-62L282 -64V-67H315V-64L306 -62V-5L315 -3V0H254V-3L263 -5L257 -22H235L229 -5L238 -3V0ZM236.5 -26H255.5L246 -53Z',
].join(' ');
const RIGPAI = {
  light: { mark: '#17594a', word: '#181614' }, // --brand-600 and --neutral-900
  dark: { mark: '#86d3ba', word: '#f5f2eb' },  // --brand-200 and --neutral-50
};

const label = ' aria-label="RigpAI"';
const draw = (d, paint, x, y, scale = 1) =>
  `  <path fill="${paint}" transform="translate(${x} ${y}) scale(${scale})" d="${d}"/>`;
// The visible mark is 20 units tall, centred on (12, 12).
const current = (paint, cx = 12, cy = 12, height = 20) => {
  const scale = height / 20;
  return draw(CURRENT, paint, (cx * 20 - height * 12) / 20, (cy * 20 - height * 12) / 20, scale);
};

// Aligned puts Current beside the capitals at their height.
const aligned = (paint) => [current(paint.mark, 42, 45, 67), draw(SIGNATURE, paint.word, 100, 80)].join('\n');

for (const [mode, paint] of Object.entries(RIGPAI)) {
  const end = mode === 'dark' ? '-dark.svg' : '.svg';
  assets[`rigpai/assets/logo-mark${end}`] = { kind: 'mark', svg: svg(BOX, BOX, current(paint.mark), label) };
  assets[`rigpai/assets/wordmark${end}`] = { kind: 'wordmark',
    svg: svg(314, 98.3, draw(SIGNATURE, paint.word, -1, 75), label, 21.34) };
  assets[`rigpai/assets/logo${end}`] = { kind: 'lockup',
    svg: svg(420, 108, aligned(paint), label, BOX) };
  assets[`rigpai/assets/logo-stacked${end}`] = { kind: 'stacked',
    svg: svg(324, 247, [current(paint.mark, 162, 64, 116), draw(SIGNATURE, paint.mark, 4, 218)].join('\n'), label) };
}
// Browser tabs follow the system colour scheme.
assets['rigpai/assets/favicon.svg'] = { kind: 'mark',
  svg: svg(BOX, BOX, `  <style>\n` +
    `    @media (prefers-color-scheme: dark) { svg { color: ${RIGPAI.dark.mark}; } }\n` +
    `  </style>\n` + current('currentColor'), ` color="${RIGPAI.light.mark}"${label}`) };

// Early studies. Only --studies emits these marks.
// Three pieces of a disc leave a y between them. The same curved cut
// turns out through the right edge of tonpa's square to finish the t.
const pairedMarks = {
  yidam: [
    'M9 1.42A11 11 0 0 1 15 1.42V7C15 11 9 11 9 7Z',
    'M5.5 3.13V7C5.5 11.6 9.4 14.7 14.4 12.9C13.6 16.6 10.7 19 5.5 20.87A11 11 0 0 1 5.5 3.13Z',
    'M18.5 3.13A11 11 0 0 1 9.9 22.8C15.7 20.3 18.5 16 18.5 9Z',
  ].join(''),
  tonpa: [
    'M2 8V7Q2 2 7 2H8V8ZM11.5 2H22V8H11.5Z',
    'M2 11.5H8V14C8 19 11 21 14 22H2Z',
    'M11.5 11.5H22V14Q22 18.5 17 18.5C13.5 18.5 11.5 17 11.5 14Z',
  ].join(''),
};

// Hand-drawn lowercase serif, 50-unit x-height. Each glyph starts at
// its left ink edge. The offsets below include optical spacing.
const letters = {
  y: 'M0 0H26V4L20 5L32 35L43 5L36 4V0H55V4L49 5L29 55Q21 76 10 76Q4 76 4 70A6 6 0 0 1 16 70Q21 66 26 51L6 5L0 4Z',
  i: 'M0 50V46L7 45V8L0 7V4L19 -1V45L26 46V50ZM6 -16A7 7 0 1 0 20 -16A7 7 0 1 0 6 -16Z',
  d: 'M35 4V-16L27 -17V-20L47 -25V44L54 45V49L36 51L35 45Q29 51 21 51C8 51 0 41 0 26C0 9 11 -1 24 -1Q31 -1 35 4ZM35 10Q31 6 26 6C17 6 13 13 13 25C13 38 18 44 26 44Q31 44 35 40Z',
  a: 'M29 44Q23 51 14 51Q0 51 0 38Q0 24 29 20V14Q29 4 20 4Q16 4 14 6Q16 16 8 16Q2 16 2 11C2 4 13 -1 23 -1Q41 -1 41 15V40Q41 47 48 43L49 46Q45 51 39 51Q31 51 29 44ZM29 25Q12 28 12 36Q12 44 19 44Q24 44 29 39Z',
  t: 'M0 6V2Q10 0 15 -14H19V0H33V6H19V36Q19 49 33 41L35 45Q29 51 20 51Q7 51 7 37V6Z',
  o: 'M0 25C0 -10 51 -10 51 25C51 60 0 60 0 25ZM13 24C13 53 38 54 38 26C38 -3 13 -4 13 24Z',
  m: 'M0 50V46L7 45V8L0 7V4L18 -1L19 7Q27 -1 37 -1Q48 -1 51 8Q60 -1 70 -1Q85 -1 85 17V45L92 46V50H67V46L73 45V19Q73 0 52 12V45L59 46V50H34V46L40 45V19Q40 0 19 12V45L25 46V50Z',
  n: 'M0 50V46L7 45V8L0 7V4L18 -1L19 7Q27 -1 37 -1Q52 -1 52 17V45L59 46V50H34V46L40 45V19Q40 0 19 12V45L25 46V50Z',
  p: 'M0 75V71L7 70V8L0 7V4L18 -1L19 6Q26 -1 35 -1C47 -1 54 9 54 24C54 41 44 51 30 51Q24 51 19 47V70L28 71V75ZM19 41Q23 46 28 46C37 46 41 38 41 26C41 13 37 6 29 6Q24 6 19 11Z',
};
const setting = {
  yidam: { offsets: [0, 59, 91, 152, 206], width: 298, top: -25, bottom: 76 },
  tonpa: { offsets: [0, 39, 96, 161, 221], width: 270, top: -14, bottom: 75 },
};

// Optional sketches, separate from the release assets. The two columns
// always use the same lettering, to compare the symbols in isolation.
const studies = [
  {
    name: 'Folio',
    idea: 'An open book and tabbed cards.',
    yidam: [
      'M11 21C8 18 5 17 1 17V6C5 6 9 8 11 11Z',
      'M13 21V9C15 5 19 3 23 3V15C19 15 15 17 13 21Z',
      'M5 4V1C8 1 11 3 12.7 5.5L11 8C9.6 6.2 7.4 4.8 5 4Z',
    ],
    tonpa: [
      'M2 7V4Q2 2 4 2H10L13 4H20Q22 4 22 6V9L19 7H11L8 5H4Q2 5 2 7Z',
      'M2 13V9Q2 7 4 7H7L10 9H18L22 11.5V15L17.5 13H9L6 11H4Q2 11 2 13Z',
      'M2 15Q2 13 4 13H5L8 15H17L22 17.5V20Q22 22 20 22H4Q2 22 2 20Z',
    ],
  },
  {
    name: 'Bearings',
    idea: 'An orbit and a fixed address.',
    yidam: [
      'M22.95 11C23.5 17.5 18.6 23 12 23A11 11 0 0 1 12 1V5.5A6.5 6.5 0 1 0 18.4 11Z',
      'M14.5 5A3.75 3.75 0 1 0 22 5A3.75 3.75 0 1 0 14.5 5Z',
    ],
    tonpa: [
      'M2 2H12V6.5H6.5V17.5H17.5V12H22V22H2Z',
      'M14.5 2H22V9.5H14.5Z',
    ],
  },
  {
    name: 'Cuttings',
    idea: 'A branching shoot and a trail sign.',
    yidam: [
      'M10 13C4 13 1 9 1 3C7 3 10 6 10 13Z',
      'M3 23C11 18 12 14 12 10C12 4 16 1 23 1C23 8 19 12 15 13C14 19 10 23 3 23Z',
    ],
    tonpa: [
      'M1 2H11V9H9Q2 9 1 2Z',
      'M13 2H23Q22 9 15 9H13Z',
      'M9 11H15V15Q15 19 22 17C20 21 17 23 14 23Q9 23 9 17Z',
    ],
  },
  {
    name: 'Bindery',
    idea: 'A link and a pair of bookends.',
    yidam: [
      'M5 15A7.4 7.4 0 1 1 15 5L11.2 6.75A3.25 3.25 0 1 0 6.75 11.2Z',
      'M19 9A7.4 7.4 0 1 1 9 19L12.8 17.25A3.25 3.25 0 1 0 17.25 12.8Z',
      'M7.9 11.1A2.26 2.26 0 0 1 11.1 7.9L16.1 12.9A2.26 2.26 0 0 1 12.9 16.1Z',
    ],
    tonpa: [
      'M2 2H14V6H6V14H2ZM22 22H10V18H18V10H22Z',
      'M7.5 13.5L13.5 7.5L16.5 10.5L10.5 16.5Z',
    ],
  },
  {
    name: 'Printer’s initials',
    idea: 'Two letters from one broad nib.',
    yidam: [
      'M1 6Q3 1 7 1Q11 1 11.6 6L12.7 13Q17 8 17 6Q14 1 19 1C26 1 18 11 12 18Q7 23 4 23Q1 23 1 20A2.6 2.6 0 0 1 6.2 20Q8 19 9 17L6 6Q5.4 3.5 1 6Z',
    ],
    tonpa: [
      'M2 9L3 6C8 6 12 4 15 1H18L16 6H23L22 9H15L12 17C11 20 14 20 20 15C18 20 14 23 10 23C6 23 4 21 6 16L8.5 9Z',
    ],
  },
  {
    name: 'Strata',
    idea: 'A history and an ordered index.',
    yidam: [
      'M1.2 10A11 11 0 0 1 20.8 5.4C14 4.5 10 12 1.2 10Z',
      'M1 12.5C11 14.6 15 6.5 22 8A11 11 0 0 1 23 12C15 10 10 19 2.3 17.2A11 11 0 0 1 1 12.5Z',
      'M4.5 20C12 20 16 13 22.7 14.7A11 11 0 0 1 4.5 20Z',
    ],
    tonpa: [
      'M2 5H7V1.5H22V6H9.5V9.5H2Z',
      'M2 11.5H11.5V8H22V12.5H14V16H2Z',
      'M2 18H16V14.5H22V19H18.5V22.5H2Z',
    ],
  },
];

// The originals stay on each sheet as a reference for the three new cuts.
function original(name, id) {
  return { ...studies.find((study) => study.name === name), id, name: 'Original' };
}

const variations = {
  Cuttings: [
    original('Cuttings', 'C0'),
    {
      id: 'C1', name: 'Graft', idea: 'Each initial grows from one stem.',
      yidam: [
        'M1 4C6 3 10 5 12 10C12 4 16 1 23 1C23 8 20 12 15 13C14 20 9 23 1 23C6 21 9 17 9 14C4 14 1 10 1 4Z',
      ],
      tonpa: [
        'M1 6H9C10 3 12 1 16 1V6H23C23 10 20 12 16 12H15V15C15 19 18 19 22 16C21 21 18 23 14 23C10 23 9 20 9 16V12C4 12 1 10 1 6Z',
      ],
    },
    {
      id: 'C2', name: 'Seed leaves', idea: 'Three leaves turn to form each initial.',
      yidam: [
        'M1 2H3C8 2 11 5 11 10V12H9C4 12 1 9 1 4Z',
        'M13 12V9C13 4 17 1 21 1H23V4C23 9 19 12 15 12Z',
        'M4 23V21C4 17 7 14 12 14H15V16C15 20 12 23 7 23Z',
      ],
      tonpa: [
        'M1 6H8Q9 1 14 1V13H8C3 13 1 11 1 6Z',
        'M16 13V11C16 7 19 5 23 5V7C23 11 21 13 16 13Z',
        'M8 15H12C17 15 20 18 20 23H16C11 23 8 20 8 15Z',
      ],
    },
    {
      id: 'C3', name: 'Woodcut', idea: 'Shoots cut into a circle and a square.',
      yidam: [
        'M7.5 22.04A11 11 0 1 1 12 23Q14 20 14 14C18 13 19 9 18.5 6C15 6 12 8 12 13C11 9 8 8 4.5 8C4.5 12 6 15 10.5 15Q10.5 19 7.5 22.04Z',
      ],
      tonpa: [
        'M2 2H22V22H16Q13.5 20 13.5 16V13Q19.5 13 19.5 7Q15 7 13.5 9V4.5L10 6.5V10Q8 8 4.5 8Q4.5 13 10 13V17Q10 20 12 22H2Z',
      ],
    },
  ],
  Bearings: [
    original('Bearings', 'B0'),
    {
      id: 'B1', name: 'Tangent', idea: 'A tapered path leads to a point.',
      yidam: [
        'M22.9 12A11 11 0 1 1 12 1C2 4 4 17 12 17Q16.5 17 17.5 12Z',
        'M14 5A4 4 0 1 0 22 5A4 4 0 1 0 14 5Z',
      ],
      tonpa: [
        'M2 2H12L6 6V16H16L22 12V22H2Z',
        'M14 2H22V10H14Z',
      ],
    },
    {
      id: 'B2', name: 'Inset', idea: 'The point moves inside its frame.',
      yidam: [
        'M10 1.18A11 11 0 0 0 10 22.82V18.2A6.5 6.5 0 0 1 10 5.8Z',
        'M14 1.18A11 11 0 0 1 14 22.82V18.2A6.5 6.5 0 0 0 14 5.8Z',
        'M8 12A4 4 0 1 0 16 12A4 4 0 1 0 8 12Z',
      ],
      tonpa: [
        'M2 2H10V6H6V18H10V22H2Z',
        'M22 2H14V6H18V18H14V22H22Z',
        'M8.5 8.5H15.5V15.5H8.5Z',
      ],
    },
    {
      id: 'B3', name: 'Passage', idea: 'A diagonal cut frames the point.',
      yidam: [
        'M1.03 15.47A11.5 11.5 0 0 1 15.47 1.03Z',
        'M8.53 22.97L22.97 8.53A11.5 11.5 0 0 1 8.53 22.97Z',
        'M8.5 12A3.5 3.5 0 1 0 15.5 12A3.5 3.5 0 1 0 8.5 12Z',
      ],
      tonpa: [
        'M1.5 1.5H14.5L1.5 14.5Z',
        'M22.5 22.5H9.5L22.5 9.5Z',
        'M7.5 12L12 7.5L16.5 12L12 16.5Z',
      ],
    },
  ],
};

// A slightly shorter descender, deeper joins and more open counters for
// header sizes. The shoulder of the n repeats in the m.
const cutLetters = {
  y: 'M0 0H26V4L20 5L32 35L43 5L36 4V0H55V4L49.5 5L29 56C24 68 18 74 10 74C5 74 2 71 2 67C2 63 5 60 9 60C14 60 15 64 16 67C20 64 23 58 26 51L5.5 5L0 4Z',
  i: 'M0 50V46L7 44.5V9L0 7V4L18 -1H19V44.5L26 46V50ZM6 -16A7 7 0 1 0 20 -16A7 7 0 1 0 6 -16Z',
  d: 'M35 3V-14L27 -16V-19L46 -24H47V43L54 45V49L36 51L35 45Q29 51 20 51C8 51 0 41 0 26C0 10 10 -1 24 -1Q31 -1 35 3ZM35 9Q31 5 25 5C17 5 13 13 13 25C13 38 17 44 25 44Q30 44 35 39Z',
  a: 'M29 44Q23 51 14 51C5 51 0 46 0 38C0 28 9 24 29 20V14Q29 4 20 4Q17 4 15 5C15 13 13 16 8 16Q2 16 2 11C2 4 13 -1 23 -1Q41 -1 41 15V39Q41 46 48 43L49 46Q45 51 39 51Q31 51 29 44ZM29 25C17 27 12 31 12 37Q12 44 19 44Q24 44 29 39Z',
  t: 'M0 7V2Q10 -1 15 -15H19V0H34V7H19V35C19 44 24 46 33 40L35 44Q29 51 20 51Q7 51 7 37V7Z',
  o: 'M0 25C0 9 11 -1 26 -1C41 -1 51 9 51 25C51 41 40 51 25 51C10 51 0 41 0 25ZM13 24C13 38 18 46 26 46C34 46 38 39 38 26C38 12 33 4 25 4C17 4 13 11 13 24Z',
  n: 'M0 50V46L7 44.5V9L0 7V4L17 -1H18L19 7Q27 -1 37 -1Q52 -1 52 16V44.5L59 46V50H34V46L40 44.5V18C40 11 37 7 31 7Q25 7 19 12V44.5L25 46V50Z',
  m: 'M0 50V46L7 44.5V9L0 7V4L17 -1H18L19 7Q27 -1 37 -1Q48 -1 51 8Q60 -1 70 -1Q85 -1 85 16V44.5L92 46V50H67V46L73 44.5V18C73 11 70 7 64 7Q58 7 52 12V44.5L59 46V50H34V46L40 44.5V18C40 11 37 7 31 7Q25 7 19 12V44.5L25 46V50Z',
  p: 'M0 73V69L7 67.5V9L0 7V4L17 -1H18L19 6Q26 -1 35 -1C47 -1 54 9 54 24C54 41 44 51 30 51Q24 51 19 47V67.5L28 69V73ZM19 41Q23 46 28 46C37 46 41 38 41 26C41 13 37 6 29 6Q24 6 19 11Z',
};

// Cuttings, developed from C0. Keep C0 and its original type in the studies.
// Use a separate 16-unit drawing in tabs to keep daylight between the leaves.
const manuscriptType = {
  glyphs: { ...cutLetters,
    s: 'M2 48V35H7L10 44Q14 46 20 46C27 46 31 43 31 39C31 35 28 33 19 30C7 26 2 22 2 14C2 5 10 -1 22 -1Q31 -1 38 2V14H33L30 6Q26 4 22 4C16 4 13 7 13 11C13 15 16 17 25 20C37 24 42 28 42 36C42 46 33 51 20 51Q9 51 2 48Z' },
  offsets: [0, 39, 87, 144], width: 236, top: -15, bottom: 51,
  wordX: 113, markY: 7,
};

const cuttings = {
  yidam: {
    mark: 'M10 13.5C4.2 13.5 1 9.6 1 3.5C7.1 3.5 10 6.9 10 13.5Z' +
      'M2 23C9.5 18.8 12 14.7 12 10.5C12 4.5 16.1 1.5 23 1.5C23 8 20.4 11.7 15.7 13.5C14.1 19.7 9.3 23 2 23Z',
    small: 'M6.25 9C2.7 9 1 6.4 1 2C4.6 2 6.25 4.5 6.25 9Z' +
      'M1 15C6 12.5 8 10 8 7C8 3.2 10.5 1 15 1C15 5.2 13.5 8 10.8 9C9.8 13 6.4 15 1 15Z',
    glyphs: cutLetters, offsets: [0, 60, 91, 151, 207], width: 299, top: -24, bottom: 74,
    wordX: 113, markY: 12,
  },
  tonpa: {
    mark: 'M1 2H10.9V9H9.1C4.6 9 1.9 6.6 1 2ZM13.1 2H23C22.1 6.6 19.4 9 14.9 9H13.1Z' +
      'M8.8 11.2H14.6V15.3C14.6 18.2 17.1 18.9 21.6 17C20 20.7 17.1 22.7 13.7 22.7C10.5 22.7 8.8 20.8 8.8 17.3Z',
    small: 'M.5 1H7V6H6Q1.5 6 .5 1ZM9 1H15.5Q14.5 6 10 6H9Z' +
      'M6 7.5H10V10Q10 12.5 14.5 11C13 13.8 11.5 15 9 15Q6 15 6 11.5Z',
    glyphs: cutLetters, offsets: [0, 40, 97, 162, 221], width: 270, top: -15, bottom: 73,
    wordX: 115, markY: 11,
  },
  // Folio, lifted page (C3).
  tsom: {
    ...manuscriptType,
    markY: 9,
    mark: 'M1.5 4Q10.75 4 10.75 12V21Q7 16 1.5 16Z' +
      'M13.25 14C13.25 6 16 2 22.5 1C22.5 8 19.8 12.5 13.25 14Z' +
      'M13.25 21V16.5Q19 15.5 22.5 11V16Q17 16 13.25 21Z',
    small: 'M1 2.5Q7 2.5 7 8V14Q4.5 11 1 11Z' +
      'M9 9Q9 1.5 15 1Q15 8 9 9Z' +
      'M9 14V11Q13 10 15 7.5V11Q11.5 11 9 14Z',
  },
};

const manuscriptMarks = [
  {
    id: 'A', name: 'Quill', idea: 'A leaf draws a line of ink.',
    mark: 'M4 17C4 7 10 1.5 23 1C22.8 11.7 17.7 17.7 8.1 18.3Q11 13.8 17 8Q8.8 13.2 2 23L.8 22.1Z' +
      'M7 22.8Q12 18.8 23 21.3Q19 23.1 7 22.8Z',
    small: 'M2.5 11C2.5 4.6 7 1 15.5 .5Q15 11 6 11.5L11 5Q6 8 1.5 15.5L.3 14.6Z' +
      'M4.5 15.5Q7.5 12 15.5 14Q12.5 15.8 4.5 15.5Z',
  },
  {
    id: 'B', name: 'Citation', idea: 'Two leaves close a quotation.',
    mark: 'M1 3C8 3 11 6.4 11 12C11 16.8 7.3 20.4 1 21.5Q5.9 18.4 6.3 13.8C2.7 13.1 1 9.4 1 3Z' +
      'M13 3C20 3 23 6.4 23 12C23 16.8 19.3 20.4 13 21.5Q17.9 18.4 18.3 13.8C14.7 13.1 13 9.4 13 3Z',
    small: 'M.5 2Q7 2 7 8Q7 13 .5 14.5Q3.4 12 3.7 9.5Q.5 8.7 .5 2Z' +
      'M9 2Q15.5 2 15.5 8Q15.5 13 9 14.5Q11.9 12 12.2 9.5Q9 8.7 9 2Z',
  },
  {
    id: 'C', name: 'Folio', idea: 'A turning page opens into a leaf.',
    mark: 'M1 5Q7 5 10.8 9V21Q7 17.2 1 17.2Z' +
      'M13 18V10C13 5 16 2 22 1Q22 12 13 18Z' +
      'M13 21Q17.5 17.1 23 12.9V18Q17.5 18 13 21Z',
    small: 'M.5 3.5Q4.5 3.5 7 6V14Q4.5 11.5 .5 11.5Z' +
      'M8.5 11.5V6Q8.5 2 15 .5Q15 7.5 8.5 11.5Z' +
      'M8.5 14.5L15.5 8.5V12.5Q11.5 12.5 8.5 14.5Z',
  },
];

// Keep the original as a control. At 16 px the spine sits on pixel boundaries.
const folios = [
  { ...manuscriptMarks.find(m => m.id === 'C'), id: 'C0', name: 'Original', note: 'Narrow spine and tapered fold' },
  {
    id: 'C1', name: 'Open fold', note: 'Wider spine and diagonal gap',
    markY: 10,
    mark: 'M1 5Q6.5 5 10.75 9V22Q6.5 18 1 18Z' +
      'M13.25 17V10Q13.25 2.5 22.5 1.5Q22.5 11 13.25 17Z' +
      'M13.25 22Q17 18.5 23 18V12Q19.5 16.5 13.25 20Z',
    small: 'M.5 3.5Q4 3.5 7 6V15Q4 12 .5 12Z' +
      'M9 11V6Q9 1.5 15 1Q15 7 9 11Z' +
      'M9 15Q12 12 15.5 12V8Q13 11 9 13.5Z',
  },
  {
    id: 'C2', name: 'Two leaves', note: 'One clear cut between two pages',
    markY: 9,
    mark: 'M1 4Q10.75 4 10.75 12V21C4.4 19 1 14 1 4Z' +
      'M13.25 21V11C13.25 5 17 2 23 1.5C23 11 20 16 13.25 21Z',
    small: 'M1 2.5Q7 2.5 7 8V14Q1 12 1 2.5Z' +
      'M9 14V7Q9 1.5 15 1Q15 10 9 14Z',
  },
  {
    id: 'C3', name: 'Lifted page', note: 'A curved fold above a solid base',
    ...cuttings.tsom,
  },
];

const studyLabel = (shapes, align) => (x, y, value, size, colour = INK, anchor = align) =>
  shapes.push(`<text x="${x}" y="${y}" font-family="Arial, sans-serif" font-size="${size}" text-anchor="${anchor}" fill="${colour}">${value}</text>`);

function folioProof() {
  const shapes = ['<title>Folio · tsom alongside yidam and tonpa</title>',
    '<rect width="1080" height="946" fill="#faf8f4"/>',
    '<rect x="836" width="244" height="830" fill="#181614"/>'];
  const label = studyLabel(shapes, 'start');
  const family = [cuttings.yidam, cuttings.tonpa];
  const columns = [[500, 16], [610, 24], [746, 32], [898, 16], [1010, 24]];
  label(36, 55, 'Folio', 34);
  label(36, 88, 'tsom   /   Mark studies', 16, '#655f57');
  label(452, 48, 'yidam   /   tonpa   /   tsom', 17, RIGPAI.light.mark);
  label(858, 48, 'On dark', 17, RIGPAI.dark.mark);
  for (const [x, size] of columns) label(x, 90, size + ' px', 14, x > 836 ? '#ccc6bf' : '#655f57', 'middle');
  folios.forEach((study, i) => {
    const y = 202 + i * 176;
    const type = { ...manuscriptType, ...study };
    shapes.push(`<path d="M36 ${y - 88}H810" stroke="#d6d0c7"/><path d="M856 ${y - 88}H1058" stroke="#46413c"/>`,
      draw(study.mark, RIGPAI.light.mark, 32, y - 48, 4));
    label(154, y - 39, study.id + '  /  ' + study.name, 18, RIGPAI.light.mark);
    shapes.push(`<g transform="translate(152 ${y - 23}) scale(.44)">`, toolLockup('tsom', study.mark, RIGPAI.light, type), '</g>');
    label(154, y + 53, study.note, 15, '#655f57');
    for (const [x, size] of columns) {
      const paint = x > 836 ? RIGPAI.dark : RIGPAI.light;
      [...family, study].forEach((icon, j) => {
        const small = size === 16;
        shapes.push(draw(small ? icon.small : icon.mark, paint.mark,
          x + (j - 1) * (size + 12) - size / 2, y - size / 2, small ? 1 : size / 24));
      });
    }
  });
  shapes.push('<rect y="830" width="1080" height="116" fill="#eeeae3"/>');
  label(36, 894, 'C3  /  24 px lockups', 16, '#655f57');
  for (const [name, type, x] of [['yidam', cuttings.yidam, 305], ['tonpa', cuttings.tonpa, 445], ['tsom', cuttings.tsom, 580]]) {
    shapes.push(`<g transform="translate(${x} 876) scale(${24 / 110})">`, toolLockup(name, type.mark, RIGPAI.light, type), '</g>');
  }
  return svg(1080, 946, shapes.join('\n'));
}

function manuscriptProof() {
  const shapes = ['<title>tsom · Three mark studies</title>',
    '<rect width="1200" height="820" fill="#faf8f4"/>',
    '<rect y="550" width="1200" height="138" fill="#181614"/>'];
  const label = studyLabel(shapes, 'middle');
  function lockup(name, type, x, y, scale, paint) {
    shapes.push(`<g transform="translate(${x - (type.width + type.wordX) * scale / 2} ${y - 55 * scale}) scale(${scale})">`,
      toolLockup(name, type.mark, paint, type), '</g>');
  }
  shapes.push('<g transform="translate(57 52) scale(.48)">', toolWord('tsom', INK, 0, 0, manuscriptType), '</g>');
  label(197, 70, 'Mark studies', 20, '#655f57', 'start');
  lockup('yidam', cuttings.yidam, 858, 62, .39, RIGPAI.light);
  lockup('tonpa', cuttings.tonpa, 1065, 62, .39, RIGPAI.light);
  shapes.push('<path d="M56 123H1144M408 156V515M792 156V515" fill="none" stroke="#d6d0c7"/>');
  manuscriptMarks.forEach((study, i) => {
    const x = 216 + i * 384;
    const type = { ...manuscriptType, ...study };
    label(x, 187, study.id + '   /   ' + study.name, 21, RIGPAI.light.mark);
    shapes.push(draw(study.mark, RIGPAI.light.mark, x - 72, 228, 6));
    lockup('tsom', type, x, 430, .61, RIGPAI.light);
    label(x, 502, study.idea, 17, '#57524a');
    lockup('tsom', type, x, 619, .48, RIGPAI.dark);
    [16, 24, 32].forEach((size, j) => {
      const cx = x + (j - 1) * 80;
      shapes.push(draw(size === 16 ? study.small : study.mark, RIGPAI.light.mark, cx - size / 2, 739 - size / 2, size === 16 ? 1 : size / 24));
      label(cx, 787, size + ' px', 14, '#655f57');
    });
  });
  return svg(1200, 820, shapes.join('\n'));
}

function toolWord(name, colour, x, y, type = setting[name]) {
  const { glyphs = letters } = type;
  return [...name].map((ch, i) =>
    draw(glyphs[ch], colour, type.offsets[i] + x, y)).join('\n');
}

function toolLockup(name, path, paint, type = setting[name]) {
  const { wordX = 120, markY = 7 } = type;
  return [draw(path, paint.mark, 0, markY, 4), toolWord(name, paint.word, wordX, 30, type)].join('\n');
}

function toolLogos(target, name, path, folder, type = setting[name]) {
  const { width, top, bottom, wordX = 120, small } = type;
  const aria = ` aria-label="${name}"`;
  const add = (file, kind, body) => {
    target[`${folder}/${file}.svg`] = { kind, svg: body };
  };
  for (const [mode, paint] of Object.entries(RIGPAI)) {
    const suffix = mode === 'dark' ? '-dark' : '';
    add('logo-mark' + suffix, 'mark', svg(24, 24, draw(path, paint.mark, 0, 0), aria));
    if (small) add('logo-mark-small' + suffix, 'mark', svg(16, 16, draw(small, paint.mark, 0, 0), aria));
    if (type.glyphs) {
      add('wordmark' + suffix, 'wordmark', svg(width, bottom - top, toolWord(name, paint.word, 0, -top, type), aria, 20));
    }
    add('logo' + suffix, 'lockup', svg(width + wordX + 5, 110, toolLockup(name, path, paint, type), aria, 24));
  }
  const box = small ? 16 : 24;
  add('favicon', 'mark', svg(box, box,
    `  <style>@media (prefers-color-scheme: dark) { svg { color: ${RIGPAI.dark.mark}; } }</style>\n` +
    draw(small ?? path, 'currentColor', 0, 0), ` color="${RIGPAI.light.mark}"${aria}`));
}

for (const [name, type] of Object.entries(cuttings)) {
  toolLogos(assets, name, type.mark, `${name}/assets`, type);
}

// Preserve the locations used by the yidam design updater. The activity
// bar supplies its own colour. The Marketplace tile has its own ground.
for (const file of ['logo-mark.svg', 'logo-mark-dark.svg', 'favicon.svg']) {
  assets[`yidam/icons/docs/${file}`] = assets[`yidam/assets/${file}`];
}
assets['yidam/icons/vscode/yidam.svg'] = { kind: 'mark',
  svg: svg(BOX, BOX, draw(cuttings.yidam.mark, 'currentColor', 0, 0)) };
assets['yidam/icons/vscode/icon.svg'] = { kind: 'icon',
  svg: svg(30, 30, `  <rect width="30" height="30" rx="6" fill="${INK}"/>\n` +
    draw(cuttings.yidam.mark, RIGPAI.dark.mark, 3, 3.5)) };

// An opt-in proof. The lettering in the logos is outlined. Only the
// annotations on the sheet itself use the viewer's system fonts.
function proof(small, rows, title) {
  const row = small ? 104 : 148;
  const h = 100 + row * rows.length;
  const split = small ? 680 : 694;
  const shapes = [
    `<title>${title} — ${small ? 'small sizes' : 'paired logos'}</title>`,
    `<rect width="1200" height="${h}" fill="#faf8f4"/>`,
    `<rect x="${split}" width="${1200 - split}" height="${h}" fill="${INK}"/>`,
  ];
  const text = (x, y, size, value, colour = INK, font = 'Georgia, serif') =>
    shapes.push(`<text x="${x}" y="${y}" font-size="${size}" font-family="${font}" fill="${colour}">${value}</text>`);
  const label = (x, y, value) => text(x, y, 15, value, x < split ? '#17594a' : '#86d3ba', 'Menlo, monospace');
  text(40, 61, small ? 27 : 36, title);
  if (small) {
    for (const x of [292, 748]) {
      label(x, 56, '16 PX');
      label(x + 120, 56, '24 PX');
      label(x + 264, 56, '32 PX');
    }
  } else {
    label(423, 55, 'YIDAM');
    label(566, 55, 'TONPA');
    label(740, 55, 'WITH WORDMARKS');
  }
  rows.forEach((study, i) => {
    const y = 100 + i * row;
    const cy = y + row / 2;
    shapes.push(`<path d="M40 ${y}H${split - 40}" stroke="#d5cfc4"/>`,
      `<path d="M${split + 40} ${y}H1160" stroke="#413d36"/>`);
    label(40, cy + (small ? 5 : -5), study.id ?? `0${i + 1}`);
    text(82, cy + (small ? 7 : -4), small ? 22 : 31, study.name);
    if (!small) text(82, cy + 26, 16, study.idea, '#5a5449', 'Arial, sans-serif');
    ['yidam', 'tonpa'].forEach((name, j) => {
      const d = study[name].join('');
      if (small) {
        for (const [x, paint] of [[292, RIGPAI.light], [748, RIGPAI.dark]]) {
          [16, 24, 32].forEach((size, k) => {
            const left = x + [0, 120, 264][k] + j * (size + 14);
            shapes.push(draw(d, paint.mark, left, cy - size / 2, size / 24));
          });
        }
      } else {
        shapes.push(draw(d, RIGPAI.light.mark, 398 + j * 143, cy - 48, 4));
        shapes.push(`<g transform="translate(${736 + j * 234} ${cy - 26.4}) scale(.48)">`,
          toolLockup(name, d, RIGPAI.dark), '</g>');
      }
    });
  });
  return svg(1200, h, shapes.join('\n'));
}

// ── For a home screen, and for a link shared on another site ───────────────
// Each file carries an opaque background so it looks the same on every host.
const PAGE = { light: '#faf8f4', dark: '#0d0c0b' }; // --surface-base in each theme

// A phone may crop an icon to a circle four fifths as wide. At six tenths of the width, the mark stays inside it.
const ICON = 40;
// Current spans 22 by 20 units. Its bounding box must fit inside the safe circle.
if (Math.hypot(11, 10) > 0.4 * ICON) throw new Error('a circular crop would clip Current');
const CARD = { w: 1200, h: 630 };
// Outline the bundled UI font so an image host needs no fonts or stylesheet.
const captionFont = openSync(join(import.meta.dirname, '../rigpai/tokens/fonts/atkinson-hyperlegible-next/atkinson-hyperlegible-next-latin-wght-normal.woff2'));
function caption(text, colour) {
  const run = captionFont.layout(text);
  const scale = 46 / captionFont.unitsPerEm;
  const x = (CARD.w - (run.bbox.minX + run.bbox.maxX) * scale) / 2;
  let pen = 0;
  const paths = run.glyphs.map((glyph, i) => {
    if (!glyph.id) throw new Error(`Missing caption glyph in ${text}`);
    const { xOffset, yOffset, xAdvance } = run.positions[i];
    const at = pen + xOffset;
    pen += xAdvance;
    const d = glyph.path.toSVG();
    return d && `    <path transform="translate(${at} ${yOffset})" d="${d}"/>`;
  });
  return [`  <g fill="${colour}" transform="translate(${x} 427) scale(${scale} -${scale})">`,
    ...paths.filter(Boolean), '  </g>'].join('\n');
}

const rasters = [];
for (const [mode, paint] of Object.entries(RIGPAI)) {
  const suffix = mode === 'dark' ? '-dark' : '';
  const plate = (w, h) => `  <rect width="${w}" height="${h}" fill="${PAGE[mode]}"/>`;

  // Keep the centred lockups clear of a square crop on shared links.
  function previews(name, title, description, mark, transform, lockup) {
    const icon = `${name}/assets/app-icon${suffix}`;
    const aria = ` aria-label="${title}"`;
    assets[icon + '.svg'] = { kind: 'icon',
      svg: svg(ICON, ICON, [plate(ICON, ICON), mark].join('\n'), aria) };

    for (const size of [180, 192, 512]) {
      rasters.push({ path: `${icon}-${size}.png`, from: icon + '.svg', width: size, height: size });
    }
    function social(stem, y, text) {
      const card = `${name}/assets/${stem}${suffix}`;
      const body = [plate(CARD.w, CARD.h),
        `  <g transform="translate(600 ${y}) ${transform}">`, lockup, '  </g>'];
      if (text) body.push(caption(text, paint.word));
      const alt = text ? ` aria-label="${title}. ${text}"` : aria;
      assets[card + '.svg'] = { kind: 'card', svg: svg(CARD.w, CARD.h, body.join('\n'), alt) };
      rasters.push({ path: card + '.png', from: card + '.svg', width: CARD.w, height: CARD.h });
    }
    social('social', 315);
    social('social-description', 265, description);
  }

  previews('rigpai', 'RigpAI', 'Tools for people and agents who work together.', current(paint.mark, ICON / 2, ICON / 2),
    'scale(1.2) translate(-210 -54)', aligned(paint));
  previews('tonpa', 'tonpa', 'The public index of yidam corpora.', draw(cuttings.tonpa.mark, paint.mark, 8, 9),
    'scale(1.3) translate(-195 -55)', toolLockup('tonpa', cuttings.tonpa.mark, paint, cuttings.tonpa));
  previews('tsom', 'tsom', 'Write with the evidence in view.', draw(cuttings.tsom.mark, paint.mark, 8, 9),
    'scale(1.3) translate(-177 -55)', toolLockup('tsom', cuttings.tsom.mark, paint, cuttings.tsom));
}
rasters.push({ path: 'yidam/icons/vscode/icon.png', from: 'yidam/icons/vscode/icon.svg', width: 128, height: 128, rounded: true });
if (process.argv.includes('--rasters')) {
  console.log(JSON.stringify(rasters, null, 2));
  process.exit(0);
}
if (process.argv.includes('--draw')) {
  for (const r of rasters) {
    execFileSync('rsvg-convert', ['-w', String(r.width), '-h', String(r.height), r.from, '-o', r.path]);
    console.log(`  ${r.path}  (from ${r.from})`);
  }
  process.exit(0);
}

const outRoot = process.argv.includes('--out')
  ? process.argv[process.argv.indexOf('--out') + 1]
  : process.cwd();

const studyMode = process.argv.includes('--studies');
const output = studyMode ? {} : assets;
const sheets = { '': studies, ...variations };
if (studyMode) {
  for (const study of folios) {
    toolLogos(output, 'tsom', study.mark, `studies/tsom/folio/${study.id}`, { ...manuscriptType, ...study });
  }
  for (const study of manuscriptMarks) {
    toolLogos(output, 'tsom', study.mark, `studies/tsom/${study.id}`, { ...manuscriptType, ...study });
  }
  for (const name of Object.keys(setting)) {
    toolLogos(output, name, pairedMarks[name], `studies/initials/${name}`);
  }
  for (const [theme, rows] of Object.entries(sheets)) {
    for (const [i, study] of rows.entries()) {
      const folder = join('studies', theme.toLowerCase(), study.id ?? `0${i + 1}`);
      for (const name of Object.keys(setting)) {
        toolLogos(output, name, study[name].join(''), `${folder}/${name}`);
      }
    }
  }
}

// The guard asks for the list rather than keeping its own copy of it, so a file added here
// is covered the moment it is added.
if (process.argv.includes('--manifest')) {
  console.log(JSON.stringify(
    Object.entries(output).map(([path, a]) => ({ path, kind: a.kind })), null, 2));
  process.exit(0);
}

for (const [rel, asset] of Object.entries(output)) {
  const path = join(outRoot, rel);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, asset.svg);
  console.log(`  ${rel}  (${asset.kind})`);
}
if (studyMode) {
  writeFileSync(join(outRoot, 'studies/tsom/directions.svg'), manuscriptProof());
  writeFileSync(join(outRoot, 'studies/tsom/folio/comparison.svg'), folioProof());
  for (const [theme, rows] of Object.entries(sheets)) {
    const folder = join(outRoot, 'studies', theme.toLowerCase());
    const title = theme || 'yidam &amp; tonpa';
    writeFileSync(join(folder, 'pairs.svg'), proof(false, rows, title));
    writeFileSync(join(folder, 'sizes.svg'), proof(true, rows, title));
  }
  process.exit(0);
}
console.log(`\n${Object.keys(assets).length} files. The mise task draws the files that --rasters lists.`);
