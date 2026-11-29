#!/usr/bin/env python3
"""Prépare le dossier de build : captures, séquences (flipbooks en JPEG 1080 px), polices, logo, seq.json."""
import json, os, re, shutil, sys, glob
from PIL import Image

shots, build, root = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(f"{build}/shots", exist_ok=True); os.makedirs(f"{build}/seq", exist_ok=True); os.makedirs(f"{build}/fonts", exist_ok=True)
seq = {}
for f in sorted(glob.glob(f"{shots}/*.png")):
    name = os.path.basename(f)[:-4]
    m = re.match(r"^(.*)_(\d\d)$", name)
    if m and m.group(1) in ("xp_fly", "xp_orbit", "ks"):
        dst = f"{build}/seq/{name}.jpg"
        if not os.path.exists(dst):
            Image.open(f).convert("RGB").resize((1080, 2340), Image.LANCZOS).save(dst, quality=90)
        seq[m.group(1)] = seq.get(m.group(1), 0) + 1
    elif not m:
        dst = f"{build}/shots/{name}.png"
        if not os.path.exists(dst) or os.path.getmtime(dst) < os.path.getmtime(f):
            shutil.copy(f, dst)
seq["has_xp_plan"] = os.path.exists(f"{shots}/xp_plan.png")
json.dump(seq, open(f"{build}/seq.json", "w"))
for f in glob.glob(f"{root}/src/app/fonts/*.woff2"): shutil.copy(f, f"{build}/fonts/")
shutil.copy(f"{root}/public/icon.png", f"{build}/logo.png")
print("séquences :", {k: v for k, v in seq.items()})
