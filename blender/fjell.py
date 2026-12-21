"""Tømmerhytter, Dag Petter og robåten. Spillets akser, med Y opp."""
from math import atan, cos, pi, sin, sqrt
from random import Random
from figur import axes, ball, box, emit, end, path, rod

sides = (-1, 1)
tar, bark, cut, cream = '35292B', '543935', 'A76A47', 'FFF1D9'


def board(c, p, d, rot=(0, 0, 0)):
    box(c, p, d, 0, rot)


def window(x, y, z, w, h, trim=cream):
    board(tar, (x, y, z), (w+.18, h+.14, .1))
    board(trim, (x, y, z+.04), (w+.1, h+.1, .1))
    for s in sides:
        board('FFB442' if s > 0 else 'FFDA77', (x+s*w*.24, y, z+.10), (w*.41, h-.06, .03))
        board(trim, (x+s*w*.24, y, z+.13), (.023, h, .026))
    for i in range(1, round(h/.36)):
        board(trim, (x, y-h*.5+i*h/round(h/.36), z+.135), (w, .035, .044))
    board(trim, (x, y-h*.5-.05, z+.08), (w+.19, .085, .22))


def cabin(name, special=False, red=False):
    rng = Random(name)
    w, d = (3.05, 1.45) if special else (2.27, 1.48)
    timber = ['6A4940', '503231', '5E403B'] if special else (
        ['953F2B', 'A64D36', '8B3629'] if red else ['865035', 'A46540', '8F5231'])
    # Stone plinth and projecting, interlocked ends of each course.
    board('706860', (0, -.32, 0), (w*2, 1.25, d*2))
    for i in range(11):
        y = .375+i*.203
        for s in sides:
            rod(rng.choice(timber), (-w-.23, y, s*d), (w+.23, y, s*d), .132, n=8)
            rod(rng.choice(timber), (s*w, y+.086, -d-.23), (s*w, y+.086, d+.23), .13, n=8)
            rod('794E3B', (s*w, y+.086, d+.23), (s*w, y+.086, d+.24), .102, n=8)
    # The roof has a thick sod edge, patches of heather and a plank fascia.
    slope = .48
    def roof(cx, cz, half, length, ridge, cross=False):
        for s in sides:
            def at(a, y, b):
                return (cx+s*a, y, cz+b) if cross else (cx+b, y, cz+s*a)
            def panel(c, a, y, b, width, height, depth):
                if cross:
                    board(c, at(a,y,b), (width,height,depth), (0,0,-s*atan(slope)))
                else:
                    board(c, at(a,y,b), (depth,height,width), (s*atan(slope),0,0))
            run = half*sqrt(1+slope*slope)
            for dy, h, color in [(0, .17, tar), (.145, .16, '78833C' if not red else '8A853E')]:
                panel(color, half/2, ridge-half*slope/2+dy, 0, run+.08, h, length)
            for i in range(round(half*length*5)):
                a, b = rng.uniform(.09, half-.11), rng.uniform(.12-length/2, length/2-.12)
                panel(rng.choice(['929648','ABA153','647641','899345']), a,
                      ridge-a*slope+.238, b, rng.uniform(.10,.24), rng.uniform(.034,.094), .18)
            for edge in sides:
                for i in range(3):
                    panel([bark, '775043', '634239'][i], half/2,
                          ridge-half*slope/2-.11+i*.148, edge*length/2, run+.14,.141,.14)
                if s > 0:
                    p = at(0, ridge+.03, edge*length/2)
                    rod(bark, p, (p[0], ridge+.57, p[2]), .084, .024, 6)
    ridge = 3.41
    for s in sides:
        for i in range(5):
            span = max(.08, (ridge-2.48-i*.2)/slope)
            rod(timber[i%3], (s*w,2.48+i*.2,-span), (s*w,2.48+i*.2,span), .13, n=8)
    roof(0, 0, d+.46, w*2+.95, ridge)
    board('A98A6B', (w*.48, 3.29, -.22), (.36, 1.51, .41))
    board('403A39', (w*.48, 4.04, -.22), (.46, .17, .53))
    for s in sides:
        window(s*(w-.81), 1.51, d+.11, .85, .87)
    if special:
        # Front-facing gable, two pairs of glazed doors and a railed deck.
        for i in range(16):
            y = .4+i*.21
            span = min(1.49, (3.73-y)/slope)
            rod(timber[i%3], (-span,y,1.76), (span,y,1.76), .13, n=8)
        roof(0, 1.19, 1.94, 2.52, 3.71, True)
        for s in sides:
            board(tar, (s*1.44, 1.65, 1.94), (.17,2.64,.18))
            window(s*.538, 1.39, 1.9, .866, 1.78)
            board(tar, (s*1.23, 1.46, 1.94), (.117,.38,.17))
            board('FFCB63', (s*1.23, 1.49, 2.032), (.08,.225,.04))
        for i in range(9):
            board('AB714A' if i%2 else '9C5D3C', (-.62,.307,1.535+i*.146), (5.04,.16,.14))
        for i in range(31):
            x = -3.07+i*.163
            post = i%6 == 0
            board(tar if post else bark, (x,.742,2.71), (.124,.97,.125) if post else (.083,.681,.08))
            if post:
                board('60423A',(x,1.234,2.71),(.154,.063,.154))
                board(tar,(x,-.14,2.67),(.17,.95,.17))
        board(tar, (-.64,1.096,2.71), (5.07,.113,.15))
        for i in range(3):
            board(cut, (2.02+.164*i,.28-.117*i,2.12),(.19,.155,.94))
    else:
        box('31564A' if red else '853925', (0,1.23,d+.127), (.98,1.94,.105))
        window(0,1.69,d+.18,.6,.66)
        ball('F3B749', (.36,1.14,d+.23), .066)
        for i in range(3):
            board('866347', (0,.21-.12*i,d+.33+.21*i), (1.41,.18,.26))
        for j in range(4):
            for i in range(5-j):
                x,y = -1.94+.232*i+.114*j, .155+.204*j
                rod(bark,(x,y,d+.12),(x,y,d+.61),.122,n=7)
                rod('E3A76B',(x,y,d+.61),(x,y,d+.62),.097,n=7)
    end(name)


def dag_petter():
    skin, hair, beard, ink = 'E59D72', '654436', '846858', '202731'
    # Off-white wool, ribbed cuffs, blue yoke, hiking boots.
    for s in sides:
        x = s*.147
        box('352B29',(x,.072,.045),(.255,.122,.427))
        box('805132',(x,.161,.045),(.251,.185,.414),.057)
        rod('36465B',(x,.227,0),(s*.117,1.015,0),.113,.156)
        a,b,c = (s*.285,1.43,0),(s*.40,1.127,.035),(s*.363,.965,.204)
        ball(cream,a,.139)
        rod(cream,a,b,.14,.108)
        ball(cream,b,.109)
        rod(cream,b,c,.11,.091)
        rod('395465',(s*.37,1.00,.168),c,.096)
        ball(skin,c,(.101,.117,.1))
    box('36465B',(0,.941,0),(.534,.252,.361),.077)
    rod(cream,(0,.956,0),(0,1.471,0),.31,.348,18)
    ball(cream,(0,1.446,0),(.387,.154,.35))
    for y,r in [(1.041,.33),(1.362,.35),(1.477,.354)]:
        rod('395465',(0,y,0),(0,y+.029,0),r,n=20)
    for i in range(23):
        a = i*2*pi/23
        ball('587787',(.344*sin(a),1.435,.344*cos(a)),(.028,.048,.028),n=6)
    rod(skin,(0,1.488,0),(0,1.766,0),.16)
    ball(skin,(0,1.909,.04),(.361,.39,.329),n=22)
    ball(hair,(0,2.113,-.052),(.378,.25,.344),n=18)
    # Short brushed-up hair, grey temples and a full salt-and-pepper beard.
    for i in range(11):
        x = (i-5)*.058
        ball('775143' if i%3 else hair,(x,2.266-x*x,.186-x*x),
             (.075,.113+.025*sin(i*4),.106),(.31,.08,-.36),n=9)
    ball(beard,(0,1.697,.092),(.321,.211,.278),n=18)
    ball(skin,(0,1.802,.154),(.29,.175,.225),n=18)
    for i in range(15):
        a = (i-7)*.181
        ball(['887164','9E8675','756052'][i%3],(.261*sin(a),1.581+.129*abs(a)**2,.289*cos(a)+.023),
             (.074,.075,.062),n=8)
    for s in sides:
        ball(skin,(s*.343,1.883,.019),(.074,.11,.07))
        ball('796459',(s*.317,2.042,-.037),(.064,.15,.176))
        ball(cream,(s*.137,1.93,.331),(.074,.064,.039))
        ball('384956',(s*.13,1.927,.368),(.044,.046,.014))
        ball(ink,(s*.127,1.925,.38),(.028,.036,.011))
        ball('FFFFFF',(s*.118,1.941,.39),.012,n=6)
        rod(hair,(s*.076,2.024,.353),(s*.214,2.049,.31),.021)
        rim = [(.035,1.972),(.077,1.996),(.238,2),(.286,1.984),(.263,1.869),
               (.227,1.845),(.102,1.845),(.064,1.879),(.035,1.972)]
        path(ink,[(x*s,y,.403-.13*x) for x,y in rim],.016)
        path(ink,[(s*.278,1.985,.365),(s*.354,1.982,.157),(s*.357,1.957,.012)],.017)
        box('D6B275',(s*.319,1.983,.258),(.018,.035,.059))
        ball(beard,(s*.083,1.795,.365),(.099,.039,.029),(0,0,-s*.145))
    rod(ink,(-.051,1.975,.398),(.051,1.975,.398),.018)
    ball(skin,(0,1.855,.371),(.062,.062,.065))
    for c,y,r,z in [('702E29',1.706,.032,.38),('FFF1D9',1.714,.016,.402)]:
        path(c,[(x,y+2.67*x*x,z-1.61*x*x) for x in [-.119,-.071,0,.071,.119]],r)
    end('DagPetter')


def rowboat():
    # Cross sections are shared by the planking, gunwales and the water inside.
    sections = [(-1.86,.043,.16),(-1.55,.38,.089),(-.97,.647,.031),
                (-.29,.749,0),(.44,.737,.002),(1.14,.578,.04),(1.69,.32,.095)]
    def sheet(c, pts):
        emit(c,axes((0,0,0)),([axes(p) for p in pts],[(0,1,2,3),(3,2,1,0)]))
    for s in sides:
        for (z,w,h),(v,b,k) in zip(sections,sections[1:]):
            def edge(a):
                return [(s*width*(.74+.26*a),.056+rise+.48*a,length)
                        for length,width,rise in [(z,w,h),(v,b,k)]]
            sheet('633523', edge(0)+[(0,-.125,v),(0,-.125,z)])
            for i,c in enumerate(['753321','AC3E25','CE4825','F6D79D','91361D']):
                sheet(c,edge(i/5)+edge((i+1)/5)[::-1])
            rod('E3964A',(s*w,.54+h,z),(s*b,.54+k,v),.047,n=8)
        rod('623C2B',(s*.738,.537,.174),(s*.738,.66,.174),.045)
    for (z,w,h),(v,b,k) in zip(sections,sections[1:]):
        for i in range(7):
            lo, hi = (i-3.5)/3.5, (i-2.5)/3.5
            sheet('A6592E' if i%2 else 'BD7040',
                  [(w*.75*lo,.112+h,z),(w*.75*hi,.112+h,z),
                   (b*.75*hi,.112+k,v),(b*.75*lo,.112+k,v)])
    for z,w,h in (sections[0],sections[-1]):
        sheet('8A3824',[(-w,.54+h,z),(w,.54+h,z),(.74*w,.056+h,z),(-.74*w,.056+h,z)])
        sheet('633523',[(-.74*w,.056+h,z),(.74*w,.056+h,z),(.01,-.125,z),(-.01,-.125,z)])
        board('F7C573',(0,.555+h,z),(2*w+.055,.067,.097))
    for z,w in [(-1.16,.88),(-.15,1.35),(1.23,.84)]:
        box('EBAD64',(0,.377,z),(w,.077,.344),.017)
    end('Robaat')
    for (z,w,h),(v,b,k) in zip(sections,sections[1:]):
        sheet('41C8E8',[(-w+.04,0,z),(w-.04,0,z),(b-.04,0,v),(-b+.04,0,v)])
    for x,z in [(-.27,-.56),(.09,.65),(-.18,.35),(.18,.79),(-.13,-.64)]:
        board('CBF5F3',(x,.008,z),(.284,.007,.038))
    end('Baatvann')
    rod('DF9948',(-.429,0,0),(1.047,0,0),.039,n=8)
    rod('64361F',(-.447,0,0),(-.251,0,0),.046,n=8)
    box('F0B459',(1.062,0,0),(.603,.063,.191),.031)
    board('AB3B29',(1.242,0,0),(.067,.067,.199))
    end('Aare')
    rod('E8A027',(0,-.19,0),(0,.148,0),.143,.214,14)
    rod('FFD268',(0,.144,0),(0,.177,0),.224,n=14)
    rod('805337',(0,.172,0),(0,.183,0),.189,n=14)
    path('394353',[(.207*cos(i*pi/12),.124+.236*sin(i*pi/12),0) for i in range(13)],.016)
    end('Boette')


def mountain_models():
    cabin('Hovhytta', special=True)
    cabin('Seterbu')
    cabin('Raudbu', red=True)
    dag_petter()
    rowboat()
