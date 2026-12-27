# убирает тень на месте стёртых бровей: низкие частоты там подтягиваются к уровню лба
import json,numpy as np
from PIL import Image,ImageFilter,ImageDraw
L=np.array(json.load(open('/tmp/k/thph.json')))
m=(L[:,0]>.05)&(L[:,0]<.72)&(L[:,1]>-.20)&(L[:,1]<.03)&(L[:,3]<.5); print(m.sum(), L[m][:,2].min(),L[m][:,2].max(),L[m][:,3].min(),L[m][:,3].max())
N=1024; M=Image.new('L',(N,N),0); d=ImageDraw.Draw(M)
for u,v in L[m][:,2:]: d.ellipse([u*N-16,v*N-12,u*N+16,v*N+12],fill=255)
w=np.asarray(M.filter(ImageFilter.GaussianBlur(9)),float)[...,None]/255
def lp(a,r): return np.stack([np.asarray(Image.fromarray(a[...,c].astype('u1')).filter(ImageFilter.GaussianBlur(r)),float) for c in range(3)],-1)
f=(L[:,0]<.6)&(L[:,1]>.12)&(L[:,1]<.4)&(L[:,3]<.5); F=(L[f][:,2:]*N).astype(int)
for k in ['y','y2','m','s','o','a','am','fy','fm','fs','fa']:
    im=Image.open(f'k_{k}.webp').convert('RGB'); a=np.asarray(im,float); t=np.median(a[F[:,1].clip(0,N-1),F[:,0].clip(0,N-1)],0); b=lp(a,12)
    s=1 if k in('y','y2','m','s','fy','fm','fs') else .6
    g=np.clip(t/b,1,1.6); o=a*(1+(g-1)*w*s*.9); print(k,t.round(),'сдвиг',(o-a).max().round())
    Image.fromarray(o.clip(0,255).astype('u1')).save(f'k_{k}.webp',quality=88,method=6)
