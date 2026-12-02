"""12/03 奇遇场景物两张 3×3 白底拼图 → art/ev/v2_<id>.png
连通块当种子切（不一刀切），火苗、碎片、扭蛋、代码字、汗滴并到最近的种子；按 3×3 格位归属。高度对齐现有场景物（约 50 像素）。"""
import sys, os, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from slice_white import load, comps
SH = {'a': ['fairy', 'repair', 'forge', 'tree', 'altar', 'horn', 'claw', 'errchest', 'gacha'],
      'b': ['ghost', 'knight', 'wolfpup', 'deserter', 'cheat', 'room', 'grave', 'author0', 'author1']}
HT = {'fairy': 52, 'repair': 52, 'forge': 52, 'tree': 60, 'altar': 46, 'horn': 30, 'claw': 60, 'errchest': 44, 'gacha': 52,
      'ghost': 56, 'knight': 44, 'wolfpup': 30, 'deserter': 50, 'cheat': 40, 'room': 66, 'grave': 52, 'author0': 58, 'author1': 58}
os.makedirs('/tmp/evp', exist_ok=True)
for k, ids in SH.items():
  a, fg = load(f'art/src/evprops_{k}.png'); H, W = fg.shape; lab, cl = comps(fg, dil=3); cells = {}
  for c in cl:
    if c['n'] < 6: continue
    cy, cx = (c['y0'] + c['y1']) / 2, (c['x0'] + c['x1']) / 2; cells.setdefault((min(2, int(cy / (H / 3))), min(2, int(cx / (W / 3)))), []).append(c)
  for i, id_ in enumerate(ids):
    L = cells[divmod(i, 3)]; x0 = min(c['x0'] for c in L); y0 = min(c['y0'] for c in L); x1 = max(c['x1'] for c in L); y1 = max(c['y1'] for c in L); ids_ = [j for c in L for j in c['ids']]
    sl = (slice(y0, y1), slice(x0, x1)); m = np.isin(lab[sl], ids_) & fg[sl]; im = Image.fromarray(np.dstack([a[sl], m * 255]).astype(np.uint8), 'RGBA')
    s = HT[id_] / im.height; w, h = max(1, round(im.width * s)), max(1, round(im.height * s)); q = np.array(im.resize((w, h), Image.BOX)); q[..., 3] = np.where(q[..., 3] > 110, 255, 0)
    Image.fromarray(q).save(f'art/ev/v2_{id_}.png'); print(id_, (w, h), len(L), 'pieces')
