"""Kirkegård i miniatyr. Modulene brukes flere ganger i ulike terreng."""
import sys
from math import sin, cos, pi
from pathlib import Path
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from kirker import (at, box, drum, finish, plate, polygon, solid, strip,
                    out, oak, milk, slate, iron, cream, gold)

# Front is local -Y. No names or dates on the memorials.
def slab(col, outline, depth):
    solid(col, [(x,depth/2,z) for x,z in outline],
          [(x,-depth/2,z) for x,z in outline])


def marker(i, rock, engraving):
    h = [.79,.65,.71,.85,.88,.68][i]
    w = [.31,.355,.319,.256,.345,.365][i]
    box('847D70',0,0,-.105,2*w+.067,.335,.197)
    box(rock,0,0,.091,2*w+.04,.293,.087)
    if i==3:
        box(rock,0,0,.173,.352,.246,.147)
        box(rock,0,0,.312,.124,.15,.591)
        box(rock,0,0,.623,.451,.15,.105)
        strip(engraving,0,.66,.05,.05,.078)
        return
    if i==0:
        top = [(w*cos(j*pi/8),h-.204+.204*sin(j*pi/8)) for j in range(9)]
    elif i==1:
        top = [(w,h-.144),(.29,h),(-.29,h),(-w,h-.144)]
    elif i==2:
        top = [(w,h-.12),(.191,h-.082),(0,h),(-.191,h-.082),(-w,h-.12)]
    elif i==4:
        top = [(w*.84,h-.239),(.137,h),(-.137,h-.032),(-w,h-.138)]
    else:
        top = [(w,h-.11),(.28,h-.137),(.165,h-.047),(-.011,h),(-.18,h-.031),(-w,h-.143)]
    slab(rock,[(-.938*w,.171),(.938*w,.171)]+top,.16)
    if i==5:
        for sign in [-1,1]:
            with at(.052*sign,-.084):
                plate(engraving,[(0,h-.204),(.039,h-.151),(0,h-.104),(-.039,h-.15)],.002)
    else:
        strip(engraving,0,h-.259,.028,.167,.084)
        strip(engraving,0,h-.163,.119,.025,.085)
    for j,length in enumerate([.295,.205]):
        strip(engraving,0,h-.333-j*.054,length,.017,.085)
    # A flower bed with leaves, little rosettes and contrasting centres.
    if i in (0,2,5):
        box('736043',0,-.229,.016,.58,.242,.054)
        for j in range(3):
            with at((j-1)*.165,-.234+.032*(j%2)):
                drum('527039' if j!=1 else '80A236',.054,.088,.082,.037,5)
                drum(('E77069','FFE7BF','CB7596')[i%3],.111,.064,.058,.047,6)
                drum('FAC05B',.165,.024,.017,.013,5)
    elif i==1:
        with at(-.239,-.193):
            drum(iron,.049,.058,.047,n=4)
            drum('FFD172',.091,.046,.115,n=4)
            drum(iron,.205,.067,.052,.015,4)


# Cut the corners of individual stones. The foot extends into uneven ground.
def masonry(color,x,y,z,w,d,h,corner):
    def ring(level,r):
        a,b=w*.5,d*.5
        return [(x+i,y+j,level) for i,j in
                [(-a+r,-b),(a-r,-b),(a,-b+r),(a,b-r),(a-r,b),(-a+r,b),(-a,b-r),(-a,-b+r)]]
    solid(color,ring(z,corner),ring(z+h,corner*.7))


def wall(i):
    colors = [('736F62','9B9781','88867D','A6A498','7D786D','B3AB94','96947D'),
              ('68615A','94877A','807367','958572','A3927A','B0A18A','BEAC90'),
              ('626665','878D86','9BA09B','7E8384','99958A','AAAFA4','B8B8AE')][i]
    box(colors[0],0,0,-.209,1.006,.32,.697)
    for row,cuts in enumerate([[-.5,-.046,.5],[-.5,-.27,.208,.5]]):
        for j,(a,b) in enumerate(zip(cuts,cuts[1:])):
            masonry(colors[1+row*2+j],(a+b)/2,0,-.205 if not row else .234,
                    b-a-.011,.426-.017*((i+j)%2),.43 if not row else .223,.039)
    for j in [-1,1]:
        masonry(colors[5+(j+1)//2],j*.25,0,.464,.494,.49,.113+(j*i)*.006,.039)
    if i==0:
        box('8C9A51',-.279,.008,.572,.316,.365,.024)


def pillar(i):
    face,trim = [('9A9785','656960'),('FFF5D7','75948B'),('8D7970','5A514B')][i]
    masonry(trim,0,0,-.171,.628,.6,.379,.048)
    masonry(face,0,0,.198,.484,.474,1.005,.041)
    if i!=1:
        for j in range(3):
            box(trim,0,0,.418+j*.25,.489,.481,.017)
    masonry(trim,0,0,1.177,.529,.53,.088,.056)
    masonry(face,0,0,1.264,.632,.62,.092,.067)
    drum(trim,1.356,.308,.122,.096,4)
    if i==2:
        drum('D0B489',1.46,.095,.099,.133)
        drum('DEC9A0',1.559,.133,.11,.04)
    else:
        drum(iron,1.45,.088,.112,.146,4)
        drum('FFD077',1.559,.114,.203,.136,4)
        for x in [-.124,.124]:
            for y in [-.124,.124]:
                box(iron,x,y,1.547,.03,.03,.229)
        drum(iron,1.757,.177,.15,.032,4)
        drum(gold,1.898,.04,.055,.01)


def leaf(i):
    paint = (iron,milk,oak)[i]
    for j in range(8):
        x=j*.133
        h=.856+.135*cos(j*pi/3.5)
        box(paint,x,0,.161,.035 if i==0 else .077,.063,h)
        if i==0:
            with at(x,0):
                drum(gold,.161+h,.048,.104,.007,4)
    for z in [.284,.829]:
        box(paint,.47,0,z,.99,.078,.066)
    if i==0:
        box(iron,.47,0,.737,.99,.07,.03)
    else:
        slab(paint,[(0,.257),(.935,.761),(.935,.841),(0,.337)],.101)
    for x in [0,.933]:
        for z in [.283,.826]:
            box(gold if i==0 else iron,x,-.055,z,.058,.023,.048)


for i,color in enumerate(['46505B','A46C5F','6B7169','E5D8BB','5D6166','806E65']):
    marker(i,color, 'FFDA87' if i in (0,4) else milk)
    finish('grav'+str(i))
for i in range(3):
    wall(i)
    finish('mur'+str(i))
    pillar(i)
    finish('stolpe'+str(i))
    leaf(i)
    finish('grind'+str(i))

bpy.ops.export_scene.gltf(filepath=str(out/'kirkegard.glb'),export_format='GLB',export_yup=True)
for i,obj in enumerate(sorted(bpy.context.scene.objects,key=lambda o:o.name)):
    obj.location=((i%4-1.5)*2.33,(i//4-1.5)*2,0)
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.shading.color_type='MATERIAL'
        area.spaces.active.region_3d.view_distance=10
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Kirkegard.blend'))
