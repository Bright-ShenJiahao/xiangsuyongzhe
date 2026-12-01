"""12/02 局外强化新图标 21 个（Gemini 白底 3×7）→ art/meta/<id>.png（200×178，和旧图标同尺寸）。按连通块抠，碎片（闪光、加号、箭头）并到最近的图标。"""
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from slice_white import load, comps
from PIL import Image
IDS = ['xp', 'heal_up', 'backwater', 'pray', 'grow', 'coin', 'disc', 'greed', 'ban', 'interest', 'crystal', 'regular', 'potion', 'rollcd', 'cast_spd', 'qty_shot', 'qty_slash', 'qty_drop', 'qty_summon', 'daily', 'endless']
a, fg = load('art/src/meta_icons2.png'); H, W = fg.shape; lab, cl = comps(fg, dil=4)
cells = {}
for c in cl:   # 按所在格子归类（3 行 7 列，每格中心附近）；格子只用来认领，抠图仍按像素块
  cx, cy = (c['x0'] + c['x1']) / 2, (c['y0'] + c['y1']) / 2; k = min(2, int(cy / (H / 3))) * 7 + min(6, int(cx / (W / 7))); cells.setdefault(k, []).append(c)
assert len(cells) == 21, len(cells)
for k, L in cells.items():
  x0 = min(c['x0'] for c in L); y0 = min(c['y0'] for c in L); x1 = max(c['x1'] for c in L); y1 = max(c['y1'] for c in L); ids = [i for c in L for i in c['ids']]
  sl = (slice(y0, y1), slice(x0, x1)); m = np.isin(lab[sl], ids) & fg[sl]
  im = Image.fromarray(np.dstack([a[sl], m * 255]).astype(np.uint8), 'RGBA'); s = min(190 / im.width, 170 / im.height)
  im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS); out = Image.new('RGBA', (200, 178)); out.paste(im, ((200 - im.width) // 2, (178 - im.height) // 2), im)
  out.save(f'art/meta/{IDS[k]}.png')
print('ok')
