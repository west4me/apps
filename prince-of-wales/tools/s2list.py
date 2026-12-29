import re,json,urllib.request as u
from concurrent.futures import ThreadPoolExecutor
B='https://sentinel-cogs.s3.us-west-2.amazonaws.com/'
def get(p): return u.urlopen(B+p,timeout=30).read().decode()
jobs=[]
def ls(a):
    t,y,m=a;b,g=t
    return re.findall(r'<Prefix>(sentinel-s2-l2a-cogs/8/[^<]*_L2A/)</Prefix>',get(f'?prefix=sentinel-s2-l2a-cogs/8/{b}/{g}/{y}/{m}/&delimiter=/'))
def cc(p):
    n=p.split('/')[-2]
    try: j=json.loads(get(p+n+'.json'))['properties'];return j.get('eo:cloud_cover',100),j.get('s2:nodata_pixel_percentage',j.get('sentinel:data_coverage')),p
    except Exception as e: return 101,0,p
A=[(t,y,m) for t in [('U','NF'),('U','PF'),('U','NG'),('U','PG'),('V','NH'),('V','PH')] for y in range(2018,2027) for m in (6,7,8,9)]
with ThreadPoolExecutor(32) as ex:
    ps=[p for l in ex.map(ls,A) for p in l];r=sorted(ex.map(cc,ps))
json.dump(r,open('out/s2.json','w'))
for t in ('U/NF','U/PF','U/NG','U/PG','V/NH','V/PH'):
    print(t);[print('  ',*x) for x in [x for x in r if '/8/'+t in x[2]][:6]]
