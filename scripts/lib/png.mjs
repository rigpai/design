// Reads the pixels of a PNG as rsvg-convert writes one: 8 bits a channel, not interlaced, and RGBA, or RGB when every
// pixel is opaque. A file of another shape means the tools changed, and this says so.
import { inflateSync } from 'node:zlib';

/** `{ width, height, data }`, where `data` holds four bytes for each pixel: red, green, blue, alpha. */
export function decode(png) {
	if (png.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') throw new Error('not a PNG');
	const width = png.readUInt32BE(16);
	const height = png.readUInt32BE(20);
	const [depth, colorType, interlace] = [png[24], png[25], png[28]];
	if (depth !== 8 || (colorType !== 6 && colorType !== 2) || interlace !== 0) {
		throw new Error(`expected 8-bit RGBA or RGB non-interlaced, got depth=${depth} colorType=${colorType} interlace=${interlace}`);
	}

	const idat = [];
	for (let off = 8; off < png.length; ) {
		const len = png.readUInt32BE(off);
		if (png.subarray(off + 4, off + 8).toString('latin1') === 'IDAT') idat.push(png.subarray(off + 8, off + 8 + len));
		off += 12 + len;
	}
	const raw = inflateSync(Buffer.concat(idat));

	// Each line starts with its filter type, and is decoded against the finished line above it.
	const bpp = colorType === 6 ? 4 : 3;
	const stride = width * bpp;
	const data = Buffer.alloc(height * stride);
	for (let y = 0; y < height; y++) {
		const filter = raw[y * (stride + 1)];
		const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
		for (let x = 0; x < stride; x++) {
			const a = x >= bpp ? data[y * stride + x - bpp] : 0;
			const b = y > 0 ? data[(y - 1) * stride + x] : 0;
			const c = x >= bpp && y > 0 ? data[(y - 1) * stride + x - bpp] : 0;
			let v = line[x];
			if (filter === 1) v += a;
			else if (filter === 2) v += b;
			else if (filter === 3) v += (a + b) >> 1;
			else if (filter === 4) {
				const p = a + b - c;
				const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
				v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
			} else if (filter !== 0) throw new Error(`unknown PNG filter ${filter}`);
			data[y * stride + x] = v & 0xff;
		}
	}
	if (bpp === 4) return { width, height, data };
	const rgba = Buffer.alloc(width * height * 4, 255);
	for (let i = 0; i < width * height; i++) data.copy(rgba, i * 4, i * 3, i * 3 + 3);
	return { width, height, data: rgba };
}
