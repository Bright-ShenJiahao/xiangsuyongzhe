import numpy as np, json, sys
from PIL import Image
from scipy import ndimage as nd
im=Image.open('/mnt/user-data/uploads/6218b04e-image.webp').convert('RGB');A=np.array(im).astype(int)
r,g,b=A[...,0],A[...,1],A[...,2]
# 洋红及其粉边都算背景
bgm=((np.minimum(r,b)-g>35)&(r>100)&(b>100))|((r-g>60)&(b-g>60))
def comps(y0,y1,x0,x1,minA=400):
    m=~bgm[y0:y1,x0:x1];lab,n=nd.label(nd.binary_dilation(m,iterations=4));out=[]
    for i,sl in enumerate(nd.find_objects(lab)):
        ys,xs=sl
        if (ys.stop-ys.start)*(xs.stop-xs.start)<minA:continue
        out.append((ys.start+y0,ys.stop+y0,xs.start+x0,xs.stop+x0,i+1,lab))
    out.sort(key=lambda o:o[2]);return out,(y0,x0)
def cut(o,off):
    ya,yb,xa,xb,i,lab=o;y0,x0=off
    keep=(lab[ya-y0:yb-y0,xa-x0:xb-x0]==i)&~bgm[ya:yb,xa:xb]
    rgba=np.zeros((yb-ya,xb-xa,4),np.uint8);rgba[...,:3]=A[ya:yb,xa:xb];rgba[...,3]=keep*255
    return Image.fromarray(rgba)
OUT='/home/claude/xiangsuyongzhe/demo/zart/'
row1,o1=comps(10,190,0,1376);row2,o2=comps(190,323,0,1376)
print(len(row1),len(row2))
hero=[cut(o,o1) for o in row1]+[cut(o,o2) for o in row2]
names=['idle0','idle1','idle2','idle3','run0','run1','run2','run3','run4','run5','roll0','roll1','roll2','roll3','hurt0','die0','die1','die2','face']
assert len(hero)==19,len(hero)
# 统一缩放：待机帧身高 → 48 像素
S=48/hero[0].height
for n,f in zip(names,hero):
    if n=='face':f=f.resize((48,int(48*f.height/f.width)),Image.LANCZOS);f.save(OUT+'hero_face.png');continue
    w,h=max(1,round(f.width*S)),max(1,round(f.height*S));f.resize((w,h),Image.NEAREST).save(OUT+f'hero_{n}.png')
# 武器与道具
gr,og=comps(495,575,880,1376,200);ic,oi=comps(572,676,880,1376,200);it,ot=comps(676,768,880,1376,100)
print(len(gr),len(ic),len(it))
GS=S*1.0
for k,o in enumerate(gr):f=cut(o,og);f.resize((max(1,round(f.width*GS)),max(1,round(f.height*GS))),Image.NEAREST).save(OUT+f'gun{k}.png')
for k,o in enumerate(ic):f=cut(o,oi);f.resize((48,round(48*f.height/f.width)),Image.NEAREST).save(OUT+f'icon{k}.png')
for k,n in enumerate(['ammo','med','flash0','flash1','shell'][:len(it)]):f=cut(it[k],ot);sc=.45 if n in('ammo','med') else .45;f.resize((max(1,round(f.width*sc)),max(1,round(f.height*sc))),Image.NEAREST).save(OUT+f'{n}.png')
