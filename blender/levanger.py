"""Original, stilisert eksteriørstudie. Se KART.md for fotografiske referanser."""
import sys
from pathlib import Path
from math import pi, sin, cos, atan2, hypot
import bpy
import bmesh
from mathutils import Vector

out = Path(sys.argv[sys.argv.index("--") + 1])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.view_settings.view_transform = 'Standard'

def material(name, hexcode):
    m = bpy.data.materials.new(name)
    m.diffuse_color = tuple((v/255)**2.2 for v in bytes.fromhex(hexcode))+(1,)
    if not m.node_tree:
        m.use_nodes = True
    shader = m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = m.diffuse_color
    shader.inputs['Roughness'].default_value = .74
    return m

plaster=material('Varm kalkpuss','FFF4DE')
brick=material('Klinker','A35737')
tile=material('Brent tegl','C77747')
stone=material('Hugget stein','918477')
trim=material('Sandstein','EBCB97')
roof=material('Skifer','354859')
seam=material('Beslag','506678')
copper=material('Patinert tårntekking','3D6567')
glass=material('Blågrønt glass','264657')
sky=material('Himmelrefleks','568799')
oak=material('Eik','854126')
dark=material('Skygge','292C33')
gold=material('Forgylt','EBAB3E')

def mesh(name, points, faces, mat):
    data=bpy.data.meshes.new(name)
    data.from_pydata(points,[],faces)
    bm=bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    bm.to_mesh(data)
    bm.free()
    data.materials.append(mat)
    ob=bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(ob)
    return ob

def solid(name,a,b,m):
    n=len(a)
    faces=[list(range(n)),list(range(n,2*n))]
    faces.extend((i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n))
    return mesh(name,a+b,faces,m)

def xyz(x,y,z,angle,u,d,v):
    return (x+u*cos(angle)+d*sin(angle),y+u*sin(angle)-d*cos(angle),z+v)

def panel(name,m,x,y,z,ang,poly,depth):
    return solid(name,*[[xyz(x,y,z,ang,u,d,v) for u,v in poly] for d in [0,depth]],m)

def box(name,m,x,y,z,w,d,h,a=0):
    pts=[(-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2)]
    ox,oy,oz=xyz(x,y,z,a,0,-d/2,0)
    return panel(name,m,ox,oy,oz,a,pts,d)

def lathe(name,m,x,y,z,r,R,h,n=16,offset=0):
    def ring(z,r):
        return [(x+r*cos(offset+i*2*pi/n),y+r*sin(offset+i*2*pi/n),z) for i in range(n)]
    return solid(name,ring(z,r),ring(z+h,R),m)

def bar(name,m,a,b,size):
    a,b=Vector(a),Vector(b)
    ob=box(name,m,0,0,0,size,size,(a-b).length)
    ob.location=(a+b)/2
    ob.rotation_euler=(a-b).to_track_quat('Z','Y').to_euler()

def gable(x,y,z,w,d,h,angle=0):
    a,b,c=xyz(x,y,z,angle,0,-d/2,0)
    panel('Pusset gavl',plaster,a,b,c,angle,[(-w/2,0),(w/2,0),(0,h)],d)
    for side in [-1,1]:
        poly=[(0,h),(side*(w/2+.17),-.14),(side*(w/2+.17),.02),(0,h+.16)]
        u,v,_=xyz(a,b,c,angle,0,-.16,0)
        panel('Takflate',roof,u,v,z,angle,poly,d+.32)
        for end in [-1,1]:
            bar('Vindskie',seam,xyz(x,y,z,angle,0,end*(d/2+.17),h+.1),
                xyz(x,y,z,angle,side*(w/2+.17),end*(d/2+.17),0),.085)
    bar('Møne',seam,xyz(x,y,z,angle,0,-d/2-.19,h+.14),xyz(x,y,z,angle,0,d/2+.19,h+.14),.11)

def opening(x,y,z,width,h,a=0,style='vindu'):
    r=width/2
    circle=style in ['ur','rose']
    def pos(u,t,v):return xyz(x,y,z,a,u,t,v)
    def layer(m,R,depth):
        arc=[(R*cos(i*pi/16),R*sin(i*pi/16)) for i in range(17 if not circle else 32)]
        if not circle:arc.extend([(-R,-h),(R,-h)])
        panel(style,m,x,y,z,a,arc,depth)
    def stick(u,v,U,V,size=.028,m=trim,t=.106):
        bar('Sprosse',m,pos(u,t,v),pos(U,t,V),size)
    layer(brick,r+.105,.037)
    layer(tile if style!='ur' else trim,r+.048,.055)
    layer({'ur':plaster,'port':dark,'lyd':dark}.get(style,glass),r,.074)
    if style=='ur':
        for i in range(12):
            t=i*pi/6
            stick(.72*r*cos(t),.72*r*sin(t),.94*r*cos(t),.94*r*sin(t),.034,dark)
        stick(0,0,-r*.56,r*.35,.052,dark,.13)
        stick(0,0,r*.60,r*.56,.04,dark,.14)
    elif style=='rose':
        for i in range(6):
            t=i*pi/3
            stick(r*cos(t),r*sin(t),r*cos(t+2*pi/3),r*sin(t+2*pi/3),.032,trim)
    elif style=='lyd':
        for i in range(12):
            box('Lydlamell',seam,*pos(0,.1,-.06-i*h/12),width,.06,.041,a)
    elif style=='port':
        for sign in [-1,1]:
            box('Fløydør',oak,*pos(sign*.35*r,.11,-h/2),.65*r,.07,h,a)
            for j in range(3):
                box('Fylling',brick,*pos(sign*.35*r,.155,-h*(j+.5)/3),.48*r,.04,h*.24,a)
            box('Håndtak',gold,*pos(sign*.1,.197,-h*.5),.034,.04,.23,a)
        for i in range(7):
            stick(0,0,r*cos(i*pi/6),r*sin(i*pi/6),.042,oak)
        stick(-r,0,r,0,.07,oak)
    else:
        stick(0,-h,0,r,.036)
        for v in [0,-h*.5]:
            stick(-r,v,r,v,.034)
        box('Sålbenk',stone,*pos(0,.07,-h),width+.29,.16,.075,a)
        if r>.32:
            for sign in [-1,1]:stick(sign*r*.52,-h,sign*r*.52,r*.82,.026,sky)
    if style!='ur':box('Sluttstein',trim,*pos(0,.06,r+.06),.13,.093,.16,a)

# Gjennomgående skip med tverrgavler, kortere kor og inntrukket forhall.
for x,y,w,d,h in [(.28,.62,6.35,7.0,4.25),(.28,4.5,4.05,1.65,3.25)]:
    box('Skip',plaster,x,y,h/2,w,d,h)
    box('Sokkel',stone,x,y,.28,w+.12,d+.12,.56)
    box('Fasadebånd',stone,x,y,1.46,w+.08,d+.08,.105)
    gable(x,y,h,w,d,w*.49)
box('Tverrskip',plaster,.28,2.45,2.63,7.45,2.95,5.26)
gable(.28,2.45,5.26,2.95,7.45,1.92,pi/2)
for sign in [-1,1]:
    a=sign*pi/2
    for y in [-1.98,-.22]:
        opening(.28+sign*3.175,y,3.05,.99,1.84,a)
    sx=.28+sign*3.725
    opening(sx,2.45,3.66,1.63,2.46,a)
    box('Steinfot',stone,sx,2.45,.28,2.97,.12,.56,a)
    for y in [1.07,3.83]:
        box('Hjørnekjede',brick,sx,y,2.88,.17,.13,4.69,a)
    for y in [-2.78,-1.05,.87]:
        box('Pilar',brick,.28+sign*3.18,y,2.31,.18,.17,3.67,a)
    opening(.28+sign*2.03,4.63,2.37,.64,1.19,a)
opening(.28,5.325,2.21,1.43,1.48,pi)
box('Gavlbånd',stone,.28,-2.9,5.14,4.69,.11,.1)
opening(.49,-2.88,4.17,1.36,0,style='rose')
opening(.49,-2.88,6.13,.24,.55)
box('Våpenhus',plaster,.51,-3.61,1.38,4.24,1.53,2.76)
awning=box('Overbygg',roof,0,0,0,3.7,1.88,.14)
awning.location=(.18,-3.68,3.13)
awning.rotation_euler.x=.31
opening(.57,-4.38,1.65,1.99,1.28,style='port')
for j in range(5):
    box('Kirketrapp',stone,.57,-4.45-.18*j,.20-.04*j,2.78,.48,.4-.08*j)
for sign in [-1,1]:
    bar('Håndløper',dark,(.57+sign*1.27,-4.46,1.11),(.57+sign*1.27,-5.22,.78),.046)
    for y,z in [(-4.52,.38),(-5.15,.08)]:
        box('Rekkverk',dark,.57+sign*1.27,y,z+.35,.045,.045,.72)
# Rundt trappetårn til høyre.
rx,ry=2.91,-3.15
for z,h,r,m in [(0,3.72,1.24,plaster),(0,.54,1.29,stone),(1.44,.105,1.27,stone),(3.63,.15,1.32,seam)]:
    lathe('Trappetårn',m,rx,ry,z,r,r,h,24)
lathe('Kjegletak',roof,rx,ry,3.77,1.43,.04,1.66,24)
for i in range(12):
    a=i*pi/6
    bar('Fals',seam,(rx,ry,5.45),(rx+1.42*cos(a),ry+1.42*sin(a),3.78),.032)
for a in [.08,1.06,1.96]:
    opening(rx+1.23*sin(a),ry-1.23*cos(a),2.76,.48,.84,a)
lathe('Toppknapp',gold,rx,ry,5.41,.07,.06,.16)

# Asymmetrisk urtårn med fire hjørnespir og ur på alle sider.
tx,ty=-2.78,-2.95
box('Urtårn',plaster,tx,ty,4.91,2.7,2.7,9.82)
for z,h,m in [(.28,.56,stone),(1.46,.11,stone),(3.55,.1,stone),(6.7,.14,stone),(8.56,.08,brick),(9.82,.17,seam)]:
    box('Gesims',m,tx,ty,z,2.79,2.79,h)
for a in [0,pi/2,pi,-pi/2]:
    def p(u,z):return xyz(tx,ty,z,a,u,1.36 if z<9.7 else 1.49,0)
    for side in [-1,1]:
        box('Teglkant',brick,*p(side*1.28,5.18),.155,.1,9.29,a)
        box('Lisen',brick,*p(side*.91,8.25),.094,.1,3.05,a)
        for i in range(22):
            box('Kvadre',tile,*p(side*1.235,.75+i*.412),.22,.115,.18,a)
    opening(*p(0,5.28),.63,0,a,'rose')
    opening(*p(0,8.53),.96,1.63,a,'lyd')
    opening(*p(0,9.83),1.09,0,a,'ur')
    if a in [0,-pi/2]:
        opening(*p(0,3.65),.37,.86,a)
        opening(*p(0,1.87),.49,.89,a)
lathe('Tårnhette',copper,tx,ty,9.83,2.06,.78,1.67,4,pi/4)
lathe('Hovedspir',copper,tx,ty,11.49,.79,.05,1.98,4,pi/4)
for sx in [-1,1]:
    for sy in [-1,1]:
        x,y=tx+sx*1.19,ty+sy*1.19
        lathe('Hjørnetårn',seam,x,y,9.67,.25,.23,.83,10)
        lathe('Hjørnespir',roof,x,y,10.49,.31,.026,.78,10)
        lathe('Kule',gold,x,y,11.26,.06,.05,.1)
        bar('Gradbeslag',seam,(tx,ty,13.5),(tx+sx*.57,ty+sy*.57,11.3),.038)
lathe('Spirstang',dark,tx,ty,13.37,.049,.032,1.38)
lathe('Kule',gold,tx,ty,13.8,.123,.095,.21)
box('Tårnkors',gold,tx,ty,14.42,.69,.066,.075)
box('Kors',gold,tx,ty,14.42,.068,.068,.79)
# Save editable pieces before grouping the export into one mesh per material.
bpy.ops.object.select_all(action='DESELECT')
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.overlay.show_overlays=False
            space.shading.color_type='MATERIAL'
            space.shading.show_cavity=True
            view=space.region_3d
            view.view_rotation=Vector((-8,24,-5)).to_track_quat('-Z','Y')
            view.view_distance=25
            view.view_location=(0,0,6.8)
            view.view_perspective='ORTHO'
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Levanger.blend'),compress=True)
bpy.ops.object.select_all(action='SELECT')
bpy.context.view_layer.objects.active=bpy.context.selected_objects[0]
bpy.ops.object.join()
bpy.context.object.name='Levanger kirke'
bpy.ops.export_scene.gltf(filepath=str(out/'levanger.glb'),export_format='GLB',
    export_apply=True,export_yup=True,export_cameras=False,export_lights=False)
