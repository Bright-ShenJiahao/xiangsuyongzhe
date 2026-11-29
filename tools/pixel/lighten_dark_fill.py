from PIL import Image
import sys
def fix(im):
    im=im.convert('RGBA'); W,H=im.size; P=im.load(); out=im.copy(); O=out.load()
    dk=lambda x,y: 0<=x<W and 0<=y<H and P[x,y][3]>0 and max(P[x,y][:3])<70
    op=lambda x,y: 0<=x<W and 0<=y<H and P[x,y][3]>0
    for y in range(H):
        for x in range(W):
            r,g,b,a=P[x,y]
            if a==0 or max(r,g,b)>=70: continue
            nb=[(x+i,y+j) for i in(-1,0,1) for j in(-1,0,1) if i or j]
            if not all(op(*n) for n in nb): continue          # 外描边保留
            if sum(dk(*n) for n in nb)<5: continue            # 内部细线保留
            # 大块近黑：按原色相提亮成深棕层次
            l=max(r,g,b); k=(l+52)/max(l,1) if l>8 else 0
            nr,ng,nbv=(r*k+30,g*k+18,b*k+10) if l>8 else (78,54,40)
            O[x,y]=(min(255,int(nr)),min(255,int(ng)),min(255,int(nbv)),a)
    return out
if __name__=='__main__':
    for f in sys.argv[1:]: fix(Image.open(f)).save(f)
