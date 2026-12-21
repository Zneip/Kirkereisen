"""Travelling pilgrims. Shared walking rig, three heads and a tintable mantle."""
import sys
from pathlib import Path
from math import sin, cos
import bpy

out = Path(sys.argv[-1]).resolve()
bpy.ops.wm.read_factory_settings(use_empty=True)
sys.path.insert(0, str(Path(__file__).resolve().parent))
from figur import box, ball, rod, path, end

leather, sole, linen, brass, coat = '84482C','382934','FFEDC7','FFBD4D','35455A'
skin = 'E8A77D'
rod(coat,(0,.54,0),(0,1.17,0),.356,.28,14)
rod('D08B49',(0,.53,0),(0,.57,0),.363,.36,14)
rod(leather,(0,.77,0),(0,.86,0),.352,.336,14)
box(brass,(0,.817,.348),(.144,.095,.042),.012)
box('69402F',(0,.817,.372),(.093,.046,.012))
box(leather,(0,1.08,-.339),(.59,.64,.342),.075)
box('B66A39',(0,1.18,-.49),(.56,.25,.104),.046)
rod('C59564',(-.36,1.394,-.402),(.36,1.394,-.402),.121)
for s in [-1,1]:
    rod(sole,(s*.195,1.394,-.402),(s*.238,1.394,-.402),.124)
    box('512F26',(s*.174,1.028,-.54),(.06,.39,.035))
    box(brass,(s*.174,1.021,-.567),(.083,.067,.026))
end('Hiker')

# The hem, hat and shoulder cape take the same dye in the game.
rod('EEDDD6',(0,.956,0),(0,1.272,0),.443,.258,16)
rod('FFF8ED',(0,1.18,0),(0,1.34,0),.353,.263,16)
rod('FFECD6',(0,1.909,0),(0,1.986,0),.551,.416,18)
rod('FFFBF6',(0,1.955,0),(0,2.177,-.032),.399,.313,18)
end('Mantle',parent='Hiker')

rod('673C2A',(0,1.987,0),(0,2.048,-.008),.4,.38,18)
rod('F6BA50',(0,.943,0),(0,.968,0),.45,.44,16)
path('633823',[(-.19,1.222,.276),(0,1.05,.416),(.19,1.222,.276)],.018)
box(brass,(0,1.007,.441),(.041,.179,.028))
box(brass,(0,1.036,.44),(.143,.041,.028))
# Fan-shaped scallop and its ribs on the hat.
for i in range(-3,4):
    a = i*.31
    rod(linen if i%2 else brass,(0,1.981,.411),(.104*sin(a),2.029+.103*cos(a),.399),.011,.027,7)
end('Insignia',parent='Hiker')

for i,hair in enumerate(('743F2C','C8BCAD','402D2B')):
    ball(skin,(0,1.632,.039),(.339,.356,.323),n=16)
    ball(hair,(0,1.674,-.096),(.372,.366,.311))
    for s in [-1,1]:
        ball(skin,(s*.319,1.593,.045),(.067,.092,.069))
        ball(hair,(s*.304,1.766,.086),(.061,.137,.123))
        ball('FFF7D8',(s*.134,1.656,.33),(.068,.079,.033))
        ball('202D37',(s*.128,1.65,.357),(.042,.057,.024))
        ball('FFFFFF',(s*.113,1.673,.381),.014,n=6)
        rod(hair,(s*.072,1.759,.327),(s*.193,1.764,.291),.022)
        ball('DD785F',(s*.207,1.553,.282),(.059,.029,.029))
        if i==1:
            ball(hair,(s*.081,1.499,.325),(.093,.044,.048),(0,0,-s*.3))
        else:
            for h in range(4 if i==0 else 2):
                ball(hair,(s*(.298+.014*(h%2)),1.593-.11*h,-.044),(.084,.114,.13),n=8)
    if i==1:
        ball(hair,(0,1.409,.138),(.294,.223,.211))
    ball(skin,(0,1.563,.355),(.056,.052,.051))
    mouth = .35 if i==1 else .314
    path('893D39',[(-.075,1.464,mouth),(0,1.445,mouth),(.075,1.464,mouth)],.012)
    end('Face'+str(i),parent='Hiker')

for s,side in [(-1,'L'),(1,'R')]:
    x=s*.165
    rod(coat,(x,.28,0),(x,.667,0),.106,.131)
    box(sole,(x,.051,.051),(.254,.094,.379))
    box(leather,(x,.134,.046),(.249,.144,.36),.052)
    rod(leather,(x,.099,0),(x,.316,0),.129,.123)
    rod('B77B47',(x,.271,0),(x,.323,0),.137)
    end('Boot'+side,(x,.613,0),'Hiker')
    a,b=(s*.32,1.101,.014),(s*.42,.852,.075)
    c=(s*.493,1.047,.382) if s==1 else (s*.415,.625,.182)
    ball(coat,a,.124)
    rod(coat,a,b,.133,.104)
    ball(coat,b,.107)
    rod(coat,b,c,.111,.081)
    ball(linen,c,.105)
    ball(leather,c,.093)
    if s==1:
        path('925331',[(.478,.036,.431),c,(.507,1.716,.354),(.557,1.816,.377)],.034)
        ball('BF8044',(.557,1.816,.377),.061)
        rod(brass,(.508,1.604,.36),(.508,1.668,.357),.042)
    end('Arm'+side,a,'Hiker')

bpy.ops.wm.save_as_mainfile(filepath=str(out/'Folge.blend'))
bpy.ops.export_scene.gltf(filepath=str(out/'folge.glb'),export_format='GLB',export_yup=True)
