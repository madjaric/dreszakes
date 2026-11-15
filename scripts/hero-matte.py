"""Background matting for hero jerseys (used by scripts/build-hero.mjs).

    python scripts/hero-matte.py <jobs.json>

jobs.json is a list of [input image, output png] pairs. A segmentation model (rembg, U2-Net)
separates each garment from its background and writes a PNG with an alpha channel. The pixels
of the jersey are not changed. The model is loaded once for the whole batch.
Requires: pip install rembg
"""
import json
import sys
from PIL import Image
from rembg import new_session, remove

jobs = json.load(open(sys.argv[1], encoding="utf-8"))
session = new_session("u2net")
for src, dst in jobs:
    try:
        im = Image.open(src).convert("RGBA")
        im.thumbnail((1400, 1400))
        remove(im, session=session, post_process_mask=True).save(dst)
    except Exception as e:  # one bad file must not stop the batch
        print(f"FAILED {src}: {e}", file=sys.stderr)
