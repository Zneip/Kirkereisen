"""Kirkereisen. Two industrial miniatures and ten individually stacked cairns.
Blender +X is right, -Y faces the visitor. See KART.md for photo references.
"""
import sys
from math import sin, cos, pi
from random import Random
from pathlib import Path
import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from kirker import at, box, drum, finish, polygon, solid, out, slate, iron, milk, cream, oak

fog, white, glass, steel = 'B7C9CD','F4F4E6','275064','758996'
gold, yellow, navy, red = 'ED9128','FFD349','236497','BF4933'
teal, pine, dark = '32887D','125D55','304355'
objects={}


def save(name):
    objects[name]=finish(name)


def pipe(col, start, end, r, n=7):
    a,b=Vector(start),Vector(end)
    d=(b-a).normalized()
    v=d.orthogonal().normalized()*r
    u=d.cross(v)
    ring=[v*cos(i*2*pi/n)+u*sin(i*2*pi/n) for i in range(n)]
    solid(col,[a+p for p in ring],[b+p for p in ring])


def plinth(name, w, d):
    box('736D61',0,0,-.78,w,d,.73)
    box('AAA79A',0,0,-.06,w+.01,d+.01,.06)
    for i in range(int(w)):
        box('E7C662',i-w/2+.6,-d/2+.19,.005,.58,.07,.012)
    for i in range(4):
        y=(i-1.5)*1.65
        box(dark,-w/2+.105,y,.01,.21,.22,.25)
        box(yellow,-w/2+.105,y,.26,.24,.26,.06)
    save(name)


def hall(x,y,w,d,h,c,band):
    with at(x,y):
        box(c,0,0,0,w,d,h)
        box('7F8380',0,0,.01,w+.055,d+.055,.28)
        box(band,0,0,h-.36,w+.04,d+.04,.31)
        box(slate,0,0,h,w+.21,d+.21,.16)
        box('BBCACC',0,0,h+.16,w+.08,d+.08,.045)
        # Clerestory glazing, corrugated panels and rolling doors.
        for i in range(4):
            along,cross=(w,d) if i%2==0 else (d,w)
            with at(0,0,i*pi/2),at(0,-cross/2):
                n=round(along/.54)
                for j in range(n):
                    v=(j-(n-1)/2)*along/n
                    box(band,v,-.015,.31,.035,.038,h-1.43)
                    box(glass,v,-.039,h-1.07,along/n-.06,.06,.45)
                    box('72B4BB',v,-.073,h-.69,along/n-.06,.012,.067)
                box(white,0,-.044,h-1.16,along+.02,.12,.09)
        for x0 in [-w*.27,w*.27]:
            box(iron,x0,-d/2-.084,.01,w*.305,.1,2.29)
            for k in range(7):
                box(steel if k!=4 else glass,x0,-d/2-.154,.04+k*.307,w*.273,.067,.286)
            box(yellow,x0,-d/2-.201,2.21,.55,.068,.084)
            box(band,x0,.2,h+.2,.88,1.24,.31)
            box(slate,x0,.2,h+.51,1,1.35,.085)


def silo(x,y,r,h):
    with at(x,y):
        drum(fog,.02,r,h,n=12)
        for z in [.09,.32,h*.63,h-.33,h]:
            drum(steel,z,r+.027,.07,n=12)
        drum(white,h+.05,r,.27,.24,n=12)
        drum(slate,h+.32,.21,.22)
        for side in [-1,1]:
            box(steel,.13*side,-r-.04,.04,.04,.043,h+.31)
        for i in range(round(h/.25)):
            box(dark,0,-r-.04,.19+i*.25,.28,.049,.034)


def timber(y,h):
    for k in range(h):
        for j in range(5-k):
            x=-4.08+(j-(4-k)/2)*.344
            z=.185+k*.293
            pipe(['905636','AC6944','75472C'][(k+j)%3],(x,y-.82,z),(x,y+.82,z),.178,8)
            pipe('F2C685',(x,y-.84,z),(x,y-.815,z),.138,8)


def mill():
    plinth('Skogn_dekke',11.5,9.1)
    hall(-1.29,.87,7.14,4.56,4.08,white,teal)
    # High pulp building behind the machine hall.
    hall(1.66,3.05,3.62,2.52,5.58,fog,pine)
    for i in range(3):
        box('9DAFAF',-2.99+i*1.18,1.39,4.27,.52,3.21,.27)
        box('C4E1E4',-2.99+i*1.18,1.39,4.54,.37,3.21,.04)
    save('Skogn_hall')
    for x,y,r,h in [(3.37,.23,.89,4.09),(4.97,.37,.57,3.05),(4.04,-1.44,.67,2.63)]:
        silo(x,y,r,h)
    for i in range(2):
        z=3.08+i*.31
        pipe(steel,(2,0,z),(3.3,0,z),.096)
    save('Skogn_tanker')
    for x,y,h,r in [(-3.5,2.09,10.1,.467),(-2.18,2.56,7.36,.274)]:
        with at(x,y):
            drum('C9B9A0',3.96,r*1.22,h-3.96,r*.84,n=12)
            for d in [.05,1.28]:
                drum(red,h-d-.54,r*.91+d*.034,.54,n=12)
            drum(dark,h,r*.94,.12,n=12)
            drum(steel,h-2.1,r*1.29,.14,n=12)
            for i in range(8):
                a=i*pi/4
                box(iron,r*1.23*cos(a),r*1.23*sin(a),h-2,.034,.034,.36)
            drum(fog,h-1.7,r*1.28,.05,n=12)
    save('Skogn_piper')
    timber(-3.05,4)
    for i in range(3):
        x=1.34+i*.813
        for y in [-2.62,-3.5]:
            with at(x,y):
                drum('F9EDCF',.022,.385,.954,n=10)
                drum(oak,.977,.089,.006)
                drum('D2C8B6',.11,.39,.031,n=10)
                drum('D2C8B6',.86,.39,.031,n=10)
    save('Skogn_lager')


def gantry():
    for s in [-1,1]:
        x=s*4.585
        box(iron,x,0,.028,.18,10.74,.079)
        for t in [-1,1]:
            y=-1.7+t*1.44
            box(dark,x,y,.124,.54,1.06,.383)
            box(gold,x,y,.48,.61,.93,.3)
            pipe(navy,(x,y,.76),(s*4.03,-1.7+t*.296,7.68),.261,6)
        for k in range(3):
            z=k*1.88+1.02
            a=1.42-.31*k
            pipe('397FA9',(x-s*.08*k,-1.7-a,z),(x-s*.08*(k+1),-1.7+a-.31,z+1.88),.085)
        box(navy,x-.25*s,-1.7,3.2,.36,2.16,.246)
        box(navy,x-.4*s,-1.7,7.33,.83,1.48,.47)
    for y in [-2.14,-1.26]:
        box(gold,0,y,7.69,10.92,.36,.89)
        box(yellow,0,y,8.53,11.06,.47,.123)
        box(yellow,0,y,7.684,11.06,.47,.127)
        for i in range(-8,9):
            box(yellow,i*.608,y,7.79,.059,.426,.765)
    box(navy,-2.49,-1.71,8.675,1.95,1.57,.47)
    box(cream,-2.49,-2.71,6.56,1.06,.99,1.27)
    box(glass,-2.49,-2.71,6.98,1.121,1.06,.728)
    box(navy,-2.49,-2.71,7.706,1.22,1.16,.117)
    for x in [-2.64,-2.34]:
        box(dark,x,-1.82,4.815,.049,.049,2.9)
    box(yellow,-2.49,-1.82,4.49,.55,.393,.51)
    for i in [-1,0,1]:
        box(dark,-2.49+i*.16,-2.021,4.56,.076,.035,.347)
    pipe(iron,(-2.49,-1.82,4.49),(-2.49,-1.82,4.22),.067)
    pipe(iron,(-2.49,-1.82,4.22),(-2.28,-1.82,4.22),.067)
    pipe(iron,(-2.28,-1.82,4.22),(-2.28,-1.82,4.395),.067)
    save('Orin_kran')


def jacket():
    # A four-legged steel jacket tapered towards the top, with cross braces.
    with at(3.28,3.15,.115):
        for i in range(4):
            with at(0,0,i*pi/2):
                pipe(gold,(-1.56,-1.56,.05),(-.82,-.82,10.22),.188,8)
                for j in range(4):
                    r=1.56-.18*j
                    z=.29+2.44*j
                    pipe(yellow,(-r,-r,z),(r,-r,z),.091)
                    for s in [-1,1]:
                        pipe(yellow,(s*r,-r,z),(-s*(r-.18),.18-r,z+2.44),.085)
                with at(-.82,-.82):
                    drum(dark,10.06,.208,.19)
                    drum(yellow,10.25,.22,.13)
        box(gold,0,0,9.94,2.23,2.23,.137)
        box(yellow,0,0,10.06,2.33,2.33,.076)
    save('Orin_stell')


def yard():
    plinth('Orin_dekke',10.9,12.1)
    hall(-2.04,2.49,5.99,4.09,5.49,red,'8F352B')
    hall(-1.38,5.04,4.03,1.72,6.12,'D06439','95422E')
    save('Orin_hall')
    gantry()
    jacket()
    for j in range(3):
        for i in range(4-j):
            x=2.57+.539*(i-(3-j)*.5)
            z=.286+j*.467
            pipe('536D80',(x,-4.46,z),(x,-.68,z),.27,10)
            pipe(gold,(x,-4.49,z),(x,-4.454,z),.265,10)
            pipe(dark,(x,-4.5,z),(x,-4.49,z),.213,10)
    for i in range(2):
        for j in range(2-i):
            x=-2.76+j*1.25
            z=i*1.115
            box([navy,red,teal][i+2*j],x,-3.97,z,1.16,2.05,1.09)
            for u in [-.47,0,.47]:
                box(fog,x+u,-5.012,z+.019,.045,.055,1.032)
            for s in [-1,1]:
                box(dark,x,-5.02,z+.54+s*.501,1.16,.045,.059)
    save('Orin_lager')


def cairn(name, tiers, seed, trim, crown='pole'):
    rng=Random(seed)
    shades=['746B64','AAA091','5F6268','989490','858178','B5AD9F',trim]
    # Split each layer into individually chipped, staggered wedge stones.
    z=-.28
    tall=tiers>=9
    for k in range(tiers):
        r=(.94 if tall else 1.015)-k*.052
        n=round(r*9)
        h=rng.uniform(.184,.237) + (.04 if tall else 0)
        for j in range(n):
            a=(j+k*.47)*2*pi/n
            b=a+2*pi/n-.02
            corners=[(a,.24),(a,r*.94),(a+.11,r+.02),(b-.081,r+.035),(b,r*.94),(b,.24)]
            def ring(top):
                return [(cos(t)*d*top,sin(t)*d*top,z+(h if top<1 else 0)+rng.uniform(-.024,.024)) for t,d in corners]
            solid(rng.choice(shades),ring(1),ring(.945))
        z+=h-.009
    drum('A09A8F',z-.041,r,.149,.354,7)
    drum('878683',z+.107,.31,.12,.16,6)
    # Red route blaze, summit register and summit staff.
    if crown=='mast':
        # Short lattice aerial on Storhavren.
        for i in range(3):
            with at(0,0,2*pi*i/3):
                pipe(steel,(.25,0,z),(.12,0,z+2.03),.036)
                for j in range(4):
                    r=.25-.032*j
                    t=r-.032
                    pipe(white,(r,0,z+.5*j),(-t*.5,.866*t,z+.5*j+.5),.022)
        drum(red,z+2,.13,.16)
        pipe(dark,(0,0,z+2),(0,0,z+2.79),.036)
        for h in [2.37,2.55]:
            pipe(steel,(-.32,0,z+h),(.32,0,z+h),.026)
    elif crown=='scope':
        # Twin brass-rimmed objectives and eye cups, with the eyepieces facing the approach.
        drum(dark,z+.17,.113,.48)
        drum(yellow,z+.58,.14,.09)
        box(teal,0,0,z+.67,.59,.46,.22)
        for x in [-.183,.183]:
            for color,a,b,r in [(dark,-.51,.51,.141),(teal,-.22,.49,.185),
                                (yellow,.43,.51,.193),(glass,.51,.53,.163),
                                (iron,-.55,-.37,.155),('78C9DB',-.56,-.54,.085)]:
                pipe(color,(x,a,z+.816),(x,b,z+.816),r,12)
    elif crown=='border':
        box(oak,0,0,z+.18,.17,.17,1.74)
        for j in range(3):
            box(pine,0,-.108,z+1.47-.347*j,1.56,.095,.33)
        drum(yellow,z+1.92,.148,.127,.025)
    elif crown=='beacon':
        drum(iron,z+.21,.16,.37)
        drum(pine,z+.58,.29,.08)
        drum('FFE38A',z+.66,.205,.41)
        for i in range(4):
            with at(0,0,pi*i/2):
                box(iron,.188,0,z+.655,.034,.034,.42)
        drum(pine,z+1.07,.306,.246,.048)
    elif crown=='tripod':
        for i in range(3):
            with at(0,0,2*pi*i/3):
                pipe(oak,(.54,0,z-.18),(0,0,z+1.37),.058)
        drum(red,z+1.11,.136,.28,.085)
        drum(white,z+1.39,.087,.16)
    else:
        box(dark,0,0,z+.22,.109,.109,1.04)
        box(red,0,0,z+.52,.12,.12,.232)
        box(milk,0,0,z+.752,.12,.12,.188)
        box(red,0,0,z+.94,.123,.123,.332)
        if crown=='flag':
            solid(red,[(0,0,z+1.26),(.74,0,z+1.06),(0,0,z+.85)],
                      [(0,-.04,z+1.26),(.74,-.04,z+1.06),(0,-.04,z+.85)])
        if crown=='pine':
            for h,r in [(.53,.41),(.79,.31),(1.04,.21)]:
                drum(pine if h!=.79 else teal,z+h,r,.4,.025)
    for i in [0,2]:
        with at(0,0,i*pi/2):
            box('8C857C',0,-.773,.362,.57,.296,.46)
            box('C72D23',0,-.91,.68,.48,.11,.102)
            box('C72D23',0,-.91,.422,.114,.11,.26)
    if tall:
        box(dark,.595,-.483,.64,.11,.13,.49)
        box('A82527',.68,-.569,1.01,.446,.25,.578)
        box('671F28',.68,-.569,1.584,.49,.292,.096)
        box(cream,.68,-.705,1.335,.28,.026,.119)
    else:
        box(pine,-.689,-.62,.62,.484,.29,.51)
        box(dark,-.689,-.62,1.13,.52,.335,.08)
        box(cream,-.689,-.78,.911,.266,.028,.114)
    save(name)
    if crown=='border':
        objects[name]['signHeight']=z+1.635


mill()
yard()
cairn('Hermannssnasa',10,213,'8D827B')
cairn('Haarskallen',7,124,'BAAE97')
cairn('Korshylla',7,103,'BD9D87','beacon')
cairn('Bolaaskammen',8,12,'99725B','flag')
cairn('Storheia',6,222,'C1AD7D','tripod')
cairn('Marsteinsvola',7,378,'82919B','border')
cairn('Bukkhaugen',7,639,'A88F67','pine')
cairn('Stokkvola',6,735,'6B797F','scope')
cairn('Haervola',9,91,'97877D','tripod')
cairn('Storhavren',8,544,'80878A','mast')
bpy.ops.export_scene.gltf(filepath=str(out/'landemerker.glb'),export_format='GLB',export_yup=True,export_extras=True)
for name,obj in objects.items():
    if name.startswith('Skogn'): obj.location=(-7,0,0)
    elif name.startswith('Orin'): obj.location=(7,0,0)
    else:
        i=list(objects).index(name)-len(objects)+10
        obj.location=((i%5-2)*3.3,-9-(i//5)*3.6,0)
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.shading.color_type='MATERIAL'
        area.spaces.active.region_3d.view_distance=31
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Landemerker.blend'))
