#!/usr/bin/env python3
"""Set a word in a font and print it as SVG path data.

Run by hand, not in CI, and not by the generator. The whole reason the wordmark is outlined
is that the shipped asset must not depend on a font being present: an SVG inside an <img> is
an isolated document that cannot reach the host page's webfonts, so the old
`<text font-family="Cormorant Garamond">` wordmark rendered in whatever serif the reader
happened to have — which on the machine that first measured it was not Cormorant.

Use this for font-based artwork such as the parent signature. The Cuttings wordmarks are
drawn directly in `scripts/mark-generate.mjs`.

    $ python3 scripts/wordmark-outline.py ~/fonts/Spectral-Regular.ttf yidam 100 0.04

GPOS is not read here, so kerning is not applied by itself. "yidam" needs none at its tracking.
"RigpAI" does: without it the p and the A stand apart. Pass one adjustment per letter as a fifth
argument, in font units, taken from any shaper. Check the output by eye if the word ever changes.

    $ python3 scripts/wordmark-outline.py SourceSerif4-600.ttf RigpAI 100 -0.02 0,0,-2,-31,-7,0

Needs fontTools:  python3 -m venv .venv && .venv/bin/pip install fonttools
"""

import re
import sys

from fontTools.misc.transform import Transform
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont


def outline(font_path, word, size, tracking_em=0.0, kerning=None):
    """Return (path_data, ink_bounds) with the baseline at y=0 and the em at `size` units."""
    font = TTFont(font_path)
    upm = font["head"].unitsPerEm
    cmap = font.getBestCmap()
    glyphs = font.getGlyphSet()
    hmtx = font["hmtx"]

    scale = size / upm
    track = tracking_em * size
    bounds = BoundsPen(glyphs)
    parts = []
    x = 0.0

    for ch, kern in zip(word, kerning or [0] * len(word)):
        name = cmap[ord(ch)]
        # Font space is y-up and SVG is y-down, so the y scale is negated.
        transform = Transform(scale, 0, 0, -scale, x, 0)
        pen = SVGPathPen(glyphs)
        glyphs[name].draw(TransformPen(pen, transform))
        commands = pen.getCommands()
        if commands:
            parts.append(commands)
        glyphs[name].draw(TransformPen(bounds, transform))
        x += (hmtx[name][0] + kern) * scale + track

    return " ".join(parts), bounds.bounds


def round_path(data, places=2):
    """Two decimals at em=100 is under 0.01px of error at any size this is ever drawn."""
    rounded = re.sub(
        r"-?\d+\.\d+",
        lambda m: f"{float(m.group()):.{places}f}".rstrip("0").rstrip("."),
        data,
    )
    return re.sub(r"\s+", " ", rounded).strip()


def main():
    if len(sys.argv) not in (5, 6):
        print(__doc__.strip(), file=sys.stderr)
        return 2
    font_path, word, size, tracking = sys.argv[1:5]
    kerning = [int(k) for k in sys.argv[5].split(",")] if len(sys.argv) == 6 else None
    data, (x0, y0, x1, y1) = outline(font_path, word, float(size), float(tracking), kerning)
    data = round_path(data)
    print(f"// ink bounds: x {x0:.1f}..{x1:.1f}  y {y0:.1f}..{y1:.1f}", file=sys.stderr)
    print(f"// {len(data)} chars", file=sys.stderr)
    print(data)
    return 0


if __name__ == "__main__":
    sys.exit(main())
