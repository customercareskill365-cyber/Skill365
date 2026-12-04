"""Turn AI-generated 3x2 green-screen sheets into transparent single-row sprite strips."""
import sys, os, glob
from PIL import Image

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
CELL = 192
SRC_DIR = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/ad2c3685-6d6e-4f07-931b-6b01d3c1245d"
SHEETS = {"run": "sheet_run_*.jpg", "roll": "sheet_roll_*.jpg", "walk-fast": "sheet_walkfast_*.jpg",
          "backflip": "sheet_backflip_*.jpg", "laugh": "sheet_laugh_*.jpg", "jump": "sheet_jump_*.jpg"}
ANCHOR = {"run": "center", "roll": "center", "walk-fast": "bottom", "backflip": "center",
          "laugh": "bottom", "jump": "bottom"}


def key(im):
    im = im.convert("RGB")
    w, h = im.size
    px = im.load()
    out = Image.new("RGBA", (w, h))
    op = out.load()
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            d = g - max(r, b)
            if d <= 18:
                a = 255
            elif d >= 80:
                a = 0
            else:
                a = int(255 * (80 - d) / 62)
            if d > 0:
                g = max(r, b)
            op[x, y] = (r, g, b, a)
    return out


for name, pat in SHEETS.items():
    files = sorted(glob.glob(os.path.join(SRC_DIR, pat)))
    if not files:
        print("missing", name)
        continue
    im = Image.open(files[-1])
    w, h = im.size
    frames = []
    for i in range(6):
        c, r = i % 3, i // 3
        cell = key(im.crop((c * w // 3, r * h // 2, (c + 1) * w // 3, (r + 1) * h // 2)))
        a = cell.getchannel("A").point(lambda v: 255 if v > 128 else 0)
        bb = a.getbbox()
        frames.append((cell.crop(bb), bb))
    # one common scale for the whole sheet so the rabbit doesn't change size between frames
    maxw = max(f.width for f, _ in frames)
    maxh = max(f.height for f, _ in frames)
    scale = (CELL - 12) / max(maxw, maxh)
    strip = Image.new("RGBA", (CELL * 6, CELL), (0, 0, 0, 0))
    for i, (f, _) in enumerate(frames):
        nw, nh = max(1, round(f.width * scale)), max(1, round(f.height * scale))
        f2 = f.convert("RGBa").resize((nw, nh), Image.LANCZOS).convert("RGBA")
        ox = (CELL - nw) // 2
        oy = (CELL - nh) // 2 if ANCHOR[name] == "center" else CELL - 6 - nh
        strip.paste(f2, (i * CELL + ox, oy), f2)
    strip.save(os.path.join(OUT, f"{name}.png"), optimize=True)
    print(name, files[-1].split("/")[-1], strip.size)
