# Mascot animation – work in progress (saved 2026-12-03)

Goal: real frame-by-frame animation for the Rabbit Mascot (currently single still images + CSS movement).

Status:
- AI image generation hit quota (retry ~2h15m after 17:45 PST), so we started the fallback: cut-out puppet rig.
- `rig.py` splits `walk512.png` (hi-res cut-out of the walking rabbit) into parts (ears, head, arms, tail, legs, torso) and renders sprite sheets for: run, roll, backflip, laugh, walk-fast, jump.
- NOT yet run or checked. Part cut lines/pivots are first guesses and need visual tuning.

Next steps:
1. `pip install pillow` then `python3 rig.py out/` and inspect each sheet; tune PARTS polygons/pivots.
2. Copy sheets to `public/mascot/anim/`, update `src/components/mascot/RabbitMascot.tsx` to play frames (CSS `steps()` background-position), idle = still `walk.png`.
3. Bump `CACHE_NAME` in `public/sw.js`, rebuild, test, push.
Alternative: once image quota resets, generate 6-frame sheets per trick from the original images.
