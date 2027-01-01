import type { Tokens } from '../build.ts';

type CardInfo = [height: number, name: string, subtitle: string];
type Entry = [key: string, label: string];

// Static specimens for the system page and the yidam bundle. Keep the original
// line breaks and markup because consumers verify the files by checksum.
export function specimens(tokens: Tokens, tool?: { name: string }): Record<string, string> {
	const yidam = tool?.name === 'yidam';
	if (tool && !yidam) return {};
	const wrap = yidam ? '\n    ' : ' ';
	const value = (key: string) => {
		const v = tokens[key];
		if (typeof v !== 'string') throw new Error(`Expected a single value for --${key}`);
		return v;
	};
	function card([height, name, subtitle]: CardInfo, gap: number, css: string, body: string, group = 'Spacing') {
		const layout = gap
			? `padding: 16px 20px; background: var(--surface-base);${wrap}display: flex; flex-direction: column; gap: ${gap}px;`
			: `padding: 20px 24px; background: var(--surface-overlay);${wrap}display: flex; gap: 16px; align-items: center;`;
		return `<!-- @dsCard group="${group}" viewport="700x${height}" name="${name}" subtitle="${subtitle}" -->
<!DOCTYPE html>
${yidam ? '<html>' : '<html lang="en">'}
<head>
<meta charset="utf-8">
${yidam ? '' : `<title>${name}</title>\n`}<link rel="stylesheet" href="../styles.css">
<style>
  body { margin: 0; ${layout} }
${css}
</style>
</head>
<body>
${body}
</body>
</html>
`;
	}

	const bars = [1, 2, 3, 4, 6, 8, 10, 12, 16].map((step) => {
		const key = `space-${step}`;
		const rem = value(key);
		if (!rem.endsWith('rem')) throw new Error(`Expected rem for --${key}`);
		const px = `${parseFloat(rem) * 16}px`;
		return `  <div class="row"><div class="token">--${key}</div><div class="bar" style="width:${yidam ? px : `var(--${key})`}"></div><div class="val">${px}</div></div>`;
	});
	const bar = yidam
		? 'background: var(--gold-300); border-radius: 2px; transition: width 0.2s;'
		: 'background: var(--border-accent); border-radius: var(--radius-xs);';
	const spacing = card(yidam
		? [180, 'Space Scale', '4px base unit — 0.5 through 32rem']
		: [230, 'Space scale', 'A 4px unit. Give a layout room: use --space-4 or more between its parts'], 4,
		`  .row { display: flex; align-items: center; gap: 10px; height: 18px; }
  .token { font-family: var(--font-mono); font-size: 9px; color: var(--text-tertiary); width: 68px; flex-shrink: 0; }
  .bar { height: 10px; ${bar} }
  .val { font-family: var(--font-mono); font-size: 9px; color: var(--text-tertiary); }`, bars.join('\n'));

	const boxes = ['none', 'xs', 'sm', 'md', 'lg', 'xl', '2xl', 'full'].map((size) => {
		const full = size === 'full';
		const dimensions = full && yidam ? ';width:40px;height:40px' : '';
		const label = full ? '∞' : value(`radius-${size}`);
		return `    <div class="item"><div class="box" style="border-radius:var(--radius-${size})${dimensions}"></div><div class="lbl">${size}<br>${label}</div></div>`;
	});
	const roles = yidam ? ['subtle', 'ui', 'strong', 'focus'] : ['ui-subtle', 'ui', 'ui-strong', 'focus'];
	const lines = roles.map((role) => {
		const focus = role === 'focus';
		return `    <div style="height:${focus ? 2 : 1}px;width:60px;background:var(--border-${role})"></div><div style="font-family:var(--font-mono);font-size:9px;color:var(--text-tertiary)">--border-${role}${focus ? ' (2px)' : ''}</div>`;
	});
	const borders = card(yidam
		? [140, 'Borders & Radius', 'Precision over softness — radii are small, borders are 1px']
		: [150, 'Borders and radius', 'Borders are 1px. A control rounds to 8px, and what holds it a little more'], 14,
		`  .row { display: flex; gap: 10px; align-items: center; }
  .box { width: 40px; height: 40px; border: 1px solid var(--border-strong); background: var(--surface-raised);${yidam ? ' display: flex; align-items: center; justify-content: center;' : ''} }
  .lbl { font-family: var(--font-mono); font-size: 9px; color: var(--text-tertiary); text-align: center; margin-top: 3px; }
  .item { display: flex; flex-direction: column; align-items: center; }${yidam ? '' : `
  @media (max-width: 470px) {
    .row:first-child { display: grid; grid-template-columns: repeat(4, 1fr); }
    .row:last-child { display: grid; grid-template-columns: auto 1fr; }
  }`}`,
		`  <div class="row">
${boxes.join('\n')}
  </div>
  <div class="row" style="gap:16px;">
${lines.join('\n')}
  </div>`);

	const bordersBySize: Record<string, string> = { none: 'border-ui', focus: yidam ? 'gold-400' : 'border-focus' };
	const samples = ['none', 'xs', 'sm', 'md', 'lg', 'xl', 'focus'].map((size) => {
		const gold = yidam && size === 'focus';
		const border = bordersBySize[size];
		const edge = border ? `;border:1px solid var(--${border})` : '';
		const note = gold ? '<div style="font-family:var(--font-mono);font-size:8px;color:var(--gold-600)">gold</div>' : '';
		return `  <div class="card" style="box-shadow:var(--shadow-${gold ? 'focus-gold' : size})${edge}"><div class="lbl">${size}</div>${note}</div>`;
	});
	const shadows = card(yidam
		? [130, 'Shadows', 'Minimal elevation — xs and sm cover most surfaces']
		: [130, 'Shadows', 'Little elevation. xs and sm cover most surfaces, and lg is for a dialog'], 0,
		`  .card { background: var(--surface-raised); border-radius: var(--radius-xl);${wrap}width: 80px; height: 60px; display: flex; flex-direction: column;${wrap}align-items: center; justify-content: center; gap: 4px; }
  .lbl { font-family: var(--font-mono); font-size: 9px; color: var(--text-tertiary); }`, samples.join('\n'));

	const row = (heading: string, entries: Entry[]) => `  <div class="row">
    <div class="head"${yidam ? ' style="width:80px"' : ''}>${heading}</div>
${entries.map(([key, label]) => `    <div class="chip"><span class="tok">${key}</span><span class="val">${label}</span></div>`).join('\n')}
  </div>`;
	const durations: Entry[] = ['instant', 'fast', 'base', 'slow', 'slower', 'glacial'].map((key) =>
		[key, value(`duration-${key}`) + (key === 'base' ? ' ★' : '')]);
	const easing: Entry[] = [
		['standard', 'ease-in-out ★'],
		['decelerate', yidam ? 'ease-out (enter)' : 'ease-out, to enter'],
		['accelerate', yidam ? 'ease-in (exit)' : 'ease-in, to leave'],
		['sharp', 'mechanical'],
	];
	const motion = card(yidam
		? [120, 'Duration & Easing', 'Slow and deliberate — 200ms standard, never bouncy']
		: [120, 'Duration and easing', 'Slow and deliberate: 200ms as a rule, and never a bounce. Reduced motion stops every duration'], 10,
		`  .row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
  .chip { padding: 3px 10px; border: 1px solid var(--border-ui); border-radius: var(--radius-sm);
    font-family: var(--font-mono); font-size: 10px; color: var(--text-secondary);${wrap}display: flex; gap: 8px; align-items: center; }
  .tok { color: var(--text-tertiary); }
  .val { color: var(--text-primary); }
  .head { font-family: var(--font-ui); font-size: 10px; font-weight: 500; color: var(--text-tertiary);${wrap}letter-spacing: 0.1em; text-transform: uppercase;${yidam ? '' : ' width: 80px;'} }`,
		`${row('Duration', durations)}\n${row('Easing', easing)}`, 'Motion');

	return { spacing, borders, shadows, motion };
}
