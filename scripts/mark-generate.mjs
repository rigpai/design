// Generate every logo file, RigpAI's and yidam's, from one definition each.
//
// The state this ends: the mark existed in three copies that had already drifted, two of the
// three shipped assets had no consumer at all, and the editor shipped a second, unrelated
// mark. Nothing decided which was canonical, because nothing could — they were all hand-kept
// files of equal standing. So the geometry lives here, once, and every file in the tree is
// output. `git status` after a run is the whole guarantee.
//
// Confluence draws two paths meeting in a lowercase y. The three terminals
// are commits. Keep the center open so the fork survives at favicon size.
//
// It is monochrome, which is a change. yidam's readme had gold as "the mark in the logo",
// but gold-500 on ink-0 measures 2.97:1, and a mark that thin at 16px cannot spend contrast
// it does not have. Gold remains the UI accent everywhere else.
//
// The wordmark is Spectral 400, outlined. Outlined because an SVG inside an <img> is an
// isolated document that cannot reach the page's webfonts — the old wordmark was live <text>
// and rendered in whatever serif the reader happened to have. Spectral rather than the
// system's Cormorant Garamond because at 22px tall Cormorant holds 37.5% of its ink above
// half opacity and Spectral holds 47.0%; Cormorant's hairlines are a display-size face doing
// a UI-size job. Both are already loaded by `tokens/fonts.css`, so this costs no new request.
//
// To change the wordmark you need the font and `scripts/wordmark-outline.py`; the path below
// is its committed output. To change the mark, change the numbers here.

import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

// ── geometry ───────────────────────────────────────────────────────────────
const BOX = 24;
const NODE_R = 3;
const STROKE = 3.2;
const LEFT = [4, 4];
const RIGHT = [20, 4];
const STEM = [12, 20];
const JOIN = [12, 12];

// Wordmark outline: baseline at y=0, em = 100 units, tracking 0.04em already applied.
const WORDMARK_PATH = 'M-2.3 -45H21.6V-43.4L13.4 -40.3V-39.8L26.7 -10.8H27L38.2 -39.2V-39.8L30.7 -43.4V-45H50.3V-43.4L42.8 -40L20.6 13.9Q18.4 19.2 15.7 21.6Q13 24 8.7 24Q6.2 24 5.45 23.3Q4.7 22.6 4.7 19.7V15.8H14.4Q15.7 14 16.85 11.95Q18 9.9 19.35 6.9Q20.7 3.9 22.8 -0.7L4.4 -40.3L-2.3 -43.4Z M67.4 -58.1Q64.8 -58.1 63.1 -59.85Q61.4 -61.6 61.4 -64.1Q61.4 -66.7 63.1 -68.4Q64.8 -70.1 67.4 -70.1Q70 -70.1 71.7 -68.4Q73.4 -66.7 73.4 -64.1Q73.4 -61.6 71.7 -59.85Q70 -58.1 67.4 -58.1ZM57.4 0V-1.6L63.7 -4.8V-34.6L57.7 -39.8V-40.5L71.1 -46H71.7V-4.8L78 -1.6V0Z M109.1 1Q104.1 1 100.15 -1.5Q96.2 -4 93.95 -8.55Q91.7 -13.1 91.7 -19.4Q91.7 -27.9 95 -33.85Q98.3 -39.8 103.8 -42.9Q109.3 -46 115.8 -46Q118.6 -46 120.7 -45.75Q122.8 -45.5 124.5 -45.1V-63.6L118 -68.8V-69.5L131.9 -75H132.5V-4.5L139.6 -1.6V0H125.5L124.7 -5.1H124Q120.2 -1.9 116.7 -0.45Q113.2 1 109.1 1ZM99.7 -21.7Q99.7 -13.5 104.1 -9.7Q108.5 -5.9 114.6 -5.9Q117 -5.9 119.55 -6.65Q122.1 -7.4 124.5 -8.9V-36.9Q122.1 -39 119.75 -40.05Q117.4 -41.1 114.5 -41.1Q110.5 -41.1 107.15 -39.15Q103.8 -37.2 101.75 -32.95Q99.7 -28.7 99.7 -21.7Z M162.8 1Q158.1 1 155 -1.75Q151.9 -4.5 151.9 -9.4Q151.9 -14.3 155.55 -17.9Q159.2 -21.5 167.8 -23.5L177.3 -25.7V-33Q177.3 -36.5 174.75 -38.95Q172.2 -41.4 168.7 -41.4Q167.3 -41.4 165.9 -41.1Q164.5 -40.8 162.2 -39.7V-30.5H155.8Q154.2 -30.5 153.55 -31.25Q152.9 -32 152.9 -33.9Q152.9 -36.7 155.3 -39.5Q157.7 -42.3 161.85 -44.15Q166 -46 171.2 -46Q178.4 -46 181.85 -43.05Q185.3 -40.1 185.3 -35.1V-6.7Q186 -6 187.35 -5.5Q188.7 -5 190.9 -5H194.7L195 -4.8V-4.5Q193.8 -2.3 191.45 -0.65Q189.1 1 185.7 1Q182.6 1 180.65 -0.65Q178.7 -2.3 177.9 -5H177.3Q174.7 -2.5 170.85 -0.75Q167 1 162.8 1ZM159.7 -11.4Q159.7 -5.2 167.2 -5.2Q169.6 -5.2 171.95 -5.7Q174.3 -6.2 177.3 -7.5V-22.3Q169.3 -20.8 165.6 -19.15Q161.9 -17.5 160.8 -15.6Q159.7 -13.7 159.7 -11.4Z M204.9 0V-1.6L211.2 -4.8V-34.6L205.2 -39.8V-40.5L217.6 -46H218.2L219.1 -38.6H219.6Q223.4 -42.4 226.8 -44.2Q230.2 -46 234.3 -46Q239.1 -46 242.5 -43.85Q245.9 -41.7 246.9 -37.4H247.2Q251.4 -41.8 255.05 -43.9Q258.7 -46 263.1 -46Q268.7 -46 272.35 -43.05Q276 -40.1 276 -34.3V-4.8L282.3 -1.6V0H260.9V-1.6L268 -4.8V-29.6Q268 -34 265.35 -36.3Q262.7 -38.6 258.6 -38.6Q255.2 -38.6 252.2 -37.5Q249.2 -36.4 247.2 -34.2V-4.8L254.1 -1.6V0H232.5V-1.6L239.2 -4.8V-29.6Q239.2 -34 236.55 -36.3Q233.9 -38.6 229.8 -38.6Q227.3 -38.6 224.2 -37.7Q221.1 -36.8 219.2 -35.1V-4.8L225.7 -1.6V0Z';
const WORDMARK_INK = { x0: -2.3, x1: 282.3, top: -75.0, bottom: 24.0 };

// ── colours ────────────────────────────────────────────────────────────────
const INK = '#181614';    // --ink-900, for a light ground
const PAPER = '#f5f2eb';  // --ink-50,  for a dark ground
const GROUND = '#181614'; // the plate the Marketplace tile carries

// ── builders ───────────────────────────────────────────────────────────────
function markBody(paint, indent = '  ') {
  const [x, y] = JOIN;
  const edges = `M${LEFT} Q${LEFT[0]} ${y} ${JOIN} Q${RIGHT[0]} ${y} ${RIGHT} M${x} ${y} V${STEM[1]}`;
  const disc = ([cx, cy]) => `${indent}<circle cx="${cx}" cy="${cy}" r="${NODE_R}" fill="${paint}"/>`;
  return [
    `${indent}<path d="${edges}" fill="none" stroke="${paint}" stroke-width="${STROKE}" stroke-linecap="round"/>`,
    disc(LEFT), disc(RIGHT), disc(STEM),
  ].join('\n');
}

// Scale the em so the wordmark's x-height band sits on the mark's optical centre.
const EM = 20;
const BASELINE = 17.0;
const GAP = 6.3;
const s = EM / 100;
const wmX = RIGHT[0] + NODE_R + GAP - WORDMARK_INK.x0 * s;
const LOCKUP_W = Math.round((wmX + WORDMARK_INK.x1 * s + (LEFT[0] - NODE_R)) * 100) / 100;

function wordmarkBody(colour, tx, ty, indent = '  ') {
  return `${indent}<path transform="translate(${tx} ${ty}) scale(${s})" d="${WORDMARK_PATH}" fill="${colour}"/>`;
}

const svg = (w, h, body, extra = '', height = h) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${height === h ? w : w * height / h}" height="${height}" viewBox="0 0 ${w} ${h}"` +
  `${extra}>\n${body}\n</svg>\n`;

// ── assets ─────────────────────────────────────────────────────────────────
const wmW = Math.round((WORDMARK_INK.x1 - WORDMARK_INK.x0) * s * 100) / 100;
const wmH = Math.round((WORDMARK_INK.bottom - WORDMARK_INK.top) * s * 100) / 100;

// Each asset declares what it is, because the gate that applies to a 16px favicon is not the
// gate that applies to an 88x24 lockup. A mark is square and must survive a browser tab; a
// lockup is sized by its height in a header and carries type, whose counters legitimately
// fill in below its minimum size. Judging them alike either passes a bad favicon or fails a
// good lockup.
const assets = {
  // canonical, in yidam's design layer
  'yidam/assets/logo-mark.svg': { kind: 'mark',
    svg: svg(BOX, BOX, markBody(INK), ' aria-label="yidam mark"') },
  'yidam/assets/logo-mark-dark.svg': { kind: 'mark',
    svg: svg(BOX, BOX, markBody(PAPER), ' aria-label="yidam mark"') },
  'yidam/assets/wordmark.svg': { kind: 'wordmark',
    svg: svg(wmW, wmH, wordmarkBody(INK, -WORDMARK_INK.x0 * s, -WORDMARK_INK.top * s), ' aria-label="yidam"') },
  'yidam/assets/wordmark-dark.svg': { kind: 'wordmark',
    svg: svg(wmW, wmH, wordmarkBody(PAPER, -WORDMARK_INK.x0 * s, -WORDMARK_INK.top * s), ' aria-label="yidam"') },
  'yidam/assets/logo.svg': { kind: 'lockup',
    svg: svg(LOCKUP_W, BOX, [markBody(INK), wordmarkBody(INK, wmX, BASELINE)].join('\n'), ' aria-label="yidam"') },
  'yidam/assets/logo-dark.svg': { kind: 'lockup',
    svg: svg(LOCKUP_W, BOX, [markBody(PAPER), wordmarkBody(PAPER, wmX, BASELINE)].join('\n'), ' aria-label="yidam"') },

  // The rest leave this repository in the bundle's icons/ folder, for yidam to copy into place.
  // docs site: Starlight takes a light and a dark source and picks by theme
  'yidam/icons/docs/logo-mark.svg': { kind: 'mark',
    svg: svg(BOX, BOX, markBody(INK), ' aria-label="yidam mark"') },
  'yidam/icons/docs/logo-mark-dark.svg': { kind: 'mark',
    svg: svg(BOX, BOX, markBody(PAPER), ' aria-label="yidam mark"') },

  // A tab has no theme to inherit, so the favicon carries its own query. It switches `color`
  // and paints with `currentColor` rather than setting `fill` in the rule: a CSS `fill`
  // outranks the `fill="none"` presentation attribute on the edge path, which would fill the
  // mark the day those three open segments became one closed outline. The `color` attribute
  // on the root is the fallback for anything that does not run the media query.
  'yidam/icons/docs/favicon.svg': { kind: 'mark',
    svg: svg(BOX, BOX, `  <style>\n` +
      `    @media (prefers-color-scheme: dark) { svg { color: ${PAPER}; } }\n` +
      `  </style>\n` +
      markBody('currentColor'),
      ` color="${INK}" aria-label="yidam mark"`) },

  // VS Code recolours activity-bar icons to the theme foreground, so this one must be
  // monochrome and must not carry a colour of its own.
  'yidam/icons/vscode/yidam.svg': { kind: 'mark',
    svg: svg(BOX, BOX, markBody('currentColor'), '') },

  // The Marketplace card renders the icon as-is against a card that is light for some
  // readers and dark for others, so this one brings its own ground.
  'yidam/icons/vscode/icon.svg': { kind: 'mark',
    svg: svg(BOX, BOX, `  <rect width="${BOX}" height="${BOX}" rx="5" fill="${GROUND}"/>\n` + markBody(PAPER), '') },
};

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
// It carries its own query for the same reason as yidam's.
assets['rigpai/assets/favicon.svg'] = { kind: 'mark',
  svg: svg(BOX, BOX, `  <style>\n` +
    `    @media (prefers-color-scheme: dark) { svg { color: ${RIGPAI.dark.mark}; } }\n` +
    `  </style>\n` + current('currentColor'), ` color="${RIGPAI.light.mark}"${label}`) };

// ── For a home screen, and for a link shared on another site ───────────────
// Each carries its own ground, because nothing behind it is ours. A home screen and a link preview have no dark
// mode to follow, so both use the light colours, on the light page's ground.
const PAGE = '#faf8f4'; // --neutral-0, the light page's ground
const plate = (w, h) => `  <rect width="${w}" height="${h}" fill="${PAGE}"/>`;

// A phone may crop an icon to a circle four fifths as wide. At six tenths of the width, the mark stays inside it.
const ICON = 40;
// Current spans 22 by 20 units. Its bounding box must fit inside the safe circle.
if (Math.hypot(11, 10) > 0.4 * ICON) throw new Error('a circular crop would clip Current');
assets['rigpai/assets/app-icon.svg'] = { kind: 'icon',
  svg: svg(ICON, ICON, [plate(ICON, ICON), current(RIGPAI.light.mark, ICON / 2, ICON / 2)].join('\n'), label) };

// A centred 420 by 108 lockup scaled to 504px still has clear space in a square crop.
const CARD = { w: 1200, h: 630 };
assets['rigpai/assets/social.svg'] = { kind: 'card',
  svg: svg(CARD.w, CARD.h, [plate(CARD.w, CARD.h),
    '  <g transform="translate(600 315) scale(1.2) translate(-210 -54)">',
    aligned(RIGPAI.light), '  </g>'].join('\n'), label) };

// A home screen and most sites take PNG only. rsvg-convert draws each of these from the file beside it.
const rasters = [
  ...[180, 192, 512].map((size) => ({ path: `rigpai/assets/app-icon-${size}.png`, from: 'rigpai/assets/app-icon.svg', width: size, height: size })),
  { path: 'rigpai/assets/social.png', from: 'rigpai/assets/social.svg', width: CARD.w, height: CARD.h },
];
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

// The guard asks for the list rather than keeping its own copy of it, so a file added here
// is covered the moment it is added.
if (process.argv.includes('--manifest')) {
  console.log(JSON.stringify(
    Object.entries(assets).map(([path, a]) => ({ path, kind: a.kind })), null, 2));
  process.exit(0);
}

const outRoot = process.argv.includes('--out')
  ? process.argv[process.argv.indexOf('--out') + 1]
  : process.cwd();

for (const [rel, asset] of Object.entries(assets)) {
  const path = join(outRoot, rel);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, asset.svg);
  console.log(`  ${rel}  (${asset.kind})`);
}
console.log(`\n${Object.keys(assets).length} files. The mise task draws icon.png from icon.svg, and the files that --rasters lists.`);
