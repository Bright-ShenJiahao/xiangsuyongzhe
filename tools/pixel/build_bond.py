"""12/02 羁绊美术：art/src/bond_sheet.webp（Gemini 白底：8 亮纹章 / 8 暗纹章 / 亮底牌 暗底牌 + 3 个本数徽章）→ art/ui2/bond/
按连通块抠（不按网格），未激活的掌机、通用原图没变灰，这里按其余 6 个的灰铜色调灰"""
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from slice_white import load, comps
from PIL import Image
a, fg = load('art/src/bond_sheet.webp'); lab, cl = comps(fg, dil=3)
B = sorted([c for c in cl if c['n'] > 800], key=lambda c: (round((c['y0'] + c['y1']) / 2 / 150), c['x0'])); assert len(B) == 21, len(B)
def cut(c):
  sl = (slice(c['y0'], c['y1']), slice(c['x0'], c['x1'])); m = np.isin(lab[sl], c['ids']) & fg[sl]
  return Image.fromarray(np.dstack([a[sl], m * 255]).astype(np.uint8), 'RGBA')
SYS = ['sword', 'spear', 'bow', 'staff', 'tome', 'scythe', 'gun', 'common']; out = 'art/ui2/bond'
for i, k in enumerate(SYS):
  on = cut(B[i]).resize((96, 96), Image.LANCZOS); on.save(f'{out}/em_{k}.png')
  off = cut(B[8 + i]).resize((96, 96), Image.LANCZOS)
  if k in ('gun', 'common'):
    x = np.array(off).astype(float); L = (.3 * x[..., 0] + .59 * x[..., 1] + .11 * x[..., 2]) * .8
    x[..., 0], x[..., 1], x[..., 2] = L * 1.0, L * .93, L * .82; off = Image.fromarray(x.clip(0, 255).astype(np.uint8), 'RGBA')
  off.save(f'{out}/em_{k}_off.png')
for j, n in enumerate(['plate_on', 'plate_off']): im = cut(B[16 + j]); im.save(f'{out}/{n}.png'); print(n, im.size)
for j in range(3): im = cut(B[18 + j]); im = im.resize((round(im.width * .8), round(im.height * .8)), Image.LANCZOS); im.save(f'{out}/badge{j + 1}.png'); print('badge', j + 1, im.size)
