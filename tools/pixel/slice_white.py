import sys, numpy as np
from PIL import Image
from scipy import ndimage
def load(path):
  a=np.array(Image.open(path).convert('RGB')).astype(int)
  mn=a.min(2); mx=a.max(2); light=(mn>222)&(mx-mn<30)
  lab,_=ndimage.label(light); edge=set(np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]))-{0}
  bg=np.isin(lab,list(edge))
  pure=(mn>236)&(mx-mn<14); pl,_=ndimage.label(pure); sz=ndimage.sum(pure,pl,range(1,pl.max()+1))
  bg|=np.isin(pl,[i+1 for i,v in enumerate(sz) if v>=25])   # 封闭的纯白洞（腿间、刀弧内）
  for _ in range(2):   # 去掉贴着背景的浅色描边（原图白底的过渡色）
    edgep=ndimage.binary_dilation(bg)&~bg&(mn>200)&(mx-mn<40); bg|=edgep
  fg=~bg
  fg=ndimage.binary_opening(fg,iterations=1)
  return a,fg
def comps(fg,dil=10):
  lab,k=ndimage.label(ndimage.binary_dilation(fg,iterations=dil)); out=[]
  for i,o in enumerate(ndimage.find_objects(lab)):
    m=(lab[o]==i+1)&fg[o]; n=int(m.sum())
    if n<30: continue
    ys,xs=np.nonzero(m); out.append(dict(x0=o[1].start+xs.min(),y0=o[0].start+ys.min(),x1=o[1].start+xs.max()+1,y1=o[0].start+ys.max()+1,n=n,ids=[i+1]))
  return lab,out
def run(path):
  a,fg=load(path); lab,cl=comps(fg)
  med=np.median([c['n'] for c in cl]); big=[c for c in cl if c['n']>med*.2]; small=[c for c in cl if c['n']<=med*.2]
  for s in small:
    d=lambda c: max(c['x0']-s['x1'],s['x0']-c['x1'],0)**2+max(c['y0']-s['y1'],s['y0']-c['y1'],0)**2
    c=min(big,key=d)
    if d(c)<120**2: c['x0']=min(c['x0'],s['x0']);c['y0']=min(c['y0'],s['y0']);c['x1']=max(c['x1'],s['x1']);c['y1']=max(c['y1'],s['y1']);c['ids']+=s['ids']
    else: print('dropped fragment',s['x0'],s['y0'],s['n'])
  por=max(big,key=lambda c:(c['x0']>1750)*(c['y1']-c['y0']))
  fr=[c for c in big if c is not por]; H=a.shape[0]
  fr.sort(key=lambda c:((c['y0']+c['y1'])/2>H/2, c['x0']))
  def img(c):
    sl=(slice(c['y0'],c['y1']),slice(c['x0'],c['x1'])); m=np.isin(lab[sl],c['ids'])&fg[sl]
    return Image.fromarray(np.dstack([a[sl],m*255]).astype(np.uint8),'RGBA')
  return [img(c) for c in fr], img(por), [(c['x0'],c['y0'],c['x1'],c['y1']) for c in fr]
if __name__=='__main__':
  for p in sys.argv[1:]:
    F,P,b=run(p); print(p,len(F),[f.size for f in F],P.size)
