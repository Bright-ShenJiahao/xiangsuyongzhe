"""Current-only knight idle proof, with fixed vertical body/foot reference lines."""
from pathlib import Path
import json
import numpy as np
from PIL import Image, ImageDraw

ROOT=Path(__file__).resolve().parents[2]


def main():
    meta=json.loads((ROOT/'art/heroK/atlas.json').read_text())
    atlas=Image.open(ROOT/'art/heroK/atlas.png').convert('RGBA')
    keys=[k for k in meta['f'] if k.endswith('.idle')]
    frames=[];measurements=[]
    for phase in range(2):
        cv=Image.new('RGB',(440,len(keys)*180),'#ddd2b1');d=ImageDraw.Draw(cv)
        for row,key in enumerate(keys):
            x,y,w,h,ax,ay=meta['f'][key][phase]
            im=atlas.crop((x,y,x+w,y+h)).resize((w*3,h*3),Image.Resampling.NEAREST)
            cx=220;base=row*180+153
            cv.paste(im,(round(cx-ax*3),round(base-ay*3)),im)
            for dx in [-8,0,8]:d.line((cx+dx*3,row*180+23,cx+dx*3,base+2),fill='#ac765e' if dx else '#278157')
            d.line((cx-120,base,cx+120,base),fill='#278157')
            d.text((12,row*180+6),'CURRENT '+key+' frame '+str(phase),fill='#302331')
        frames.append(cv)
    # Match only head/chest: no weapon, plume or complete-frame width centroid.
    for key in keys:
        fs=meta['f'][key];tiles=[]
        for x,y,w,h,_,_ in fs:tiles.append(np.array(atlas.crop((x,y,x+w,y+h))))
        ax,ay=fs[0][4:];x0=int(ax-7);y0=int(ay-37);ref=tiles[0][y0:y0+24,x0:x0+16];mask=ref[:,:,3]>0
        best=(-1,None)
        for dy in range(-3,7):
            for dx in range(-2,7):
                yy,xx=y0+dy,x0+dx
                if yy<0 or xx<0 or yy+24>tiles[1].shape[0] or xx+16>tiles[1].shape[1]:continue
                test=tiles[1][yy:yy+24,xx:xx+16]
                score=float(((1-abs(test[:,:,:3].astype(float)-ref[:,:,:3]).mean(2)/255)*(test[:,:,3]>0))[mask].mean())
                if score>best[0]:best=(score,(dx,dy))
        shift=fs[1][4]-fs[0][4]
        measurements.append({'weapon':key,'imageBodyDx':best[1][0],'anchorDx':shift,'screenBodyDx':best[1][0]-shift,'matchScore':round(best[0],3)})
    assert all(m['screenBodyDx']==0 for m in measurements)
    frames[0].save(ROOT/'art/knight_idle_current_only.gif',save_all=True,append_images=frames[1:],duration=340,loop=0,disposal=2)
    board=Image.new('RGB',(880,len(keys)*180));board.paste(frames[0],(0,0));board.paste(frames[1],(440,0));board.save(ROOT/'art/knight_idle_current_lines.png')
    (ROOT/'art/knight_idle_current_alignment.json').write_text(json.dumps(measurements,indent=2),encoding='utf-8')
    print('Current knight idle: 7 weapon pairs; matched head/chest horizontal translation after anchors: 0px')


if __name__=='__main__':main()
