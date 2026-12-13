"""Reproducible, source-pixel-preserving subject extraction. No generated imagery."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageChops
from rembg import remove, new_session
import numpy as np
from scipy import ndimage

root = Path(__file__).resolve().parents[1]
base = Image.open(root / 'public/assets/hero-base.jpeg').convert('RGB')
# Tight source crop keeps the distant landscape and leftward cast shadow out of inference.
box = (1220, 695, 1510, 1340)
subject = remove(base.crop(box), session=new_session('u2netp')).convert('RGBA')
alpha = np.array(subject.getchannel('A'))
labels, count = ndimage.label(alpha > 100)
if count:
    sizes = np.bincount(labels.ravel()); sizes[0] = 0
    body = labels == sizes.argmax()
    body = ndimage.binary_dilation(body, iterations=2)
    alpha[~body] = 0
subject.putalpha(Image.fromarray(alpha))
out = Image.new('RGBA', base.size)
out.paste(subject, box[:2])
# Source-coordinate sole boundary: remove attached bright splash pixels without
# changing the RGB photograph. The rest of the outline remains model-derived.
sole = Image.new('L', base.size)
ImageDraw.Draw(sole).polygon([
    (0, 0), (2720, 0), (2720, 1290), (1450, 1290), (1449, 1313),
    (1445, 1319), (1427, 1322), (1410, 1320), (1390, 1312),
    (1378, 1308), (1366, 1307), (1366, 1328), (1358, 1332),
    (1347, 1332), (1332, 1328), (1321, 1320), (1314, 1290), (0, 1290)
], fill=255)
out.putalpha(ImageChops.multiply(out.getchannel('A'), sole.filter(ImageFilter.GaussianBlur(.45))))
out.save(root / 'public/assets/hero-subject-cutout.png')
print({'dimensions': out.size, 'mode': out.mode, 'bbox': out.getbbox(), 'method': 'rembg u2netp + largest component'})
