import os,sys,shutil,fnmatch
out=sys.argv[1]
EX=['.git','dist','docs','tools','netlify','node_modules','.github','art/src','art/*audit*','art/*review*','art/*Preview*','art/flow_*','art/hero2','art/hero31*','art/compare_*','*.psd','*.md','*.py','*.sh','demo/zombie*','demo/wild*','demo/z3d','demo/z*.html','demo/lib/three*','demo/hd2d*','art/cav/*','demo/jobs.html','demo/career_reveal.html']
def bad(r): return r!='art/cav/cover.jpg' and any(fnmatch.fnmatch(r,e) for e in EX)
for root,ds,fs in os.walk('.'):
    rr=os.path.relpath(root,'.').replace('\\','/'); rr='' if rr=='.' else rr+'/'
    ds[:]=[d for d in ds if not bad(rr+d)]
    for f in fs:
        if bad(rr+f): continue
        d=os.path.join(out,rr); os.makedirs(d,exist_ok=True); shutil.copy2(os.path.join(root,f),d)

# 压缩：PNG 量化到 256 色（像素图基本无损，体积大幅下降），只在变小时替换
from PIL import Image
saved=0
for root,ds,fs in os.walk(os.path.join(out,'art')):
    for f in fs:
        if not f.endswith('.png'): continue
        p=os.path.join(root,f); a=os.path.getsize(p)
        if a<20000: continue
        try:
            im=Image.open(p); im.load()
            q=(im.convert('RGBA') if im.mode!='RGBA' else im).quantize(256,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE)
            t=p+'.q'; q.save(t,'PNG',optimize=True)
            if os.path.getsize(t)<a*.9: os.replace(t,p); saved+=a-os.path.getsize(p)
            else: os.remove(t)
        except Exception as e: pass
print('png saved MB',round(saved/1e6,1))

# webp 大图重新压缩（质量 82），音乐降到 80kbps，只在变小时替换
import subprocess
s2=0
for root,ds,fs in os.walk(out):
    for f in fs:
        p=os.path.join(root,f); a=os.path.getsize(p)
        if f.endswith('.webp') and a>60000:
            try:
                im=Image.open(p); im.load(); t=p+'.t.webp'; im.save(t,'WEBP',quality=74,method=6)
                if os.path.getsize(t)<a*.9: os.replace(t,p); s2+=a-os.path.getsize(p)
                else: os.remove(t)
            except Exception: pass
        elif f.endswith(('.mp3','.m4a')) and a>300000:
            t=p+'.t'+os.path.splitext(f)[1]
            if subprocess.run(['ffmpeg','-v','error','-y','-i',p,'-ac','2','-b:a','64k',t]).returncode==0 and os.path.getsize(t)<a*.9: os.replace(t,p); s2+=a-os.path.getsize(p)
            elif os.path.exists(t): os.remove(t)
print('webp/audio saved MB',round(s2/1e6,1))
