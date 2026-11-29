"""Check runtime sprite packaging only; never runs combat or balance simulations."""
from pathlib import Path
import json
import numpy as np
from PIL import Image
ROOT=Path(__file__).resolve().parents[2]
def audit():
    result={}
    for family in ['sword','spear','bow','staff','scythe','tome','handheld']:
        folder=ROOT/'art/fx/player'/family
        meta=json.loads((folder/'manifest.json').read_text(encoding='utf-8'))
        for name,m in meta.items():
            im=Image.open(folder/m['file']).convert('RGBA');a=np.array(im)
            assert im.size==(256,64),(family,name,'size')
            assert set(np.unique(a[:,:,3]))<={0,255},(family,name,'alpha')
            assert len(np.unique(a[a[:,:,3]>0,:3],axis=0))<=4,(family,name,'palette')
            assert m['frames']==4 and len(m['extent'])==4,(family,name,'metadata')
            for i,e in enumerate(m['extent']):
                yy,xx=np.where(a[:,i*64:(i+1)*64,3]>0)
                assert len(xx),(family,name,i,'blank')
                b=list(map(int,[xx.min(),yy.min(),xx.max()+1,yy.max()+1]))
                assert b==e['bbox'],(family,name,i,'bbox',b,e['bbox'])
                margin=2 if family=='sword' else 4
                assert b[0]>=margin and b[1]>=margin and b[2]<=64-margin and b[3]<=64-margin,(family,name,i,'margin')
        result[family]={'sheets':len(meta),'frames':4*len(meta),'status':'PASS'}
    return result
if __name__=='__main__':
    result=audit()
    print(json.dumps(result,ensure_ascii=False,indent=2))
    print('TOTAL',sum(v['sheets'] for v in result.values()),'sheets;',sum(v['frames'] for v in result.values()),'frames')
