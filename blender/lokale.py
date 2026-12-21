"""Blender 5.3. Shared vertex colours and game axes via figur.py."""
import sys
from pathlib import Path
from math import cos, sin, pi
import bpy
from mathutils import Vector

out = Path(sys.argv[-1]).resolve()
out.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sys.path.insert(0,str(Path(__file__).resolve().parent))
from figur import box, ball, rod, path, end, parts, axes, emit, scene

ink, rubber, steel, chrome = '162734','22262B','93ABB9','DBE6EF'
white, glass, gold, red, blue = 'FFFEF1','32556B','FFCE17','D81822','255A95'
sides = (-1,1)

def face(c, pts):
    # Double-sided flat inlay in game coordinates
    idx = tuple(range(len(pts)))
    emit(c,Vector((0,0,0)),([axes(p) for p in pts],[idx,idx[::-1]]))

def wheel(x,y,z,r,s):
    for col,w,l,r1 in [(rubber,0,.155,r),('383E44',.11,.163,r*.77),
                         (chrome,.16,.18,r*.68),(steel,.18,.19,r*.32),(ink,.19,.205,r*.16)]:
        rod(col,(x+s*w,y,z),(x+s*l,y,z),r1,n=16)
    for j in range(8):
        a=pi*j/4
        ball(ink,(x+s*.185,y+r*.48*cos(a),z+r*.48*sin(a)),(.008,r*.125,r*.092),(a,0,0),8)

# White Doblò Cargo Maxi II. Two rear barn doors and inset sliding door panels.
box(ink,(0,.405,0),(1.75,.26,4.3),.11)
box(white,(0,.885,0),(1.88,1.03,4.65),.19,n=3)
box(white,(0,1.495,-.62),(1.835,1.11,3.456),.175,n=3)
box(white,(0,1.965,-.34),(1.78,.206,3.79),.099,n=3)
for s in sides:
    x=s*.92
    face(white,[(x,1.24,.87),(x,1.94,.87),(s*.824,1.95,1.476),(s*.90,1.28,1.8)])
    face(glass,[(x*1.005,1.27,.16),(x*1.005,1.87,.16),(s*.857,1.87,1.355),(s*.895,1.295,1.71)])
    path(ink,[(x*1.013,1.26,.155),(x*1.013,1.88,.155),(s*.86,1.9,1.39),(s*.91,1.27,1.75),(x*1.013,1.26,.155)],.033)
    rod(white,(s*.83,1.94,1.44),(s*.916,1.278,1.78),.053)
    box(ink,(s*1.01,1.33,1.39),(.31,.069,.119))
    box(white,(s*1.114,1.4,1.39),(.2,.225,.18),.068,n=2)
    box(glass,(s*1.114,1.4,1.292),(.137,.157,.025),.01)
    box('D5DFE2',(s*.918,1.585,-1.014),(.024,.602,1.856),.01)
    box('F2F4ED',(s*.936,1.584,-1.001),(.025,.526,1.762),.01)
    for z in [-1.349,.129]:
        box(steel,(s*.941,.977,z),(.016,.982,.018))
    for z in [.019,.248]:
        box(ink,(s*.965,1.093,z),(.052,.177,.065))
    box(ink,(s*.956,.69,0),(.06,.103,2.42))
    box(ink,(s*.951,1.12,-1.77),(.027,.034,.79))
    box(red,(s*.823,1.29,-2.32),(.158,1.03,.111),.047)
    box('FFA42D',(s*.823,1.12,-2.38),(.149,.171,.051))
    box('DEF2ED',(s*.823,.95,-2.38),(.149,.111,.046))
    for z in [-1.55,1.54]:
        x=s*.873
        for k in range(10):
            a=k*pi/10
            rod('C8D2D1',(x*1.07,.38+.435*sin(a),z+.435*cos(a)),(x*1.07,.38+.435*sin(a+.32),z+.435*cos(a+.32)),.056)
        wheel(x,.37,z,.37,s)
    for col,h,w in [(ink,1.127,.497),(chrome,1.138,.446)]:
        ball(col,(s*.653,h,2.285),(w*.5,.131,.078),(.14,.27*s,-s*.49),14)
    for j in range(2):
        ball('FFFBDA',(s*(.56+.136*j),1.09+.072*j,2.363),(.063,.071,.024),n=10)
    box(ink,(s*.71,.693,2.312),(.31,.363,.089),.044)
    ball(white,(s*.67,.611,2.355),(.059,.059,.028))
    box('DDE5E7',(s*.379,1.271,-2.34),(.722,1.281,.05),.021)
    box(white,(s*.379,1.26,-2.37),(.676,1.2,.026))
box(ink,(0,1.629,1.604),(1.719,.746,.095),.046,(-.474,0,0))
box(glass,(0,1.627,1.645),(1.634,.658,.067),.032,(-.474,0,0))
for i in [-.43,.31]:
    rod(ink,(i-.31,1.366,1.838),(i+.296,1.397,1.827),.018)
box(white,(0,1.333,1.992),(1.656,.184,.882),.087,(.178,0,0),3)
box(ink,(0,.838,2.335),(.979,.626,.093),.045)
for j in range(6):box('3B4851',(0,.611+j*.087,2.384),(.871,.02,.014))
box(ink,(0,.446,-2.33),(1.78,.204,.171),.064)
box(ink,(.115,1.16,-2.4),(.16,.05,.046))
for s in sides:
    z=2.401*s
    box(white,(0,.787,z),(.52,.128,.022))
    box(blue,(-.226,.787,z+.014*s),(.066,.125,.023))
    for k in range(7):box(ink,(-.145+.055*k,.787,z+.015*s),(.028,.062,.012))
    rod(chrome,(0,1.126,z-.048*s),(0,1.126,z+.012*s),.102,n=16)
    rod('A02630',(0,1.126,z+.012*s),(0,1.126,z+.027*s),.081,n=16)
    for j in range(4):box(white,((j-1.5)*.029,1.126,z+.031*s),(.013,.069,.013))

# Olavsmerket. Gold trefoil cross and two outward-facing silver axes on red.
def hood(x,y,h=0):
    return (.59*x,1.438-.178*(.025+.59*y)+h,2.017+.59*y)
def badge(c,pts,h):
    face(c,[hood(x,y,h) for x,y in pts])
badge('D00921',[(-.44,-.54),(.44,-.54),(.41,-.02),(.32,.23),(.17,.42),(0,.56),(-.17,.42),(-.32,.23),(-.41,-.02)],.004)
for a,b in [((0,-.45),(0,.431)),((-.336,-.105),(.336,-.105))]:
    rod(gold,hood(*a,.012),hood(*b,.012),.023)
    for x,y in [a,b]:
        for off in [-.055,.055,0]:
            ball(gold,hood(x+(off if x==0 else 0),y+(off if x!=0 else 0),.015),(.026,.018,.026),n=10)
for s in sides:
    rod(gold,hood(s*.166,-.467,.009),hood(s*.166,.337,.009),.009)
    badge('FFFDF5',[(x*s,y) for x,y in [(.13,-.425),(.20,-.45),(.29,-.46),(.33,-.509),(.33,-.345),(.22,-.388),(.14,-.379)]],.022)
end('Doblo')

# Floating finds, sized to read at normal trail camera distance
box('F6DCAC',(0,0,0),(.533,.702,.13),.022)
for s in sides:box('8F243A',(0,0,s*.078),(.58,.741,.036),.012)
box('632039',(-.263,0,0),(.081,.752,.19))
for j in [-.25,-.206,.218,.26]:box(gold,(-.262,j,0),(.09,.018,.202))
box(gold,(.028,.03,.105),(.069,.411,.025))
box(gold,(.028,.108,.105),(.282,.067,.026))
box('CE4137',(.174,-.353,0),(.047,.178,.023))
end('Hymnal')
for s in sides:
    for z in [-.337,.33]:wheel(s*.32,.182,z,.177,s)
box(ink,(0,.22,0),(.89,.2,1.13),.087)
box('ED5D16',(0,.377,0),(.91,.214,1.04),.098,n=3)
box('FF9C26',(0,.456,-.05),(.656,.151,.79),.065)
box(ink,(0,.53,-.127),(.34,.045,.36))
box(red,(0,.564,-.16),(.21,.055,.135))
for s in sides:box('A7FFF1',(s*.263,.338,.522),(.203,.049,.059))
end('Robot')
box('F89920',(0,-.1,0),(.119,.779,.141))
box(ink,(0,-.363,0),(.142,.248,.159))
box(steel,(0,.314,0),(.603,.204,.202))
rod(chrome,(-.334,.314,0),(-.202,.314,0),.147,.093)
end('Hammer')
box(steel,(0,-.062,0),(.118,.828,.088))
rod(steel,(0,-.458,-.052),(0,-.458,.052),.137)
rod(ink,(0,-.458,-.058),(0,-.458,.058),.071,n=6)
for s in sides:path(chrome,[(0,.262,0),(.146*s,.344,0),(.155*s,.528,0)],.067)
end('Wrench')
for s in sides:
    path(red,[(s*.116,-.49,0),(s*.142,-.324,0),(0,.074,0)],.064)
    path(steel,[(0,.054,0),(-s*.079,.234,0),(-s*.036,.46,0)],.056)
rod(ink,(0,.067,-.084),(0,.067,.084),.079)
end('Pliers')
rod(steel,(0,-.16,0),(0,.524,0),.042)
box(chrome,(0,.501,0),(.13,.11,.05))
rod('305770',(0,-.475,0),(0,.023,0),.107,.139)
for y in [-.43,-.367,-.302,-.066]:rod('63EFE4',(0,y,0),(0,y+.024,0),.131)
end('Driver')
box(gold,(0,.11,0),(.65,.444,.246),.093)
box(ink,(.074,-.197,0),(.21,.491,.215),.051,(0,0,.148))
box('FFBB13',(.114,-.456,0),(.46,.187,.286))
rod(ink,(-.285,.127,0),(-.515,.127,0),.163,.087)
rod(steel,(-.493,.127,0),(-.735,.127,0),.024)
end('Drill')

from vukunokler import keys
keys()
from stiklestad import hall, village, ricky, equipment, details
hall()
village()
ricky()
equipment()

# Two colours, one shared birthday hunt. The origin sits at box centre.
for name,paper,lid,ribbon in [('RoseGift','BD2250','F34167','FFD44E'),('BlueGift','057893','12B3BD','FFF0AB')]:
    box(paper,(0,-.04,0),(.71,.56,.63),.052,n=2)
    box(lid,(0,.24,0),(.759,.142,.669),.037,n=2)
    box(ribbon,(0,-.003,0),(.118,.65,.643),.014)
    box(ribbon,(0,-.003,0),(.723,.65,.118),.014)
    box(ribbon,(0,.249,0),(.118,.148,.684),.012)
    box(ribbon,(0,.249,0),(.772,.148,.118),.012)
    for s in sides:
        path(ribbon,[(s*x,y,s*z) for x,y,z in [(0,.36,0),(.145,.55,.033),(.253,.53,.049),(.266,.434,.05),(.191,.374,.022),(0,.36,0)]],.038)
        box(ribbon,(s*.109,.336,-s*.109),(.292,.025,.078),.01,(0,.79,0))
    ball(ribbon,(0,.39,0),(.086,.081,.09))
    end(name)

# Local caretakers. Caps, hardhats, work jackets and different hair silhouettes.
for i,(name,coat,hair) in enumerate([
 ('Ole','3A806A','D79B55'),('Henning','386193','72422A'),
 ('Selmar','B64C32','BFAFA0'),('Gudrun','813669','683A2D'),
 ('Bob','FF7A10','8C503C'),('Kaare','146778','DEDFD7'),
 ('Bjorn','A04332','54382B'),('Stian','3F6686','BB7136'),('Anne','367E6B','D89246'),
 ('Peter','254E5B','705044'),('Sunniva','DEDAD2','A47654'),('PerSteinar','286457','A65A35'),
 ('Sabine','493565','48302B'),('Gudlaug','087970','BD552D')]):
    woman=i in (3,8,10,12,13)
    hard=i in (4,5)
    skin=['F0AA78','C58663','E8A977'][i%3]
    for s in sides:
        x=s*.143
        box(ink,(x,.063,.045),(.247,.106,.407))
        box('54382A',(x,.139,.05),(.233,.174,.392),.06)
        rod('2E4056',(x,.205,.006),(s*.114,.992,0),.105,.149)
        if hard:rod(gold,(x,.321,0),(x,.382,0),.118)
        a,b,c=(s*.273,1.422,0),(s*.384,1.127,.041),(s*.355,.916,.209)
        ball(coat,a,.134)
        rod(coat,a,b,.134,.103)
        ball(coat,b,.105)
        rod(coat,b,c,.105,.08)
        ball(skin,c,(.099,.121,.099))
    box('2E4056',(0,.94,0),(.52,.246,.339),.092)
    rod(coat,(0,.941,0),(0,1.477,0),.29,.319,14)
    ball(coat,(0,1.44,0),(.371,.157,.314))
    if name not in ('Sabine','Gudlaug'):
        rod(white,(0,.995,.296),(0,1.553,.303),.016)
        box('F5EFE1',(.146,1.35,.286),(.118,.086,.021))
    for s in sides:
        if hard:rod('FCF399',(s*.13,1.054,.259),(s*.199,1.507,.246),.029)
        else:rod('214252',(s*.031,1.458,.301),(s*.147,1.567,.22),.024)
    rod(skin,(0,1.488,0),(0,1.753,0),.14)
    ball(skin,(0,1.898,.037),(.343,.391,.313),n=14)
    ball(hair,(0,2.087,-.035),(.361,.27,.326))
    if woman:
        ball(hair,(0,1.89,-.193),(.352,.426,.25))
        ball(hair,(0,2.163,-.273),.184)
    if i in (0,2,4,6,7,9,11):
        ball(hair,(0,1.694,.089),(.292,.169,.259))
        ball(skin,(0,1.788,.148),(.267,.172,.219))
    for s in sides:
        ball(skin,(s*.325,1.877,.015),(.078,.096,.067),n=8)
        ball(hair,(s*.309,1.997,-.043),(.065,.323 if woman else .154,.177))
        ball(white,(s*.134,1.915,.321),(.078,.085,.048))
        ball(ink,(s*.129,1.918,.367),(.041,.056,.019))
        ball(white,(s*.12,1.937,.386),.011,n=6)
        rod(hair,(s*.064,2.014,.357),(s*.213,2.037,.301),.022)
        if i in (2,3,5,12):
            path(ink,[(x*s,y,.38) for x,y in [(.004,1.965),(.046,1.96),(.071,1.831),(.217,1.837),(.243,1.981),(.049,1.98)]],.012)
    ball(skin,(0,1.827,.366),(.054,.059,.055))
    path('78322A',[(-.098,1.758,.341),(-.051,1.722,.359),(.043,1.722,.359),(.089,1.753,.34)],.012)
    if hard or i in (0,1,6):
        c=(gold if i==4 else white) if hard else coat
        ball(c,(0,2.163,0),(.389,.26,.359))
        ball(c,(0,2.115,.122),(.403,.049,.391))
        if hard:box(c,(0,2.355,.037),(.096,.135,.422))
    else:
        for k in range(6):
            ball(hair,((k-2.5)*.092,2.174-.04*cos(k),.211),(.103,.129,.096))
    if name=='Sabine':
        # Clerical shirt, white tab and pendant cross.
        rod(ink,(0,1.482,0),(0,1.617,0),.253,.192,16)
        box(white,(0,1.58,.226),(.132,.077,.054),.007)
        for s in sides:
            rod(gold,(s*.148,1.517,.222),(0,1.298,.33),.009)
            ball('F2D289',(s*.351,1.789,.095),.037)
        box(gold,(0,1.229,.337),(.031,.167,.023),.006)
        box(gold,(0,1.258,.337),(.117,.03,.023),.006)
    if name=='Gudlaug':
        # A warm scarf and a music folder with beamed notes.
        rod('F4AC32',(0,1.481,0),(0,1.574,0),.305,.255,16)
        for s in sides:
            ball(hair,(s*.298,1.774,-.067),(.111,.253,.167))
        box('47253D',(.269,1.026,.336),(.391,.46,.07),.026,(0,0,-.13))
        box('FFF2D0',(.27,1.244,.334),(.354,.027,.047),.007,(0,0,-.13))
        for x,y in [(.221,.981),(.352,1.016)]:
            ball(gold,(x-.025,y,.376),(.054,.035,.015))
            rod(gold,(x+.012,y,.378),(x+.012,y+.147,.378),.013)
        rod(gold,(.233,1.119,.378),(.364,1.154,.378),.024)
    if name=='Peter':
        # A folded wool hat, a golden neck warmer and an empty belt clip.
        ball('A44828',(0,2.185,-.019),(.389,.273,.355))
        rod('D26730',(0,2.075,0),(0,2.199,0),.396,.376,24)
        for k in range(24):
            a=k*pi/12
            rod('B4502C',(.393*cos(a),2.091,.393*sin(a)),(.374*cos(a),2.186,.374*sin(a)),.008,n=5)
        box('FBD79D',(.106,2.136,.384),(.122,.091,.017),.008)
        rod('EDAF39',(0,1.494,0),(0,1.602,0),.265,.225,14)
        box('D88927',(-.139,1.394,.292),(.139,.323,.059),.018)
        box('85492F',(.226,1.021,.205),(.075,.145,.05),.012)
        path('D5D1BB',[(.215,.996,.24),(.185,.949,.24),(.231,.907,.24),(.275,.949,.24),(.244,.996,.24)],.013)
    details(name)
    end(name)
from pilegrim import pilgrim_models
pilgrim_models()
from fjell import mountain_models
mountain_models()
bpy.ops.export_scene.gltf(filepath=str(out/'lokale.glb'),export_format='GLB',export_yup=True)
for k,obj in enumerate(parts.values()):
    if k and not obj.parent:obj.location=axes((3+(k-1)%8*1.6,0,((k-1)//8)*3))
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Lokale.blend'),compress=True)

# A four-by-four portrait sheet keeps dialogue art consistent with the GLB.
for obj in parts.values():obj.hide_render=True
for i,name in enumerate(['Ole','Henning','Selmar','Gudrun','Bob','Kaare','Bjorn','Stian','Anne','Peter','Sunniva','PerSteinar','VukuKey','DagPetter','Pilgrim']):
    obj=parts[name]
    obj.hide_render=False
    key = name=='VukuKey'
    obj.location=axes(((i%4-1.5)*2.75, (1.5-i//4)*2.75-(0 if key else 1.444 if name=='Pilgrim' else 1.83),0))
    if key:
        obj.rotation_euler.y=-.61
        obj.rotation_euler.z=.17
        obj.scale=(.96,)*3
    else:
        obj.rotation_euler.z=.17 if i%2 else -.14
# The friends share the last portrait cell and one conversation.
for s,name in [(-1,'Sabine'),(1,'Gudlaug')]:
    obj=parts[name]
    obj.hide_render=False
    obj.scale=(.81,)*3
    obj.location=axes((4.125+s*.316,-4.125-1.526,0))
    obj.rotation_euler.z=-s*.15
def aim(o):
    o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
scene.world=bpy.data.worlds.new('Lys')
scene.world.color=(.63,.69,.73)
for p,power,c in [((-4,-6,5),850,(1,.9,.71)),((5,-4,2),560,(.84,.93,1)),((2,2,5),600,(1,.86,.55))]:
    bpy.ops.object.light_add(type='AREA',location=p)
    lamp=bpy.context.object
    lamp.data.energy,lamp.data.size,lamp.data.color=power,6,c
    aim(lamp)
bpy.ops.object.camera_add(location=(0,-12,0))
scene.camera=cam=bpy.context.object
aim(cam)
# Fill the bottom row, furthest from the overhead lamps.
bpy.ops.object.light_add(type='AREA',location=(-1.6,-3,-3.3))
fill=bpy.context.object
fill.data.energy,fill.data.size=95,2
fill.rotation_euler=(axes((-1.38,-4.12,0))-fill.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.light_add(type='AREA',location=(4.12,-2,-3.9))
friends=bpy.context.object
friends.data.energy,friends.data.size=72,1.5
friends.rotation_euler=(axes((4.12,-4.12,0))-friends.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO'
cam.data.ortho_scale=11
scene.render.engine='CYCLES'
scene.cycles.samples=5
scene.render.resolution_percentage=100
scene.render.resolution_x=1280
scene.render.resolution_y=1280
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.render.film_transparent=True
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.quality=84
scene.render.filepath=str(out/'lokale.webp')
bpy.ops.render.render(write_still=True)
