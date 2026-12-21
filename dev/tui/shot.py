# Renders a pyte screen as a PNG, with its foreground and background colours, in DejaVu Sans Mono
# (Pillow). dev/tui/driver.py calls render() for the check's shots. From the command line it
# replays a raw capture of the terminal's output (the driver's `raw` command) at a given size:
#
#   python3 -I dev/tui/shot.py CAPTURE.bin 160x45 OUT.png
import os, sys

from PIL import Image, ImageDraw, ImageFont

FONTS = "/usr/share/fonts/truetype/dejavu"
SIZE = 15
# What the driver tells the terminal its default colours are (OSC 10 / 11).
DEFAULT_FG = (0xDD, 0xDD, 0xDD)
DEFAULT_BG = (0x1E, 0x1E, 0x1E)
# pyte's names for the 16 basic colours, as xterm draws them.
NAMED = {
    "black": (0x00, 0x00, 0x00), "red": (0xCD, 0x00, 0x00), "green": (0x00, 0xCD, 0x00), "brown": (0xCD, 0xCD, 0x00),
    "blue": (0x00, 0x00, 0xEE), "magenta": (0xCD, 0x00, 0xCD), "cyan": (0x00, 0xCD, 0xCD), "white": (0xE5, 0xE5, 0xE5),
    "brightblack": (0x7F, 0x7F, 0x7F), "brightred": (0xFF, 0x00, 0x00), "brightgreen": (0x00, 0xFF, 0x00),
    "brightbrown": (0xFF, 0xFF, 0x00), "brightblue": (0x5C, 0x5C, 0xFF), "brightmagenta": (0xFF, 0x00, 0xFF),
    "brightcyan": (0x00, 0xFF, 0xFF), "brightwhite": (0xFF, 0xFF, 0xFF),
}


def rgb(value, default):
    if not value or value == "default":
        return default
    if value in NAMED:
        return NAMED[value]
    try:
        return tuple(int(value[i : i + 2], 16) for i in (0, 2, 4))
    except ValueError:
        return default


def fonts():
    def load(name):
        return ImageFont.truetype(os.path.join(FONTS, name), SIZE)

    return {
        "regular": load("DejaVuSansMono.ttf"),
        "bold": load("DejaVuSansMono-Bold.ttf"),
        # For what the mono face lacks.
        "fallback": load("DejaVuSans.ttf"),
    }


def render(screen, path):
    face = fonts()
    width = round(face["regular"].getlength("M"))
    ascent, descent = face["regular"].getmetrics()
    height = ascent + descent + 2
    image = Image.new("RGB", (screen.columns * width, screen.lines * height), DEFAULT_BG)
    draw = ImageDraw.Draw(image)
    for y in range(screen.lines):
        row = screen.buffer[y]
        for x in range(screen.columns):
            cell = row[x]
            fg, bg = rgb(cell.fg, DEFAULT_FG), rgb(cell.bg, DEFAULT_BG)
            if cell.reverse:
                fg, bg = bg, fg
            left, top = x * width, y * height
            if bg != DEFAULT_BG:
                draw.rectangle([left, top, left + width - 1, top + height - 1], fill=bg)
            char = cell.data
            if not char or char == " ":
                continue
            font = face["bold"] if cell.bold else face["regular"]
            if font.getmask(char).getbbox() is None and char.strip():
                font = face["fallback"]
            draw.text((left, top + 1), char, font=font, fill=fg)
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    image.save(path)
    return path


def replay(capture, size, out):
    import pyte

    cols, rows = (int(n) for n in size.lower().split("x"))
    screen = pyte.Screen(cols, rows)
    stream = pyte.ByteStream(screen)
    with open(capture, "rb") as source:
        stream.feed(source.read())
    return render(screen, out)


if __name__ == "__main__":
    if len(sys.argv) != 4:
        print("Usage: python3 -I dev/tui/shot.py CAPTURE.bin COLSxROWS OUT.png", file=sys.stderr)
        sys.exit(2)
    print(replay(sys.argv[1], sys.argv[2], sys.argv[3]))
