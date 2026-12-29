import glob,numpy as np,rasterio
from rasterio.warp import reproject,Resampling
from concurrent.futures import ThreadPoolExecutor
from common import *
out=np.zeros((H,W),'f4')
def one(f):
    a=np.full((H,W),-9999,'f4')
    with rasterio.open(f) as s: reproject(rasterio.band(s,1),a,dst_transform=TR,dst_crs=CRS,dst_nodata=-9999,resampling=Resampling.cubic,num_threads=1)
    return a
with ThreadPoolExecutor(4) as ex:
    for a in ex.map(one,sorted(glob.glob('raw/dem_*.tif'))):
        m=a>-900; out[m&(out==0)]=a[m&(out==0)]
np.save('out/dem.npy',out);print(out.min(),out.max(),(out>1).mean())
wc=np.zeros((H,W),'u1')
for f in glob.glob('raw/ESA*'):
    a=np.zeros((H,W),'u1')
    with rasterio.open(f) as s: reproject(rasterio.band(s,1),a,dst_transform=TR,dst_crs=CRS,resampling=Resampling.mode,num_threads=4)
    wc=np.where(wc==0,a,wc)
np.save('out/wc.npy',wc);print(np.unique(wc,return_counts=True))
