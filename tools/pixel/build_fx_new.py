"""12/02 新技能书像素特效（Gemini 品红底，每行一个特效 4 帧）→ art/fx/player/new/<名>.png 横条 + manifest.json
抠图：品红底和带品红色的过渡边都去掉；按连通块归到最近的格子（不是一刀切），同一特效 4 帧用同一格子尺寸、居中对齐。"""
import json, numpy as np
from PIL import Image
from scipy import ndimage
SHEETS = {'art/src/fx_new_A.png': ['sword_burst', 'sword_gale', 'frost_arrow', 'meteor_arrows', 'thousand_spears'],
          'art/src/fx_new_B.png': ['prayer_ring', 'gospel_bell', 'gospel_bell_wave', 'seraph_wings', 'final_judgment'],
          'art/src/fx_new_C.png': ['undead_march', 'undead_march_fade', 'rolling_pipe', 'rolling_pipe_hit']}
M = {}
for path, names in SHEETS.items():
  a = np.array(Image.open(path).convert('RGB')).astype(int); r, g, b = a[..., 0], a[..., 1], a[..., 2]; H, W = g.shape
  mag = (r > 150) & (b > 150) & (g < 110) & (abs(r - b) < 70)        # 品红底及其过渡色
  fg = ~mag; fg = ndimage.binary_opening(fg, iterations=1)
  lab, n = ndimage.label(fg, structure=np.ones((3, 3))); objs = ndimage.find_objects(lab); R = len(names)
  cells = {}
  for i, o in enumerate(objs):
    sz = (lab[o] == i + 1).sum()
    if sz < 6: continue
    cy = (o[0].start + o[0].stop) / 2; cx = (o[1].start + o[1].stop) / 2
    k = (min(R - 1, int(cy / (H / R))), min(3, int(cx / (W / 4)))); cells.setdefault(k, []).append(i + 1)
  for ri, nm in enumerate(names):
    fr = []
    for ci in range(4):
      ids = cells.get((ri, ci), []); m = np.isin(lab, ids); ys, xs = np.nonzero(m)
      y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
      rgba = np.dstack([a[y0:y1, x0:x1], m[y0:y1, x0:x1] * 255]).astype(np.uint8); fr.append(Image.fromarray(rgba, 'RGBA'))
    S = max(max(f.width, f.height) for f in fr) + 4; strip = Image.new('RGBA', (S * 4, S))
    for i, f in enumerate(fr): strip.paste(f, (i * S + (S - f.width) // 2, (S - f.height) // 2), f)
    TINT = {'sword_gale': (200, 236, 255), 'gospel_bell': (255, 228, 150), 'gospel_bell_wave': (255, 228, 150), 'undead_march_fade': (190, 220, 235), 'undead_march': (190, 220, 235)}
    if nm in TINT:   # 半透明处混进品红底的粉紫像素 → 改回主色（只改颜色，形状、透明度不动）
      x = np.array(strip).astype(int); rr, gg, bb = x[..., 0], x[..., 1], x[..., 2]; pk = (x[..., 3] > 0) & (rr > gg + 25) & (bb > gg + 15)
      L = (rr + gg + bb)[pk] / 3 / 255; t = TINT[nm]
      for ch in range(3): x[..., ch][pk] = (t[ch] * (.55 + .45 * L)).clip(0, 255)
      strip = Image.fromarray(x.astype(np.uint8), 'RGBA'); print(nm, 'recolored', int(pk.sum()))
    strip.save(f'art/fx/player/new/{nm}.png'); M[nm] = {'file': nm + '.png', 'size': S, 'frames': 4, 'anchor': [S // 2, S // 2]}
json.dump(M, open('art/fx/player/new/manifest.json', 'w'), ensure_ascii=False, indent=1); print({k: v['size'] for k, v in M.items()})
