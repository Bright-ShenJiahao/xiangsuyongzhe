"""12/02 哥布林每帧一张图 → 每种一条横图集 art/goblin/_atlas/<种>.png + atlas.json（帧名 → x,y,w,h）。
原来开局要下 400 张小图，githack 冷缓存时载入几十秒。改完帧图后重跑本脚本。"""
import json, os
from PIL import Image
D = 'art/goblin'; fj = json.load(open(f'{D}/frames.json')); os.makedirs(f'{D}/_atlas', exist_ok=True); A = {}
for k, fr in fj.items():
  names = [n for n in fr if not n.startswith('_')]; ims = [Image.open(f'{D}/{k}/{n}.png').convert('RGBA') for n in names]
  W = sum(i.width + 2 for i in ims); H = max(i.height for i in ims); c = Image.new('RGBA', (W, H)); x = 0; A[k] = {}
  for n, im in zip(names, ims): c.paste(im, (x, 0)); A[k][n] = [x, 0, im.width, im.height]; x += im.width + 2
  c.save(f'{D}/_atlas/{k}.png', optimize=True)
json.dump(A, open(f'{D}/_atlas/atlas.json', 'w'), separators=(',', ':')); print(len(A), 'atlases')
