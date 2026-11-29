"""Extract connected attack silhouettes, removing cyan matte/fringe and grid lines.
Fixed source coordinates across four frames; nearest-neighbour output, binary alpha.
Main sheet pixels reduce 2x (as elite2); the club source's 4px blocks reduce 4x.
"""
from pathlib import Path
import cv2
import numpy as np
from PIL import Image
ROOT=Path(__file__).resolve().parents[2]
NAMES='club claw bolt_mage bolt_shaman bolt_necro rock hit_spark arrow'.split()
def components(path,columns,rows):
    rgb=np.array(Image.open(path).convert('RGB'));a=rgb.astype(np.int16)
    matte=np.minimum(a[:,:,1],a[:,:,2])-a[:,:,0]>12
    n,labels,stats,centres=cv2.connectedComponentsWithStats((~matte).astype(np.uint8),8)
    cw=rgb.shape[1]//columns;ch=rgb.shape[0]//rows;groups=[[] for _ in range(columns*rows)]
    for k in range(1,n):
        cx,cy=centres[k];col=max(0,min(columns-1,int(cx//cw)));row=max(0,min(rows-1,int(cy//ch)))
        groups[row*columns+col].append(k)
    return rgb,labels,groups,cw,ch

def main():
    src,labels,groups,cw,ch=components(ROOT/'art/src/enemy_atk_sheet.png',8,4)
    club,clabels,cgroups,_,_=components(ROOT/'art/src/enemy_atk_club.png',4,1)
    if src.shape[:2]!=(756,1344) or club.shape[:2]!=(512,2048): raise ValueError('Unexpected attack source size')
    dest=ROOT/'art/fx/enemy';dest.mkdir(parents=True,exist_ok=True)
    for i,name in enumerate(NAMES):
        frames=[]
        for f in range(4):
            if name=='club':
                pixels=club;lab=clabels;ids=cgroups[f];ox=f*512;oy=0;padx=pady=0;size=512;outsize=128
            else:
                pixels=src;lab=labels;col=i%2*4+f;row=i//2;ids=groups[row*8+col];ox=col*cw;oy=row*ch;padx=(192-cw)//2;pady=(192-ch)//2;size=192;outsize=96
            yy,xx=np.where(np.isin(lab,ids));dx=xx-ox+padx;dy=yy-oy+pady
            if not ((dx>=0)&(dx<size)&(dy>=0)&(dy<size)).all(): raise ValueError((name,f,'outline exceeds padded canvas'))
            canvas=np.zeros((size,size,4),np.uint8);canvas[dy,dx,:3]=pixels[yy,xx];canvas[dy,dx,3]=255
            frames.append(Image.fromarray(canvas).resize((outsize,outsize),Image.Resampling.NEAREST))
        atlas=Image.new('RGBA',(outsize*4,outsize))
        for f,im in enumerate(frames):atlas.paste(im,(f*outsize,0))
        atlas.save(dest/(name+'.png'))
    print('Built 8 attack atlases with fixed four-frame anchors and binary alpha.')
if __name__=='__main__':main()
