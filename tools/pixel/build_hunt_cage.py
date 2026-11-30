# 第4站笼子：从青色背景源图抠出关/开两张，缩到地图像素（宽约150）
from PIL import Image
import numpy as np
src = Image.open('art/src/hunt_cage_src.png').convert('RGB'); a = np.asarray(src).astype(int)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
bg = (g > 180) & (b > 180) & (r < 120)          # 青色背景及青边
alpha = (~bg).astype(np.uint8) * 255
rgba = np.dstack([a.astype(np.uint8), alpha]); W = rgba.shape[1]
cols = np.where(alpha.any(0))[0]
gap = [x for x in range(W // 3, 2 * W // 3) if not alpha[:, x].any()]
mid = gap[len(gap) // 2]
for name, x0, x1 in [('cage', 0, mid), ('cage_open', mid, W)]:
    part = rgba[:, x0:x1]; ys, xs = np.where(part[..., 3] > 0)
    im = Image.fromarray(part[ys.min():ys.max() + 1, xs.min():xs.max() + 1], 'RGBA')
    if name == 'cage': scale = 150 / im.width; open('/tmp/cage_scale', 'w').write(str(scale))
    else: scale = float(open('/tmp/cage_scale').read())
    out = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.LANCZOS)
    o = np.asarray(out).copy(); o[..., 3] = np.where(o[..., 3] >= 128, 255, 0); out = Image.fromarray(o, 'RGBA')
    out.save(f'art/obj/{name}.png'); print(name, out.size)
