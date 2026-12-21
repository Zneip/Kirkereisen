"""Bake Kartverkets GeoTIFF + N50 til ett lokalt spillkart. Kjør med Python fra prosjektroten."""
import base64, heapq, io, json, math, sqlite3
from pathlib import Path

import numpy as np
import shapely as sh
from scipy import ndimage as nd
from PIL import Image, ImageDraw

root = Path(__file__).resolve().parents[1]
folder = root / "kart"
db = sqlite3.connect(folder / "kirkepass-kartlag.gpkg")
tif = Image.open(folder / "kirkepass-relieff-40m.tif")
_, _, _, left, top, _ = tif.tag_v2[33922]
assert tif.tag_v2[33550][:2] == (40, 40)
X0, Z0, N, M = -1024, -400, 1281, 501
# x,z øst/sør med origo ved Levanger kirke. Ett rutenettsteg er 80 m.
east, north = 317230.88, 7073916.23
z, x = np.mgrid[:M,:N] * 2
x += X0
z += Z0
def coord(e,n):
    return (round((e - east)/40,2),round((north-n)/40,2))
def pixel(p):
    return round((p[0]-X0)/2),round((p[1]-Z0)/2)
def layer(name):
    for _,blob,*data in db.execute('SELECT * FROM '+name):
        offset = 8 + [0,32,48,48,64][(blob[3]>>1)&7]
        yield sh.from_wkb(blob[offset:]),data

def raster(name, width=0):
    im = Image.new("I",(N,M),0)
    draw = ImageDraw.Draw(im)
    for g,p in layer(name):
        for sub in g.geoms:
            if width:
                draw.line([pixel(coord(*q)) for q in sub.coords],1,width=width)
            elif sub.area > 12000 or name != 'Innsjoer':
                value = int(p[-1] or 0)+1 if name == 'Innsjoer' else 1
                for ring in [sub.exterior,*sub.interiors]:
                    draw.polygon([pixel(coord(*q)) for q in ring.coords],value if ring.is_ccw == sub.exterior.is_ccw else 0)
    return np.asarray(im)

raw = np.array(tif,dtype=float)
source = [(top-north)/40 + z - .5, (east-left)/40 + x - .5]
valid = raw != -9999
height = nd.map_coordinates(np.where(valid,raw,0),source,order=1)
mask = nd.map_coordinates(valid.astype(float),source,order=1)
height /= np.maximum(.01,mask)
# Manglende høyde utenfor kommunegrensen skal ikke dra et høyfjellsvann
# ned til havnivå under utjevningen. Behold masken for spillgrensen.
missing=mask<.3
source_row,source_col=nd.distance_transform_edt(missing,return_distances=False,return_indices=True)
height[missing]=height[source_row[missing],source_col[missing]]
sea = raster("Fjord") > 0
lake = raster("Innsjoer")
river = raster("Elver") > 0
highway = raster("Nummererte_veger",1) > 0
# 0 land, 1 fjord, 2 innsjø, 3 elv, 4 utenfor utsnitt, 5 Ytterøy
kind = np.select([sea, lake>0, river,mask<.3],[1,2,3,4],default=0)
height = np.where(lake>1,lake-1,height)
height = nd.gaussian_filter(height, .95)
height[river] = np.maximum(0,nd.minimum_filter(height,3)[river]-2)
height[lake>1] = lake[lake>1]-1
height[sea] = 0
height = np.maximum(height,0)

def disc(cx,cz,r):
    return (x-cx)**2 + (z-cz)**2 <= r*r

# Gi sentrum plass til gater og brygge. Behold fjorden og Eidsbotn på hver side.
urban = (x>=-19)&(x<=51)&(z>=-14)&(z<=30)
kind[urban] = 0
height[urban] = 7
piers = [[-8,-14],[-148,-156]]
sailing = [[-8,-18],[-6,-34],[-8,-58],[-14,-68],[-146,-146],[-148,-152]]
channel = Image.new('L',(N,M))
ImageDraw.Draw(channel).line([pixel(p) for p in sailing],255,width=5)
wet = np.asarray(channel)>0
kind[wet]=1
height[wet]=0
for i,(cx,cz) in enumerate(piers):
    dz = (z-cz)*(1 if not i else -1)
    apron = (abs(x-cx)<6)&(dz>=0)&(dz<=7)
    kind[apron]=0
    height[apron]=1
    wet = (abs(x-cx)<6)&(dz<0)&(dz>=-7)
    kind[wet]=1
    height[wet]=0

points = {}
for f in [folder/'kirkepass-14-reisemal.geojson',folder/'kirkepass-5-poi.geojson']:
    for ft in json.loads(f.read_text(encoding='utf-8'))['features']:
        p = ft['properties']
        points[p['navn']] = [*coord(p['ost_25833'],p['nord_25833']),p['terreng_moh']]
points['Levanger kapell'][:2] = [42,13.4]
# Spilleren går østover gjennom Kirkegata. Kapellet står på sørsiden.
peak=np.hypot(x-253.66,z-275.63)
height += (735-height)*np.clip((9-peak)/7,0,1)
for name,(cx,cz,h) in points.items():
    r = {'Levanger kirke': 8, 'Frosta kirke': 10}.get(name,5)
    delta = np.hypot(x-cx,z-cz)
    weight = np.clip((r+5-delta)/5,0,1)
    height += (h-height)*weight
    kind[delta<=r+1]=0
labels,_ = nd.label(kind==0)
isle = labels[pixel(points['Ytterøy kirke'])[::-1]]
assert isle and labels[pixel([-148,-158])[::-1]]==isle
kind[labels==isle]=5
# Landforbindelse mellom de to målene på Tautra er smalere enn spillrutenettet.
neck = (x>=-858)&(x<=-852)&(z>=398)&(z<=422)
# Støtt hele bredden av veien ved starten foran klosterruinen.
neck |= disc(-859,401,4.25)
kind[neck]=0
height[neck]=np.maximum(3,height[neck])

# Søk en sammenhengende tursti med preferanse for N50-veger og slakt terreng.
cost = 1 + np.minimum(nd.distance_transform_edt(~highway)*.33,1.25)
cost += np.where(kind==4,500,np.where((kind>0)&(kind<4),np.where(highway,1,16),0))
for cx,cz,h in points.values():
    cost[disc(cx,cz,4.5)] += 200

def route(a,b):
    src,dst = pixel(a),pixel(b)
    queue = [(0,0,src)]
    prev,seen = {},{src:0}
    while queue:
        _,d,u = heapq.heappop(queue)
        if u==dst: break
        if d!=seen[u]:continue
        j,i=u
        for v in [(j-1,i),(j+1,i),(j,i+1),(j,i-1),(j+1,i+1),(j+1,i-1),(j-1,i-1),(j-1,i+1)]:
            k,l=v
            if not 0<=k<N or not 0<=l<M:continue
            total=d+cost[l,k]*math.dist(u,v)+abs(height[l,k]-height[i,j])*.042
            if total>=seen.get(v,1e20):continue
            prev[v],seen[v]=u,total
            heapq.heappush(queue,(total+math.dist(v,dst),total,v))
    path=[dst]
    while path[-1]!=src:path.append(prev[path[-1]])
    original=sh.LineString([(X0+2*j,Z0+2*i) for j,i in reversed(path)])
    line=original.simplify(1.85)
    if any(line.distance(sh.Point(px,pz)) < 4.1 for px,pz,_ in points.values()):
        line=original.simplify(.55)
    return [a,*[list(p) for p in list(line.coords)[1:-1]],b]

def front(name):
    cx,cz,_=points[name]
    return [cx,round(cz+(8 if name=='Levanger kirke' else 5.4),2)]
def path(*names):
    pts=[front(p) if isinstance(p,str) else p for p in names]
    return [pts[0]]+[p for a,b in zip(pts,pts[1:]) for p in route(a,b)[1:]]

skogn = [-134,108]
a = [front('Tautra klosterruin'),[-854,403],[-854,413],[-798,414]] + path([-790,414],'Frosta kirke','Åsen kirke',skogn,'Alstadhaug kirke',[-8,34])
b = path([106,-20],'Vinne kirke','Stiklestad kirke','Vuku kirke','Vera kirke')
main = a + [[-3.6,30],[-3.6,19],[0,8],[9,8],[26,8],[42,8],[50,-14]] + b
roads = [main, [[-854,413],[-854,420],front('Klokketårnet på Tautra')], path('Logtun kirke','Frosta kirke'),path(skogn,'Ekne kirke','Klokketårnet på Gevik'),
         path(skogn,'Markabygd kirke','Åsen kirke'),[[44,23]]+path([64,32],'Munkeby klosterruin','Okkenhaug kirke','Vinne kirke'),
         path('Stiklestad kirke',[240,-126],'Vinne kirke'),path([-148,-161],'Ytterøy kirke'),
         [[-148,-156],[-148,-161]],[[-8,-14],[-8,8],[0,8]],[[9,8],[9,-3],[26,-3],[26,8]],
         [[26,8],[26,20],[44,23]]]
# Sett inn avkjørselen på veien fra Stiklestad uten å flytte andre kryss.
cx,cz,_ = points['Verdalsøra kapell']
line=sh.LineString(roads[6][3:5])
exit_point=list(line.interpolate(line.project(sh.Point(cx,cz))).coords[0])
roads[6].insert(4,exit_point)
roads.append([exit_point,front('Verdalsøra kapell')])
# Fv. 6818 er delt ved kommunegrensen. Klipp den sammenslåtte N50-linjen
# ved Ekne, og knytt den til eksisterende veikryss på begge sider.
from shapely.ops import substring
parts=[line for g,fields in layer('Nummererte_veger') if fields[-1]==6818 for line in g.geoms]
road=max(sh.get_parts(sh.line_merge(sh.MultiLineString(parts))),key=lambda r:r.length)
junction=main[12]
to_map=lambda p:sh.Point(east+40*p[0], north-40*p[1])
segment=substring(road,road.project(to_map(roads[3][16])),road.project(to_map(junction)))
link=[roads[3][16]]
for q in list(segment.simplify(71).coords)[1:-1]:
    p=list(coord(*q))
    if math.dist(p,link[-1])>3.4 and math.dist(p,junction)>4:link.append(p)
roads.append(link+[junction])
distance = sh.LineString(main).length
print('Hovedrute',round(distance,1),'enheter',round(distance/6.9,1),'sekunder')
for p in roads: print(p[0],p[-1],len(p))
# Kommunegrensen kuttet strandlinjen ved Hovatnet. Åpne en avrundet
# landstripe med de interpolerte høydene, uten å endre vann eller veier.
# Type 6 er land som den opprinnelige skogsgeneratoren skal hoppe over.
strand = ((x+198)/97)**2 + ((z-470)/30)**2 <= 1
# Ved Leksdalsvatnet møter kommunegrensen nordbredden. Behold vannet
# og åpne bare terreng som tidligere var utenfor spillområdet.
nordenden = ((x-412)/40)**2 + ((z+350)/36)**2 <= 1
kind[(kind == 4) & (strand | nordenden)] = 6
# 12 laveste bit gir høyde i halve meter. Veiene og bryggene følger samme terreng i JS.
data = ((kind<<12) + np.rint(height*2)).astype('<u2')
def encode(b):return base64.b64encode(b).decode()
# Fargelegg oversiktskartet fra samme høydedata.
dz,dx=np.gradient(height)
shade = np.clip((dx+dz)*1.4,-32,32)
rgb=np.array([146,198,106])+np.minimum(height[:,:,None]/600,1)*[51,-16,46]+shade[:,:,None]
rgb[kind==4]=[210,217,181]
rgb[(kind>0)&(kind<4)]=[108,189,207]
buf=io.BytesIO()
Image.fromarray(rgb.astype('uint8')).save(buf,format='PNG')
towns=[[p[0],*coord(g.x,g.y)] for g,p in layer('Tettsteder_utvalg')]
out=dict(x0=X0,z0=Z0,w=N,h=M,points=points,roads=roads,piers=piers,sailing=sailing,towns=towns,
         terrain=encode(data.tobytes()),map=encode(buf.getvalue()))
(root/'src/kartdata.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
