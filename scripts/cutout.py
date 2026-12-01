"""Background removal for collection-hero jersey shots (used by scripts/build-cutouts.mjs).

    python scripts/cutout.py <jobs.json>

jobs.json is a list of [input image, output webp] pairs. U2-Net (rembg) separates the jersey and
mannequin from the studio backdrop; the result is trimmed to its visible bounds, scaled to 900 px
height and saved as WebP with alpha. Jersey pixels are not retouched. Requires: pip install rembg
"""
import json
import sys
from PIL import Image
from rembg import new_session, remove

jobs = json.load(open(sys.argv[1], encoding="utf-8"))
session = new_session("u2net")
for i, (src, dst) in enumerate(jobs, 1):
    try:
        im = Image.open(src).convert("RGBA")
        im.thumbnail((1400, 1400))
        out = remove(im, session=session, post_process_mask=True)
        box = out.getchannel("A").point(lambda a: 255 if a > 12 else 0).getbbox()
        if box:
            out = out.crop(box)
        if out.height > 900:
            out = out.resize((round(out.width * 900 / out.height), 900), Image.LANCZOS)
        out.save(dst, "WEBP", quality=82, method=6)
        print(f"{i}/{len(jobs)} {dst}", flush=True)
    except Exception as e:  # one bad file must not stop the batch
        print(f"FAILED {src}: {e}", file=sys.stderr, flush=True)
