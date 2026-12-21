"""Kirkereisen. Stedsspesifikke miniatyrer. Fotogrunnlag i KIRKER.md.

Blender Z er opp. Lokale fasader vender mot -Y, med utstikk mot betrakteren.
Eksporter hver bygning i origo før de stilles opp side ved side i arbeidsfila.
"""
import bpy
import sys
from contextlib import contextmanager
from math import cos, sin, pi
from pathlib import Path
from random import Random

out = Path(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)

lime, cream, milk = 'FFF5DC', 'E4D7B8', 'FFFBEF'
slate, lead, charcoal = '526173', '788493', '293745'
stone, granite, ash = '968F81', '706C63', 'BCB5A3'
oak, red, tile, gold = '78402A', 'A33624', 'B64528', 'F2B340'
glass, iron, pine, copper = '355566', '263442', '345E53', '54877D'
sides = [-1, 1]
quarter = pi/2
verts, faces, colors = [], [], []
origin = (0, 0, 0)


def point(x, y, z):
    u, v, a = origin
    return (u + x*cos(a) - y*sin(a), v + x*sin(a) + y*cos(a), z)


@contextmanager
def at(x, y, angle=0):
    global origin
    prev = origin
    origin = (*point(x, y, 0)[:2], prev[2] + angle)
    try:
        yield
    finally:
        origin = prev


def polygon(color, coords):
    faces.append(tuple(range(len(verts), len(verts)+len(coords))))
    verts.extend(point(*p) for p in coords)
    colors.append(color)


def solid(color, lower, upper):
    polygon(color, lower[::-1])
    polygon(color, upper)
    for i in range(len(lower)):
        polygon(color, [lower[i-1], lower[i], upper[i], upper[i-1]])


def box(color, x, y, z, w, d, h):
    def ring(k):
        return [(x+u*w/2, y+v*d/2, k) for u, v in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    solid(color, ring(z), ring(z+h))


def drum(color, z, r, h, top=None, n=8):
    # Radius to flat face, including for the eight wall planes at Alstadhaug.
    def ring(k, radius):
        return [(cos(a)*radius/cos(pi/n), sin(a)*radius/cos(pi/n), k)
                for a in ((2*i+1)*pi/n for i in range(n))]
    solid(color, ring(z,r), ring(z+h,r if top is None else top))


def plate(color, edge, depth):
    polygon(color, [(x, -depth, z) for x, z in edge])


def strip(color, x, z, w, h, depth):
    plate(color, [(x-w/2,z),(x+w/2,z),(x+w/2,z+h),(x-w/2,z+h)], depth)


def roof(w, d, z, rise, color=slate, wall=lime, over=.095):
    # Pitched roof with actual gable ends, projecting verge boards and ridge.
    r = w/2
    for side in sides:
        with at(0,side*d/2, pi if side>0 else 0):
            plate(wall,[(-r,z),(r,z),(0,z+rise)],0)
    e = r+over
    for s in sides:
        outline = [(0,z+rise),(e*s,z-over*rise/r)]
        edge = outline + [(x,v+.09) for x,v in outline[::-1]]
        if s < 0:
            edge.reverse()
        solid(color, [(x,d/2+over,v) for x,v in edge], [(x,-d/2-over,v) for x,v in edge])
        for side in sides:
            with at(0,side*d/2, pi if side>0 else 0):
                plate(lead if color!=tile else 'ED8546',edge,over+.003)
    box(color,0,0,z+rise+.038,.115,d+2*over+.055,.08)


def hall(w,d,h,rise,wall=lime,cap=slate,trim=None):
    box(granite,0,0,-.21,w+.06,d+.06,.42)
    box(wall,0,0,.205,w,d,h-.205)
    if trim:
        for s in sides:
            for t in sides:
                box(trim,s*(w/2-.03),t*(d/2-.03),.2,.11,.11,h-.2)
        box(trim,0,0,h-.10,w+.04,d+.04,.10)
        box(trim,0,0,.23,w+.045,d+.045,.075)
    roof(w,d,h,rise,cap,wall)


def opening(color, width, z, h, depth, style):
    r = width/2
    edge = [(-r,z),(r,z)]
    if style == 'round':
        edge += [(r*cos(a),z+h-r+r*sin(a)) for a in (pi*i/8 for i in range(9))]
    elif style == 'point':
        edge += [(r,z+h-r),(0,z+h),(-r,z+h-r)]
    else:
        edge += [(r,z+h),(-r,z+h)]
    plate(color,edge,depth)


def window(w,h,z,frame=cream,style='point',bars=milk,split=True):
    opening(frame,w+.14,z-.05,h+.14,.023,style)
    opening(glass,w,z,h,.036,style)
    line = min(.034,w*.1)
    if split:
        strip(bars,0,z,line,h-.055,.042)
    for i in range(1, 4 if h>1.05 else 3):
        strip(bars,0,z+(h-w*.43)*i/(4 if h>1.05 else 3),w,line*.82,.044)
    box(frame,0,-.045,z-.084,w+.21,.14,.081)


def door(w,h,trim=cream,style='square',wood=oak):
    opening(trim,w+.22,.17,h+.14,.035,style)
    opening(wood,w,.17,h,.055,style)
    strip('482C25',0,.17,.028,h-.05,.064)
    for s in sides:
        for z in [.32,h*.69]:
            strip('532F22',s*w*.37,z,w*.26,.035,.067)
        box(gold,s*.066,-.082,.68,.055,.052,.08)
    box(stone,0,-.14,.078,w+.26,.29,.102)
    box(ash,0,-.235,-.022,w+.39,.46,.108)


def finial(z, vane=False):
    drum(gold,z-.05,.07,.13,.05)
    box(gold,0,0,z,.048,.05,.51)
    if vane:
        box(gold,.14,0,z+.25,.29,.045,.145)
    else:
        box(gold,0,0,z+.3,.32,.054,.047)


def belfry(z,r,h,wall,trim,n=4,pair=False,arch='round'):
    drum(wall,z,r,h,n=n)
    drum(trim,z,r+.032,.08,n=n)
    drum(trim,z+h-.077,r+.042,.09,n=n)
    for i in range(n):
        with at(0,0,i*2*pi/n), at(0,-r):
            for x in ([-.29*r,.29*r] if pair else [0]):
                with at(x,0):
                    width = r*(.41 if n==8 or pair else .68)
                    opening(trim,width+.065,z+h*.16,h*.69,.015,arch)
                    opening(iron,width,z+h*.19,h*.61,.026,arch)
                    for j in range(3):
                        strip(lead,0,z+h*(.25+j*.13),width,.028,.034)


def steeple(z,r,h,cap,peaked=False,vane=False):
    drum(cap,z,r+.09,.21,r*.86,4)
    drum(cap,z+.18,r*.85,h-.18,.022)
    if peaked:
        for i in range(4):
            with at(0,0,i*quarter),at(0,-r):
                plate(lime,[(-r,z),(r,z),(0,z+.47)],.06)
                plate(charcoal,[(-r-.08,z), (0,z+.47),(r+.08,z),(0,z+.57)],.079)
                opening(lead,.126,z+.1,.16,.088,'round')
    finial(z+h,vane)


def finish(name, parent=None):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    palette = list(dict.fromkeys(colors))
    for code in palette:
        material = bpy.data.materials.get(code)
        if not material:
            material = bpy.data.materials.new(code)
            material.diffuse_color = (*[(int(code[k:k+2],16)/255)**2.2 for k in (0,2,4)],1)
            if not material.node_tree:
                material.use_nodes = True
            shader = material.node_tree.nodes.get('Principled BSDF')
            shader.inputs['Base Color'].default_value = material.diffuse_color
            shader.inputs['Roughness'].default_value = .9
        mesh.materials.append(material)
    mesh.polygons.foreach_set('material_index',[palette.index(c) for c in colors])
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    verts.clear()
    faces.clear()
    colors.clear()
    return obj

def alstadhaug():
    # Langsiden vender mot den spilleren som kommer sørfra.
    with at(-.93,0,-quarter):
        hall(2.43,3.65,2.27,1.19,milk,slate)
        with at(0,-2.32):
            hall(1.74,1.02,1.82,.82,lime,slate)
            with at(0,-.51):
                window(.25,.58,.93,stone,'round',ash,False)
            for s in sides:
                box(ash,s*.84,-.42,0,.19,.33,1.41)
        with at(0,-1.29):
            box(milk,0,0,2.88,.78,.79,1.02)
            belfry(3.78,.396,.74,milk,cream,4,True,'square')
            steeple(4.52,.41,2.20,'C78D45',vane=True)
        # Sakristiet ligger på nordsiden.
        with at(-1.1,1.94,-quarter):
            hall(1.02,1.54,1.61,.55,lime)
            with at(0,-.77):
                window(.29,.56,.74,stone,'square')
        with at(0,2.39):
            hall(1.81,1.32,1.97,1.01,milk)
            with at(.905,-.09,quarter):
                window(.26,.97,.72,stone,'round',cream,False)
        for s in sides:
            for y in [.05,1.10]:
                with at(1.215*s,y,quarter*s):
                    window(.49,1.25,.63,granite,'point',ash)
                    for x in [-.121,.121]:
                        with at(x,0):
                            opening(glass,.176,1.39,.28,.048,'point')
                    strip(ash,0,1.35,.033,.37,.052)
        with at(1.46,-1.08,quarter):
            hall(1.29,.81,1.59,.62,milk)
            with at(0,-.405):
                opening(stone,1.035,.14,1.38,.014,'round')
                opening(granite,.872,.15,1.29,.04,'round')
                for s in sides:
                    with at(.20*s,-.013):
                        door(.30,.99,ash,'round')
                window(.165,.26,1.66,granite,'round',ash,False)
    church = finish('alstadhaug')
    # Eget objekt i Blender. Koret går inn i åttekanten fra vest.
    with at(2.68,0):
        drum(granite,-.2,1.073,.43)
        drum(ash,.21,1.08,.14,1.014)
        drum(milk,.34,1,1.81)
        drum(stone,.875,1.044,.076)
        drum(granite,2.07,1.045,.106)
        drum(lead,2.17,1.13,.076,1.09)
        drum(slate,2.24,1.09,1.22,.024)
        drum(lead,3.43,.065,.095,.032)
        for i in range(-3,4):
            with at(0,0,quarter+i*pi/4),at(0,-1):
                if i == 0:
                    door(.43,.79,granite,'round','563624')
                if abs(i)<3:
                    window(.23,.76,1.105,stone,'round',cream,False)
        for i in range(8):
            with at(0,0,pi/8+i*pi/4),at(0,-1/cos(pi/8)):
                drum(granite,.25,.094,.22,.069)
                drum(ash,.46,.061,1.53)
                drum(stone,1.97,.068,.115,.095)
    finish('Oktogon',church)


def fieldstone(w,d,h,seed):
    rng = Random(seed)
    for i,size in enumerate([w,d,w,d]):
        with at(0,0,i*quarter), at(0,-(d if i%2==0 else w)/2):
            for j in range(int((h-.19)/.175)):
                z = .21+j*.175
                left = -size/2
                while left < size/2-.08:
                    right = min(size/2,left+rng.uniform(.17,.44))
                    if rng.random()<.91:
                        plate(rng.choice([ash,stone,'AD9C85','878577','CDC4B3']),
                              [(left+.027,z),(right-.025,z+.02),(right,z+rng.uniform(.081,.14)),
                               (right-.041,z+.172),(left+.01,z+.154),(left,z+.07)],.009)
                    left = right


def medieval(stiklestad):
    w,d,h = (2.69,3.92,2.42) if stiklestad else (2.54,3.60,2.24)
    cap = tile if stiklestad else '46505B'
    y = -.23
    with at(0,y):
        hall(w,d,h,1.48,'B2AC9D',cap)
        fieldstone(w,d,h,537)
        for s in sides:
            if stiklestad:
                with at(s*w/2,-1.03,s*quarter):
                    door(.54,1.17,ash,'round')
            if s==1 and not stiklestad:
                with at(s*w/2,-1.22,s*quarter):
                    door(.36,.97,ash,'square')
            for p in ([.03,1.18] if stiklestad else [-.23,.69]):
                with at(s*w/2,p,s*quarter):
                    window(.36 if stiklestad else .405,1.04,.89 if stiklestad else .67,
                           ash if stiklestad else oak,'round',cream if stiklestad else oak)
        with at(0,d/2+.54):
            hall(1.92,1.205,h-.42,.96,'A3A093',cap)
            fieldstone(1.92,1.205,h-.42,341)
            for s in sides:
                with at(.96*s,.01,s*quarter):
                    window(.32,.85,.68,ash,'round')
            with at(0,.6025,pi):
                window(.36,.85,.68,ash,'round')
        with at(0,-d/2-.31):
            hall(1.35,.68,1.39,.72,stone if stiklestad else '865338',cap)
            with at(0,-.34):
                door(.67,1.14,ash if stiklestad else '55372B','round' if stiklestad else 'square')
        if stiklestad:
            with at(-1.28,1.864,-quarter):
                hall(1.23,1.11,1.2,.43,ash,tile)
                with at(0,-.555):
                    door(.43,.88,stone)
            with at(0,-1.38):
                box('574C42',0,0,3.04,.89,.89,1.09)
                belfry(4.04,.45,.73,'624B38',oak,4,True)
                steeple(4.77,.47,1.91,'41454A',vane=True)
    finish('stiklestad' if stiklestad else 'logtun')


def timber_tower(y,w,h,spire,cap,trim,style,wood=oak):
    # Vesttårn med enten fire gavler, firkantet klokkehus eller åpen åttekant.
    with at(0,y):
        r = w/2
        mid = h-(1.04 if style=='octagon' else .86)
        box(stone,0,0,-.18,w+.07,w+.07,.4)
        box(lime,0,0,.20,w,w,mid-.195)
        for s in sides:
            for t in sides:
                box(trim,s*(r-.02),t*(r-.02),.2,.095,.095,mid-.2)
        box(trim,0,0,1.96,w+.065,w+.065,.086)
        with at(0,-r):
            door(.68,1.27,trim,'point' if style=='octagon' else 'square',wood)
            roof(1.03,.49,1.57,.32,slate,lime,.039)
            for s in sides:
                box(trim,s*.458,-.195,.2,.07,.088,1.36)
            window(.28,min(.86,mid-2.42),2.23,trim,'point' if style=='octagon' else 'round')
        for s in sides:
            with at(s*r,-.06,s*quarter):
                window(.24,.59,2.25,trim,'round',milk,False)
        if style=='lantern':
            drum(slate,mid,r+.128,.193,r*.764,4)
            drum(milk,mid+.19,r*.79,.754,n=4)
            steeple(h,.39,spire,cap,vane=True)
        elif style=='octagon':
            drum(slate,mid,r+.09,.28,.73*r,4)
            belfry(mid+.276,.77*r,.777,lime,trim,8,False,'point')
            steeple(h,.59*r,spire,cap)
        else:
            belfry(mid,r,.872,lime,trim,4,style!='plain')
            steeple(h,r,spire,cap,style=='gables',style=='plain')


def ytteroy():
    """White nave with three tall windows, and a window in the tower annex.
    Proportions and joinery follow the supplied front/side photograph.
    """
    white, woodwork, panes = 'FFFCF2', 'EAECE5', '617987'
    def tracery(w,h,z,divisions=4):
        opening(white,w+.113,z-.042,h+.128,.029,'point')
        opening(panes,w,z,h,.04,'point')
        for j in range(1,divisions):
            x=w*(j/divisions-.5)
            strip(white,x,z,.018,h-abs(x),.05)
        rows=round((h-w/2)/.235)
        for j in range(1,rows+1):
            strip(white,0,z+(h-w/2)*j/rows,w,.019,.051)
        box(woodwork,0,-.051,z-.05,w+.135,.13,.067)
        box(woodwork,0,-.032,z+h+.038,w+.115,.079,.048)

    def brace(x1,z1,x2,z2,d,color=milk,r=.033):
        if x1>x2:
            x1,x2,z1,z2=x2,x1,z2,z1
        plate(color,[(x1,z1-r),(x2,z2-r),(x2,z2+r),(x1,z1+r)],d)

    hall(2.62,3.58,2.49,1.28,white,slate,woodwork)
    for s in sides:
        with at(1.31*s,0,quarter*s):
            for x in [-1.037,0,1.037]:
                with at(x,0):
                    tracery(.387,1.502,.56)
            for x in [-1.51,-.51,.51,1.51]:
                box(woodwork,x,-.03,.21,.064,.087,2.29)
        # The slim volume is attached to the tower, clear of the nave windows.
        with at(.79*s,-2.088):
            box(stone,0,0,-.13,.45,.708,.331)
            box(white,0,0,.199,.43,.681,1.775)
            with at(.215*s,0,quarter*s):
                tracery(.233,.819,.792,3)
            for t in sides:
                with at(0,t*.341,pi if t>0 else 0):
                    a=.215*s*t
                    plate(white,[(-.215,1.97),(.215,1.97),(a,2.335)],.002)
            high,low = (-.256*s,2.367),(.293*s,1.915)
            edge = [high,low,(low[0],low[1]+.069),(high[0],high[1]+.069)]
            if s<0:
                edge.reverse()
            solid(slate,[(x,.41,z) for x,z in edge],[(x,-.41,z) for x,z in edge])
            plate(woodwork,edge,.416)
            box(woodwork,s*.267,0,1.908,.048,.826,.073)
        with at(1.023*s,2.204,s*quarter):
            hall(.921,.548,1.355,.254,white,slate,woodwork)
            with at(0,-.274):
                tracery(.284,.685,.461,3)
    with at(0,2.211):
        hall(1.792,1.011,2.069,.916,white,slate,woodwork)
        with at(0,.506,pi):
            tracery(.335,.981,.57)

    with at(0,-2.06):
        box(stone,0,0,-.19,1.23,1.241,.394)
        box(white,0,0,.195,1.20,1.20,4.425)
        with at(0,-.6):
            door(.638,1.122,woodwork,'square','8E251D')
            tracery(.261,.641,1.879,3)
            with at(0,-.195):
                roof(.984,.572,1.439,.449,slate,white,.045)
                with at(0,-.286):
                    plate('7D8177',[(-.415,1.452),(.415,1.452),(0,1.832)],.01)
                    strip(white,0,1.439,.048,.43,.026)
                    strip(white,0,1.55,.63,.041,.027)
            for s in sides:
                with at(s*.426,0,s*quarter):
                    brace(-.426*s,1.44,0,1.011,.021,r=.055)
        for s in sides:
            with at(s*.60,0,s*quarter):
                tracery(.2,.467,2.628,2)
        for i in range(4):
            with at(0,0,i*quarter),at(0,-.6):
                opening(woodwork,.312,3.521,.851,.014,'square')
                opening('465964',.21,3.605,.689,.028,'point')
                for j in range(9):
                    strip(white,0,3.643+j*.061,.213,.024,.035)
                plate(white,[(-.6,4.614),(.6,4.614),(0,5.258)],.044)
                for side in sides:
                    x=side*.717
                    if side<0:
                        brace(x,4.586,0,5.295,.107,copper,.076)
                        brace(x,4.559,0,5.268,.12,woodwork)
                    else:
                        brace(0,5.295,x,4.586,.107,copper,.076)
                        brace(0,5.268,x,4.559,.12,woodwork)
                strip(woodwork,0,4.89,.037,.334,.081)
                strip(woodwork,0,4.949,.512,.038,.085)
        drum('41605F',4.61,.676,.467,.483,4)
        drum('345659',5.064,.491,.816,.333)
        drum('427571',5.878,.334,1.77,.021)
        drum(charcoal,7.606,.057,.097,.061)
        box(charcoal,0,0,7.619,.029,.029,.26)
    finish('ytteroy')


def long_church(name):
    # Bredde på skip, vegghøyde, takløft, tårnbredde, gesims, spir, tekking, beslag.
    w,h,rise,tw,th,top,cap,trim,style = {
        'ekne': (2.67,2.14,1.02,1.26,4.18,1.70,'427D70','C58E3B','plain'),
        'asen': (2.99,2.61,1.25,1.38,5.25,2.19,charcoal,cream,'gables'),
        'markabygd': (2.49,2.23,1.06,1.54,4.29,1.64,'73A89A','54565D','octagon'),
        'okkenhaug': (2.68,2.35,1.12,1.09,4.71,2.17,'34464D','887E6C','lantern'),
        'frosta': (2.68,2.89,1.20,1.55,5.53,2.81,pine,'A8A896','octagon')
    }[name]
    nave_roof = charcoal if name=='asen' else slate
    with at(0,.06):
        hall(w,3.49,h,rise,milk,nave_roof,trim)
        for s in sides:
            for y in ([-1.02,1.32] if name=='frosta' else [-1.07,0,1.07]):
                with at(s*w/2,y,s*quarter):
                    window(.47,h*.60,.575,trim,'square' if name=='ekne' else 'point',milk)
            if name in ['ekne','asen','okkenhaug']:
                for y in [-.54,.54]:
                    box(trim,w*s/2,y,.23,.092,.074,h-.23)
            if name=='frosta':
                with at(s*1.64,.11,s*quarter):
                    hall(1.68,1.41,h,1.12,milk,slate,trim)
                    with at(0,-.705):
                        for j in [-1,0,1]:
                            with at(.461*j,0):
                                window(.267,1.52 if j else 1.96,.72,trim)
                        window(.225,.38,3.02,trim,'point',cream,False)
            if name=='asen':
                with at(s*(w/2+.18),-1.09,s*quarter):
                    hall(1.01,.54,1.44,.52,lime,nave_roof,trim)
                    with at(0,-.27):
                        door(.52,1.09,trim)
            if name in ('okkenhaug','asen'):
                with at(s*(tw/2+.347),-1.93):
                    hall(.74,.76,1.55,.385,milk,slate,cream)
                    with at(0,-.38):
                        window(.27,.64,.54,cream,'square')
        if name=='markabygd':
            box(trim,0,0,.357,w+.075,3.54,.074)
    with at(0,2.16):
        hall(1.73,1.08,h-.35,rise*.76,lime,nave_roof,trim)
        with at(0,.54,pi):
            for x in [-.36,.36]:
                with at(x,0):
                    window(.26,.73,.75,trim)
        for s in sides:
            if name in ('okkenhaug','asen') or (s==-1 and name!='ekne'):
                with at(1.012*s,.016,s*quarter):
                    hall(.92,.72,1.39,.37,lime,nave_roof,cream)
                    with at(0,-.36):
                        window(.32,.52,.57,cream,'square')
            else:
                with at(s*.865,0,s*quarter):
                    window(.36,.86,.68,trim,'square' if name=='ekne' else 'point')
        if name=='ekne':
            with at(0,.62):
                hall(1.93,.45,1.33,.39,lime,slate,trim)
    timber_tower(-2.66+tw/2,tw,th,top,cap,trim,style)
    finish(name)

def vinne():
    begin = len(verts)
    with at(0,.47):
        drum(stone,-.2,1.99,.45)
        drum(milk,.235,1.95,2.23)
        drum(cream,2.39,1.998,.13)
        drum(charcoal,2.49,2.12,.20,1.9)
        drum(slate,2.689,1.903,1.14,.135)
        for i in range(1,8):
            with at(0,0,pi/4*i),at(0,-1.95):
                window(.55,1.62,.56,'A8A18B','point',cream)
                for s in sides:
                    box(cream,.775*s,-.015,.24,.084,.084,2.20)
        with at(0,2.01,pi):
            hall(1.43,.68,1.59,.58,lime,slate,cream)
            with at(0,-.34):
                window(.39,.86,.55,cream,'square')
    # Vinne har lange langvegger og skrå hjørner.
    verts[begin:] = [(x*.85,y+max(-.24,min(.24,(y-.47)*.31)),z) for x,y,z in verts[begin:]]
    timber_tower(-2.02,1.35,4.61,2.135,charcoal,'C5C8B2','gables','476962')
    finish('vinne')


def ridge_church(vuku):
    w,h,rise = (2.43,2.06,1.14) if vuku else (2.1,1.73,.81)
    wall,trim = (red,'8C2D1D') if vuku else (milk,cream)
    cap = 'A54D35' if vuku else lead
    with at(0,-.23):
        hall(w,3.59,h,rise,wall,cap,trim)
        for s in sides:
            for y in ([-.76,.72] if vuku else [-1.12,0,1.12]):
                with at(s*w/2,y,s*quarter):
                    if vuku:
                        window(.683,.42,1.08,milk,'square')
                        for dx in [-.17,.17]:
                            strip(milk,dx,1.08,.024,.42,.047)
                    else:
                        window(.41,.92,.48,'9C5040','point',milk)
            if vuku:
                with at(s*w/2,0,s*quarter):
                    for j in range(23):
                        strip('882E25',-1.65+.15*j,.32,.025,1.68,.013)
        with at(0,2.39):
            hall(w*.76,1.35,h-.24,rise*.73,wall,cap,trim)
            for i in range(1,4):
                with at(0,0,i*quarter),at(0,-(.675 if i==2 else w*.38)):
                    window(.295,.393,.582,milk if vuku else red,'square')
            if vuku:
                with at(-1.02,-.034,-quarter):
                    hall(1.11,1.03,1.43,.65,red,cap,trim)
                    with at(0,-.515):
                        window(.37,.65,.52,milk,'square')
        with at(0,-2.11):
            hall(1.68 if vuku else 1.24,.776,1.97 if vuku else 1.31,.627,wall,cap,trim)
            if vuku:
                with at(.84,0,quarter):
                    door(.49,1.18,milk)
                with at(0,-.388):
                    window(.49,.59,.75,milk,'square')
                    window(.27,.36,1.77,milk,'square')
            else:
                with at(0,-.388):
                    door(.59,1.01,red,'square',red)
        with at(0,-1.159):
            z = h+rise
            if vuku:
                drum('483636',z-.44,.423,1.12)
                belfry(z+.17,.423,.543,'493B37','392F31',8,False,'square')
                drum(slate,z+.68,.505,2.19,.022)
                finial(z+2.87,True)
            else:
                box(milk,0,0,z-.5,.764,.764,1.19)
                drum(cream,z+.623,.411,.073,n=4)
                steeple(z+.68,.382,1.24,charcoal)
    finish('vuku' if vuku else 'vera')


def levanger_chapel():
    with at(-.42,.16):
        hall(2.53,4.97,1.65,.93,milk,slate,cream)
        for s in sides:
            for y in [-1.63,-.56,.56,1.63]:
                with at(s*1.265,y,s*quarter):
                    window(.51,.88,.51,'DEB05B','square')
        with at(0,-2.485):
            door(.839,1.18)
            roof(1.46,.83,1.48,.426,slate,lime)
            for s in sides:
                box(cream,s*.632,-.348,.07,.092,.097,1.41)
            strip(red,0,1.932,.068,.466,.016)
            strip(red,0,2.205,.344,.067,.017)
        with at(0,2.485,pi):
            window(.66,.895,.519,cream,'square')
    with at(1.805,-1.795):
        box(granite,0,0,-.15,1.02,1.17,.33)
        for s in sides:
            for t in sides:
                box('67685E',.355*s,.397*t,.128,.135,.148,1.98)
            box('7F7767',0,.397*s,1.891,.85,.164,.182)
        box(oak,0,0,1.913,.149,1,.114)
        drum(gold,1.25,.29,.105,.21)
        drum('AC7A35',1.35,.21,.305,.157)
        drum(iron,1.156,.066,.744)
        roof(1.03,1.131,2.06,.515,charcoal,'786251')
    finish('kapell')


if __name__ == '__main__':
    alstadhaug()
    ytteroy()
    for name in ('ekne','asen','markabygd','okkenhaug','frosta'):
        long_church(name)
    vinne()
    for variant in [True,False]:
        medieval(variant)
        ridge_church(variant)
    levanger_chapel()
    bpy.ops.export_scene.gltf(filepath=str(out/'kirker.glb'), export_format='GLB', export_yup=True)
    models = sorted((obj for obj in bpy.context.scene.objects if not obj.parent),key=lambda obj: obj.name)
    assert len(models)==13
    for i,obj in enumerate(models):
        obj.location = ((i%5-2)*9,(i//5-1)*10,0)
    for area in bpy.context.screen.areas:
        if area.type == 'VIEW_3D':
            area.spaces.active.overlay.show_floor = False
            area.spaces.active.shading.color_type = 'MATERIAL'
            area.spaces.active.region_3d.view_distance = 34
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'Kirker.blend'))
