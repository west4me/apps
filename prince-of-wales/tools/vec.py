"""roads, trails, streams, lakes, buildings -> out/vec.pkl (projected, with elevations); also writes hydro-conditioned DEM"""
import warnings,pickle,sys,numpy as np,geopandas as gpd,pandas as pd,shapely
from collections import defaultdict,deque
from scipy import ndimage as nd
from shapely.geometry import LineString,Polygon,box
from rasterio.features import rasterize
from common import *
warnings.filterwarnings('ignore')
dem=np.load('out/dem.npy');G='nhd/NHD_H_19010103_HU8_GPKG.gpkg'
B=box(X0,Y1-NY*T,-X0,Y1)
wc=np.load('out/wc.npy');ar=gpd.read_file(G,layer='NHDArea').to_crs(CRS);ar=ar[ar.ftype==445]
lk0=gpd.read_file(G,layer='NHDWaterbody').to_crs(CRS);lk0=lk0[lk0.ftype==390]
so=rasterize(ar.geometry,out_shape=(H,W),transform=TR,dtype='u1')>0;lr=rasterize(lk0.geometry,out_shape=(H,W),transform=TR,dtype='u1')>0
sea=((dem<0.3)|(so&(dem<3.2))|((wc==80)&(dem<3.2)))&~(lr&(dem>0.3))
lab,n=nd.label(sea);sz=np.bincount(lab.ravel());sea=np.isin(lab,np.flatnonzero(sz>400)[1:] if sz[0]>400 else np.flatnonzero(sz>400))&(lab>0)
dem=np.where(sea,0,np.maximum(dem,0.05))
dem=np.where(sea,0,nd.gaussian_filter(dem,0.55))
land,_=nd.label(~sea);main=land==np.bincount(land[~sea]).argmax()
print('main island km2',main.sum()*RES*RES/1e6)
np.save('out/main.npy',main);np.save('out/sea.npy',sea)
def rc(x,y): return (Y1-np.asarray(y))/RES,(np.asarray(x)-X0)/RES
def samp(a,x,y,o=1):
    r_,c_=rc(x,y);r_=np.clip(r_,0,H-1.001);c_=np.clip(c_,0,W-1.001)
    if o==0: return a[np.rint(r_).astype(int),np.rint(c_).astype(int)]
    i=r_.astype(int);j=c_.astype(int);u=r_-i;v=c_-j
    return (a[i,j]*(1-v)+a[i,j+1]*v)*(1-u)+(a[i+1,j]*(1-v)+a[i+1,j+1]*v)*u
# ---- lakes
L=gpd.read_file(G,layer='NHDWaterbody').to_crs(CRS);L=L[L.ftype==390].explode(index_parts=False);L=L[L.area>900]
lakes=[]
lid=rasterize(((g,i+1) for i,g in enumerate(L.geometry)),out_shape=(H,W),transform=TR,dtype='int32',all_touched=False)
idx=np.arange(1,len(L)+1);q=nd.labeled_comprehension(dem,lid,idx,lambda v:np.percentile(v,25),float,np.nan)
for i,(g,nm) in enumerate(zip(L.geometry,L.gnis_name)):
    z=q[i]
    if np.isnan(z): c=g.representative_point();z=float(samp(dem,[c.x],[c.y])[0])
    lakes.append(dict(g=shapely.force_2d(g),z=round(float(z),1),name=nm if isinstance(nm,str) else None))
lev=np.concatenate([[0],[l['z'] for l in lakes]])
inl=lid>0;dem=np.where(inl,lev[lid],dem)
d,ix=nd.distance_transform_edt(~inl,return_indices=True)
near=(d>0)&(d<4);nl=lev[lid[ix[0],ix[1]]];dem=np.where(near&~sea,np.maximum(dem,nl+0.12+0.35*(d-0.5)),dem)
print('lakes',len(lakes),[ (l['name'],l['z'],round(l['g'].area/1e6,2)) for l in lakes if l['name'] and l['g'].area>1.5e6])
np.save('out/dem2.npy',dem.astype('f4'))
# ---- polyline helpers
def chaikin(p,k=2):
    for _ in range(k):
        if len(p)<3:return p
        a=p[:-1]*.75+p[1:]*.25;b=p[:-1]*.25+p[1:]*.75
        p=np.vstack([p[:1],np.stack([a,b],1).reshape(-1,2)[1:-1],p[-1:]])
    return p
def resample(p,step):
    s=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))];n=max(1,int(np.ceil(s[-1]/step)));t=np.linspace(0,s[-1],n+1)
    return np.c_[np.interp(t,s,p[:,0]),np.interp(t,s,p[:,1])],s[-1]/n
bd=nd.gaussian_filter(dem,1.6)
def lines(df):
    for g,a in zip(df.geometry,df.itertuples()):
        g=shapely.force_2d(g)
        for q in (g.geoms if g.geom_type.startswith('Multi') else [g]):
            p=np.asarray(q.coords);p=p[np.r_[True,np.hypot(*np.diff(p,axis=0).T)>0.01]]
            if len(p)>1: yield p,a
key=lambda p:(round(p[0]/3),round(p[1]/3))
# ---- roads
r=gpd.read_parquet('raw/roads.parquet').to_crs(CRS);r=r[(r.mtfcc_code!='L4165')&r.intersects(B)]
roads=[];nz={}
for p,a in lines(r):
    p,st=resample(chaikin(p),12);z=samp(bd,p[:,0],p[:,1])
    zz=nd.gaussian_filter1d(z,3.2,mode='nearest') if len(z)>3 else z
    z0=nz.setdefault(key(p[0]),float(zz[0]));z1=nz.setdefault(key(p[-1]),float(zz[-1]))
    s=np.arange(len(zz))*st;e=s[::-1];zz=zz+(z0-zz[0])*np.exp(-s/70)*(1-s/max(s[-1],1))+(z1-zz[-1])*np.exp(-e/70)*(1-e/max(s[-1],1))
    zz=np.maximum(zz,1.6);c={'S1200':0,'S1400':1}.get(a.mtfcc_code,2)
    roads.append(dict(p=p,z=zz,c=c,name=a.name if isinstance(a.name,str) else None))
print('roads',len(roads),sum(len(q['p']) for q in roads))
# ---- trails
t=gpd.read_parquet('raw/trails.parquet').to_crs(CRS);t=t[t.intersects(B)];trails=[]
for p,a in lines(t):
    p,st=resample(chaikin(p),8);trails.append(dict(p=p,z=samp(dem,p[:,0],p[:,1]),w=int(a.trailtype=='Water Trail'),name=a.name if isinstance(a.name,str) else None))
# ---- streams
F=gpd.read_file(G,layer='NHDFlowline').to_crs(CRS);F=F[F.ftype.isin([460,558,420])]
E=[];inn=defaultdict(list);out=defaultdict(list)
mn=nd.minimum_filter(dem,3)
for p,a in lines(F):
    if a.flowdir==0: pass
    L0=np.hypot(*np.diff(p,axis=0).T).sum();pp,st=resample(chaikin(p,1),12)
    if samp(sea,pp[:,0],pp[:,1],0).all(): continue
    i=len(E);u,v=(round(p[0][0]),round(p[0][1])),(round(p[-1][0]),round(p[-1][1]))
    zc=samp(dem,pp[:,0],pp[:,1])*.5+samp(mn,pp[:,0],pp[:,1])*.5
    E.append(dict(p=pp,L=L0/1000,u=u,v=v,name=a.gnis_name if isinstance(a.gnis_name,str) else None,z=zc,lk=samp(lid,pp[:,0],pp[:,1],0)>0,ft=a.ftype));out[u].append(i);inn[v].append(i)
deg={i:len(inn[e['u']]) for i,e in enumerate(E)};Q=deque(i for i,d in deg.items() if d==0);acc=np.zeros(len(E));order=[]
seen=np.zeros(len(E),bool)
while Q:
    i=Q.popleft();
    if seen[i]: continue
    seen[i]=True;order.append(i);e=E[i];o=out[e['v']]
    acc[i]+=e['L']
    for j in o:
        acc[j]+=acc[i]/len(o);deg[j]-=1
        if deg[j]==0:Q.append(j)
print('streams',len(E),'ordered',len(order),'max km',acc.max())
f={};
for i in order:
    e=E[i];s=min([f[k][-1] for k in inn[e['u']] if k in f] or [1e9]);f[i]=np.minimum.accumulate(np.r_[s,e['z']])[1:]
b={}
for i in order[::-1]:
    e=E[i];s=max([b[k][0] for k in out[e['v']] if k in b] or [-1e9]);b[i]=np.maximum.accumulate(np.r_[s,e['z'][::-1]])[1:][::-1]
streams=[]
for i in order:
    e=E[i]
    if acc[i]<0.7: continue
    z=np.where(e['lk'],e['z'],.5*f[i]+.5*b[i]);streams.append(dict(p=e['p'],z=z,w=float(np.clip(1.5*np.sqrt(acc[i]),1.2,45)),lk=e['lk'],name=e['name'],A=acc[i]))
print('kept',len(streams),sum(len(s['p']) for s in streams));big={}
for s in streams:
    if s['name']: big[s['name']]=max(big.get(s['name'],0),round(s['w'],1))
print(sorted(big.items(),key=lambda x:-x[1])[:15])
bl=gpd.read_parquet('raw/ov_building.parquet').to_crs(CRS);bs=[]
for g in bl.geometry:
    m=g.minimum_rotated_rectangle;c=np.asarray(m.exterior.coords);a=c[1]-c[0];b_=c[2]-c[1];la,lb=np.hypot(*a),np.hypot(*b_)
    if la<lb:a,la,lb=b_,lb,la
    if la<3 or lb<2.5: continue
    bs.append((m.centroid.x,m.centroid.y,la,lb,float(np.arctan2(a[1],a[0]))))
print('buildings',len(bs))
pickle.dump(dict(lakes=lakes,roads=roads,trails=trails,streams=streams,buildings=bs),open('out/vec.pkl','wb'))
