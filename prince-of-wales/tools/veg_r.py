# Forest Service existing-vegetation stands -> one byte per 16 m sample: type (low 5 bits), tree cover in 8 steps (high 3)
import glob,json,numpy as np,shapely,sys
from concurrent.futures import ProcessPoolExecutor
from rasterio.features import rasterize
from pyproj import Transformer
from common import *
CODE={k:i+1 for i,k in enumerate('WH SS SS-WH CE MC MHmix DC MS RA SS-RA AS TS LS WHB AHB BR/SV DEV WA'.split())}
P=None
def job(f):
    global P;P=P or Transformer.from_crs(4326,CRS,always_xy=True)
    F=[q for q in json.load(open(f))['features'] if q['geometry']];g=shapely.from_geojson([json.dumps(q['geometry']) for q in F],on_invalid='ignore')
    g=shapely.transform(g,lambda c:np.column_stack(P.transform(c[:,0],c[:,1])));b=shapely.total_bounds(g)
    c0=max(0,int((b[0]-X0)//RES)-1);c1=min(W,int((b[2]-X0)//RES)+3);r0=max(0,int((Y1-b[3])//RES)-1);r1=min(H,int((Y1-b[1])//RES)+3)
    if c1<=c0 or r1<=r0:return None
    v=[(p,CODE[q['properties']['VT_Code']]|(min(7,int((q['properties']['TreeCC_PCT'] or 0)/12.6))<<5)) for p,q in zip(g,F) if p is not None and not p.is_empty]
    a=rasterize(v,out_shape=(r1-r0,c1-c0),transform=from_origin(X0+c0*RES-RES/2,Y1-r0*RES+RES/2,RES,RES),fill=0,dtype='uint8')
    i=np.flatnonzero(a);y,x=np.divmod(i,c1-c0);return (y+r0).astype('i4'),(x+c0).astype('i4'),a.ravel()[i]
if __name__=='__main__':
    V=np.zeros((H,W),'u1');L=sorted(glob.glob('bio/veg/*.geojson'))
    with ProcessPoolExecutor(4) as x:
        for r in x.map(job,L):
            if r:V[r[0],r[1]]=r[2]
    np.save('out/veg.npy',V);t=V&31;m=np.load('out/main.npy');inv={v:k for k,v in CODE.items()}
    n=m.sum();print('island samples without a type: %.1f%%'%(100*(t[m>0]==0).mean()));[print(inv[k],'%.1f%%'%(100*(t[m>0]==k).sum()/n)) for k in inv]
    dem=np.load('out/dem2.npy',mmap_mode='r');chm=np.load('out/chm.npy',mmap_mode='r');s=np.s_[::4,::4]
    for k in inv:
        q=(t[s]==k)&(m[s]>0);z=dem[s][q];h=chm[s][q];h=h[h<255]
        if q.sum()>20:print(inv[k],'elev p10/50/90',np.percentile(z,[10,50,90]).round(),'height p50/90',np.percentile(h,[50,90]) if len(h) else '')
    # give the few island samples between stands the type of the nearest stand
    from scipy import ndimage as nd
    i=nd.distance_transform_edt(t==0,return_distances=False,return_indices=True)
    np.save('out/veg2.npy',np.where((t==0)&(m>0),V[i[0],i[1]],V))
