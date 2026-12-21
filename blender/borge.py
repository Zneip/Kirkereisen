"""Børge på Mule. Build a small editable portrait studio, facing -Y."""
import sys
from math import pi, cos, sin, exp, sqrt, atan2, asin
from pathlib import Path
from random import Random

import bpy
from mathutils import Vector

out = Path(sys.argv[sys.argv.index('--') + 1])
out.mkdir(exist_ok=True, parents=True)
draft = '--draft' in sys.argv
rng = Random(19)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
cache = {}


def rgb(s):
    return tuple((int(s[i:i+2], 16)/255)**2.2 for i in (0, 2, 4))


def paint(color):
    if color not in cache:
        m = bpy.data.materials.new(color)
        m.use_nodes = True
        p = m.node_tree.nodes.get("Principled BSDF")
        if color == 'Skin':
            v = m.node_tree.nodes.new('ShaderNodeVertexColor')
            v.layer_name = 'Tone'
            m.node_tree.links.new(v.outputs[0], p.inputs['Base Color'])
        else:
            m.diffuse_color = p.inputs['Base Color'].default_value = (*rgb(color), 1)
        p.inputs['Roughness'].default_value = .32 if color in [frames, black] else .68
        cache[color] = m
    return cache[color]


def mesh(name, color, verts, faces, smooth=True):
    m = bpy.data.meshes.new(name)
    m.from_pydata(verts, [], faces)
    o = bpy.data.objects.new(name, m)
    scene.collection.objects.link(o)
    m.materials.append(paint(color))
    for f in m.polygons:
        f.use_smooth = smooth
    return o


def grid(name, color, fn, nu=48, nv=20, smooth=True):
    verts = [fn(i/nu, j/nv) for j in range(nv+1) for i in range(nu+1)]
    faces = [(k, k+1, k+nu+2, k+nu+1) for j in range(nv)
             for i in range(nu) for k in [j*(nu+1)+i]]
    return mesh(name, color, verts, faces, smooth)


def ball(name, color, pos, size, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, location=pos)
    o = bpy.context.object
    o.name = name
    o.scale = size
    o.rotation_euler = rot
    o.data.materials.append(paint(color))
    for f in o.data.polygons:
        f.use_smooth = True
    return o


def line(name, color, r, pts, taper=0, loop=False):
    c = bpy.data.curves.new(name, 'CURVE')
    c.dimensions = '3D'
    c.resolution_u = 4
    c.bevel_depth = r
    c.bevel_resolution = 3
    c.use_fill_caps = True
    spline = c.splines.new('BEZIER')
    spline.bezier_points.add(len(pts)-1)
    spline.use_cyclic_u = loop
    for i, (p, pt) in enumerate(zip(spline.bezier_points, pts)):
        p.co = pt
        p.handle_left_type = p.handle_right_type = 'AUTO'
        p.radius = 1 - taper + taper*sin(pi*i/(len(pts)-1))**.55
    o = bpy.data.objects.new(name, c)
    scene.collection.objects.link(o)
    c.materials.append(paint(color))
    return o


def sample(rows, z):
    a = rows[0]
    for b in rows[1:]:
        if z <= b[0]:
            t = max(0, (z-a[0])/(b[0]-a[0]))
            return tuple(x*(1-t)+y*t for x, y in zip(a[1:], b[1:]))
        a = b
    return a[1:]


def rings(name, color, rows, smooth=True, n=52):
    def point(u, v):
        z = rows[0][0]*(1-v) + rows[-1][0]*v
        w, a, y = sample(rows,z)
        return w*sin(2*pi*u), y-a*cos(2*pi*u), z
    return grid(name, color, point, n, 48, smooth)


frames, black = '202932', '10171F'
skin = 'E7A47D'
# Cross-sections at chin, jaw, cheekbones, temples and crown.
head = [
    (-.038,.028,.09,-.27), (.004,.269,.344,-.230),(.075,.438,.512,-.121),
    (.21,.6,.637,-.032),(.34,.668,.661,.005),(.61,.752,.708,.022),
    (.83,.806,.747,.033), (1.09,.818,.774,.044), (1.28,.82,.79,.052),
    (1.63,.817,.814,.055), (1.82,.786,.79,.068), (1.974,.717,.732,.07),
    (2.105,.554,.594,.078), (2.207,.304,.348,.075),(2.24,.002,.004,.07)
]


def bell(a, h):
    return exp(-(a/h)**2)


def face(x, z):
    # Model cheeks, brow and lips together, keeping a continuous nose bridge.
    a = abs(x)
    b = .048 * bell(a-.345,.208) * bell(z-1.094,.116)
    b -= .054 * bell(a-.352,.29) * bell(z-1.312,.095)
    b -= .069 * bell(a-.46,.21) * bell(z-.83,.17)
    b -= .044 * bell(a,.39) * bell(z-.48,.21)
    b -= .079 * bell(x,.25) * bell(z-.174,.12)
    b -= .068 * bell(x,.22) * bell(z-.046,.07)
    b -= .154 * bell(x,.101) * bell(z-.991,.291)
    b -= .181 * bell(x,.139) * bell(z-.8,.122)
    b -= .112 * bell(a-.124,.061) * bell(z-.74,.064)
    return b


def front(x, z):
    w, d, y = sample(head,z)
    return y - d * max(0,1-abs(x/w)**2.44)**(1/2.44) + face(x,z)


def skull(u, v):
    t, z = (u-.5)*2*pi, 2.278*v-.038
    w, d, y = sample(head,z)
    x = w*sin(t)
    return x, front(x,z) if cos(t)>0 else y-d*cos(t), z


h = grid('Børge · ansikt', 'Skin', skull, 184, 153)
tint = h.data.color_attributes.new('Tone', 'FLOAT_COLOR', 'POINT')
for v in h.data.vertices:
    x, y, z = v.co
    a = abs(x)
    flush = bell(a-.49,.178)*bell(z-.825,.141) + .65*bell(x,.184)*bell(z-.784,.119)
    stubble = .43/(1+exp(24*(z-.34-.26*a))) + .1*bell(z-.59,.06)*bell(x,.26)
    shade = .27*bell(a-.35,.225)*bell(z-1.106,.103)
    base = Vector(rgb(skin)).lerp(Vector(rgb('DE725A')), min(1, .65*flush))
    col = base.lerp(Vector(rgb('816D60')),stubble).lerp(Vector(rgb('A9583B')), shade)
    tint.data[v.index].color = (*col, 1)
ball('Hals','D9926C',(0,.054,-.22),(.467,.49,.66))

for s in (-1,1):
    ball('Øre',skin,(s*.819,.045,.888),(.145,.12,.269),(0,.22*s,0))
    ball('Øre · indre','CC7459',(s*.85,-.062,.907),(.087,.022,.17),(0,.23*s,0))
    line('Ørekant',skin,.027,[(s*.85,-.086,.85),(s*.823,-.091,.982),
        (s*.872,-.09,1.035),(s*.914,-.088,.994),(s*.91,-.089,.92)],.81)
    # Almond shaped eyes conform to the face. The iris sits under the upper lid.
    def eye(u, v):
        q = u*2-1
        d = (1-q*q)**.8
        x, z = s*(.351+.195*q), 1.093 + .013*q + (.221*v-.093)*d
        return x, front(x,z)-.011-.095*(1-q*q)*sin(pi*v), z
    grid('Øye', 'FFF4DF', eye, 30, 12)
    for a in [0,1]:
        line('Øyelokk', '694138' if a else 'BC7559', .016 if a else .011,
             [eye(i/10,a) for i in range(11)],.82)
    x = s*.341
    y = front(x,1.11)-.087
    ball('Limbusring','344449',(x,y,1.106),(.104,.033,.108))
    ball('Iris','61848A',(x,y-.019,1.105),(.086,.026,.086))
    ball('Pupill',black,(x+.005,y-.041,1.114),(.054,.019,.061))
    ball('Blink','FFFFFF',(x-.023,y-.061,1.15),(.025,.009,.025))
    ball('Blink','F9ECDB',(x+.042,y-.054,1.089),(.01,.01,.011))
    def feature(n,c,r,points,t=.98, lift=.009):
        line(n,c,r,[(s*a,front(a,b)-lift,b) for a,b in points],t)
    feature('Smilerynke','C38364',.01,[(.206,.962),(.357,.931),(.455,.941),(.542,.981)])
    feature('Brynet','665044',.035,[(.126,1.317),(.194,1.338),(.369,1.371+.018*s),
          (.505,1.38+.016*s),(.634,1.353),(.68,1.31)],.69,.024)
    feature('Nesebor','934F3D',.016,[(.056,.733),(.083,.731),(.111,.74),(.14,.738)],.9)
    feature('Smilehull','C67D59',.011,[(.322,.529),(.35,.502),(.353,.454)])
    # Squarish, gently rounded frames with raised outer corners.
    rim = [(.056,1.225),(.105,1.277),(.32,1.294),(.59,1.302),(.714,1.274),
           (.724,1.145),(.679,.938),(.617,.886),(.388,.855),(.199,.87),(.121,.948)]
    def frameY(x):
        return -.977+.24*x*x
    line('Brilleinnfatning',frames,.023,[(s*a,frameY(a),b) for a,b in rim],loop=True)
    line('Brillestang',frames,.028,[(s*.709,-.86,1.232),(s*.805,-.803,1.229),
        (s*.842,-.325,1.194),(s*.851,.04,1.149),(s*.859,.18,1.077)])
    ball('Hengsel','A2997E',(s*.745,-.897,1.236),(.018,.009,.01))
line('Nesebro', frames, .025, [(-.075,-.976,1.195),(0,-.988,1.218),(.075,-.976,1.195)])
def lip(zshift):
    return [(x,front(x,z)-.014,z) for x,z in [
        (v/10, .437+.048*(v/3.2)**2 + zshift*bell(v,2.3) + .004*v) for v in range(-3,4)]]
line('Underleppe','CE7E65',.04,lip(-.031),.97)
line('Overleppe','BB6B58',.026,lip(.019),.92)
line('Smil','6E3B31',.016,[(x,y-.03,z) for x,y,z in lip(0)],.74)
for i in range(195):
    x, z = rng.uniform(-.62,.62),rng.uniform(.065,.58)
    if abs(x)>sample(head,z)[0]-.028 or z>.27+.36*abs(x): continue
    ball('Skjeggstubb',rng.choice(['AC765A','AF816E','C3937C']),
         (x,front(x,z),z),(.004,.005,.007),(0,-x,0))

# The hairline recedes at the temples. Short brushed locks follow the crown.
def hair(u,v):
    t = (u-.5)*2*pi
    a = abs(t)
    hairline = sample([(0,1.97),(.38,1.963),(.72,1.819),(1.04,1.72),
                       (1.28,1.472),(1.36,1.142),(1.55,1.105),(2.2,.66),(pi,.49)],a)[0]
    z = hairline+(2.24-hairline)*sin(v*pi/2)
    x,y,_ = skull(u,(z+.038)/2.278)
    return x*1.027-.046*v, y*1.034, z+.013+.049*v
grid('Sølvgrått hår','999896',hair,88,24)
for i in range(230):
    u = rng.uniform(.255,.745)
    t = abs(u-.5)*2*pi
    c = rng.choice(['C5C8C2','A4A29F','B9B9AF','8F918B','C7C6BB'])
    a = rng.uniform(0,.51)
    pts = []
    for j in range(7):
        v = j/6
        x,y,z = hair(u+(.064 if t<.82 else (.021 if u>.5 else -.021))*v, a+.27*v)
        pts.append((x*1.013,y*1.017,z+.018*sin(pi*v)))
    line('Hårlokk',c,rng.uniform(.008,.022),pts,.957)
# A fitted high-collar jacket, seams and brass zip pull.
rings('Jakke','23384A',[(-1.52,1.69,.765,.08),(-.984,1.63,.71,.068),(-.79,1.504,.63,.05),
      (-.601,1.32,.608,.05),(-.405,.787,.52,.063),(-.285,.5,.48,.053)])
def neck(u,v):
    t = u*2*pi
    return (.639-.082*v)*sin(t), .03-(.548-.053*v)*cos(t), -.428+v*(.396-.218*bell(min(u,1-u),.051))
grid('Ståkrage','1A2938',neck,64,8)
line('Kant','374858',.023,[neck(j/58,1) for j in range(58)],loop=True)
for s in [-1,1]:
    line('Skuldersøm','405362',.014,[(s*.63,-.22,-.396),(s*.98,-.27,-.541),
         (s*1.308,-.296,-.7),(s*1.525,-.245,-.858)])
    line('Glidelåsbånd','101E29',.029,[(s*.03,-.488,-.258),(s*.032,-.53,-.441),
          (s*.04,-.616,-.82),(s*.04,-.725,-1.44)])
for j in range(24):
    z = -.274-j*.047
    ball('Glidelås','60707B',(0,-.448+.214*z,z),(.028,.014,.013))
line('Drager','ACAC98',.017,[(0,-.532,-.346),(.016,-.582,-.489),(.056,-.592,-.506),
    (.062,-.602,-.47),(.016,-.552,-.346)],loop=True)
# Small warm key, cool fill and back light. Transparent background for the door.
def aim(o, xyz):
    o.rotation_euler = (Vector(xyz)-o.location).to_track_quat('-Z','Y').to_euler()


def area(pos, power, size, color):
    bpy.ops.object.light_add(type='AREA',location=pos)
    l=bpy.context.object
    l.data.energy, l.data.size, l.data.color = power, size, color
    aim(l,(0,0,.7))


area((-3.6,-4,5.3),425,5.0,(1,.86,.75))
area((4,-4,2.8),245,4.5,(.76,.87,1))
area((-.28,-4,-1),69,4,(1,.87,.78))
area((1,2.2,3.6),630,3,(1,.83,.63))
scene.world=bpy.data.worlds.new('Stue')
scene.world.color=(.36,.38,.4)
bpy.ops.object.camera_add(location=(1.29,-12,1.43))
cam=scene.camera=bpy.context.object
aim(cam,(0,0,.602))
cam.data.type='ORTHO'
cam.data.ortho_scale=3.75
scene.render.engine='CYCLES'
scene.cycles.samples=5 if draft else 26
scene.cycles.use_denoising=True
scene.cycles.max_bounces=3
scene.render.resolution_x=384 if draft else 576
scene.render.resolution_y=480 if draft else 720
scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.quality=95
scene.render.filepath=str((out/'borge.webp').resolve())
bpy.ops.wm.save_as_mainfile(filepath=str((out/'Borge.blend').resolve()),compress=True)
bpy.ops.render.render(write_still=True)

