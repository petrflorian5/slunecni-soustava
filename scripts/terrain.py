# Build only the optional maps of the Apollo 11 descent corridor.
# Run from the repository root with numpy, scipy, Pillow and curl.
from pathlib import Path
cache=Path('scratch/raw')
cache.mkdir(parents=True,exist_ok=True)
import os,subprocess,concurrent.futures as cf
from PIL import Image
os.chdir("scratch")
root="https://imbrium.mit.edu/DATA/SLDEM2015/TILES/FLOAT_IMG/SLDEM2015_512_00N_30N_000_045_FLOAT"
def fetch(t):
 f,u,*r=t
 if not os.path.exists(f) or os.path.getsize(f)<200: subprocess.run(['curl','-sSfL','--retry','2','--max-time','90',*r,u,'-o',f])
 print(f,os.path.getsize(f) if os.path.exists(f) else 'ERROR',flush=True)
rows=[('raw/sdem.lbl',root+'.LBL')]+[(f'raw/sdem{i}',root+'.IMG','-r',f'{(14632+i*96)*92160}-{(14728+i*96)*92160-1}') for i in range(7)]
rows+=[(f'raw/tile_{x}_{y}',f'https://trek.nasa.gov/tiles/Moon/EQ/LRO_WAC_Mosaic_Global_303ppd_v02/1.0.0/default/default028mm/8/{y}/{x}.jpg') for y in range(125,129) for x in range(286,316)]
pds='https://pds.lroc.im-ldi.com/data/LRO-L-LROC-5-RDR-V1.0/LROLRC_2001/DATA/'
site=pds+'SDP/NAC_DTM/APOLLO11/NAC_DTM_APOLLO11'
rows+=[('raw/dtm.tif',site+'.TIF'),
 ('raw/n1.img',site+'_M150368601_50CM.IMG','-r',f'{32500*16880}-{35700*16880-1}'),
 ('raw/n2.img',pds+'BDR/NAC_ROI/APOLLO11LOA/NAC_ROI_APOLLO11LOA_E004N0235_5M.IMG')]
with cf.ThreadPoolExecutor(6) as pool:list(pool.map(fetch,rows))
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter
import os
os.chdir('raw')
out='../../assets/'
km=1737400*np.pi/180
lon,lat=23.47297,.67408
def sample(a,x,y):
 return map_coordinates(a,[y,x],order=1,mode='nearest',output=np.float32)
def lev(a,w):
 m=a[a>0]
 p,q=np.percentile(m,[3,97])
 print(a.shape,p,q,np.median(m),np.sum(a<=0),flush=True)
 f=(np.maximum(a,p*.7)-p)/(q-p)
 f=np.where(a>0,f,.5)
 return np.clip(128+(f-gaussian_filter(f,90)) * w,40,227)
def web(img,n,q):
 Image.fromarray(np.uint8(img)).save(out+n+'.webp',quality=q,method=4)
a=np.asarray(Image.open('dtm.tif'))
cx=2374376.5+(lon-180)*15161.675212*np.cos(np.deg2rad(1));cy=18747.5-lat*15161.675212
z,x=(np.indices((1024,1024))-512)*2
near=sample(a,cx+x/2,cy+z/2)
print('DEM',cx,cy,near.min(),near.max(),near[512,512]);ref=near[512,512]
np.clip(np.round((near-ref)*100),-32767,32767).astype('<i2').tofile(out+'tranquility.dem')
a=np.vstack([np.fromfile('sdem'+str(i),dtype='<f4').reshape(-1,23040) for i in range(7)])
z,x=np.indices((320,4608))
z=(z-160)*112;x=(x-256)*120
far=sample(a,(lon+x/km)*512-.5,(30-lat+z/km)*512-.5-14632)*1000
print('SLDEM',far.min(),far.max(),far[160,256])
np.clip(np.rint((far-ref)*10),-32767,32767).astype('<i2').tofile(out+'mare.dem')
wac=Image.new('L',(7680,1024))
for j in range(125,129):
 for i in range(286,316):wac.paste(Image.open(f'tile_{i}_{j}'),((i-286)*256,(j-125)*256))
z,x=np.indices((512,6144))
z=(z-256)*70;x=(x-320)*90
far=sample(np.asarray(wac),((180+lon+x/km)/360*512-286)*256-.5,((90-lat+z/km)/180*256-125)*256-.5)
web(lev(far,72),'descent',93)
a=np.fromfile('n1.img',dtype='<i2').reshape(-1,8440)
cx=9497505.5+(lon-180)*60646.7008483*np.cos(np.deg2rad(1));cy=74989.5-lat*60646.7008483-32499
z,x=np.indices((2816,3840));z=(z-1408)/2;x=(x-1920)/2
print('ortho',cx,cy)
image=sample(a,cx+x*2,cy+z*2)
# Match illumination at large scales to the DEM, keep NAC texture contrast.
web(lev(image,66),'west',92)
a=np.fromfile('n2.img',dtype='<f4',offset=8344).reshape(-1,1043)
print(np.percentile(a,[0,15,50,100]))
web(lev(a[:2800],70),'mareNac',87)
