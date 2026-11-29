"""Build barracks props from whole connected silhouettes; Pillow/OpenCV/numpy.
Pair canvases retain one foot anchor and one scale for intact/broken appearances.
"""
from pathlib import Path
import cv2
import numpy as np
from PIL import Image
ROOT=Path(__file__).resolve().parents[2]
def main():
    rgb=np.array(Image.open(ROOT/'art/src/barracks_props_src.png').convert('RGB'))
    if rgb.shape[:2]!=(724,2172):raise ValueError('Expected 2172x724 source')
    a=rgb.astype(np.int16);mask=(np.minimum(a[:,:,1],a[:,:,2])-a[:,:,0]<=12).astype(np.uint8)
    n,labels,stats,centres=cv2.connectedComponentsWithStats(mask,8)
    seeds=np.array([240,740,1296,1870]);groups=[[] for _ in seeds]
    for k in range(1,n):groups[int(np.argmin(abs(seeds-centres[k,0])))].append(k)
    for first,name,height,anchor in [(0,'dummy',40,239),(2,'target',44,217)]:
        pointsets=[]
        for i in [first,first+1]:
            yy,xx=np.where(np.isin(labels,groups[i]));pointsets.append((yy,xx-i*543))
        top=min(y.min() for y,x in pointsets);base=584
        half=int(max(max(abs(x-anchor)) for y,x in pointsets))+2
        fullheight=base-int(top)+2;scale=height/(base-pointsets[0][0].min())
        size=(max(1,round(2*half*scale)),max(1,round(fullheight*scale)))
        for j,(yy,xx) in enumerate(pointsets):
            out=np.zeros((fullheight,2*half,4),np.uint8);dx=xx-anchor+half;dy=yy-int(top)
            out[dy,dx,:3]=rgb[yy,xx+(first+j)*543];out[dy,dx,3]=255
            im=Image.fromarray(out).resize(size,Image.Resampling.NEAREST)
            im.save(ROOT/'art/obj'/(name+('_b' if j else '')+'.png'))
    print('Built four binary-alpha barracks props with shared pair anchors.')
if __name__=='__main__':main()
