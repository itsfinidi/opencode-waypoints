# Cuts a rectangle out of a window shot and saves it as an optimized PNG, for the guides' pictures
# (dev/screenshots.mjs). The rectangle is in the app's points, grown by --pad on every side and kept
# inside the image; --scale is the shot's pixels per point (2 on a scale-2 monitor, default 1). The PNG is saved with optimize=True, as a
# 256-colour palette when that is smaller and loses no sharpness, else in full colour.
#
# Usage: python3 -I dev/crop.py IN.png OUT.png X Y W H [--pad N] [--scale S]
# Prints the size of the saved picture, its bytes and whether it is a palette: "640x320 51234 palette".
#
#        python3 -I dev/crop.py --changed BEFORE.png AFTER.png X Y W H [--scale S]
# Prints "X Y W H" in points, the box of what changed between two shots inside the rectangle, or "none":
# where the app drew something the element tree does not list (a native tooltip).
#
#        python3 -I dev/crop.py --busy IN.png X Y W H [--scale S]
# Prints how many pixels inside the rectangle differ from its most common colour: 0 when it is
# plain background (nothing drawn there that a tooltip would cover).
import io
import sys

from PIL import Image, ImageChops

# A change smaller than this, on every channel, is the same pixel.
CHANGE = 12

# A palette keeps the picture when the average change per channel stays under a level and
# almost every pixel moves less than a few steps: antialiased text keeps its edges.
MEAN_LIMIT = 0.6
TAIL_LIMIT = 6
TAIL_SHARE = 0.002


def options(rest):
    found = {"pad": 0.0, "scale": 1.0}
    while rest:
        if rest[0] in ("--pad", "--scale") and len(rest) > 1:
            found[rest[0][2:]] = float(rest[1])
            rest = rest[2:]
        else:
            sys.exit(f"unknown option {rest[0]}")
    return found


def parse(argv):
    if len(argv) < 6:
        sys.exit("usage: crop.py IN.png OUT.png X Y W H [--pad N] [--scale S]")
    found = options(argv[6:])
    k = found["scale"]
    x, y, w, h = (float(value) * k for value in argv[2:6])
    return argv[0], argv[1], x, y, w, h, int(round(found["pad"] * k))


def palette_is_sharp(original, palette):
    back = palette.convert(original.mode)
    histogram = ImageChops.difference(original, back).histogram()
    bands = len(original.getbands())
    pixels = original.width * original.height
    for band in range(bands):
        counts = histogram[band * 256 : (band + 1) * 256]
        mean = sum(step * count for step, count in enumerate(counts)) / pixels
        tail = sum(counts[TAIL_LIMIT + 1 :]) / pixels
        if mean > MEAN_LIMIT or tail > TAIL_SHARE:
            return False
    return True


def encoded(image):
    buffer = io.BytesIO()
    image.save(buffer, "PNG", optimize=True)
    return buffer.getvalue()


def changed(argv):
    if len(argv) < 6:
        sys.exit("usage: crop.py --changed BEFORE.png AFTER.png X Y W H [--scale S]")
    k = options(argv[6:])["scale"]
    before = Image.open(argv[0]).convert("RGB")
    after = Image.open(argv[1]).convert("RGB")
    x, y, w, h = (float(value) * k for value in argv[2:6])
    box = (max(0, int(x)), max(0, int(y)), min(before.width, int(round(x + w))), min(before.height, int(round(y + h))))
    difference = ImageChops.difference(before.crop(box), after.crop(box))
    mask = Image.merge("RGB", [band.point(lambda v: 255 if v > CHANGE else 0) for band in difference.split()]).convert("L").point(lambda v: 255 if v else 0)
    found = mask.getbbox()
    if not found:
        print("none")
        return
    left, top, right, bottom = found
    print(f"{(box[0] + left) / k:g} {(box[1] + top) / k:g} {(right - left) / k:g} {(bottom - top) / k:g}")


def busy(argv):
    if len(argv) < 5:
        sys.exit("usage: crop.py --busy IN.png X Y W H [--scale S]")
    k = options(argv[5:])["scale"]
    image = Image.open(argv[0]).convert("RGB")
    x, y, w, h = (float(value) * k for value in argv[1:5])
    box = (max(0, int(x)), max(0, int(y)), min(image.width, int(round(x + w))), min(image.height, int(round(y + h))))
    if box[2] <= box[0] or box[3] <= box[1]:
        sys.exit(f"--busy: empty rectangle {argv[1:5]} in a {image.width}x{image.height} image")
    piece = image.crop(box)
    common = max(piece.getcolors(piece.width * piece.height))[1]
    plain = Image.new("RGB", piece.size, common)
    difference = ImageChops.difference(piece, plain)
    mask = Image.merge("RGB", [band.point(lambda v: 255 if v > CHANGE else 0) for band in difference.split()]).convert("L").point(lambda v: 255 if v else 0)
    print(mask.histogram()[255])


def main():
    if sys.argv[1:2] == ["--busy"]:
        busy(sys.argv[2:])
        return
    if sys.argv[1:2] == ["--changed"]:
        changed(sys.argv[2:])
        return
    source, target, x, y, w, h, pad = parse(sys.argv[1:])
    image = Image.open(source)
    image.load()
    # A window shot has no see-through pixels: drop an alpha channel that is opaque everywhere.
    if image.mode == "RGBA" and image.getchannel("A").getextrema() == (255, 255):
        image = image.convert("RGB")
    elif image.mode not in ("RGB", "RGBA"):
        image = image.convert("RGBA")
    left = max(0, int(x) - pad)
    top = max(0, int(y) - pad)
    right = min(image.width, int(round(x + w)) + pad)
    bottom = min(image.height, int(round(y + h)) + pad)
    if right <= left or bottom <= top:
        sys.exit(f"empty rectangle {x} {y} {w} {h} in a {image.width}x{image.height} image")
    piece = image.crop((left, top, right, bottom))
    best = encoded(piece)
    kind = "full colour"
    method = Image.Quantize.FASTOCTREE if piece.mode == "RGBA" else Image.Quantize.MEDIANCUT
    palette = piece.quantize(colors=256, method=method, dither=Image.Dither.NONE)
    if palette_is_sharp(piece, palette):
        small = encoded(palette)
        if len(small) < len(best):
            best = small
            kind = "palette"
    with open(target, "wb") as out:
        out.write(best)
    print(f"{piece.width}x{piece.height} {len(best)} {kind}")


main()
