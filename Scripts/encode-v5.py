"""V5 film encoder: native masters -> two delivery tiers per orientation.

  masters  blender/renders/v5-<scene>-<variant>/NNNN.png   (desktop 1920x1080, mobile 720x1280)
  output   public/cinematic/<scene>/<variant>-hd/          the masters themselves (WebP)
           public/cinematic/<scene>/<variant>/             the same masters downscaled to 1280x720 / 540x960
Each folder gets NNNN.webp, poster.webp and manifest.json (packet path, beats and timing from the packet.json the
render wrote). Every frame must have been rendered by the generator named in packet.json (frames.jsonl guard), so
frames of different film versions can never be mixed. Usage: python3 scripts/encode-v5.py <scene> <variant> [q] [both|hd|base]
"""
import json
import os
import sys
import time

DEADLINE = time.time() + float(os.environ.get("ENCODE_BUDGET", "1e9"))

from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
BASE = {"desktop": (1280, 720), "mobile": (540, 960)}


def main(scene, variant, quality=70, only="both"):
    src = os.path.join(ROOT, "blender", "renders", f"v5-{scene}-{variant}")
    meta = json.load(open(os.path.join(ROOT, "public", "cinematic", scene, variant, "packet.json"), encoding="utf-8"))
    frames = sorted(f for f in os.listdir(src) if len(f) == 8 and f.endswith(".png") and f[:4].isdigit())
    if len(frames) != meta["frames"]:
        raise SystemExit(f"{scene}/{variant}: {len(frames)} renders, packet expects {meta['frames']}")
    rendered = {}
    for line in open(os.path.join(src, "frames.jsonl"), encoding="utf-8"):
        try:
            e = json.loads(line)
            rendered[e["frame"]] = e
        except ValueError:
            pass
    stale = [int(f[:4]) for f in frames if rendered.get(int(f[:4]), {}).get("generator") != meta["generator"]]
    if stale:
        raise SystemExit(f"{scene}/{variant}: {len(stale)} frames not rendered by {meta['generator']} (e.g. {stale[:6]})")
    master = Image.open(os.path.join(src, frames[0])).size
    tiers = {f"{variant}-hd": master, variant: BASE[variant]}
    if only in ("hd", "base"):
        tiers = {k: v for k, v in tiers.items() if k.endswith("-hd") == (only == "hd")}
    for tier, size in tiers.items():
        out = os.path.join(ROOT, "public", "cinematic", scene, tier)
        os.makedirs(out, exist_ok=True)
        total = 0
        for i, f in enumerate(frames):
            target = os.path.join(out, f.replace(".png", ".webp"))
            # Resumable: a frame already encoded from this master (newer than it) is kept.
            if not (os.path.exists(target) and os.path.getmtime(target) > os.path.getmtime(os.path.join(src, f))):
                if time.time() > DEADLINE:
                    print(f"{scene}/{tier}: paused at frame {i} (time budget); run again to continue")
                    return False
                im = Image.open(os.path.join(src, f)).convert("RGB")
                if im.size != size:
                    im = im.resize(size, Image.LANCZOS)
                im.save(target, "WEBP", quality=quality, method=5)
                if i == 0:
                    im.save(os.path.join(out, "poster.webp"), "WEBP", quality=80, method=5)
            total += os.path.getsize(target)
        manifest = {**meta, "width": size[0], "height": size[1], "verifiedFrames": len(frames), "pattern": "{frame}.webp",
                    "pad": 4, "format": "webp", "bytes": total, "encodedQuality": quality, "master": f"{master[0]}x{master[1]}"}
        old = os.path.join(out, "manifest.json")
        if os.path.exists(old):                      # keep entries other tools added (emitter maps are rebuilt next)
            prev = json.load(open(old, encoding="utf-8"))
            for k in ("emit",):
                if k in prev:
                    manifest[k] = prev[k]
        json.dump(manifest, open(old, "w", encoding="utf-8"), separators=(",", ":"))
        print(f"{scene}/{tier}: {len(frames)} frames {size[0]}x{size[1]}, {total / 1048576:.1f} MB (avg {total / len(frames) / 1024:.0f} KB)")
    return True


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 70, sys.argv[4] if len(sys.argv) > 4 else "both")
