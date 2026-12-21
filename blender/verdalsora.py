"""Stilisert modell etter eksteriørfoto av Verdalsøra kapell, se KART.md."""
import bpy, sys, math
from mathutils import Vector
from pathlib import Path
out=Path(sys.argv[sys.argv.index('--')+1])
bpy.ops.wm.read_factory_settings(use_empty=True)
def material(code):
    m=bpy.data.materials.new(code)
    m.diffuse_color=tuple((x/255)**2.2 for x in bytes.fromhex(code))+(1,)
    if not m.node_tree: m.use_nodes=True
    m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=m.diffuse_color
    return m
white,wood,dark,slate,metal,frame,glass,oak,gold,ash=map(material,
    ['F4EFDD','5A493F','302B2A','414F62','5F7A81','EADAB9','224255','A7582D','FFD25F','999896'])
def box(name,m,x,y,z,w,d,h,angle=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x,y,z))
    o=bpy.context.object
    o.name=name
    o.scale=(w,d,h)
    o.rotation_euler.y=angle
    o.data.materials.append(m)
def roof(x,y,w,d,eave,rise):
    for side in (-1,1):
        angle=side*math.atan2(rise,w/2)
        length=math.hypot(w/2,rise)
        box('Skifertak',slate,x+side*w/4,y,eave+rise/2,length+.12,d,.14,angle)
        for edge in (-1,1):
            box('Vindskibord',wood,x+side*w/4,y+edge*d/2,eave+rise/2,length+.14,.10,.18,angle)
        for j in range(1,8):
            box('Takfals',metal,x+side*(w/4+.045),y+d*(j/8-.5),eave+rise/2+.05,length,.025,.052,angle)
    box('Møne',dark,x,y,eave+rise,.17,d+.18,.17)
def taper(name,m,a,b,h1,h2):
    verts=[(cx+i*r,cy+j*r,z) for r,z in [(a,h1),(b,h2)] for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)]+[(4,5,6,7)])
    ob=bpy.data.objects.new(name,mesh)
    mesh.materials.append(m)
    bpy.context.collection.objects.link(ob)

cx,cy=-.76,-.76
box('Grunnmur',ash,cx,.18,.095,4.49,5.6,.19)
box('Hvit tegl',white,cx,.18,.80,4.4,5.5,1.39)
roof(cx,0,4.94,6.2,1.39,3.32)
for j in range(-16,17):
    h=3.28-abs(j)*.191
    box('Stående panel',wood if j%3 else dark,cx+j*.143,0,1.4+h/2,.144,6.05,h)
    box('Bord',wood,cx+j*.143,-3.048,1.4+h/2,.126,.058,h)
box('Gavlvindu',frame,cx,-3.09,2.47,.389,.07,1.01)
for z in [2.24,2.7]: box('Glass',glass,cx,-3.14,z,.298,.05,.418)
for side in [-1,1]:
    box('Stolpe',wood,cx+side*2.09,-2.99,.76,.105,.105,1.49)
    for i in [1.04,1.41]:
        box('Smyg',frame,cx+side*i,-2.583,.9,.24,.06,.52)
        box('Vindu',glass,cx+side*i,-2.617,.9,.174,.04,.43)
    for j in range(9):
        box('Høyt sidevindu',glass,cx+side*2.202,-1.80+.49*j,1.175,.04,.32,.37)
    box('Eikedør',oak,cx+side*.187,-2.62,.64,.365,.1,1.01)
    for j in range(3):
        for z in [.414,.88]:
            box('Fylling',dark,cx+side*(.065+j*.12),-2.68,z,.064,.026,.34)
    box('Dørvrider',gold,cx+side*.048,-2.72,.66,.035,.048,.11)
box('Trapp',ash,cx,-2.97,.078,4.61,.89,.16)
box('Helle',ash,cx,-3.55,.04,1.88,.37,.08)
box('Sideskip',white,2.48,1.68,.715,2.81,2.34,1.4)
for x in [1.93,2.77,3.35]:
    box('Kontorvindu',frame,x,.498,.815,.515,.069,.66)
    box('Glass',glass,x,.45,.815,.421,.036,.55)
    box('Sprosse',frame,x,.406,.81,.035,.04,.567)
for side in [-1,1]:
    box('Sidefløy',slate,2.52,1.68+side*.7,1.82,3.32,1.71,.129)
    bpy.context.object.rotation_euler.x=-side*.555
taper('Beslag',metal,.55,.435,3.81,4.97)
taper('Klokkehus',dark,.436,.37,4.97,5.64)
for j in range(6):
    r=.446-j*.011
    taper('Lydglugge',metal,r+.017,r,5.006+j*.105,5.046+j*.105)
taper('Spir',metal,.391,.03,5.65,8.86)
box('Kors',gold,cx,cy,9.04,.05,.05,.45)
box('Kors',gold,cx,cy,9.09,.29,.048,.05)
bpy.ops.object.select_all(action='DESELECT')
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            v=area.spaces.active
            v.shading.color_type='MATERIAL'
            v.overlay.show_overlays=False
            v.region_3d.view_rotation=Vector((-6,22,-4)).to_track_quat('-Z','Y')
            v.region_3d.view_distance=17
            v.region_3d.view_location=(0,0,4)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Verdalsora.blend'),compress=True)
bpy.ops.object.select_all(action='SELECT')
bpy.context.view_layer.objects.active=bpy.context.selected_objects[0]
bpy.ops.object.join()
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
bpy.context.object.name='Verdalsøra kapell'
bpy.ops.export_scene.gltf(filepath=str(out/'verdalsora.glb'),export_format='GLB',export_apply=True,export_yup=True)
