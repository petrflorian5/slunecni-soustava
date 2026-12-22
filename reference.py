from skyfield.api import load, EarthSatellite, wgs84
import datetime as dt,json
ts=load.timescale(builtin=True)
name,a,b=open('assets/tle').read().strip().splitlines();sat=EarthSatellite(a,b,name,ts)
st=dt.datetime(2026,12,22,0,tzinfo=dt.timezone.utc);ref=[]
for n,lat,lon in [('Praha',50.075,14.438),('Brno',49.195,16.607),('Madrid',40.417,-3.704)]:
 site=wgs84.latlon(lat,lon);t,ev=sat.find_events(site,ts.from_datetime(st),ts.from_datetime(st+dt.timedelta(days=1)),altitude_degrees=0)
 out=[]
 for u,k in zip(t,ev):
  if k==1:continue
  t0=u.utc_datetime().timestamp()
  lo,hi=t0-5,t0+5
  for i in range(18):
   m=(hi+lo)/2;alt=(sat-site).at(ts.from_datetime(dt.datetime.fromtimestamp(m,dt.timezone.utc))).altaz()[0].degrees
   if (alt>0)==(k==0):hi=m
   else:lo=m
  out.append([int(k),round(m*1000)])
 ref.append([n,lat,lon,out])
print([(i[0],len(i[-1])) for i in ref]);json.dump(ref,open('assets/check','w'))
