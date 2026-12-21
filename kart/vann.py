"""Bake river profiles and banks at 40 m spacing without changing routes or landmarks."""
from pathlib import Path
import base64, heapq, json, math, sqlite3, struct

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
import shapely as sh
from vannnavn import save_names

root = Path(__file__).resolve().parents[1]
world = json.loads((root / 'src/kartdata.json').read_text(encoding='utf8'))
old = np.frombuffer(base64.b64decode(world['terrain']), '<u2').reshape(world['h'],world['w'])
kind = old >> 12
h, w = (d*2-1 for d in old.shape)
x0,z0 = world['x0'], world['z0']

def expand(a):
    return nd.zoom(a.astype('f'), (h/len(a),w/a.shape[1]),order=1)

# Rasterize the actual N50 polygons at 10 m before filtering. The extra width
# keeps narrow tributaries readable at the exaggerated scale of the scenery.
def channels():
    im = Image.new('L', (4*w,4*h))
    draw = ImageDraw.Draw(im)
    with sqlite3.connect(root/'kart/kirkepass-kartlag.gpkg') as db:
        for (b,) in db.execute('select geom from Elver'):
            part=sh.from_wkb(b[8+[0,32,48,48,64][(b[3]>>1)&7]:])
            for p in part.geoms:
                for i,r in enumerate([p.exterior,*p.interiors]):
                    xy=[(round((a-317230.88)/10-x0*4),round((7073916.23-b)/10-z0*4)) for a,b in r.coords]
                    draw.polygon(xy, 0 if i else 1)
    # Maximum over a 0.5-unit radius, then downsample.
    return nd.maximum_filter(np.asarray(im),5)[::4,::4].copy()

def field(mask,sigma):
    a=nd.distance_transform_edt(mask).astype('f')
    a-=nd.distance_transform_edt(~mask).astype('f')
    return nd.gaussian_filter(a,sigma)

river=channels()>0
near=expand(nd.maximum_filter(kind==3,3))>.05
river &= near
stream = field(river,.85)+.78
# Prevent the refined layer from erasing the plazas, pier or ferry approach.
for x,z,_ in list(world['points'].values())+[[*p,0] for p in world['piers']]:
    a,b=round(x-x0),round(z-z0)
    y,u=np.ogrid[b-9:b+10,a-9:a+10]
    sub=stream[b-9:b+10,a-9:a+10]
    np.minimum(sub,np.hypot(u-a,y-b)-5.55,out=sub)
sea=expand(kind==1)
lake=expand(kind==2)
still = field(sea+lake>=.5,1.02)-.38
# Union first, then smooth the distance a little at confluences.
shore=nd.gaussian_filter(np.maximum(still,stream),.45)
wet=shore>=0
running=(stream>still)&wet
level=(old&4095).astype('f')

def reference(mask):
    i,j=nd.distance_transform_edt(~mask,return_distances=False,return_indices=True)
    return expand(level[i,j])

# Compute distance to the lowest downstream outlet in each river component.
# This supplies direction on the long flat valley floors as well as on slopes.
elev=nd.gaussian_filter(reference(kind==3),2.2)
groups,n=nd.label(running,np.ones((3,3)))
outlets=nd.minimum_position(elev,groups,range(1,n+1))
potential=np.full(wet.shape,1e6)
queue=[(0,int(y),int(x)) for y,x in outlets]
for d,y,x in queue: potential[y,x]=0
while queue:
    d,y,x=heapq.heappop(queue)
    if d>potential[y,x]: continue
    for dx,dy in ((1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,1),(1,-1),(-1,-1)):
        a,b=y+dy,x+dx
        if not (0<=a<h and 0<=b<w and running[a,b]): continue
        m=d+math.hypot(dx,dy)/(1+.45*shore[a,b])
        if m<potential[a,b]:
            potential[a,b]=m
            heapq.heappush(queue,(m,a,b))
# Weighted slope of the potential inside the channel, ignoring neighbouring dry land.
def blur(a): return nd.gaussian_filter(a.astype('f'),1.95)
weight=blur(running)
p=blur(potential*running)/np.maximum(weight,1e-7)
dz,dx=np.gradient(p)
angle=np.rint(np.arctan2(-dz,-dx)*128/np.pi).astype('i2')%256
water_level=np.rint(np.where(running,elev,reference(kind==2))).astype('u2')
# Filtered corners may cover a dry sample. Classify those by the nearest
# original water instead of assigning them sea level in the mountains.
i,j=nd.distance_transform_edt((sea+lake)<.5,return_distances=False,return_indices=True)
type_id=np.where(running,3,np.where(lake[i,j]>sea[i,j],2,1))
code=np.clip(np.floor(shore*10)+32,0,63).astype('u1')
code[wet]|=(type_id[wet]<<6).astype('u1')

# Row spans skip dry land. One byte for the signed distance and surface
# type, two more for elevated water, one for current bearing on rivers.
data=bytearray()
for y,row in enumerate(code):
    edges=np.flatnonzero(np.diff(np.r_[False,row>0,False])).reshape(-1,2)
    for a,b in edges:
        data+=struct.pack('<HHH',y,a,b-a)
        for x in range(a,b):
            value=int(row[x])
            data.append(value)
            if value>=128: data+=struct.pack('<H',water_level[y,x])
            if value>=192: data.append(angle[y,x])
print('Channels',n,'wet samples',wet.sum(),'river',running.sum(),'bytes',len(data))
(root/'src/vann.json').write_text(json.dumps(base64.b64encode(data).decode()),encoding='ascii')

save_names(code,x0,z0)
