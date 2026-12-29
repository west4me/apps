# spread leaf colour under the transparent parts so edges never go dark
from PIL import Image;import numpy as np;from scipy import ndimage as nd;import sys
for n,q in(('trees',88),('plants',86)):
    a=np.asarray(Image.open(n+'.png').convert('RGBA')).astype('f4');al=a[...,3:]/255;C=512;o=a.copy()
    for y in range(0,a.shape[0],C):
        for x in range(0,a.shape[1],C):
            s=np.s_[y:y+C,x:x+C];w=al[s][...,0];w=np.where(w>.5,w,0);acc=np.zeros((C,C,3));W=np.zeros((C,C));
            for g in(1.5,5,18,80):
                ww=nd.gaussian_filter(w,g);cc=np.stack([nd.gaussian_filter(a[s][...,k]*w,g) for k in range(3)],-1);m=(W<=1e-3)&(ww>1e-3);acc[m]=cc[m]/ww[m][:,None];W[m]=1
            m=w<.6;t=o[s][...,:3];t[m]=acc[m];print(n,x//C+y//C*(a.shape[1]//C),'cover %.2f'%(w>0).mean(),(cc.sum((0,1))/ww.sum()).round())
    Image.fromarray(o.clip(0,255).astype('u1'),'RGBA').save(f'../tex/{n}.webp',quality=q,exact=True,method=6)
    bg=Image.new('RGBA',(a.shape[1],a.shape[0]),(150,160,165,255));bg.alpha_composite(Image.fromarray(a.astype('u1'),'RGBA'));bg.convert('RGB').resize((a.shape[1]*3//4,a.shape[0]*3//4)).save(f'/tmp/{n}.png')
