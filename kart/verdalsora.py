"""Create a 14-stop edition without writing to the original GeoPackage."""
from pathlib import Path
import json, sqlite3, struct
import shapely as sh

here = Path(__file__).parent
geo = json.loads((here/'kirkepass-13-reisemal.geojson').read_text(encoding='utf8'))
for f in geo['features']:
    if f['properties']['navn']=='Vera kapell':
        f['properties']['navn']='Vera kirke'
name,place='Verdalsøra kapell','Verdalsøra'
x,y,z=327419.21,7079451.42,25.69
source='https://ws.geonorge.no/hoydedata/v1/punkt?koordsys=4326&ost=11.49532&nord=63.79987'
geo['name']='Kirkereisen – 14 reisemål'
geo['source']+=' Kapellpunkt ved Verdalsøra © OpenStreetMap-bidragsytere, via Mapcarta. https://www.openstreetmap.org/copyright'
geo['features'].append(dict(type='Feature',geometry=dict(type='Point',coordinates=[11.49532,63.79987]),
    properties=dict(navn=name,sted=place,kommune='Verdal',terreng_moh=z,ost_25833=x,nord_25833=y,
                    kilde='https://mapcarta.com/W557738048 · © OpenStreetMap-bidragsytere. Høyde fra Kartverket DTM1.',
                    kilde_hoyde=source)))
(here/'kirkepass-14-reisemal.geojson').write_text(json.dumps(geo,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
with sqlite3.connect(here/'kirkepass-kartlag.gpkg') as src, sqlite3.connect(here/'kirkereisen-14.gpkg') as db:
    src.backup(db)
    for func,value in [('ST_IsEmpty',0),('ST_MinX',x),('ST_MinY',y),('ST_MaxX',x),('ST_MaxY',y)]:
        db.create_function(func,1,lambda blob,v=value:v)
    db.execute("update Reisemal set navn='Vera kirke' where navn='Vera kapell'")
    pt=b'GP\x00\x01'+struct.pack('<I',25833)+sh.to_wkb(sh.Point(x,y))
    db.execute("insert into Reisemal (geom,navn,sted,kommune,terreng_moh,kilde_hoyde) values (?,?,?,?,?,?)",
               (pt,name,place,'Verdal',z,source))
    db.execute("update gpkg_contents set description=? where table_name='Reisemal'",(geo['source'],))
    assert db.execute('select count(*) from Reisemal').fetchone()[0]==14
    assert db.execute('select count(*) from rtree_Reisemal_geom').fetchone()[0]==14
    assert db.execute('pragma integrity_check').fetchone()[0]=='ok'
