"""Emitter maps for the V4 living films: one small alpha image per rendered frame marking its light sources.

The ambient layer animates light (twinkle, flow, scan) only where the frame on screen has light sources. Extracting
them in the browser needed a GPU read-back that stalled the main thread for up to 2 s on a busy GPU, so they are
derived here, once, from the same WebP frames the site serves:
  local light peaks (brighter than their neighbourhood) + very bright pixels, minus warm light (sun, the amber
  artifact), plus a soft halo so already-saturated sources can visibly breathe.
Output: public/cinematic/<scene>/<variant>/emit/NNNN.webp (white RGB, the map in alpha) and an "emit" entry in the
manifest. Usage: python3 Scripts/emitter-maps.py [scene ...]
"""
import json
import os
import sys

import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "cinematic")
SIZES = {"desktop": (320, 180), "mobile": (180, 320), "desktop-hd": (320, 180), "mobile-hd": (180, 320)}


def emitter_map(frame, size):
    w, h = size
    a = np.asarray(frame.convert("RGB").resize((w, h), Image.BILINEAR), dtype=np.float32) / 255
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
    small = Image.fromarray((lum * 255).astype(np.uint8)).resize((max(2, w // 8), max(2, h // 8)), Image.BILINEAR)
    near = np.asarray(small.resize((w, h), Image.BILINEAR), dtype=np.float32) / 255
    local = np.clip((lum - near * 1.05 - 0.05) / 0.25, 0, 1)
    hot = np.clip((lum - 0.8) / 0.15, 0, 1) * 0.6
    warm = np.clip((r - b - 0.12) / 0.1, 0, 1)
    m = np.maximum(local, hot) * (1 - warm)
    halo_img = Image.fromarray((m * 255).astype(np.uint8)).resize((max(2, w // 4), max(2, h // 4)), Image.BOX)
    halo = np.asarray(halo_img.resize((w, h), Image.BILINEAR), dtype=np.float32) / 255
    m = np.clip(m + 0.85 * halo, 0, 1)
    out = np.zeros((h, w, 4), dtype=np.uint8)
    out[..., 0], out[..., 1], out[..., 2] = 200, 236, 255
    out[..., 3] = (m * 255 + 0.5).astype(np.uint8)
    return Image.fromarray(out, "RGBA")


def main(scenes):
    for scene in scenes:
        only = [v for v in os.environ.get("EMIT_VARIANTS", "").split(",") if v]
        for variant, size in SIZES.items():
            if only and variant not in only:
                continue
            folder = os.path.join(ROOT, scene, variant)
            path = os.path.join(folder, "manifest.json")
            if not os.path.exists(path):
                continue
            manifest = json.load(open(path, encoding="utf-8"))
            pad, pattern = manifest.get("pad", 4), manifest.get("pattern", "{frame}.webp")
            os.makedirs(os.path.join(folder, "emit"), exist_ok=True)
            total = 0
            for f in range(manifest["frames"]):
                src = os.path.join(folder, pattern.replace("{frame}", str(f).zfill(pad)))
                dst = os.path.join(folder, "emit", f"{str(f).zfill(pad)}.webp")
                emitter_map(Image.open(src), size).save(dst, "WEBP", quality=10, alpha_quality=40, method=6)
                total += os.path.getsize(dst)
            manifest["emit"] = {"pattern": "emit/{frame}.webp", "width": size[0], "height": size[1], "bytes": total,
                                "generator": "Scripts/emitter-maps.py (local light peaks + halo, warm light excluded)"}
            with open(path, "w", encoding="utf-8") as fh:
                json.dump(manifest, fh, separators=(",", ":"))
            print(scene, variant, manifest["frames"], "maps", round(total / 1024), "KB")


if __name__ == "__main__":
    main(sys.argv[1:] or ["pipeline", "runtime", "library"])
