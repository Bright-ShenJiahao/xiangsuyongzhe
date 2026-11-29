"""Extract connected silhouettes from the cyan elite sheet; Pillow/numpy/OpenCV.
All four frames retain the same source-cell coordinates and semantic ground anchor.
Output is reduced exactly 2x with nearest-neighbour sampling, then shares <=6 colours.
"""
from pathlib import Path
import json
import re
import cv2
import numpy as np
from PIL import Image
ROOT=Path(__file__).resolve().parents[2]
NAMES='rock_hit fire_hit holy_pillar summon smoke quake_ring crack horn_wave shield_dome curse_boom charge_dust chain_ring'.split()
ANCHORS=[108,108,130,100,82,90,90,80,108,76,106,88]
def main():
    src=np.array(Image.open(ROOT/'art/src/elite_fx_sheet.png').convert('RGB'))
    if src.shape[:2]!=(864,1152): raise ValueError('Expected 1152x864 source')
    a=src.astype(np.int16);r,g,b=a[:,:,0],a[:,:,1],a[:,:,2]
    cyan=(np.minimum(g,b)-r>18)
    opaque=(~cyan).astype(np.uint8)
    count,labels,stats,centres=cv2.connectedComponentsWithStats(opaque,8)
    cells=[[] for _ in range(48)]
    for k in range(1,count):
        x,y,w,h,n=stats[k];cx,cy=centres[k]
        # A whole connected outline belongs to one cell; never truncate at grid edges.
        col=max(0,min(7,int(cx//144)));row=max(0,min(5,int(cy//144)))
        cells[row*8+col].append(k)
    dest=ROOT/'art/fx/elite2';dest.mkdir(parents=True,exist_ok=True);meta={}
    for n,name in enumerate(NAMES):
        row=n//2;col=(n%2)*4;frames=[]
        for f in range(4):
            mask=np.isin(labels,cells[row*8+col+f]);yy,xx=np.where(mask)
            canvas=np.zeros((288,192,4),np.uint8)
            dx=xx-(col+f)*144+24;dy=yy-row*144+192-ANCHORS[n]
            valid=(dx>=0)&(dx<192)&(dy>=0)&(dy<288)
            if not valid.all(): raise ValueError((name,f,'outline exceeds padded canvas'))
            canvas[dy,dx,:3]=src[yy,xx];canvas[dy,dx,3]=255
            frames.append(np.array(Image.fromarray(canvas).resize((96,144),Image.Resampling.NEAREST)))
        # Quantize opaque pixels from all four frames together, so colours cannot flicker.
        rgba=np.concatenate(frames,axis=1);keep=rgba[:,:,3]>0
        colours=rgba[keep,:3];palette=Image.fromarray(colours.reshape(-1,1,3)).quantize(colors=6,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE).convert('RGB')
        rgba[keep,:3]=np.array(palette).reshape(-1,3);rgba[~keep,:3]=0
        Image.fromarray(rgba).save(dest/(name+'.png'))
        masks=np.stack([v[:,:,3]>0 for v in frames]).any(axis=0);yy,xx=np.where(masks)
        meta[name]={'w':int(xx.max()-xx.min()+1),'h':int(yy.max()-yy.min()+1)}
    (dest/'manifest.json').write_text(json.dumps(meta,indent=2),encoding='utf-8')
    runtime=ROOT/'js/eskill.js'
    if runtime.exists():
        code=runtime.read_text(encoding='utf-8')
        code=re.sub(r'const FX2_META = [^\n]+', 'const FX2_META = '+json.dumps(meta,separators=(',',':'))+';',code)
        runtime.write_text(code,encoding='utf-8')
    print('Built 12 four-frame atlases with a shared six-colour palette per effect.')
if __name__=='__main__': main()
