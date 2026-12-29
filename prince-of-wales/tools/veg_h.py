# mean tree height of each Forest Service stand -> metres per 16 m sample, used where the canopy height map is blank over a real stand
import glob,numpy as np;from concurrent.futures import ProcessPoolExecutor
import veg_r;from veg_r import *
def job(f):
    P=Transformer.from_crs(4326,CRS,always_xy=True)
    F=[q for q in json.load(open(f))['features'] if q['geometry'] and (q['properties']['Mean_Height'] or 0)>=2];g=shapely.from_geojson([json.dumps(q['geometry']) for q in F],on_invalid='ignore')
    if not len(F):return None
    g=shapely.transform(g,lambda c:np.column_stack(P.transform(c[:,0],c[:,1])));b=shapely.total_bounds(g)
    c0=max(0,int((b[0]-X0)//RES)-1);c1=min(W,int((b[2]-X0)//RES)+3);r0=max(0,int((Y1-b[3])//RES)-1);r1=min(H,int((Y1-b[1])//RES)+3)
    if c1<=c0 or r1<=r0:return None
    a=rasterize([(p,int(min(60,round(q['properties']['Mean_Height'])))) for p,q in zip(g,F) if p is not None and not p.is_empty],out_shape=(r1-r0,c1-c0),transform=from_origin(X0+c0*RES-RES/2,Y1-r0*RES+RES/2,RES,RES),fill=0,dtype='uint8')
    i=np.flatnonzero(a);y,x=np.divmod(i,c1-c0);return (y+r0).astype('i4'),(x+c0).astype('i4'),a.ravel()[i]
if __name__=='__main__':
    V=np.zeros((H,W),'u1')
    with ProcessPoolExecutor(4) as x:
        for r in x.map(job,sorted(glob.glob('bio/veg/*.geojson'))):
            if r:V[r[0],r[1]]=r[2]
    np.save('out/vegh.npy',V);c=np.load('out/chm.npy',mmap_mode='r');v=np.load('out/veg2.npy',mmap_mode='r');s=np.s_[::3,::3];c,v,V=c[s],v[s],V[s]
    for k in range(1,11):
        q=((v&31)==k)&(c<255)&(V>0);print(k,'both',np.median(V[q]),np.median(c[q]*1.45),'where canopy map is blank',np.percentile(V[q&(c<3)],[10,50,90]) if (q&(c<3)).any() else '')
