import json,urllib.request,urllib.parse,concurrent.futures as cf,os
U='https://services1.arcgis.com/gGHDlz6USftL5Pau/ArcGIS/rest/services/Prince_of_Wales_Existing_Vegetation_2017_Feature_Layer/FeatureServer/2/query'
def get(**k):
    for i in range(6):
        try:return urllib.request.urlopen(U+'?'+urllib.parse.urlencode(k),timeout=90).read()
        except Exception as e: err=e
    raise err
import time,threading
ids=range(1,1025734);L=threading.Lock();last=[0]
def pace():
    with L:
        w=last[0]+1.06-time.time()
        if w>0:time.sleep(w)
        last[0]=time.time()
os.makedirs('bio/veg',exist_ok=True);S=2000
def job(a):
    f=f'bio/veg/{a}.geojson'
    if os.path.exists(f):return 0
    for i in range(8):
      pace();b=get(where=f'OBJECTID>={ids[a]} AND OBJECTID<={ids[min(a+S,len(ids))-1]}',outFields='VT_Code,Vegetation_Type,TreeCC_PCT,TPA_1ftTall,TPA_6inDBH,QMD_9inDBH,Tree_Size,Mean_Height',outSR=4326,geometryPrecision=5,maxAllowableOffset=0.00004,f='geojson')
      if b'"error"' not in b[:60]:break
      time.sleep(20)
    else: raise Exception(b[:200])
    open(f+'t','wb').write(b);os.rename(f+'t',f);return len(b)
with cf.ThreadPoolExecutor(8) as x: print(sum(x.map(job,range(0,len(ids),S)))/1e6,'MB')
open('veg.done','w').write('ok')
