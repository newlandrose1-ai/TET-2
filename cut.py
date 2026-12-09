import os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage


def cut(src, box, rot, out, tol=16, erase=None):
    im = Image.open(src).convert('RGB').crop(box)
    a = np.asarray(im).astype(int)
    bg = np.median(np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]]), axis=0)
    d = np.abs(a - bg).max(axis=2)
    lab, _ = ndimage.label(d < tol)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bgmask = np.isin(lab, list(border))
    if erase is not None:
        y0, y1, x0, x1 = erase
        bgmask[y0:y1, x0:x1] = True
    fg = ~bgmask
    lab2, n2 = ndimage.label(fg)
    sizes = ndimage.sum(fg, lab2, range(1, n2 + 1))
    keep = np.isin(lab2, [i + 1 for i, s in enumerate(sizes) if s > 400])
    alpha = Image.fromarray((keep * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))
    rgba = im.convert('RGBA')
    rgba.putalpha(alpha)
    rgba = rgba.crop(rgba.getbbox())
    rgba = rgba.rotate(rot, expand=True, resample=Image.BICUBIC)
    rgba = rgba.crop(rgba.getbbox())
    rgba.save(out)
    print(out, rgba.size)


P = '/home/ubuntu/grey_filter_stage1/nextjs_space/public/sprites/'
os.makedirs(P, exist_ok=True)
# Malice II top-down: maw at bottom. PIL rotate is CCW, +90 turns bottom -> right (+X front).
# Erase the barrel tip sticking out above the hull (rows above the rear tracks).
cut('/home/ubuntu/Uploads/download (22).png', (900, 20, 1290, 820), 90, P + 'bulwark_malice_top_v1.png', erase=(0, 62, 0, 390))
# Vertex top-down: front points left -> rotate 180 so front is +X.
cut('/home/ubuntu/Uploads/download (23).png', (40, 610, 640, 900), 180, P + 'enemy_vertex_top_v1.png')
