import pickle,json,gzip,struct,os,sys,shutil,numpy as np
from collections import defaultdict
from scipy import ndimage as nd
from shapely.geometry import box
from shapely import affinity
from rasterio.features import rasterize
from concurrent.futures import ProcessPoolExecutor
from common import *
OUT='../data'
dem=np.load('out/dem2.npy',mmap_mode='r');sea=np.load('out/sea.npy',mmap_mode='r');main=np.load('out/main.npy',mmap_mode='r')
veg=np.load('out/veg2.npy',mmap_mode='r');chm=np.load('out/chm.npy',mmap_mode='r');vh=np.load('out/vegh.npy',mmap_mode='r');wc=np.load('out/wc.npy',mmap_mode='r');V=pickle.load(open('out/vec.pkl','rb'))
PAD=60;n=T//RES
def cover(h,w,z,v=None):
    h=np.where(h==255,np.where(w==10,14,0),h)
    k=(np.clip(np.rint(nd.gaussian_filter(h,.6)*1.45/3),0,15)*2).astype('u1')   # tree height in 1.5 m units, 3 m steps
    ty=np.full(k.shape,2,'u1')                                   # 2 muskeg / open wet ground
    ty[w==10]=1;ty[w==20]=1                                      # 1 brush, young clearcut
    ty[(w==30)&(z<4)]=3                                          # 3 tide flat meadow
    ty[(z>560)&(w!=10)]=4                                        # 4 alpine heath
    ty[w==60]=5;ty[w==50]=6;ty[w==70]=7;ty[w==80]=0
    if v is not None:                                            # the Forest Service stand map wins where it speaks
        t=v&31;b=(z<4)&((t==14)|(t==13)|(t==12));ty[(t==13)|(t==14)|(t==7)|(t==5)]=2;ty[((t==13)|(t==14)|(t==12))&(z>480)]=4;ty[(t==11)|(t==8)|((t==12)&(z<=480))]=1;ty[t==16]=5;ty[b]=3
    return np.where(k>=2,k,32+ty).astype('u1')
def tall(h,m):                                                      # where the height map is blank but the stand map has trees, use the stand's mean height
    h=np.where(h==255,0,h).astype('f4');g=np.random.default_rng(3).random(h.shape)
    return np.where((h*1.45<3.5)&(m>=4),m/1.45*(.7+.6*g),h)
def runs(P,Z,bx,ok=None):
    x0,y0,x1,y1=bx;i=(P[:,0]>x0-PAD)&(P[:,0]<x1+PAD)&(P[:,1]>y0-PAD)&(P[:,1]<y1+PAD)
    if ok is not None:i&=ok
    if not i.any(): return
    i=nd.binary_dilation(i);d=np.diff(np.r_[0,i.astype(int),0])
    for a,b in zip(np.flatnonzero(d==1),np.flatnonzero(d==-1)):
        if b-a>1:
            q=np.rint(np.c_[P[a:b,0]-x0,y1-P[a:b,1],Z[a:b]]*10).astype(int)
            yield np.vstack([q[:1],np.diff(q,axis=0)]).ravel().tolist()
def binit(items,fn):
    g=defaultdict(list)
    for k,it in enumerate(items):
        a,b,c,d=fn(it)
        for i in range(int((a-PAD-X0)//T),int((c+PAD-X0)//T)+1):
            for j in range(int((Y1-d-PAD)//T),int((Y1-b+PAD)//T)+1): g[i,j].append(k)
    return g
bb=lambda o:(*o['p'].min(0),*o['p'].max(0))
names=[];ni={}
def nm(s):
    if not s: return -1
    s=' '.join(w if any(c.isdigit() for c in w) else w.capitalize() if w.isupper() else w for w in s.split()).replace('Port Street Nicholas','Port Saint Nicholas')
    if s not in ni: ni[s]=len(names);names.append(s)
    return ni[s]
for k in ('roads','trails','streams','lakes'):
    for o in V[k]: o['n']=nm(o['name'])
IR=binit(V['roads'],bb);IT=binit(V['trails'],bb);IS=binit(V['streams'],bb);IL=binit(V['lakes'],lambda l:l['g'].bounds);IB=binit(V['buildings'],lambda b:(b[0],b[1],b[0],b[1]))
zz=lambda r:((r<<1)^(r>>15)).astype('u2')
def enc16(a):
    a=a.astype('i4');r=a.copy();r[1:,1:]=a[1:,1:]-a[1:,:-1]-a[:-1,1:]+a[:-1,:-1];r[0,1:]=np.diff(a[0]);r[1:,0]=np.diff(a[:,0])
    u=zz(r.astype('i2'));return (u&255).astype('u1').tobytes()+(u>>8).astype('u1').tobytes()
def tile(ij):
    i,j=ij;s=np.s_[j*n:j*n+n+1,i*n:i*n+n+1];z=np.asarray(dem[s]);x0=X0+i*T;y1=Y1-j*T;bx=(x0,y1-T,x0+T,y1)
    m=10;r0,c0=j*n-m,i*n-m;R=np.clip(np.arange(r0,r0+n+1+2*m),0,H-1);C=np.clip(np.arange(c0,c0+n+1+2*m),0,W-1)
    k=4;sm=nd.zoom(np.asarray(sea)[np.ix_(R,C)].astype('f4'),((len(R)-1)*k+1)/len(R),order=1,grid_mode=False)>.5
    ls=[V['lakes'][q] for q in IL.get((i,j),[])]
    if ls: sm|=rasterize([l['g'] for l in ls],out_shape=sm.shape,transform=from_origin(X0+c0*RES-2,Y1-r0*RES+2,4,4))>0
    sd=(nd.distance_transform_edt(~sm)-nd.distance_transform_edt(sm))*4 if sm.any() and not sm.all() else np.full(sm.shape,127. if not sm.any() else -127.)
    sd=np.clip(np.rint(sd[::k,::k][m:-m,m:-m]),-70,70).astype('i1')
    vg=np.asarray(veg[s]);cv=cover(tall(np.asarray(chm[s]),np.asarray(vh[s])),np.asarray(wc[s]),z,vg)
    v=dict(r=[],t=[],s=[],l=[],b=[])
    for q in IR.get(ij,[]):
        o=V['roads'][q];v['r']+=[[o['c'],o['n'],p] for p in runs(o['p'],o['z'],bx)]
    for q in IT.get(ij,[]):
        o=V['trails'][q]
        if not o['w']: v['t']+=[[o['n'],p] for p in runs(o['p'],o['z'],bx)]
    for q in IS.get(ij,[]):
        o=V['streams'][q];v['s']+=[[int(max(12,o['w']*8)),o['n'],p] for p in runs(o['p'],o['z'],bx,~o['lk'])]
    for l in []:
        g=l['g'].buffer(9).simplify(2.5).intersection(box(*bx))
        for h in getattr(g,'geoms',[g]):
            if h.geom_type!='Polygon' or h.area<50: continue
            q=np.rint((np.asarray(h.exterior.coords)[:-1]-[x0,y1])*[10,-10]).astype(int);v['l'].append([round(l['z']*10),l['n'],np.vstack([q[:1],np.diff(q,axis=0)]).ravel().tolist()])
    for q in IB.get(ij,[]):
        b=V['buildings'][q]
        if x0<=b[0]<x0+T and y1-T<b[1]<=y1: v['b'].append([round(b[0]-x0,1),round(y1-b[1],1),round(b[2],1),round(b[3],1),round(b[4],2)])
    h=enc16(np.rint((z+10)*5));sb=np.diff(sd.astype('i2'),axis=1,prepend=0).astype('u1').tobytes();js=json.dumps(v,separators=(',',':')).encode()
    d=struct.pack('<4I',len(h),len(sb),cv.size,len(js))+h+sb+cv.tobytes()+vg.tobytes()+js
    c=gzip.compress(d,9);open(f'{OUT}/t/{i}_{j}.bin','wb').write(c)
    return len(c),[len(gzip.compress(x)) for x in (h,sb,cv.tobytes(),js,vg.tobytes())]
if __name__=='__main__':
    shutil.rmtree(OUT+'/t',ignore_errors=True);os.makedirs(OUT+'/t')
    mm=nd.maximum_filter(np.asarray(main[::8,::8]),7)
    ts=[(i,j) for i in range(NX) for j in range(NY) if mm[j*32:j*32+33,i*32:i*32+33].any()]
    with ProcessPoolExecutor(4) as ex: R=list(ex.map(tile,ts,chunksize=8))
    print(len(ts),'tiles MB',sum(r[0] for r in R)/1e6,np.sum([r[1] for r in R],0)/1e6)
    # overview, 64 m
    o=nd.uniform_filter(np.asarray(dem),3)[::4,::4];o=np.where(sea[::4,::4],0,o);cv=cover(nd.uniform_filter(tall(chm[:],vh[:]),3)[::4,::4],wc[::4,::4],o,veg[::4,::4])
    lk=rasterize([l['g'] for l in V['lakes'] if l['g'].area>20000],out_shape=o.shape,transform=from_origin(X0-32,Y1+32,64,64),fill=0)>0
    cv[lk]=63;cv[sea[::4,::4]]=62;h=enc16(np.rint(o+10));open(OUT+'/over.bin','wb').write(gzip.compress(h+cv.tobytes(),9))
    print('over',o.shape,os.path.getsize(OUT+'/over.bin')/1e6)
    def simp(o,tol,mn=0):
        from shapely.geometry import LineString
        L=LineString(o['p']);
        if L.length<mn: return None
        q=np.rint((np.asarray(L.simplify(tol).coords)-[X0,Y1])*[.1,-.1]).astype(int);return np.vstack([q[:1],np.diff(q,axis=0)]).ravel().tolist()
    S=lambda k,t,mn,f:[[o.get('c',0),o['n'],p] for o in V[k] if f(o) and (p:=simp(o,t,mn))]
    towns=[('Hollis',-132.6369,55.4850),('Craig',-133.1483,55.4764),('Hydaburg',-132.8277,55.2075),('Thorne Bay',-132.5268,55.6855),('Klawock',-133.0971,55.5524),('Kasaan',-132.4026,55.5395),('Naukati Bay',-133.2070,55.8703),('Whale Pass',-133.1262,56.1180),('Coffman Cove',-132.8279,56.0140),('Point Baker',-133.6211,56.3528),('Port Protection',-133.6086,56.3214)]
    from pyproj import Transformer
    P=Transformer.from_crs(4326,CRS,always_xy=True)
    meta=dict(T=T,NX=NX,NY=NY,X0=X0,Y1=Y1,tiles=[f'{i}_{j}' for i,j in ts],names=names,
      towns=[[t[0],*[round(c) for c in P.transform(t[1],t[2])]] for t in towns],
      lakes=[[l['n'],round(l['g'].representative_point().x),round(l['g'].representative_point().y),round(l['g'].area/1e4),l['z']] for l in V['lakes'] if l['n']>=0],
      roads=S('roads',22,150,lambda o:True),trails=S('trails',15,0,lambda o:not o['w']),routes=S('trails',15,0,lambda o:o['w']),rivers=S('streams',30,0,lambda o:o['w']>9))
    open(OUT+'/meta.json.gz','wb').write(gzip.compress(json.dumps(meta,separators=(',',':')).encode(),9));print('meta',os.path.getsize(OUT+'/meta.json.gz')/1e6)

# color picture of the island for the map and distant land
from PIL import Image as _I
_a = np.asarray(_I.open('out/s2.png').convert('RGB').resize((2176, 3072), _I.LANCZOS)).astype('f4')
_I.fromarray((255 * np.clip(_a / 150, 0, 1) ** .8).astype('u1')).save(OUT + '/sat.webp', quality=72)
