"""Three original Y-up game assets, exported together. Z is up in Blender."""
from pathlib import Path
import bpy, sys, math
from math import sin, cos, pi
bpy.ops.wm.read_factory_settings(use_empty=True)
out=Path(sys.argv[-1])
def mat(name,col,metal=0):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*col,1)
    m.metallic=metal
    m.roughness=.36
    m.use_nodes=True
    shader=m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=(*col,1)
    shader.inputs['Metallic'].default_value=metal
    shader.inputs['Roughness'].default_value=.36
    return m
wool=mat('Ull',(1,.58,.055),.28)
light=mat('Lokker',(1,.83,.33),.18)
face=mat('Snute',(.165,.073,.038))
dark=mat('Klauver',(.029,.016,.018))
pink=mat('Ører',(.88,.33,.205))
white=mat('Glans',(1,1,.94))
red=mat('Halsbånd',(.54,.024,.017))
rim=mat('Gullkant',(1,.55,.025),.33)
edge=mat('Preget kant',(.74,.247,.006),.21)
field=mat('Myntflate',(1,.466,.014),.28)
ivory=mat('Kors',(1,.948,.59),.16)
items=[]
def put(m,pos,size,rot=(0,0,0)):
    o=bpy.context.object
    o.location=pos
    o.scale=size
    o.rotation_euler=rot
    o.data.materials.append(m)
    items.append(o)
    return o
def pearl(m,pos,size,angle=0,n=2):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=n)
    return put(m,pos,size,(0,angle,0))
def box(m,pos,size):
    bpy.ops.mesh.primitive_cube_add(size=1)
    put(m,pos,size)
def join(name):
    bpy.ops.object.select_all(action='DESELECT')
    for v in items: v.select_set(True)
    bpy.context.view_layer.objects.active=items[0]
    bpy.ops.object.join()
    o=bpy.context.object
    o.name=name
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    items.clear()
    return o

# Four cloven feet, fleece scalloped in three rows, pendent ears and a brass bell.
for side in (-1,1):
    for z in (-.31,.32):
        x=side*.23
        pearl(face,(x,z,.26),(.091,.095,.205))
        pearl(dark,(x,z-.03,.084),(.105,.129,.09))
    pearl(face,(side*.39,-.59,.961),(.234,.114,.114),side*.33)
    pearl(pink,(side*.412,-.671,.966),(.138,.05,.064),side*.33)
    pearl(white,(side*.117,-.858,.942),(.087,.045,.105))
    pearl(dark,(side*.112,-.881,.94),(.065,.043,.087))
    pearl(white,(side*.112-.017,-.92,.971),(.017,.014,.024))
    pearl(dark,(side*.057,-.977,.777),(.018,.015,.017))
pearl(wool,(0,0,.592),(.424,.613,.417))
for i in range(12):
    t=i*pi/6
    for h in (.46,.703):
        pearl(light if i%5==0 else wool,(.342*cos(t),.505*sin(t),h),(.16,.175,.164))
for i in range(9):
    t=i*2*pi/9
    pearl(light if i%3==0 else wool,(.245*cos(t),.36*sin(t),.87),(.192,.193,.158))
pearl(light,(0,.619,.64),(.134,.157,.173))
pearl(red,(0,-.48,.664),(.327,.22,.185))
pearl(rim,(0,-.683,.507),(.11,.094,.121))
pearl(face,(0,-.623,.91),(.306,.271,.312))
pearl(mat('Mule',(.42,.213,.096)),(0,-.843,.765),(.187,.138,.115))
for i in range(5):
    t=(i-2)/2
    pearl(light if i%2==0 else wool,(.24*t,-.667,1.156-.068*t*t),(.123,.172,.127))
sheep=join('Sau')

# Ice-blue fleece with individual facets, a gold circlet and three cut gems.
diamond = sheep.copy()
diamond.data = sheep.data.copy()
bpy.context.collection.objects.link(diamond)
items.append(diamond)
fleece = [i for i,m in enumerate(diamond.data.materials) if m in (wool,light)]
hues=[(.028,.39,.74),(.036,.63,.93),(.20,.94,1),(.58,.94,1),(.31,.48,.98)]
first = len(diamond.data.materials)
for i, hue in enumerate(hues):
    diamond.data.materials.append(mat('Iskrystall'+str(i),hue,.18))
for p in diamond.data.polygons:
    if p.material_index in fleece:
        u=(p.index*337 % 97)/97
        p.material_index=first+(0 if u<.12 else 1 if u<.53 else 2 if u<.8 else 3 if u<.93 else 4)
for idx,m in enumerate(diamond.data.materials):
    if m==red: diamond.data.materials[idx]=mat('Fløyel',(.028,.066,.32))
def jewel(x,y,z,r):
    points=[(x,y,z-r*1.2)]
    for h,size in [(0,1),(.48,.61)]:
        for i in range(8):
            a=pi*i/4
            points.append((x+r*size*sin(a),y+r*size*cos(a),z+h*r))
    faces=[]
    for i in range(8):
        a,b=i+1,(i+1)%8+1
        faces.extend([(0,a,b),(a,a+8,b),(b,a+8,b+8)])
    faces.append(tuple(reversed(range(9,17))))
    data=bpy.data.meshes.new('Briljant')
    data.from_pydata(points,[],faces)
    for j in (0,1,2,3,4):
        data.materials.append(diamond.data.materials[first+j])
    for i,p in enumerate(data.polygons):
        p.material_index=[0,3,2,4,2,1][i%6]
    obj=bpy.data.objects.new('Briljant',data)
    bpy.context.collection.objects.link(obj)
    items.append(obj)
bpy.ops.mesh.primitive_torus_add(major_radius=.238,minor_radius=.035,major_segments=16,minor_segments=5)
put(rim,(0,-.634,1.209),(1,.79,1))
for s in [-1,1]:
    jewel(s*.191,-.635,1.307,.088)
jewel(0,-.694,1.41,.164)
diamond=join('Diamantsau')

def disc(m,y,r,t):
    bpy.ops.mesh.primitive_cylinder_add(vertices=40,radius=r,depth=t)
    put(m,(0,y,0),(1,1,1),(pi/2,0,0))
disc(edge,0,.483,.116)
for s in (-1,1):
    disc(field,s*.063,.44,.024)
    bpy.ops.mesh.primitive_torus_add(major_radius=.448,minor_radius=.033,major_segments=40,minor_segments=6)
    put(rim,(0,s*.067,0),(1,1,1),(pi/2,0,0))
    for i in range(20):
        t=i*pi/10
        pearl(light,(.382*cos(t),.078*s,.382*sin(t)),(.016,.012,.016),n=1)
    for m,d,th in [(edge,.084,.138),(ivory,.105,.093)]:
        box(m,(0,s*d,0),(th,.022,.465+th))
        box(m,(0,s*(d+.002),.092),(.309+th,.024,th))
coin=join('Kollekt')
bpy.ops.export_scene.gltf(filepath=str(out/'funn.glb'),export_format='GLB',export_yup=True)
coin.location.x=-1.2
coin.location.z=.65
sheep.location.x=.42
diamond.location.x=2.1
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Funn.blend'))
