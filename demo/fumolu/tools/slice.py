from PIL import Image
import numpy as np, json, os, shutil
from scipy import ndimage
DIRS=['E','SE','S','NE','N'];PAD=2
QC=28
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
        R,G,B=ai[:,:,0],ai[:,:,1],ai[:,:,2]
        k=~(((R-G)>55)&((B-G)>55))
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
