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

const svg = (w, h, body, extra = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"` +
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
// A circle for a person and a square for an agent, as Avatar draws them, with a gap where they
// overlap. Every straight edge is on a multiple of 1.5, which is a whole pixel at 16px.
//
// The wordmark is Source Serif 4 at weight 600, tracked -0.02em and kerned, outlined as yidam's is.
const PAIR = 'M9 1.5a7.5 7.5 0 1 0 0 15a7.5 7.5 0 1 0 0 -15zM10.5 10.5h12v12h-12z';
const RIGPAI_PATH = 'M3.5 0V-5.9L17 -6.6H21.7L35.1 -5.9V0ZM12.4 0Q12.5 -5.2 12.5 -10.25Q12.5 -15.3 12.5 -20.45Q12.5 -25.6 12.5 -30.6V-35.9Q12.5 -40.9 12.5 -46Q12.5 -51.1 12.5 -56.25Q12.5 -61.4 12.4 -66.4H26.2Q26.2 -61.3 26.15 -56.1Q26.1 -50.9 26.1 -45.65Q26.1 -40.4 26.1 -34.8V-31.3Q26.1 -26 26.1 -20.75Q26.1 -15.5 26.15 -10.35Q26.2 -5.2 26.2 0ZM59.7 1.1Q53.8 1.1 50.55 -1.05Q47.3 -3.2 46.3 -8.3L43.4 -20.7Q42.6 -24.5 41.2 -26.6Q39.8 -28.7 37.65 -29.5Q35.5 -30.3 32 -30.3H19.7V-35.9H32.9Q38 -35.9 41.25 -37.55Q44.5 -39.2 46 -42.1Q47.5 -45 47.5 -48.7Q47.5 -54.7 44 -57.6Q40.5 -60.5 33.4 -60.5H21.1V-66.4H35.1Q47.8 -66.4 54.55 -61.95Q61.3 -57.5 61.3 -49.6Q61.3 -45 58.65 -41.55Q56 -38.1 51 -36.1Q46 -34.1 39 -33.8V-33.1Q43.3 -33.1 46.45 -32.35Q49.6 -31.6 51.65 -30Q53.7 -28.4 55.1 -25.8Q56.5 -23.2 57.4 -19.3L61.6 -2.7L55.6 -6.9L69.3 -5.7V0Q67.9 0.2 66.4 0.45Q64.9 0.7 63.25 0.9Q61.6 1.1 59.7 1.1ZM3.5 -60.6V-66.4H17.6V-59.8H16.2Z M72.6 0V-5.3L83.2 -6.3H88.5L99.1 -5.3V0ZM79.5 0Q79.6 -3 79.6 -6.7Q79.6 -10.4 79.65 -14.3Q79.7 -18.2 79.7 -21.5V-26.7Q79.7 -30.4 79.65 -33.35Q79.6 -36.3 79.5 -39.5L72 -39.9V-44.7L89.1 -50.2L92.4 -49.7L92.2 -36.6V-21.5Q92.2 -18.2 92.25 -14.3Q92.3 -10.4 92.3 -6.7Q92.3 -3 92.4 0ZM85.6 -58.9Q82.4 -58.9 80.2 -61Q78 -63.1 78 -66.3Q78 -69.4 80.2 -71.55Q82.4 -73.7 85.6 -73.7Q89 -73.7 91.2 -71.55Q93.4 -69.4 93.4 -66.3Q93.4 -63.1 91.2 -61Q89 -58.9 85.6 -58.9Z M125.1 23.3Q117.8 23.3 112.95 21.75Q108.1 20.2 105.6 17.5Q103.1 14.8 103.1 11.2Q103.1 8.4 104.7 6.2Q106.3 4 109.55 2.45Q112.8 0.9 117.8 -0.2L118.6 0.5Q117.1 1.6 116 3Q114.9 4.4 114.35 5.9Q113.8 7.4 113.8 9.3Q113.8 11.8 115.15 13.65Q116.5 15.5 119.45 16.55Q122.4 17.6 127 17.6Q132.3 17.6 135.9 16.35Q139.5 15.1 141.35 13Q143.2 10.9 143.2 8.4Q143.2 5.4 141.15 3.55Q139.1 1.7 134.4 1.7H121.5Q119.6 1.7 117.95 1.65Q116.3 1.6 114.8 1.4V-0.7Q110.8 -1.4 108.35 -3.3Q105.9 -5.2 105.9 -8.8Q105.9 -12.1 108.3 -14.5Q110.7 -16.9 115.2 -18.8V-21.4L120.1 -20.5Q118.1 -18.7 117.05 -17.2Q116 -15.7 116 -13.8Q116 -11.4 117.7 -10.15Q119.4 -8.9 123.1 -8.9H135.7Q142 -8.9 146 -7.2Q150 -5.5 151.9 -2.45Q153.8 0.6 153.8 4.6Q153.8 8.5 151.7 11.9Q149.6 15.3 145.75 17.85Q141.9 20.4 136.65 21.85Q131.4 23.3 125.1 23.3ZM126 -17.6Q119.7 -17.6 115.05 -19.6Q110.4 -21.6 107.9 -25.3Q105.4 -29 105.4 -34.1Q105.4 -39.1 107.9 -42.9Q110.4 -46.7 115 -48.8Q119.6 -50.9 125.9 -50.9Q130.2 -50.9 133.5 -49.9Q136.8 -48.9 139.1 -47.2Q141.4 -45.5 142.6 -43.2L143.7 -43.1Q145 -41.4 145.7 -39.25Q146.4 -37.1 146.4 -34.3Q146.4 -29.3 143.95 -25.55Q141.5 -21.8 136.9 -19.7Q132.3 -17.6 126 -17.6ZM126 -22.6Q128.8 -22.6 130.75 -24.05Q132.7 -25.5 133.7 -28.1Q134.7 -30.7 134.7 -34.4Q134.7 -38 133.7 -40.55Q132.7 -43.1 130.75 -44.5Q128.8 -45.9 126.1 -45.9Q123.3 -45.9 121.35 -44.5Q119.4 -43.1 118.35 -40.45Q117.3 -37.8 117.3 -34.2Q117.3 -30.6 118.3 -28Q119.3 -25.4 121.2 -24Q123.1 -22.6 126 -22.6ZM139.9 -41.2V-44.3H142.5L151.7 -51.4L155.3 -50.9V-41.2Z M159.2 22.8V17.5L170.1 16.5H175.8L187.5 17.5V22.8ZM166.3 22.8Q166.4 19.2 166.4 15.7Q166.4 12.2 166.45 8.85Q166.5 5.5 166.5 2.1V-26.9Q166.5 -29.4 166.45 -31.5Q166.4 -33.6 166.4 -35.5Q166.4 -37.4 166.3 -39.5L158.8 -39.9V-44.7L174.2 -50.2L177.2 -49.7L178.4 -40.6L179 -40.1V-8.8L178.5 -8.4L178.9 2.8Q178.9 5.9 178.9 9.25Q178.9 12.6 178.95 15.95Q179 19.3 179 22.8ZM193.9 1.3Q190.2 1.3 187.45 0.15Q184.7 -1 182.6 -3.2Q180.5 -5.4 178.7 -8.5H174.7L175.2 -15.5Q178.7 -11.1 181.9 -8.8Q185.1 -6.5 189.2 -6.5Q192.7 -6.5 195.45 -8.4Q198.2 -10.3 199.8 -14.25Q201.4 -18.2 201.4 -24.5Q201.4 -33.8 198.1 -38.25Q194.8 -42.7 189.6 -42.7Q186.9 -42.7 184.5 -41.6Q182.1 -40.5 179.75 -38.5Q177.4 -36.5 175 -33.6L174.6 -40.6H178.7Q180.7 -43.7 182.95 -46Q185.2 -48.3 188.05 -49.6Q190.9 -50.9 194.7 -50.9Q200.4 -50.9 204.9 -47.85Q209.4 -44.8 212.05 -39.05Q214.7 -33.3 214.7 -24.9Q214.7 -16.6 211.9 -10.75Q209.1 -4.9 204.45 -1.8Q199.8 1.3 193.9 1.3Z M215 0V-5.9L225.2 -6.6H227.4L238.2 -5.9V0ZM220.7 0 243.9 -66.8H254.6L278.1 0H263.9L244.8 -57H244.9L242.8 -47L227.2 0ZM231.9 -20.1V-25.9H262.6V-20.1ZM252.6 0V-5.8L265.3 -6.5H270.6L283.5 -5.8V0Z M285.7 0V-5.9L299.2 -6.6H303.9L317.5 -5.9V0ZM294.6 0Q294.7 -5.1 294.7 -10.2Q294.7 -15.3 294.7 -20.4Q294.7 -25.5 294.7 -30.6V-35.9Q294.7 -40.9 294.7 -46Q294.7 -51.1 294.7 -56.25Q294.7 -61.4 294.6 -66.4H308.5Q308.5 -61.4 308.45 -56.3Q308.4 -51.2 308.4 -46.1Q308.4 -41 308.4 -35.9V-30.7Q308.4 -25.6 308.4 -20.45Q308.4 -15.3 308.45 -10.2Q308.5 -5.1 308.5 0ZM285.7 -60.6V-66.4H317.5V-60.6L303.9 -59.8H299.2Z';
const RIGPAI_INK = { x0: 3.5, x1: 317.5, top: -73.7, bottom: 23.3 };
const RIGPAI = {
  light: { mark: '#17594a', word: '#181614' }, // --brand-600 and --neutral-900
  dark: { mark: '#86d3ba', word: '#f5f2eb' },  // --brand-200 and --neutral-50
};

const pair = (paint, indent = '  ') => `${indent}<path fill-rule="evenodd" d="${PAIR}" fill="${paint}"/>`;
const r2 = (n) => Math.round(n * 100) / 100;
const rs = 0.22;             // the em is 22
const RIGPAI_BASELINE = 18.6; // centres the word on the mark, and leaves room for the g and the p
if (RIGPAI_BASELINE + RIGPAI_INK.bottom * rs > BOX) throw new Error('the g and the p are cut off at the bottom of the RigpAI logo');
const rigpaiWord = (paint, x, y) =>
  `  <path transform="translate(${r2(x - RIGPAI_INK.x0 * rs)} ${r2(y)}) scale(${rs})" d="${RIGPAI_PATH}" fill="${paint}"/>`;
const RIGPAI_W = r2((RIGPAI_INK.x1 - RIGPAI_INK.x0) * rs);
const RIGPAI_H = r2((RIGPAI_INK.bottom - RIGPAI_INK.top) * rs);
const RIGPAI_X = 30; // where the wordmark starts in the lockup
const label = ' aria-label="RigpAI"';

for (const [mode, paint] of Object.entries(RIGPAI)) {
  const end = mode === 'dark' ? '-dark.svg' : '.svg';
  assets[`rigpai/assets/logo-mark${end}`] = { kind: 'mark', svg: svg(BOX, BOX, pair(paint.mark), label) };
  assets[`rigpai/assets/wordmark${end}`] = { kind: 'wordmark',
    svg: svg(RIGPAI_W, RIGPAI_H, rigpaiWord(paint.word, 0, -RIGPAI_INK.top * rs), label) };
  assets[`rigpai/assets/logo${end}`] = { kind: 'lockup',
    svg: svg(r2(RIGPAI_X + RIGPAI_W + 1.5), BOX, [pair(paint.mark), rigpaiWord(paint.word, RIGPAI_X, RIGPAI_BASELINE)].join('\n'), label) };
}
// It carries its own query for the same reason as yidam's.
assets['rigpai/assets/favicon.svg'] = { kind: 'mark',
  svg: svg(BOX, BOX, `  <style>\n` +
    `    @media (prefers-color-scheme: dark) { svg { color: ${RIGPAI.dark.mark}; } }\n` +
    `  </style>\n` + pair('currentColor'), ` color="${RIGPAI.light.mark}"${label}`) };

// ── For a home screen, and for a link shared on another site ───────────────
// Each carries its own ground, because nothing behind it is ours. A home screen and a link preview have no dark
// mode to follow, so both use the light colours, on the light page's ground.
const PAGE = '#faf8f4'; // --neutral-0, the light page's ground
const plate = (w, h) => `  <rect width="${w}" height="${h}" fill="${PAGE}"/>`;

// A phone may crop an icon to a circle four fifths as wide. At six tenths of the width, the mark stays inside it.
const ICON = 40;
const INSET = (ICON - BOX) / 2;
if (Math.hypot(22.5 + INSET - ICON / 2, 22.5 + INSET - ICON / 2) > 0.4 * ICON) throw new Error('a circular crop would cut the corner of the square');
assets['rigpai/assets/app-icon.svg'] = { kind: 'icon',
  svg: svg(ICON, ICON, [plate(ICON, ICON),
    `  <path transform="translate(${INSET} ${INSET})" fill-rule="evenodd" d="${PAIR}" fill="${RIGPAI.light.mark}"/>`].join('\n'), label) };

// The size most sites ask for. Some crop it to a square around the centre, which still leaves the logo more than
// the space the guidelines ask for.
const CARD = { w: 1200, h: 630, scale: 5 };
const LOCKUP_RIGPAI_W = r2(RIGPAI_X + RIGPAI_W + 1.5);
assets['rigpai/assets/social.svg'] = { kind: 'card',
  svg: svg(CARD.w, CARD.h, [plate(CARD.w, CARD.h),
    `  <g transform="translate(${r2((CARD.w - LOCKUP_RIGPAI_W * CARD.scale) / 2)} ${r2((CARD.h - BOX * CARD.scale) / 2)}) scale(${CARD.scale})">`,
    pair(RIGPAI.light.mark, '    '), `  ${rigpaiWord(RIGPAI.light.word, RIGPAI_X, RIGPAI_BASELINE)}`,
    '  </g>'].join('\n'), label) };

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
