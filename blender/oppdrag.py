"""Per kirketjener og bjørnen på veien til Vera."""
import sys
from math import cos, sin, pi
from pathlib import Path
import bpy
from mathutils import Vector

out = Path(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
sys.path.insert(0, str(Path(__file__).resolve().parent))
from figur import axes, ball, box, end, parts, path, rod, scene


from random import Random
rng = Random(20)
out.mkdir(exist_ok=True, parents=True)
dark, light = '2D2226', 'FFF9E5'
wood, brass = 'E7AC63', 'FFC434'
sides = (-1, 1)

# Per's work clothes and red rake. A narrow build, long legs and sleeves.
slate, blue, seam = '536A8C', '788FB0', 'A2BBD0'
pants, shoes = '273039', '412F2A'
lime, zipper = 'ABDC4E', '496C3E'
skin, rose, hair = 'EBAA83', 'CC7961', 'EDE7D6'
for s in sides:
    hip=(.123*s,1.094,0)
    knee=(.144*s,.566,.035*s)
    ankle=(.174*s,.158,.034*s)
    rod(pants,ankle,knee,.093,.108)
    rod(pants,knee,hip,.113,.132)
    ball('353C43',knee,(.112,.123,.102))
    box(shoes,(ankle[0],.1,ankle[2]+.053),(.227,.178,.352),.048)
    box('1D2427',(ankle[0],.03,ankle[2]+.066),(.235,.058,.378),.022)
    for i in range(3):
        box('957055',(ankle[0],.187,ankle[2]+.07+i*.036),(.107,.012,.018),.004)
box(pants,(0,1.105,0),(.485,.308,.337),.085)
rod(blue,(0,1.13,0),(0,1.769,0),.235,.279,14)
ball(blue,(0,1.7,0),(.342,.175,.223))
rod(slate,(0,1.126,0),(0,1.18,0),.245,.246,14)
rod(skin,(0,1.742,0),(0,2.006,0),.139,.136)
rod(slate,(0,1.794,0),(0,1.92,0),.206,.204,14)
rod(blue,(0,1.90,0),(0,1.929,0),.207,.214,14)
for s in sides:
    path(lime,[(.139*s,1.923,.15),(.081*s,1.837,.202),(.018*s,1.784,.272),
               (.015*s,1.513,.271)],.009)
    path(seam,[(.17*s,1.842,.113),(.263*s,1.75,.158),(.305*s,1.646,.167)],.009)
box(zipper,(0,1.65,.273),(.013,.297,.012),.004)
box(lime,(0,1.75,.289),(.032,.084,.014),.004)
box('38584E',(0,1.741,.298),(.016,.028,.006),.003)
# The rake is planted beside the boot. Right hand on the wooden handle.
for s in sides:
    shoulder=(s*.297,1.711,0)
    elbow=(s*.409,1.377,.044 if s<0 else -.022)
    wrist=(s*(.574 if s<0 else .343),1.497 if s<0 else 1.041,.305 if s<0 else .11)
    rod(blue,shoulder,elbow,.122,.095)
    ball(blue,shoulder,.121)
    ball(slate,elbow,.102)
    rod(blue,elbow,wrist,.107,.073)
    ball(slate,wrist,(.077,.077,.076))
    palm=(-.61,1.536,.374) if s<0 else (.333,.954,.129)
    ball(skin,palm,(.085,.106,.085))
    if s<0:
        for i in range(4):
            ball(skin,(-.63+.008*i,1.477+.036*i,.43),(.058,.021,.042),n=8)
        ball(skin,(-.56,1.575,.434),(.04,.056,.037))
    else:
        ball(skin,(.305,.981,.193),(.037,.061,.041))
rod(wood,(-.547,.014,.39),(-.628,1.956,.39),.028,n=10)
rod('BD4034',(-.618,1.772,.39),(-.632,1.989,.39),.044)
box('A02C26',(-.632,1.994,.39),(.721,.079,.074),.012,(0,0,.055))
for i in range(11):
    x=(i-5)*.065
    rod('D83F32',(x-.632,2.002+.055*x,.389),(x-.636,2.117+.055*x,.488),.02,.013,7)
end('Per')
# Close cropped silver hair, white beard, warm smile and pronounced laugh lines.
ball(skin,(0,2.211,.018),(.323,.392,.307),n=18)
ball(skin,(0,2.115,.072),(.288,.245,.25),n=16)
ball('B8ADA2',(0,2.021,.111),(.278,.19,.237),n=16)
ball(hair,(0,1.978,.159),(.238,.159,.194),n=16)
ball(skin,(0,2.107,.191),(.249,.176,.163),n=16)
ball('D6D7D1',(0,2.413,-.048),(.321,.213,.278),n=16)
for i in range(12):
    a=(i-5.5)/5.5
    ball(rng.choice([hair,'FFFAE9','DBD8CC']),(.257*a,2.552-.103*a*a,.065),
         (.072,.078,.119),(.06,0,-.38),10)
for s in sides:
    ball(skin,(s*.315,2.17,.018),(.058,.093,.06))
    ball(rose,(s*.335,2.17,.053),(.024,.062,.028))
    ball(hair,(s*.281,2.35,-.018),(.06,.16,.16),(0,0,.128*s))
    for i in range(7):
        a=i/6
        ball('DAD9CE',(s*(.259-.155*a),2.124-.211*a,.117+.136*a),(.039,.042,.03),n=8)
    ball('F2AD8A',(s*.16,2.136,.256),(.1,.071,.055))
    ball('FFFAE6',(s*.127,2.22,.303),(.067,.045,.022),(0,0,.09*s))
    ball('34505A',(s*.126+.004,2.22,.323),(.035,.038,.014))
    ball(dark,(s*.126+.004,2.222,.334),(.022,.026,.01))
    ball(light,(s*.123-.009,2.237,.344),.009,n=8)
    path('9B5843',[(.065*s,2.226,.327),(.101*s,2.257,.331),(.13*s,2.265,.324),(.174*s,2.25,.32),(.192*s,2.22,.302)],.006)
    path('9D9084',[(s*.056,2.303,.32),(s*.134,2.32,.294),(s*.214,2.292,.246)],.021)
    path('C17F5A',[(s*.174,2.186,.304),(s*.208,2.194,.285)],.005)
    ball('D6CEC0',(s*.066,2.054,.344),(.081,.027,.021),(0,0,-.18*s))
for z in (2.378,2.413):
    path('D89471',[(-.139,z,.24),(-.075,z-.008,.273),(0,z-.013,.282),(.075,z-.008,.273),(.139,z,.24)],.005)
ball(skin,(0,2.161,.321),(.06,.111,.057))
ball('E79A72',(0,2.12,.369),(.067,.046,.051))
ball('6B3833',(0,2.009,.333),(.108,.039,.034))
path(light,[(-.117,2.035,.348),(-.077,2.018,.368),(0,2.01,.374),(.077,2.018,.368),(.117,2.035,.348)],.013)
end('PerHead',(0,1.953,0),'Per')

# A Scandinavian brown bear, with independent shoulders and hips for the gait.
fur, shadow, sun = '87492B', '64351F', 'A45D32'
ball(fur,(0,1.06,-.12),(.78,.75,1.23),n=16)
ball(fur,(0,1.234,.465),(.837,.748,.722),n=16)
ball(sun,(0,1.45,.26),(.704,.559,.676),n=12)
ball(shadow,(0,1.146,-1.32),(.191,.182,.174))
for s in sides:
    for i in range(6):
        ball(fur if i%2 else '914F2D',(s*(.674-.036*abs(i-3)),1.22+.109*cos(i),i*.296-.867),
             (.146,.336,.26),(.31,0,.19*s),n=8)
end('Bear')
for i,z in enumerate((.69,-.753)):
    for s in sides:
        x=s*.508
        ball(fur,(x,.835,z),(.307,.531,.35),n=12)
        rod(shadow,(x,.149,z),(x,.711,z),.193,.254)
        ball('4A281D',(x,.171,z+.09),(.235,.169,.322))
        for k in (-1,0,1):
            ball('CB9C6A',(x+.089*k,.115,z+.368),(.043,.051,.073),n=8)
        end(('Fore' if i==0 else 'Hind')+('L' if s<0 else 'R'),(x,1.139,z),'Bear')
ball(fur,(0,1.655,1.047),(.738,.671,.625),n=16)
for s in sides:
    ball(shadow,(s*.523,2.14,1.024),(.234,.252,.178))
    ball('B37451',(s*.521,2.141,1.151),(.137,.15,.071))
    ball('693928',(s*.518,2.124,1.183),(.101,.099,.047))
    ball('915336',(s*.459,1.523,1.364),(.27,.278,.2),n=10)
    ball('48291E',(s*.293,1.784,1.586),(.106,.073,.128))
    ball('281C16',(s*.293,1.78,1.622),(.084,.062,.101))
    ball(light,(s*.289-.033,1.821,1.677),.029,n=8)
    ball('C18853',(s*.306,1.985,1.514),(.149,.042,.043),(0,.24*s,-.2*s))
ball('D39B60',(0,1.484,1.647),(.401,.298,.312),n=14)
ball('42271F',(0,1.35,1.871),(.17,.075,.053))
ball('D78B79',(0,1.319,1.902),(.08,.038,.024))
for s in sides:
    ball('EDBA7D',(s*.104,1.49,1.785),(.196,.161,.152))
ball('2B2121',(0,1.615,1.963),(.188,.116,.11),n=14)
ball('75655B',(-.049,1.668,2.05),(.068,.021,.009))
end('BearHead',(0,1.413,.725),'Bear')

# Red petrol mower with rear collector, cooling grille and bail handle.
red, scarlet, rubber = 'BA2E24','EF4C2B','292E30'
box(red,(0,.286,0),(1.022,.253,1.34),.092,n=2)
box(scarlet,(0,.385,.011),(.913,.119,1.202),.055)
box(rubber,(0,.472,-.889),(.844,.533,.74),.092)
box('444646',(0,.755,-.907),(.888,.1,.75),.043)
for i in range(6):
    box('414948',(0,.286+.071*i,-1.254),(.776,.024,.029),.009)
for s in sides:
    for j in [-1,1]:
        z=.474*j
        r=.222 if j<0 else .184
        for a,b,c,f in [(.399,.58,rubber,1),(.578,.61,'C4BDB0',.643),(.61,.624,red,.308)]:
            rod(c,(a*s,r,z),(b*s,r,z),r*f,n=14)
    path('9EA4A2',[(s*.38,.378,-.41),(s*.43,.901,-1.027),(s*.439,1.407,-1.622)],.033)
    rod(rubber,(s*.439,1.264,-1.45),(s*.439,1.445,-1.651),.048)
    rod('6A7173',(s*.441,.708,-.807),(s*.441,.972,-1.101),.046)
    ball(red,(s*.467,.862,-.975),.072,n=8)
rod(rubber,(-.446,1.441,-1.65),(.446,1.441,-1.65),.051)
path(scarlet,[(-.427,1.301,-1.511),(-.38,1.379,-1.677),(.38,1.379,-1.677),(.427,1.301,-1.511)],.023)
box(rubber,(0,.56,.058),(.661,.285,.662),.057)
rod(scarlet,(0,.624,.015),(0,.797,.015),.376,.336,16)
rod('272D32',(0,.8,.015),(0,.822,.015),.247,n=16)
for k in range(-3,4):
    box('556164',(0,.829,.015+k*.056),(.427-.021*abs(k),.02,.018),.004)
rod('FFC44A',(.196,.65,.31),(.196,.736,.31),.064)
box('FFC743',(0,.285,.672),(.396,.087,.018),.008)
end('Mower')

# Bilberry patch, the fruit stays separate when picked.
for i in range(8):
    a=i*pi*.724
    x,z=.42*sin(a),.4*cos(a)
    ball('347046',(x,.196,z),(.389,.258,.356),n=8)
    h=.57+.146*sin(7*a)
    rod('5F7E33',(x,.091,z),(x,h,z),.041,.026,6)
    for j in range(5):
        u=j*2.415+a
        ball(['559641','7BAC45','97C553'][j%3],(x+.148*sin(u),h-.081*j,z+.148*cos(u)),
             (.105,.054,.223),(-.448,u,0),n=8)
end('Bilberry')
for i in range(8):
    a=i*pi*.724
    x,z=.48*sin(a),.46*cos(a)
    h=.677+.146*sin(7*a)
    for j in range(3):
        q=j*pi*2/3
        u,v=x+.096*sin(q),z+.094*cos(q)
        ball(['4458CA','525AD1','3A479F'][j],(u,h,v),.109,n=9)
        ball('262B70',(u,h+.093,v),(.05,.014,.05),n=7)
        ball('B7DBFF',(u-.055,h+.055,v+.064),.023,n=7)
end('Fruit')

# Export from the same origins used for animation. Keep an arranged studio scene.
for part in parts.values():
    if part.name not in ('Mower','Bilberry'):
        for p in part.data.polygons:
            p.use_smooth=True
bpy.ops.export_scene.gltf(filepath=str(out/'oppdrag.glb'),export_format='GLB',export_yup=True)
for name,x in [('Per',-1.96),('Bear',.34),('Mower',2.65),('Bilberry',-1.1),('Fruit',-1.1)]:
    parts[name].location=axes((x,0,1.48 if name in ('Bilberry','Fruit') else 0))
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            v=area.spaces.active
            v.shading.color_type='VERTEX'
            v.overlay.show_overlays=False
            v.region_3d.view_rotation=Vector((-.38,1,-.29)).to_track_quat('-Z','Y')
            v.region_3d.view_location=Vector((0,0,1.1))
            v.region_3d.view_distance=8.4
            v.region_3d.view_perspective='ORTHO'

def aim(o,p):
    o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()

scene.world=bpy.data.worlds.new('Dag')
scene.world.color=(.47,.5,.57)
for p,power,size,c in [((-4,-5,7),760,5,(1,.89,.73)),((4,-4,3),392,5,(.8,.93,1)),((0,3,5),589,3,(1,.81,.55))]:
    bpy.ops.object.light_add(type='AREA',location=p)
    l=bpy.context.object
    l.data.energy,l.data.size,l.data.color=power,size,c
    aim(l,(0,0,1.8))
bpy.ops.object.camera_add(location=(1,-10,2.33))
cam=scene.camera=bpy.context.object
cam.data.type='ORTHO'
scene.render.engine='CYCLES'
scene.cycles.samples=12
scene.cycles.max_bounces=3
scene.render.resolution_percentage=100
scene.render.resolution_x=scene.render.resolution_y=420
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.render.film_transparent=True
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.quality=95
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Oppdrag.blend'),compress=True)
for name,x,y,z,w,yaw in [('Per',-2.052,1.962,0,1.5,.145),('Bear',.34,1.546,1.2,2.17,-.24)]:
    for obj in parts.values():
        obj.hide_render=not obj.name.startswith(name)
    cam.location=Vector((x+10*yaw,-10-z,y+.67))
    aim(cam,(x,-z,y))
    cam.data.ortho_scale=w
    scene.render.filepath=str((out/(name.lower()+'.webp')).resolve())
    bpy.ops.render.render(write_still=True)

