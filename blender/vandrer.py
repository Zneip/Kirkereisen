"""Kirkereisen. Poseable explorer and three tools. Game axes X right, Y up, Z forward."""
import sys
from math import cos, sin, pi
from pathlib import Path
import bpy
from mathutils import Vector

out = Path(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
sys.path.insert(0, str(Path(__file__).resolve().parent))
from figur import axes, ball, box, end, parts, path, rod, scene

# A little mountain and sun mark repeated on the cap and rucksack.
ink='1E303F'
night='213F54'
blue='206B91'
teal='218F99'
mint='59C7B0'
pine='134E55'
honey='FFAF21'
lemon='FFDB6A'
orange='DA6C15'
cream='FFF1CC'
rust='A24D27'
saddle='C37939'
bark='653225'
wood='E2A45C'
brass='FFCB55'
red='CC3B30'
coral='FA6040'
wine='932432'
skin='F2AA75'
cheek='E48160'
hair='753924'
shade='452431'
snow='FFFCF2'
def patch(y,z,s,sign):
    def p(x,h,k):return (x*s,y+h*s,z+k*sign*s)
    rod(wood,p(0,0,0),p(0,0,.022),.111*s,n=16)
    rod(pine,p(0,0,.021),p(0,0,.030),.093*s,n=16)
    path(cream,[p(-.063,-.038,.038),p(-.004,.033,.038),p(.055,-.038,.038)],.012*s)
    rod(lemon,p(.041,.041,.029),p(.041,.041,.042),.017*s,n=9)

# The torso pivots just above the hips.
box(night,(0,.601,0),(.555,.186,.377),.077,n=2)
box(blue,(0,.869,0),(.60,.55,.424),.143,n=3)
box(teal,(0,1.033,0),(.632,.25,.438),.121,n=2)
box('184765',(0,.643,0),(.607,.087,.434),.041)
box('52B2BA',(0,.692,.009),(.593,.019,.421),.008)
box(ink,(0,.85,.218),(.038,.384,.021),.007)
box(cream,(0,.85,.233),(.013,.376,.012),.004)
box(brass,(0,.944,.248),(.041,.063,.023),.009)
for s in [-1,1]:
    box(night,(.167*s,.79,.211),(.163,.042,.03),.012,(0,0,.53*s))
    box('55B4B0',(.165*s,.802,.225),(.146,.015,.018),.006,(0,0,.53*s))
    # Waxed leather straps wrap from pack to the front of the jacket.
    box(bark,(s*.242,1.112,0),(.105,.093,.474),.034)
    box(bark,(s*.239,.958,.202),(.093,.333,.057),.024,(0,0,-s*.117))
    box(saddle,(s*.239,1.011,.231),(.067,.215,.013),.006,(0,0,-s*.117))
    box(brass,(s*.245,.909,.239),(.092,.072,.026),.013)
    box(bark,(s*.245,.91,.254),(.06,.038,.011),.005)
# Gathered scarf, with a loose end and cream knitted stripes.
ball(wine,(0,1.142,0),(.378,.119,.314),n=16)
ball(red,(0,1.187,.011),(.386,.116,.326),rot=(.09,0,.072),n=16)
ball(coral,(0,1.23,0),(.358,.083,.312),rot=(-.05,0,-.078),n=16)
box(red,(-.173,1.032,.263),(.136,.259,.078),.032,(-.18,0,-.30))
for h in [.953,.98]:
    box(cream,(-.20,h,.31),(.117,.014,.015),.005,(0,0,-.30))
ball(coral,(-.132,1.14,.279),(.105,.095,.085))

# Rucksack, straps, pocket, piping, rolled mat and flask.
box(bark,(0,.867,-.304),(.60,.60,.302),.091,n=2)
box(saddle,(0,.873,-.346),(.594,.54,.312),.079,n=2)
box(rust,(0,.65,-.387),(.601,.142,.237),.054,n=2)
box(bark,(0,.798,-.474),(.418,.248,.13),.052)
box('D78940',(0,.793,-.493),(.389,.215,.126),.047,n=2)
box(wood,(0,.855,-.54),(.385,.076,.05),.025)
box(bark,(0,1.022,-.484),(.619,.203,.094),.043,n=2)
box('E89744',(0,1.041,-.505),(.605,.186,.084),.039,n=2)
patch(1.043,-.545,.71,-1)
for s in (-1,1):
    box(bark,(s*.202,.97,-.551),(.066,.273,.038),.015)
    box(brass,(s*.202,.949,-.579),(.089,.083,.025),.012)
    box(bark,(s*.202,.948,-.593),(.049,.043,.01),.005)
    box(wood,(s*.202,.894,-.573),(.034,.052,.02),.006)
    box(saddle,(s*.307,.774,-.334),(.103,.22,.157),.028)
rod(pine,(-.363,1.211,-.374),(.363,1.211,-.374),.12,n=14)
rod('42B9AD',(-.347,1.211,-.374),(.347,1.211,-.374),.126,n=14)
for s in (-1,1):
    rod(bark,(.179*s,1.211,-.374),(.24*s,1.211,-.374),.132,n=14)
    rod(wood,(.185*s,1.211,-.374),(.196*s,1.211,-.374),.133,n=14)
    for j,c in enumerate([mint,pine,mint,pine]):
        rod(c,(s*(.36+.004*j),1.211,-.374),(s*(.365+.004*j),1.211,-.374),.098-.024*j,n=14)
rod('AECEDA',(.332,.799,-.346),(.332,1.041,-.346),.074)
rod(ink,(.332,1.034,-.346),(.332,1.085,-.346),.058)
rod('D74736',(.332,.85,-.346),(.332,.955,-.346),.076)
end('Torso',(0,.586,0))

# A rounded freckled face with a fringe below a paneled cap.
ball(hair,(0,1.565,-.079),(.422,.413,.38),n=18)
ball(skin,(0,1.538,.043),(.386,.353,.349),n=24)
for s in (-1,1):
    ball(skin,(s*.377,1.48,.011),(.071,.093,.071))
    ball(cheek,(s*.396,1.477,.057),(.042,.055,.026))
    for x,y,z,w in [(.354,1.607,.125,.059),(.304,1.676,.204,.055),(.266,1.694,.249,.044)]:
        ball(hair,(s*x,y,z),(w,.099,w*.82),(.11,0,-s*.252))
    # Eyes with a dark lash, warm iris, and a single catchlight.
    ball('492631',(s*.145,1.532,.361),(.043,.064,.024),rot=(0,s*.39,0))
    ball('221D29',(s*.145,1.542,.373),(.034,.049,.017),rot=(0,s*.39,0))
    ball(snow,(s*.145-.009,1.565,.389),.012,n=8)
    ball(shade,(s*.149,1.623,.35),(.068,.019,.018),rot=(0,s*.42,-s*.135))
    ball('F18561',(s*.231,1.455,.305),(.067,.031,.012),rot=(.12,s*.62,0))
    for x,y,z in [(.214,1.456,.328),(.256,1.465,.300),(.234,1.441,.313)]:
        ball('BA543B',(s*x,y,z),.006,n=6)
ball('FFB07A',(0,1.473,.388),(.053,.042,.039))
path('883728',[(x,1.374+2.7*x*x,.356-1.11*x*x) for x in [-.085,-.052,0,.052,.085]],.012)
for j in range(9):
    a=(j-4)*.339
    x,z=.354*sin(a),-.362*cos(a)-.048
    ball('783722' if j%2 else '612E25',(x,1.457+.012*(j%3),z),(.11,.16,.083),rot=(0,-a,-.19))
for x,y,z,tilt in [(-.19,1.698,.301,-.35),(-.097,1.712,.333,-.63),(.046,1.732,.332,-.73)]:
    ball(hair,(x,y,z),(.084,.089,.038),rot=(.03,0,tilt))
# Cap band, contrast brim, crown seams, top button and back adjuster.
rod(orange,(0,1.689,-.015),(0,1.772,-.015),.438,.455,24)
ball(honey,(0,1.759,-.017),(.452,.289,.446),n=24)
rod(honey,(0,1.716,-.015),(0,1.781,-.015),.456,.452,24)
ball(orange,(0,1.718,.31),(.453,.047,.331),rot=(.045,0,0),n=20)
ball('FFC131',(0,1.746,.307),(.456,.043,.34),rot=(.045,0,0),n=20)
for j in range(6):
    a=(j+.5)*pi/3
    path('E98C1D',[(.453*cos(t)*sin(a),1.76+.291*sin(t),-.017+.447*cos(t)*cos(a)) for t in [0,.23,.46,.69,.92,1.15,1.38,1.56]],.007,5)
ball(orange,(0,2.044,-.017),(.062,.04,.057))
box('593127',(0,1.762,-.461),(.24,.104,.067),.046,n=2)
box(orange,(0,1.74,-.504),(.278,.057,.03),.012)
for x in (-.075,-.025,.025,.075):
    ball(brass,(x,1.74,-.519),.012,n=6)
patch(1.868,.393,.87,1)
end('Head',(0,1.207,0),'Torso')


# The split limbs allow independent elbow and knee bends in the game.
for s,side in [(-1,'R'),(1,'L')]:
    x=s*.37
    ball(blue,(x,1.005,0),(.134,.155,.153))
    rod(blue,(x,1.017,0),(x,.805,0),.139,.12,12)
    rod(teal,(x,.969,0),(x,1.072,0),.143,.132,12)
    rod(lemon,(x,.937,0),(x,.97,0),.14,.144,12)
    ball(blue,(x,.82,0),(.12,.132,.127))
    end('Arm'+side,(x,1.054,0),'Torso')
    rod(blue,(x,.821,0),(x,.638,0),.121,.111,12)
    rod(night,(x,.666,0),(x,.59,0),.122,.111,12)
    rod('5CB7BF',(x,.677,0),(x,.652,0),.124,n=12)
    ball(skin,(x,.551,.014),(.1,.118,.117))
    ball(skin,(x-s*.082,.563,.057),(.049,.065,.068))
    end('Forearm'+side,(x,.811,0),'Arm'+side)
    x=s*.155
    box(night,(x,.474,0),(.257,.275,.292),.073,n=2)
    box('305471',(x+s*.099,.449,-.01),(.084,.138,.208),.019)
    box('486375',(x+s*.113,.496,.003),(.077,.045,.204),.015)
    ball(ink,(x,.347,.003),(.124,.121,.135))
    end('Thigh'+side,(x,.583,0))
    box(ink,(x,.295,0),(.236,.152,.249),.043)
    rod('B6D6C3',(x,.276,0),(x,.212,0),.131)
    rod(red,(x,.251,0),(x,.226,0),.132)
    box(bark,(x,.15,.014),(.277,.158,.316),.048,n=2)
    box(rust,(x,.106,.066),(.274,.152,.407),.064,n=2)
    box(ink,(x,.04,.062),(.287,.078,.432),.027)
    box(wood,(x,.085,.062),(.28,.024,.416),.01)
    box(bark,(x,.124,.206),(.275,.094,.14),.043,n=2)
    for i in range(2):
        rod(lemon,(x-.071,.216-i*.031,.126+i*.043),(x+.071,.216-i*.031,.126+i*.043),.011)
    end('Boot'+side,(x,.343,0),'Thigh'+side)

# A stylized woodsman's tool and the tiny models for the floating buttons.
rod(saddle,(0,-.178,0),(0,.711,0),.059,.045,12)
rod(rust,(0,-.193,0),(0,-.038,0),.064,.058,12)
rod(brass,(0,-.14,0),(0,-.108,0),.065,n=12)
box('34465A',(0,.61,.018),(.177,.175,.328),.03)
box('81A6B5',(0,.61,.213),(.137,.242,.218),.034)
box('DDF7FA',(0,.61,.327),(.109,.305,.088),.023)
box(red,(0,.61,-.107),(.194,.168,.129),.017)
rod(brass,(-.094,.61,.024),(.094,.61,.024),.039)
end('Axe')
# The fishing rod includes a bent tip, brass reel, line and contrasting float.
path('B85823',[(-.53,-.54,0),(-.07,.065,0),(.192,.327,0),(.407,.452,0),(.57,.47,0)],.033)
rod(wood,(-.57,-.592,0),(-.31,-.248,0),.069,.055)
rod('233746',(-.408,-.38,0),(-.252,-.18,0),.061)
rod('25394C',(-.177,-.255,-.085),(-.177,-.255,.085),.142,n=16)
for s in [-1,1]:
    rod(brass,(-.177,-.255,s*.083),(-.177,-.255,s*.104),.108,n=16)
    rod(ink,(-.177,-.255,s*.102),(-.177,-.255,s*.116),.05)
for t in [.13,.43,.74,.95]:
    x,y=-.53+.46*t,-.54+.605*t
    rod(brass,(x,y,0),(x+.025,y+.033,0),.046)
rod(cream,(.57,.47,0),(.57,-.111,0),.016)
rod(ink,(.57,-.369,0),(.57,-.069,0),.023)
ball(cream,(.57,-.26,0),(.098,.119,.098))
rod('F33F19',(.57,-.24,0),(.57,-.139,0),.102,.086,12)
ball(lemon,(.57,-.098,0),.042)
end('Rod')
for i in range(9):
    x=(i-4)*.151
    y=.115-.45*x*x
    box(wood if i%2 else saddle,(x,y,0),(.146,.098,.646),.012,(0,0,-.79*x))
for s in (-1,1):
    for j in (-1,0,1):
        x=j*.567
        y=.115-.45*x*x
        box(bark,(x,y+.118,.309*s),(.078,.464,.079),.01)
        box(brass,(x,y+.342,.309*s),(.108,.065,.108),.011)
    path(rust,[(x,.39-.45*x*x,.309*s) for x in [-.637,-.33,0,.33,.637]],.043)
    path(bark,[(x,.04-.45*x*x,.241*s) for x in [-.66,-.33,0,.33,.66]],.061)
end('Bridge')

# Arrange the parts for inspection, then restore tool origins for use in the game.
for k,p in [('Rod',(-1.4,1.3,0)), ('Axe',(1.32,1.1,0)), ('Bridge',(1.53,.11,.03))]:
    parts[k].location=axes(p)
parts['Axe'].rotation_euler=(0,0,1.16)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            view=area.spaces.active
            view.shading.color_type='VERTEX'
            view.overlay.show_overlays=False
            view.region_3d.view_rotation=Vector((-.32,1,-.13)).to_track_quat('-Z','Y')
            view.region_3d.view_location=Vector((0,0,1))
            view.region_3d.view_distance=4.4
            view.region_3d.view_perspective='ORTHO'
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Vandrer.blend'),compress=True)
for k in ['Axe','Rod','Bridge']:
    parts[k].location=(0,0,0)
    parts[k].rotation_euler=(0,0,0)
bpy.ops.export_scene.gltf(filepath=str(out/'vandrer.glb'),export_format='GLB',export_yup=True)
