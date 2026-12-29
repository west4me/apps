import json,os,sys,numpy as np,rasterio
from rasterio.warp import reproject,Resampling
from concurrent.futures import ThreadPoolExecutor
from common import *
os.environ.update(AWS_NO_SIGN_REQUEST='YES',GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',CURL_CA_BUNDLE=os.path.expanduser('~/.ccr/ca-bundle.crt'))
R=32;w=NX*T//R;h=NY*T//R;tr=from_origin(X0,Y1,R,R)
r=json.load(open('out/s2.json'));sel=[]
for t in ('U/NF','U/PF','U/NG','U/PG','V/NH','V/PH'):
    c=[x for x in r if '/8/'+t in x[2] and x[0]<3 and x[2].split('/')[5] in '678' and int(x[2].split('/')[4])>=2020]
    seen=set();k=0
    for x in sorted(c,key=lambda x:x[0]+0.02*(x[1] or 0)):
        d=x[2].split('_')[2]
        if d in seen: continue
        seen.add(d);sel.append((t,x[2]));k+=1
        if k>=5: break
def one(a):
    t,p=a;o=np.zeros((3,h,w),'u1')
    try:
        with rasterio.open('/vsicurl/https://sentinel-cogs.s3.us-west-2.amazonaws.com/'+p+'TCI.tif') as s:
            d=s.read(out_shape=(3,2745,2745));T2=s.transform*s.transform.scale(4,4)
            reproject(d,o,src_transform=T2,src_crs=s.crs,src_nodata=0,dst_transform=tr,dst_crs=CRS,dst_nodata=0,resampling=Resampling.average)
        return o
    except Exception as e: print(p,e,flush=True)
with ThreadPoolExecutor(8) as ex: L=[o for o in ex.map(one,sel) if o is not None]
med=np.zeros((3,h,w),'u1')
for y in range(0,h,512):
    S=np.stack([o[:,y:y+512] for o in L]).astype('i4');lum=S.sum(1);lum[lum==0]=99999
    n=(lum<99999).sum(0);o=np.argsort(lum,0);k=np.clip((n-1)//3,0,None);i=np.take_along_axis(o,k[None],0)
    for c in range(3): med[c,y:y+512]=np.take_along_axis(S[:,c],i,0)[0]
np.save('out/s2rgb.npy',med)
from PIL import Image
Image.fromarray(np.moveaxis(med,0,2)).save('out/s2.png');Image.fromarray(np.moveaxis(med,0,2)[::3,::3]).save('out/s2_small.png');print(len(L),'ok')
