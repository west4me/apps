import numpy as np, rasterio
from rasterio.transform import from_origin
CRS='+proj=tmerc +lat_0=55.55 +lon_0=-132.9 +k=1 +x_0=0 +y_0=0 +ellps=GRS80 +units=m +no_defs'
T=4096; NX=34; NY=48; X0=-NX*T/2; Y1=NY*T/2; RES=16
W=NX*T//RES+1; H=NY*T//RES+1   # samples sit on tile corners
TR=from_origin(X0-RES/2,Y1+RES/2,RES,RES)
