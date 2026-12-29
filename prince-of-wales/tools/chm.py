import math,os,numpy as np,rasterio
from rasterio.warp import reproject,Resampling,transform_bounds
from rasterio.windows import from_bounds
from rasterio.transform import Affine
from concurrent.futures import ThreadPoolExecutor
from common import *
os.environ.update(AWS_NO_SIGN_REQUEST='YES',GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif',GDAL_HTTP_MULTIRANGE='YES',CURL_CA_BUNDLE=os.path.expanduser('~/.ccr/ca-bundle.crt'))
z=9
def tx(lon,lat): n=2**z; return int((lon+180)/360*n), int((1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n)
def qk(x,y): return ''.join(str((x>>i&1)+2*(y>>i&1)) for i in range(z-1,-1,-1))
x0,y0=tx(-133.95,56.45);x1,y1=tx(-131.9,54.64)
def one(q):
    if os.path.exists(f'tmp/{q}.npy'): return np.load(f'tmp/{q}.npy')
    u=f'/vsicurl/https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/alsgedi_global_v6_float/chm/{q}.tif'
    try:
        with rasterio.open(u) as s:
            f=8;a=s.read(1,out_shape=(s.height//f,s.width//f),resampling=Resampling.average)
            tr=s.transform*Affine.scale(s.width/a.shape[1],s.height/a.shape[0]);print(q,s.shape,s.dtypes,s.overviews(1),a.max(),flush=True)
            o=np.full((H,W),255,'f4');reproject(a.astype('f4'),o,src_transform=tr,src_crs=s.crs,dst_transform=TR,dst_crs=CRS,dst_nodata=255,resampling=Resampling.average);np.save(f'tmp/{q}.npy',o);return o
    except Exception as e: print(q,e,flush=True)
qs=[qk(x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)];print(qs)
res=np.full((H,W),255,'f4')
with ThreadPoolExecutor(6) as ex:
    for o in ex.map(one,qs):
        if o is not None: res=np.where(o<255,o,res)
np.save('out/chm.npy',res);print((res<255).mean(),np.percentile(res[res<255],[50,90,99]))
