"""The Verdal gallery. Run with Blender in background, output dir after --."""
from pathlib import Path
import sys
import bpy

out = Path(sys.argv[-1]).resolve()
out.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sys.path.insert(0, str(Path(__file__).resolve().parent))
from figur import box, ball, rod, end, parts, axes

beam, oak, iron, brass, steel = '84482E', 'AC6737', '393440', 'CC8538', '908486'


def lamp(x,y):
    rod(iron,(x,y+.23,0),(x,y+.64,0),.023)
    rod('FFDE74',(x,y-.18,0),(x,y+.18,0),.14,.14,8)
    for side in (-1,1):
        rod(brass,(x,y+side*.16,0),(x,y+side*.22,0),.19,.17,8)
        for z in (-.095,.095):
            box(iron,(x+side*.1,y,z),(.024,.38,.024),0)
    rod(iron,(x,y+.22,0),(x,y+.33,0),.22,.075,8)


def support(name,x,h):
    for s in [-1,1]:
        box(beam,(x*s,h/2-.06,0),(.38,h+.14,.43))
        box(oak,(x*s-.045,h/2-.06,-.213),(.07,h-.14,.012),0)
        for y in [.28,h-.32]:
            box(iron,(s*x,y,0),(.41,.2,.45),.01)
            for z in [-.23,.23]:
                ball(steel,(s*x,y,z),(.056,.057,.026),n=6)
        rod(oak,(s*x,h-1.09,0),(s*(x-1.09),h,0),.23,n=4)
        for z in [-.265,.265]:
            ball(iron,(s*x,h,z),(.083,.088,.044),n=8)
    box(oak,(0,h,0),(2*x+.85,.42,.53))
    lamp(x-.78,h-.83)
    if name=='Portal':
        box(beam,(0,h+.06,-.29),(1.28,.78,.12))
        for s in [-1,1]:
            rod('EDB567',(-s*.36,h-.22,-.37),(s*.28,h+.29,-.37),.044)
            rod(steel,(s*.14,h+.41,-.37),(s*.4,h+.17,-.37),.071,.068)
            rod(steel,(s*.4,h+.17,-.37),(s*.45,h+.01,-.37),.068,.004)
            rod(steel,(s*.14,h+.41,-.37),(s*.01,h+.46,-.37),.071,.009)
    end(name)


support('Ramme',2.94,4.07)
support('Portal',2.11,3.57)

for j in range(7):
    z=(j-3)*5/7
    box(['744531','935B36','7E4834'][j%3],(0,.044,z),(1.88,.09,.22),.012)
    for x in [-.75,.75]:
        box(iron,(x,.091,z),(.064,.04,.071),0)
for x in [-.61,.61]:
    box(iron,(x,.114,0),(.13,.099,5),0)
    box(steel,(x,.17,0),(.146,.038,5),.006)
end('Spor')

for s in [-1,1]:
    for z in [-.49,.49]:
        rod(iron,(s*.51,.394,z),(s*.72,.394,z),.22,n=12)
        rod(steel,(s*.715,.394,z),(s*.78,.394,z),.082,n=8)
    box(iron,(0,.57,s*.72),(1.48,.19,.12))
    for x in [-.56,.56]:
        box(iron,(x,.995,s*.762),(.118,.89,.08))
        for y in [.73,1.28]:
            ball(brass,(x,y,s*.81),(.04,.041,.02),n=6)
for i,c in enumerate(['985936','AA6237','824131']):
    box(c,(0,.755+.235*i,0),(1.46+i*.09,.23,1.5))
box(iron,(0,1.38,0),(1.74,.125,1.66))
for x,z,r in [(-.47,-.35,.28),(.36,-.25,.35),(0,.27,.46),(-.18,-.1,.31)]:
    ball('59505C',(x,1.43,z),(r,r*.85,r),n=6)
end('Vogn')

bpy.ops.export_scene.gltf(filepath=str(out/'gruve.glb'),export_format='GLB',export_yup=True)
for i,m in enumerate(parts.values()):
    m.location=axes((i*8,0,0))
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Gruve.blend'),compress=True)
