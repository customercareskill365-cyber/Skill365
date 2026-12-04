"""Cut-out puppet rig for the Skill 365 rabbit.

Splits walk512.png into parts (ears, head, arms, tail, legs, torso), then renders
frame-by-frame sprite sheets for every reaction by rotating each part around its joint.
Coordinates below are in the 256-tall reference grid and scaled by K at load time.
"""
import math, os, sys
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "out")
os.makedirs(OUT, exist_ok=True)

SRC = Image.open(os.path.join(HERE, "walk512.png")).convert("RGBA")
K = SRC.height / 256.0
W, H = SRC.size

# Remove the little motion lines on the far left (x < 22, y 180-210)
_d = ImageDraw.Draw(SRC)
_d.rectangle([0, 178 * K, 23 * K, 212 * K], fill=(0, 0, 0, 0))

def S(pts):
    return [(x * K, y * K) for x, y in pts]

def poly_mask(pts):
    m = Image.new("L", (W, H), 0)
    ImageDraw.Draw(m).polygon(S(pts), fill=255)
    return m

# ---- Part definitions: exclusive region (removed from parent) + joint extension (kept under parent)
PARTS = {
    "earL": dict(excl=[(0, 0), (90, 0), (90, 62), (30, 100), (0, 100)],
                 ext=[(30, 100), (90, 62), (95, 75), (40, 112)], pivot=(66, 84), parent="head"),
    "earR": dict(excl=[(92, 0), (166, 0), (166, 95), (140, 88), (118, 78), (104, 68), (92, 58)],
                 ext=[(92, 58), (104, 68), (118, 78), (110, 90), (90, 72)], pivot=(108, 72), parent="head"),
    "armL": dict(excl=[(18, 156), (60, 156), (60, 190), (18, 190)],
                 ext=[(60, 158), (80, 160), (80, 186), (60, 190)], pivot=(66, 170), parent=None),
    "armR": dict(excl=[(112, 150), (166, 150), (166, 196), (112, 196)],
                 ext=[(112, 156), (94, 160), (94, 190), (112, 194)], pivot=(106, 170), parent=None),
    "tail": dict(excl=[(18, 190), (56, 190), (56, 218), (18, 218)],
                 ext=[(56, 192), (68, 195), (68, 216), (56, 218)], pivot=(58, 204), parent=None),
    "legL": dict(excl=[(18, 218), (80, 218), (80, 256), (18, 256)],
                 ext=[(50, 218), (50, 204), (86, 204), (86, 224), (80, 218)], pivot=(66, 214), parent=None),
    "legR": dict(excl=[(80, 214), (166, 197), (166, 256), (80, 256)],
                 ext=[(80, 214), (78, 196), (118, 194), (166, 197)], pivot=(94, 210), parent=None),
}
HEAD_EXCL = [(0, 0), (166, 0), (166, 150), (116, 150), (102, 158), (70, 158), (52, 150), (0, 150)]
HEAD_EXT = [(52, 150), (70, 158), (102, 158), (116, 150), (110, 168), (60, 168)]
NECK = (86, 160)
HIP_CENTER = (86, 200)

def layer_from(mask):
    out = SRC.copy()
    a = Image.composite(SRC.getchannel("A"), Image.new("L", (W, H), 0), mask)
    out.putalpha(a)
    return out

def union(*ms):
    m = Image.new("L", (W, H), 0)
    for x in ms:
        m.paste(255, (0, 0), x)
    return m

def minus(a, b):
    inv = b.point(lambda v: 255 - v)
    return Image.composite(a, Image.new("L", (W, H), 0), inv)

full = Image.new("L", (W, H), 255)
excl = {k: poly_mask(v["excl"]) for k, v in PARTS.items()}
ext = {k: poly_mask(v["ext"]) for k, v in PARTS.items()}
head_excl = poly_mask(HEAD_EXCL)

# Ears are inside the head region; carve them out of the head.
ear_ex = union(excl["earL"], excl["earR"])
limb_keys = ["armL", "armR", "tail", "legL", "legR"]
limb_ex = union(*[minus(excl[k], head_excl) for k in limb_keys])

layers = {}
layers["head"] = layer_from(union(minus(head_excl, ear_ex), ext["earL"], ext["earR"]))
for k in ("earL", "earR"):
    layers[k] = layer_from(union(excl[k], ext[k]))
torso_mask = minus(minus(full, head_excl), limb_ex)
torso_mask = union(torso_mask, poly_mask(HEAD_EXT))
layers["torso"] = layer_from(torso_mask)
for k in limb_keys:
    layers[k] = layer_from(minus(union(excl[k], ext[k]), minus(head_excl, full.point(lambda v: 0))))

# ---- Matrix helpers (3x3 affine as tuples)
def mul(A, B):
    return [[sum(A[i][k] * B[k][j] for k in range(3)) for j in range(3)] for i in range(3)]

def T(tx, ty):
    return [[1, 0, tx], [0, 1, ty], [0, 0, 1]]

def R(deg, cx=0, cy=0):
    r = math.radians(deg)
    c, s = math.cos(r), math.sin(r)
    return mul(T(cx, cy), mul([[c, -s, 0], [s, c, 0], [0, 0, 1]], T(-cx, -cy)))

def Sc(sx, sy, cx=0, cy=0):
    return mul(T(cx, cy), mul([[sx, 0, 0], [0, sy, 0], [0, 0, 1]], T(-cx, -cy)))

def inv(M):
    a, b, c = M[0]
    d, e, f = M[1]
    det = a * e - b * d
    ia, ib, id_, ie = e / det, -b / det, -d / det, a / det
    return (ia, ib, -(ia * c + ib * f), id_, ie, -(id_ * c + ie * f))

# ---- Rendering
CELL = 768          # work cell (px); downscaled by 4 -> 192 output
OUT_CELL = 192
BASE_X = (CELL - W) / 2
BASE_Y = CELL - H - 120   # leave headroom for jumps

def P(name):
    if name == "head":
        x, y = NECK
    else:
        x, y = PARTS[name]["pivot"]
    return x * K, y * K

Z_ORDER = ["legL", "tail", "armL", "legR", "armR", "torso", "earL", "earR", "head"]

def render(pose):
    """pose: dict of part angles (deg) + global dx, dy, rot, sx, sy (dx/dy in 256-grid units)."""
    cx, cy = HIP_CENTER[0] * K, 150 * K
    G = T(BASE_X + pose.get("dx", 0) * K, BASE_Y + pose.get("dy", 0) * K)
    G = mul(G, R(pose.get("rot", 0), cx, cy))
    G = mul(G, Sc(pose.get("sx", 1), pose.get("sy", 1), cx, H - 8 * K))
    Hm = mul(G, R(pose.get("head", 0), *P("head")))
    canvas = Image.new("RGBa", (CELL, CELL), (0, 0, 0, 0))
    for name in Z_ORDER:
        if name == "torso":
            M = G
        elif name == "head":
            M = Hm
        else:
            par = Hm if PARTS[name]["parent"] == "head" else G
            M = mul(par, R(pose.get(name, 0), *P(name)))
        lay = layers[name].convert("RGBa")
        t = lay.transform((CELL, CELL), Image.AFFINE, inv(M), resample=Image.BICUBIC)
        canvas = Image.alpha_composite(canvas.convert("RGBA"), t.convert("RGBA")).convert("RGBa")
    return canvas.resize((OUT_CELL, OUT_CELL), Image.LANCZOS).convert("RGBA")

def sheet(name, poses):
    frames = [render(p) for p in poses]
    sh = Image.new("RGBA", (OUT_CELL * len(frames), OUT_CELL), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        sh.paste(f, (i * OUT_CELL, 0))
    sh.save(os.path.join(OUT, f"{name}.png"), optimize=True)
    print(name, len(frames))
    return len(frames)

# ---- Animations (angles: positive = clockwise in screen space)
def run_poses():
    out = []
    n = 8
    for cyc in range(2):
        for i in range(n):
            t = i / n * 2 * math.pi
            s = math.sin(t)
            out.append(dict(rot=8, dy=-abs(math.cos(t)) * 10, dx=(cyc * n + i) * 0,
                            legR=-32 * s, legL=32 * s, armR=40 * s, armL=-40 * s,
                            earL=-14 - 8 * math.cos(t), earR=-12 - 8 * math.cos(t),
                            tail=10 * s, head=-4 + 3 * math.cos(t)))
    return out

def walkfast_poses():
    out = []
    n = 6
    for cyc in range(2):
        for i in range(n):
            t = i / n * 2 * math.pi
            s = math.sin(t)
            out.append(dict(rot=3, dy=-abs(math.cos(t)) * 4,
                            legR=-20 * s, legL=20 * s, armR=26 * s, armL=-26 * s,
                            earL=-6 * math.cos(t), earR=6 * math.cos(t), tail=8 * s,
                            head=2 * s))
    return out

def roll_poses():
    out = []
    n = 12
    tuck = dict(legR=-35, legL=40, armR=-50, armL=50, earL=-25, earR=-30, head=10, tail=20)
    for i in range(n + 1):
        p = dict(tuck)
        p.update(rot=360 * i / n, sx=0.9, sy=0.9, dy=10)
        out.append(p)
    return out

def backflip_poses():
    out = []
    crouch = dict(sy=0.82, sx=1.08, legR=20, legL=-20, armR=30, armL=-30, earL=10, earR=12)
    out.append(dict(crouch))
    out.append(dict(crouch, sy=0.78, sx=1.12))
    spin = 8
    for i in range(spin + 1):
        f = i / spin
        y = -38 * math.sin(math.pi * f)
        out.append(dict(rot=-360 * f, dy=y, legR=-30, legL=35, armR=-80, armL=80,
                        earL=-20, earR=-25, head=-8, tail=15))
    out.append(dict(crouch, sy=0.86, sx=1.06, armR=-60, armL=60))
    out.append(dict(armR=-110, armL=110, earL=-8, earR=-10, head=-5))
    out.append(dict(armR=-110, armL=110, earL=-4, earR=-6, head=-5))
    return out

def laugh_poses():
    out = []
    n = 12
    for i in range(n):
        t = i / n * 4 * math.pi
        s = math.sin(t)
        out.append(dict(head=-12 + 7 * s, rot=-4 + 3 * s, dy=-2 * abs(s),
                        armR=55 + 10 * s, armL=-55 - 10 * s, earL=-18 + 14 * s, earR=-14 - 14 * s,
                        legR=-4, legL=4, tail=12 * s, sx=1 + 0.03 * s, sy=1 - 0.03 * s))
    return out

def jump_poses():
    out = []
    out.append(dict())
    out.append(dict(sy=0.84, sx=1.08, legR=15, legL=-15, armR=20, armL=-20, earL=8, earR=10))
    out.append(dict(sy=0.8, sx=1.1, legR=18, legL=-18, armR=25, armL=-25, earL=12, earR=14))
    for y, a in [(-18, -80), (-32, -120), (-38, -140), (-36, -140), (-30, -120), (-16, -70)]:
        out.append(dict(dy=y, sy=1.05, sx=0.97, armR=a, armL=-a, legR=-25, legL=25,
                        earL=-20, earR=-22, tail=-10, head=-6))
    out.append(dict(sy=0.86, sx=1.06, legR=12, legL=-12, armR=-30, armL=30, earL=14, earR=16))
    out.append(dict(sy=0.95, earL=-4, earR=-4))
    out.append(dict())
    return out

if __name__ == "__main__":
    counts = {}
    counts["idle"] = sheet("idle", [dict()])
    counts["run"] = sheet("run", run_poses())
    counts["roll"] = sheet("roll", roll_poses())
    counts["backflip"] = sheet("backflip", backflip_poses())
    counts["laugh"] = sheet("laugh", laugh_poses())
    counts["walk-fast"] = sheet("walk-fast", walkfast_poses())
    counts["jump"] = sheet("jump", jump_poses())
    print(counts)
