"""Blender --background --factory-startup --python blender/traktor.py

Build the tractor in game coordinates (x, height, forward). One vertex-colour
mesh per moving part, with local wheel pivots. Paint and tools are swappable.
"""
from pathlib import Path
from math import sin, cos, pi
import bpy
from mathutils import Vector, Euler

bpy.ops.wm.read_factory_settings(use_empty=True)
verts, polys, colours = [], [], []
rubber, tread, steel, trim = '202932', '344047', '465863', '97ABB0'
rim, cream, amber, red = 'FFC446', 'FFF1CA', 'FD8C16', 'E75838'


def solid(colour, points, faces):
    n = len(verts)
    # Blender is right handed. Convert (right, up, forward) to (x, -z, y).
    verts.extend((x, -z, y) for x, y, z in points)
    polys.extend(tuple(i + n for i in face) for face in faces)
    colours.extend([colour] * len(points))


def piece(name):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], polys)
    attr = mesh.color_attributes.new(name="Col", type="BYTE_COLOR", domain="POINT")
    for i, c in enumerate(colours):
        attr.data[i].color_srgb = [v / 255 for v in bytes.fromhex(c)] + [1.]
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    verts.clear()
    polys.clear()
    colours.clear()


def box(c, x, y, z, w, h, d, rot=(0, 0, 0)):
    turn = Euler(rot).to_matrix()
    p = [turn @ Vector((i*w/2, j*h/2, k*d/2)) + Vector((x, y, z))
         for k in (-1,1) for j in (-1,1) for i in (-1,1)]
    solid(c, p, [(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)])


def cyl(c, x, y, z, r, w, n=16, vertical=False):
    p = []
    for a in [-w/2,w/2]:
        for i in range(n):
            b, d = r*cos(2*pi*i/n), r*sin(2*pi*i/n)
            p.append((x-b,y+a,z+d) if vertical else (x+a,y+b,z+d))
    solid(c, p, [tuple(reversed(range(n))), tuple(range(n, 2*n))] +
          [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)])


for name,r,w in [('RearTyre',.78,.48), ('FrontTyre',.54,.36)]:
    cyl(rubber,0,0,0,r*.94,w,20)
    for s in [-1,1]:
        for i in range(14):
            a = i*pi/7
            box(tread,s*w*.23,r*.95*cos(a),r*.95*sin(a),w*.56,r*.12,r*.15,(a,s*.39,0))
        cyl(rim,s*w*.50,0,0,r*.57,.049)
        cyl('C37827',s*w*.56,0,0,r*.38,.03)
        cyl(trim,s*w*.61,0,0,r*.24,.068,10)
        for i in range(6):
            cyl(cream,s*w*.67,r*.295*cos(i*pi/3),r*.295*sin(i*pi/3),.026,.045,6)
    piece(name)

# Bonnet with a sloping nose, fenders and cab roof. White is tinted in-game.
box('FFFFFF',0,1.14,.88,1.25,.88,1.96)
box('FFFFFF',0,1.60,.88,1.08,.07,1.78)
box('FFFFFF',0,2.89,-.77,1.96,.15,1.90)
box('FFFFFF',0,2.99,-.78,1.67,.07,1.46)
for s in [-1,1]:
    box('FFFFFF',s*.945,1.63,-1.06,.68,.14,1.68)
    box('FFFFFF',s*.66,1.22,-.70,.14,.68,1.46)
piece('TractorPaint')

box(steel,0,.64,.09,1.19,.40,3.5)
box(rubber,0,.65,1.98,1.41,.35,.33)
for i in range(-3,4):
    box(steel,i*.16,.65,2.16,.125,.34,.06)
box(rubber,0,1.15,1.87,1.15,.71,.05)
for i in range(5):
    box(trim,0,.94+i*.082,1.906,1.03,.03,.025)
box(cream,0,1.43,1.909,1.09,.114,.052)
box(rim,0,1.41,1.947,.19,.16,.036)
box(steel,0,1.37,-.76,1.51,.24,1.51)
box(rubber,0,1.57,-.83,.89,.16,.71)
box(rubber,0,1.89,-1.18,.87,.79,.18)
box(steel,0,1.63,-.08,1.40,.24,.27)
box(rubber,0,1.89,-.27,.53,.06,.13)
box(rubber,0,1.75,-.17,.09,.42,.1,(-.46,0,0))
for s in [-1,1]:
    for z in [-1.47,-.015]:
        box(steel,s*.74,2.12,z,.098,1.51,.114)
    box(steel,s*.73,2.75,-.74,.11,.12,1.54)
    box(steel,0,2.75,-.74+s*.74,1.58,.12,.11)
    box('B12B24',s*.99,1.63,-1.93,.32,.13,.077)
    box(amber,s*1.18,1.63,-1.93,.105,.13,.08)
    box(cream,s*.59,2.75,.065,.24,.10,.07)
    box(rim,s*.636,1.39,.95,.032,.068,1.68)
    box(steel,s*.915,2.48,.04,.38,.067,.072)
    box(rubber,s*1.09,2.40,.04,.109,.30,.19)
    box('82C5CF',s*1.09,2.40,-.065,.08,.25,.03)
    for i in range(2):
        box(trim,s*(.85+i*.09),.95-i*.27,.07,.39,.09,.37)
    for i in range(4):
        box(steel,s*.646,1.13,1.35+i*.1,.034,.27,.043,(-.19,0,0))
cyl(steel,.52,1.89,.41,.103,1.53,9,True)
cyl(rubber,.52,2.58,.41,.129,.12,9,True)
cyl(steel,-.68,3.07,-1.2,.13,.12,10,True)
cyl(amber,-.68,3.21,-1.2,.108,.21,10,True)
piece('TractorFrame')

# Seated traveller wearing the yellow cap and scarf.
box('216385',0,1.94,-.83,.68,.65,.47)
box('D85027',0,2.16,-.79,.70,.14,.57)
box('65392B',0,2.43,-.82,.58,.52,.52)
box('F2B578',0,2.40,-.68,.60,.42,.47)
for s in [-1,1]:
    box(rubber,s*.143,2.43,-.44,.05,.08,.019)
    box('216385',s*.35,1.99,-.58,.175,.22,.51,(.22,0,0))
    box('F2B578',s*.27,1.91,-.31,.17,.17,.15)
cyl('FFAE1F',0,2.71,-.75,.45,.19,10,True)
box('FFAE1F',0,2.64,-.44,.71,.07,.46)
piece('TractorDriver')

# Pickup, mouldboard plough and a short bale carrier.
for i in range(13):
    box(cream,(i-6)*.217,.22,2.63,.068,.079,.83)
cyl(amber,0,.51,2.46,.27,2.83,12)
for s in [-1,1]:
    box(red,1.46*s,.46,2.53,.09,.63,1.02)
    box(steel,.56*s,.51,2.21,.12,.13,.8)
piece('CarrotLifter')

box(red,0,.68,-2.52,3.16,.15,.18)
box(steel,0,.62,-2.04,.21,.18,1.28)
for i in range(-2,3):
    box(red,i*.62,.45,-2.57,.087,.46,.12)
    box(trim,i*.62,.25,-2.72,.60,.44,.26,(.47,-.44,0))
    box('D3DAD5',i*.62,.12,-2.60,.63,.081,.44,(0,-.44,0))
piece('FarmPlough')

box(steel,0,.60,-2.10,.24,.17,1.29)
box('B06735',0,.68,-3.24,1.93,.23,2.66)
for s in [-1,1]:
    cyl(rubber,s*.96,.41,-3.30,.411,.29)
    cyl(rim,s*1.11,.41,-3.30,.254,.05)
    box(red,s*.96,.81,-3.24,.095,.26,2.66)
    box(cream,s*.80,.75,-4.60,.18,.14,.06)
    box(steel,s*.48,.22,2.44,.09,.094,1.09)
    box(steel,s*.48,.57,1.97,.09,.75,.094)
piece('BaleCarrier')

out = Path(__file__).with_suffix('.glb')
bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_yup=True,
                          export_vertex_color='ACTIVE', export_materials='NONE')
