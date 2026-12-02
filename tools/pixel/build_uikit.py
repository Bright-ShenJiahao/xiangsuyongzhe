"""12/02 像素 UI 框件（Gemini 品红底）→ art/ui2/px/*.png，供 css/pixelui.css 用 border-image 九宫格拉伸"""
import numpy as np
from PIL import Image
from scipy import ndimage
a = np.array(Image.open('art/src/uikit.png').convert('RGB')).astype(int); r, g, b = a[..., 0], a[..., 1], a[..., 2]
mag = (r > 170) & (b > 170) & (g < 100); fg = ndimage.binary_opening(~mag, iterations=1)
lab, n = ndimage.label(ndimage.binary_dilation(fg, iterations=6)); objs = ndimage.find_objects(lab)
B = []
for i, o in enumerate(objs):
  m = (lab[o] == i + 1) & fg[o]
  if m.sum() < 400: continue
  B.append((o[0].start, o[1].start, o, i + 1))
B.sort(key=lambda t: (round(t[0] / 60), t[1]))
NAMES = ['panel', 'tab_on', 'tab_off', 'btn', 'btn_gold', 'btn_red', 'btn_off', 'slot', 'slot_on', 'slot_lock', 'divider', 'plate', 'close']
print(len(B))
for nm, (_, _, o, k) in zip(NAMES, B):
  m = (lab[o] == k) & fg[o]; ys, xs = np.nonzero(m); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
  sub = a[o][y0:y1, x0:x1]; mm = m[y0:y1, x0:x1]
  Image.fromarray(np.dstack([sub, mm * 255]).astype(np.uint8), 'RGBA').save(f'art/ui2/px/{nm}.png'); print(nm, x1 - x0, y1 - y0)
# 边缘的品红残色 → 深色描边
import glob
for f in glob.glob('art/ui2/px/*.png'):
  x = np.array(Image.open(f)).astype(int); R, G, Bc, A = x[..., 0], x[..., 1], x[..., 2], x[..., 3]
  pk = (A > 0) & (R > G + 40) & (Bc > G + 40); x[pk, 0], x[pk, 1], x[pk, 2] = 26, 15, 8
  Image.fromarray(x.astype(np.uint8), 'RGBA').save(f)
# 最后一行排序会乱（分隔线偏高），按尺寸认：最扁的是分隔线、正方形是关闭、其余是标题底板
import os
L = {n: Image.open(f'art/ui2/px/{n}.png') for n in ['divider', 'plate', 'close']}; tmp = {}
for n, im in L.items(): tmp[n] = im.copy()
by = sorted(tmp.values(), key=lambda im: im.height / im.width)
by[0].save('art/ui2/px/divider.png'); by[2].save('art/ui2/px/close.png'); by[1].save('art/ui2/px/plate.png')
