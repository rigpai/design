// WCAG 2 contrast between two opaque colours written as #rrggbb or oklch().

const linear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

function toLinearRgb(colour) {
	if (/^#[0-9a-f]{6}$/i.test(colour)) return [1, 3, 5].map((i) => linear(Number.parseInt(colour.slice(i, i + 2), 16) / 255));
	const m = colour.match(/^oklch\(([\d.]+)%\s+([\d.]+)\s+([\d.]+)\)$/);
	if (!m) throw new Error(`cannot read the colour ${colour}`);
	const [L, C, h] = [m[1] / 100, Number(m[2]), (m[3] * Math.PI) / 180];
	const [a, b] = [C * Math.cos(h), C * Math.sin(h)];
	const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
	const n = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
	const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
	// A colour outside sRGB is clipped, which is close to what a screen shows.
	return [
		4.0767416621 * l - 3.3077115913 * n + 0.2309699292 * s,
		-1.2684380046 * l + 2.6097574011 * n - 0.3413193965 * s,
		-0.0041960863 * l - 0.7034186147 * n + 1.707614701 * s,
	].map((c) => Math.min(1, Math.max(0, c)));
}

const luminance = (colour) => {
	const [r, g, b] = toLinearRgb(colour);
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export function contrast(a, b) {
	const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
	return (hi + 0.05) / (lo + 0.05);
}
