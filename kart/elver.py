"""Rejoin N50 river fragments along NVE ELVIS centrelines. Run after vann.py.

The subset in elvelop.json stores local 40 m coordinates in downstream order.
Keep vann.json intact for the seeded scenery, and overlay only changed samples.
"""
import base64
import json
import struct
from pathlib import Path

import numpy as np
from scipy import ndimage as nd
import shapely as sh
from vannnavn import save_names

root = Path(__file__).resolve().parents[1]
src = root / 'src'
world = json.loads((src/'kartdata.json').read_text('utf8'))
w,h = world['w']*2-1, world['h']*2-1
x0,z0 = world['x0'],world['z0']
code = np.zeros((h,w),'B')
level = np.zeros((h,w),'<u2')
angle = np.zeros((h,w),'B')
raw = base64.b64decode(json.loads((src/'vann.json').read_text()))
i=0
while i < len(raw):
    y,x,n = struct.unpack_from('<HHH',raw,i)
    i+=6
    for a in range(x,x+n):
        v = code[y,a] = raw[i]
        i+=1
        if v >= 128:
            level[y,a] = struct.unpack_from('<H',raw,i)[0]
            i+=2
        if v >= 192:
            angle[y,a] = raw[i]
            i+=1

old = code.copy()
# Neighbours on the actual mesh diagonals. An opposite corner alone is not a join.
mesh = [[0,1,1],[1,1,1],[1,1,0]]
before,_ = nd.label(old>=64,mesh)
def anchor(point):
    x,z = point
    a,b = round(x)-x0,round(z)-z0
    cells = [(j,k) for j in range(b-3,b+4) for k in range(a-3,a+4) if code[j,k]>=64]
    return min(cells,key=lambda c:(c[1]+x0-x)**2+(c[0]+z0-z)**2)

lines = json.loads((root/'kart/elvelop.json').read_text('utf8'))
paths = []
for name,coords in lines:
    start,stop = anchor(coords[0]),anchor(coords[-1])
    assert start != stop, (name,coords[0],coords[-1])
    points = [[start[1]+x0,start[0]+z0],*coords,[stop[1]+x0,stop[0]+z0]]
    path = sh.remove_repeated_points(sh.LineString(points))
    paths.append(list(path.coords))
    # The sub-cell distances keep even a diagonal reach open through every triangle.
    a,b,c,d = path.bounds
    z,x = np.mgrid[int(b)-5:int(d)+6,int(a)-5:int(c)+6]
    pts = sh.points(x,z)
    width = 1.27 if name else 1.04
    # Narrow the channel between the flower shop and the road to Okkenhaug.
    # Leave a strip of bank on both sides, easing back to full width at each end.
    if name == 'Levangervassdraget' and a <= 24 <= c and b <= 12 <= d:
        width = np.minimum(width, .8 + .25*np.maximum(0, np.abs(z-15)-3))
    dist = sh.distance(path,pts)
    key = (z-z0,x-x0)
    prev = code[key]
    bank = np.clip(np.floor((width-dist)*10)+32,0,63).astype('B')
    new = (bank>=32)&(prev<64)
    mark = prev & 192
    mark[new] = 192
    code[key] = mark | np.maximum(prev&63,bank)
    along = sh.line_locate_point(path,pts[new])
    # Interpolate between the real bank/water levels, not the nearest unrelated lake.
    wet = (z[new]-z0,x[new]-x0)
    level[wet] = np.rint(np.interp(along,[0,path.length],[level[start],level[stop]]))
    u = sh.get_coordinates(sh.line_interpolate_point(path,np.maximum(along-1.8,0)))
    v = sh.get_coordinates(sh.line_interpolate_point(path,along+1.8))
    dx,dz = (v-u).T
    angle[wet] = np.rint(np.arctan2(dz,dx)*128/np.pi).astype(int)%256

after,_ = nd.label(code>=64,mesh)
for path in paths:
    assert after[anchor(path[0])] == after[anchor(path[-1])]
    # A route must also be wet at every point, not just connected by another river.
    points = np.asarray(sh.segmentize(sh.LineString(path), .1).coords)
    assert np.all(code[np.rint(points[:,1]-z0).astype(int),np.rint(points[:,0]-x0).astype(int)]>=64)
def groups(mask,labels):
    return len(np.unique(labels[mask>=192]))
print('River systems including lakes and sea:',groups(old,before),'->',groups(code,after))
print('Stretches',len(paths),'new wet samples',int(((old<64)&(code>=64)).sum()))
data = bytearray()
for y,row in enumerate(code!=old):
    edges = np.flatnonzero(np.diff(np.r_[False,row,False])).reshape(-1,2)
    for a,b in edges:
        data+=struct.pack('<HHH',y,a,b-a)
        for x in range(a,b):
            v = code[y,x]
            data.append(v)
            if v>=128: data+=struct.pack('<H',level[y,x])
            if v>=192: data.append(angle[y,x])
out = {'data':base64.b64encode(data).decode(),'paths':paths}
(src/'elver.json').write_text(json.dumps(out,separators=(',',':')),encoding='ascii')
save_names(code,x0,z0)
