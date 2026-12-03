"""12/03 首领高清化：2 倍像素切图 + frames.json 写 _r:2（屏幕大小不变、像素密度翻倍）。
连通块种子切（不是网格切），复用 build_boss4 的 cut/shrink/anchor。
用法：python3 tools/pixel/build_hd2.py check → /tmp/hd2_<id>.png 编号图；不带参数写入 art/goblin（之后跑 pack_goblin.py）"""
import sys, os, json
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build_boss4.py')).read().split("check = len(sys.argv)")[0])
B14 = ['idle0', 'idle1'] + [f'walk{i}' for i in range(6)] + ['windup', 'strike', 'recover', 'hurt', 'fall', 'down']
# id, 源图, 连通块种子数, [(帧集id, 帧名列表(None=跳过=手办), 屏幕 idle 高)], 手办高
JOBS = [
  ('gob_king', 'art/src/gob_king_hd.png', 15, [('gob_king', ['idle0','idle1','walk0','walk1','walk2','walk3','walk4', None, 'walk5','windup','strike','hurt','fall','down','recover'], 87)], 118),
  ('gob_captain', 'art/src/gob_captain.png', 18, [('gob_captain', ['idle0','idle1','walk0','walk1','walk2','walk3','walk4','walk5','windup','strike','charge','dash', None, 'tired','hurt','fall','down','recover'], 50)], 112),
  ('gob_hero', 'art/src/gob_hero.png', 15, [('gob_hero', ['idle0','idle1','walk0','walk1','walk2','walk3','walk4', None, 'walk5','windup','strike','recover','hurt','fall','down'], 50)], 0),
  ('gob_beacon', 'art/src/gob_beacon.png', 18, [('gob_beacon', B14 + [None]*4, 64)], 0),
  ('gob_burner', 'art/src/gob_burner.png', 18, [('gob_burner', B14 + [None]*4, 66)], 0),
  ('gob_riftpriest', 'art/src/gob_riftpriest.png', 18, [('gob_riftpriest', B14 + [None]*4, 64)], 0),
  ('gob_tamer', 'art/src/gob_tamer.png', 32, [('gob_tamer', B14 + B14 + [None]*4, 84)], 0),
]
R = 2
check = len(sys.argv) > 1 and sys.argv[1] == 'check'
only = [a for a in sys.argv[1:] if a != 'check']
fj = json.load(open('art/goblin/frames.json')); M = json.load(open('art/figure/meta.json'))
for id_, src, n, sets, fh in JOBS:
  if only and id_ not in only: continue
  F, rows = cut(src, n); print(id_, len(F), 'rows', rows)
  if check:
    im = Image.new('RGB', (8 * 270, ((len(F) + 7) // 8) * 300), 'white'); d = ImageDraw.Draw(im)
    for i, f in enumerate(F):
      r, c = divmod(i, 8); t = f.copy(); t.thumbnail((250, 250)); im.paste(t, (10 + c * 270, 30 + r * 300 + 250 - t.height), t); d.text((10 + c * 270, 10 + r * 300), str(i), fill='red')
    im.save(f'/tmp/hd2_{id_}.png'); continue
  for sid, names, h in sets:
    if id_ == 'gob_tamer':   # 骑狼 14 + 徒步 14
      groups = [('gob_tamer', F[:14], 84), ('gob_tamer2', F[14:28], 56)]
    else:
      groups = [(sid, [f for f, nm in zip(F, names) if nm], h)]
    figs = [f for f, nm in zip(F, names) if nm is None] if id_ != 'gob_tamer' else []
    for gid, fr, hh in groups:
      nms = [nm for nm in names if nm] if id_ != 'gob_tamer' else B14
      s = min(1, hh * R / fr[0].height); rr = round(s * fr[0].height / hh, 3); dd = f'art/goblin/{gid}'; os.makedirs(dd, exist_ok=True)   # 原图不够 2 倍时按原图最大像素，不放大
      for x in os.listdir(dd): os.remove(os.path.join(dd, x))
      E = {'_r': rr}
      for nm, im in zip(nms, fr): im = shrink(im, s); im.save(f'{dd}/{nm}.png'); a = anchor(im, nm); E[nm] = a
      fj[gid] = E; print(' ', gid, 'scale', round(s, 3), 'r', rr, 'frames', len(nms))
    if figs and fh:
      dd = f'art/figure/{id_}'; os.makedirs(dd, exist_ok=True)
      for x in os.listdir(dd): os.remove(os.path.join(dd, x))
      f = figs[0]; s = fh / f.height; im = f.resize((max(1, round(f.width * s)), max(1, round(f.height * s))), Image.LANCZOS)
      M[id_] = []
      for i in range(4): im.save(f'{dd}/{i}.png'); M[id_].append([round(im.width / 2, 1), 0])
if not check:
  json.dump(fj, open('art/goblin/frames.json', 'w'), ensure_ascii=False, separators=(',', ':')); json.dump(M, open('art/figure/meta.json', 'w'))
