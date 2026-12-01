import sys, numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from slice_white import load, comps
def run(path, nseed=15):
  a,fg=load(path); lab,cl=comps(fg,dil=2); H=a.shape[0]
  cl.sort(key=lambda c:-c['n']); seeds=cl[:nseed]; rest=cl[nseed:]
  for s in rest:
    cx=(s['x0']+s['x1'])/2; cy=(s['y0']+s['y1'])/2
    def d(c): dx=max(c['x0']-s['x1'],s['x0']-c['x1'],0); dy=max(c['y0']-s['y1'],s['y0']-c['y1'],0); return dx*dx+dy*dy*4
    c=min(seeds,key=d); c.setdefault('kids',[]).append(s)
  for c in seeds:
    for s in c.get('kids',[]): c['x0']=min(c['x0'],s['x0']);c['y0']=min(c['y0'],s['y0']);c['x1']=max(c['x1'],s['x1']);c['y1']=max(c['y1'],s['y1']);c['ids']+=s['ids']
  por=max(seeds,key=lambda c:(c['x0']>1750)*(c['y1']-c['y0']))
  fr=[c for c in seeds if c is not por]; fr.sort(key=lambda c:((c['y0']+c['y1'])/2>H/2, c['x0']))
  def img(c):
    sl=(slice(c['y0'],c['y1']),slice(c['x0'],c['x1'])); m=np.isin(lab[sl],c['ids'])&fg[sl]
    return Image.fromarray(np.dstack([a[sl],m*255]).astype(np.uint8),'RGBA')
  return [img(c) for c in fr], img(por), fr
def contact(F,P,out):
  W=sum(f.width+16 for f in F)+P.width; H=max(max(f.height for f in F),P.height)+20
  im=Image.new('RGB',(W,H),(70,70,85)); d=ImageDraw.Draw(im); x=0
  for i,f in enumerate(F+[P]): im.paste(f,(x,H-f.height),f); d.text((x+2,2),str(i),fill=(255,255,0)); x+=f.width+16
  im.save(out)
if __name__=='__main__':
  for p,o in zip(sys.argv[1::2],sys.argv[2::2]):
    F,P,_=run(p); print(p,len(F),[f.size for f in F],P.size); contact(F,P,o)
