from PIL import Image
import numpy as np, json, os, shutil
from scipy import ndimage
DIRS=['E','SE','S','NE','N'];PAD=2
QC=28
def magenta_fg(ai):
    # 前景 mask：只有亮品红算背景；深紫红（裤子、暗部）保留，离背景 2px 内的染色边缘去掉
    R,G,B=ai[:,:,0],ai[:,:,1],ai[:,:,2]
    loose=((R-G)>55)&((B-G)>55);strict=loose&(R>150)&(B>150)
    d=ndimage.distance_transform_edt(~strict)
    return ndimage.binary_opening(~strict&~(loose&(d<=2)),np.ones((2,2)))
def px_shrink(cell,w,h):
    im=cell.resize((w,h),Image.LANCZOS)
    arr=np.array(im)
    al=(arr[:,:,3]>120).astype(np.uint8)*255
    rgb=Image.fromarray(arr[:,:,:3],'RGB').quantize(colors=QC,method=Image.MEDIANCUT,dither=Image.NONE).convert('RGB')
    return Image.fromarray(np.dstack([np.array(rgb),al]),'RGBA')
def runs(m,mw=6):
    r=[];s=None
    for i,v in enumerate(m):
        if v and s is None:s=i
        if not v and s is not None:r.append((s,i-1));s=None
    if s is not None:r.append((s,len(m)-1))
    return [x for x in r if x[1]-x[0]>mw]
def slice_sheet(src,key,target_h,rows=None,erode=True,outdir='sprites/kg'):
    im=Image.open(src)
    if im.mode=='RGBA' and np.array(im)[:,:,3].min()<250:
        A=np.array(im);k=A[:,:,3]>40
    else:
        im=im.convert('RGB');a=np.array(im);ai=a.astype(int)
        k=magenta_fg(ai)
        if erode:k=ndimage.binary_erosion(k,np.ones((3,3)))
        A=np.dstack([a,(k*255).astype(np.uint8)])
    ROW=rows or runs(k.any(1))
    assert len(ROW)>=6,('行数',len(ROW))
    # 参考高度：第1行第1帧
    y0,y1=ROW[0];C0=runs(k[y0:y1+1].any(0));x0,x1=C0[0]
    sub=k[y0:y1+1,x0:x1+1];ys,_=np.where(sub);ref=ys.max()-ys.min()+1
    SC=target_h/ref
    d=os.path.join(outdir,key);shutil.rmtree(d,ignore_errors=True);os.makedirs(d)
    meta={};n=0
    for r in range(5):
        y0,y1=ROW[r];band=k[y0:y1+1];C=runs(band.any(0))
        assert len(C)==11,(key,r,len(C))
        bots=[]
        for c in range(8):
            m=band[:,C[c][0]:C[c][1]+1];yy,_=np.where(m);bots.append(yy.max())
        base=float(np.median(bots))
        rowmeta=[]
        for c in range(11):
            cx0,cx1=C[c];m=band[:,cx0:cx1+1];yy,xx=np.where(m)
            a1,a2,b1,b2=yy.min(),yy.max(),xx.min(),xx.max()
            cell=Image.fromarray(A[y0+a1:y0+a2+1,cx0+b1:cx0+b2+1],'RGBA')
            w=max(1,round(cell.width*SC));h=max(1,round(cell.height*SC))
            c2=px_shrink(cell,w,h)
            o=Image.new('RGBA',(w+PAD*2,h+PAD*2),(0,0,0,0));o.paste(c2,(PAD,PAD))
            nm=DIRS[r]+str(c);o.save(f'{d}/{nm}.png')
            mm=m[a1:a2+1,b1:b2+1];hh=mm.shape[0]
            up=mm[int(hh*.06):max(int(hh*.42),int(hh*.06)+2),:]
            uy,ux=np.where(up)
            axr=float(np.median(ux)) if len(ux) else mm.shape[1]/2
            ax=axr*SC+PAD
            dy=(a2-base)*SC+PAD
            rowmeta.append((nm,w,h,ax,dy));n+=1
        dmed=float(np.median([t[4] for t in rowmeta]))
        amed=float(np.median([t[3] for t in rowmeta[:8]]))
        for ci,(nm,w,h,ax,dy) in enumerate(rowmeta):
            # 待机+走路：脚底锁死在同一条线上，起伏交给画面内部；攻击帧保留自身偏移（剑会伸到脚下）
            dyr=round(dmed) if ci<8 else round(min(dmed+2,max(dmed-2,dy)))
            axr=round(min(amed+1.5,max(amed-1.5,ax)))
            meta[nm]=[round(w/3,2),round(h/3,2),round(axr/3,4),round(dyr/3,4)]
    y0,y1=ROW[5];band=k[y0:y1+1];C=runs(band.any(0))
    for c in range(min(3,len(C))):
        cx0,cx1=C[c];m=band[:,cx0:cx1+1];yy,xx=np.where(m)
        a1,a2,b1,b2=yy.min(),yy.max(),xx.min(),xx.max()
        cell=Image.fromarray(A[y0+a1:y0+a2+1,cx0+b1:cx0+b2+1],'RGBA')
        w=max(1,round(cell.width*SC));h=max(1,round(cell.height*SC))
        o=Image.new('RGBA',(w+PAD*2,h+PAD*2),(0,0,0,0));o.paste(px_shrink(cell,w,h),(PAD,PAD))
        o.save(f'{d}/d{c}.png');meta[f'd{c}']=[round(w/3,2),round(h/3,2),round((w/2+PAD)/3,3),round(PAD/3,3)];n+=1
    if len(C)>3:
        cx0,cx1=C[3];Image.fromarray(A[y0:y1+1,cx0:cx1+1],'RGBA').resize((120,120),Image.LANCZOS).save(f'{d}/face.png')
    return key,meta,n

# ---- 新排版：5 行 × 16 帧 + 右侧立绘（黄巾兵 2026-12） ----
# 帧：0-1 待机 / 2-7 走路 / 8-10 攻击 / 11 受击 / 12-15 死亡
def _merge(r,gap=10):
    o=[]
    for a,b in r:
        if o and a-o[-1][1]<=gap:o[-1]=(o[-1][0],b)
        else:o.append((a,b))
    return o
def _cols(band,minw=40):
    # 按列投影找帧；宽度 <minw 的碎块（脱手的剑尖、箭）并进最近的帧
    C=_merge(runs(band.any(0)),3)
    while True:
        i=next((j for j,(a,b) in enumerate(C) if b-a<minw),None)
        if i is None or len(C)<2:return C
        a,b=C[i];j=1 if i==0 else i-1 if i==len(C)-1 or a-C[i-1][1]<C[i+1][0]-b else i+1
        x,y=C[j];C[j]=(min(a,x),max(b,y));C.pop(i)
def slice16(src,key,target_h,split_x=3350,outdir='sprites/kg',NF=16,cuts=None):
    a=np.array(Image.open(src).convert('RGB'));ai=a.astype(int)
    k0=magenta_fg(ai)                           # 定位用原始 mask
    k=ndimage.binary_erosion(k0,np.ones((3,3)))  # 抠边用腐蚀 mask
    A=np.dstack([a,(k*255).astype(np.uint8)])
    L=k0[:,:split_x]
    ROW=[(cuts[i],cuts[i+1]-1) for i in range(5)] if cuts else _merge(runs(L.any(1)),6)
    assert len(ROW)==5,(key,'行数',ROW)
    # 尺寸参考：朝下行待机帧 0
    y0,y1=ROW[2];C=_cols(L[y0:y1+1]);ys,_=np.where(L[y0:y1+1,C[0][0]:C[0][1]+1]);SC=target_h/(ys.max()-ys.min()+1)
    d=os.path.join(outdir,key);shutil.rmtree(d,ignore_errors=True);os.makedirs(d)
    meta={}
    for r in range(5):
        y0,y1=ROW[r];band=L[y0:y1+1];C=_cols(band)
        assert len(C)==NF,(key,r,len(C))
        bots=[np.where(band[:,C[c][0]:C[c][1]+1])[0].max() for c in range(8)];base=float(np.median(bots))
        rm=[]
        for c in range(NF):
            cx0,cx1=C[c];m=band[:,cx0:cx1+1];yy,xx=np.where(m)
            a1,a2,b1,b2=yy.min(),yy.max(),xx.min(),xx.max()
            cell=Image.fromarray(A[y0+a1:y0+a2+1,cx0+b1:cx0+b2+1],'RGBA')
            w=max(1,round(cell.width*SC));h=max(1,round(cell.height*SC))
            o=Image.new('RGBA',(w+PAD*2,h+PAD*2),(0,0,0,0));o.paste(px_shrink(cell,w,h),(PAD,PAD))
            nm=DIRS[r]+str(c);o.save(f'{d}/{nm}.png')
            mm=m[a1:a2+1,b1:b2+1];hh=mm.shape[0]
            uy,ux=np.where(mm[int(hh*.06):max(int(hh*.42),int(hh*.06)+2),:])
            ax=(float(np.median(ux)) if len(ux) else mm.shape[1]/2)*SC+PAD
            rm.append((nm,w,h,ax,(a2-base)*SC+PAD))
        dmed=float(np.median([t[4] for t in rm[:8]]));amed=float(np.median([t[3] for t in rm[:8]]))
        for ci,(nm,w,h,ax,dy) in enumerate(rm):
            dyr=round(dmed) if ci<8 else round(min(dmed+2,max(dmed-2,dy)))
            axr=round(min(amed+1.5,max(amed-1.5,ax))) if ci<12 else round(ax)   # 死亡帧躺倒，锚点不夹
            meta[nm]=[round(w/3,2),round(h/3,2),round(axr/3,4),round(dyr/3,4)]
    ys,xs=np.where(k0[:,split_x:])
    Image.fromarray(a[ys.min():ys.max()+1,split_x+xs.min():split_x+xs.max()+1]).save(f'{d}/face.png')
    return key,{"n":NF,"dirs":DIRS,"f":meta}
