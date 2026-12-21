"""Kulturhuset, filmkulissene, Ricky og utstyret. Kalles fra lokale.py."""
from math import cos, sin, pi, atan2, hypot
from figur import box, rod, ball, path, end

sides = (-1,1)
ink,slate,steel = '182C38','384C58','647A83'
cedar,cut,wood,oak = '9F5532','EFAF63','633925','C18B58'
light,red,green = 'FFF6D9','AF3026','39674C'
def block(c,p,d,r=(0,0,0)): box(c,p,d,0,r)
def beam(c,a,b,w=.12):
    x,y,z=a
    u,v,t=b
    assert z==t
    block(c,((x+u)/2,(y+v)/2,z),(hypot(x-u,y-v),w,w),(0,0,atan2(v-y,u-x)))

def hall():
    # Parallel iron roofs, glazed corner and offset porch of pale glulam.
    block('928B7C',(0,-.42,0),(18,1.26,7.5))
    block('533930',(0,1.96,0),(17.88,3.56,7.33))
    for i in range(36):
        x=-8.75+.5*i
        block(cedar if i%2 else 'AF7045',(x,1.91,-3.7),(.46,3.47,.1))
    for i in range(18):
        x=i-8.5
        for y,h in [(1.33,2.24),(3.04,1.08)]:
            tint=['325667','406475','43748A','274657'][i%4] if y<2 else ['608598','6C9BAB','739EAB'][i%3]
            block(tint if i>=10 else '885339',(x,y,3.7),(.953,h,.078))
        if i<10:
            block(wood,(x,1.55,3.79),(.89,2.47,.11))
            block('365363',(x,1.55,3.86),(.78,2.27,.045))
        block(ink,(x-.49,1.99,3.78),(.064,3.63,.12))
    for s in sides:
        for i in range(8):
            z=-3.15+.90*i
            block('35637A',(s*8.962,1.87,z),(.07,3.32,.842))
            block(ink,(s*9.01,1.9,z-.437),(.105,3.42,.063))
        for y in [.29,2.48,3.61]:
            block(ink,(s*9,y,0),(.15,.11,7.51))
        for i in range(8):
            z=(i+.5)*.92-3.68
            h=(3.7-abs(z))*.49+.05
            block(wood,(s*8.9,3.62+h/2,z),(.2,h,.94))
        for j in range(2):
            z=s*(1.05+2.1*j)
            pitch=.46*s
            y=5.62-abs(z)*.495
            block(slate if not j else '334650',(0,y,z),(18.84,.2,2.38),(pitch,0,0))
        for i in range(41):
            x=-9.2+i*.46
            rod('516371',(x,5.73,0),(x,3.65,s*4.21),.028,n=5)
        block(ink,(0,3.53,s*4.19),(18.96,.19,.13))
        for x in [-9,9]:
            rod(ink,(x,3.57,s*4.16),(x,5.69,0),.116,n=6)
    # Entrance, brass door pulls and canopy, bench under the projecting wing
    for i in range(5):
        x=4.18+i*.61
        block(ink,(x,1.2,3.89),(.619,2.11,.19))
        block('C48B50' if i in (1,2) else '74999B',(x,1.24,4),(.53,1.89,.05))
        block('FFCF75' if i in (1,2) else '385767',(x,1.49,4.05),(.407,1.28,.033))
        if i in (1,2):block(light,(x+.19*(3-2*i),1.13,4.092),(.044,.44,.06))
    block(ink,(5.4,2.34,4.31),(4.82,.15,1.17))
    block('889092',(5.4,.048,4.2),(5.15,.31,1.36))
    for z in [4.03,5.32]:
        beam('DEB477',(-9,2.24,z),(1.25,3.64,z),.29)
        block('E6BB7D',(-3.9,2.13,z),(10.61,.201,.21))
        for x in [-8.83,-5,-1,.99]:
            h=2.18+(x+9)*.139
            block(oak,(x,h/2,z),(.193,h,.19))
    block('536975',(-3.88,3.05,4.7),(10.88,.125,1.73),(0,0,.135))
    for i in range(25):
        x=-9.15+.44*i
        block(steel,(x,3.13+(x+3.88)*.136,4.7),(.051,.028,1.74))
    for x in [-6.8,-3]:
        block('D08A4C',(x,.51,5.49),(2.78,.17,.49))
        for dx in [-1,1]:block(ink,(x+dx,.234,5.46),(.15,.53,.51))
    end('Kulturhus')

def village():
    # Longhouse seen from the open gable, carved barge boards and painted shields
    for variant,turf in enumerate(['748642','9C6336']):
        block('5A4537',(0,-.4,0),(5,1.18,8))
        for s in sides:
            for i in range(10):
                rod([wood,cedar][i%2],(-2.49,.21+i*.232,s*3.95),(2.49,.21+i*.232,s*3.95),.164,n=7)
                rod([wood,'8F5234'][i%2],(s*2.32,.21+i*.232,-4.13),(s*2.32,.21+i*.232,4.13),.157,n=7)
            for i in range(11):
                h=2.51-.208*i
                rod(wood,(-h,2.38+.19*i,s*3.95),(h,2.38+.19*i,s*3.95),.13,n=7)
            for z in [-3.76,-1.84,0,1.84,3.76]:
                rod('54331C',(s*2.76,0,z),(s*2.41,2.49,z),.131,n=7)
            block(turf,(s*1.42,3.32,0),(3.78,.36,9.28),(0,0,-s*.693))
            for k in range(13):
                z=-4.52+k*.76
                rod('8D984C' if variant==0 else 'B37A37',(s*.03,4.69,z),(2.88*s,2.32,z),.059,n=6)
            for z in [-4.6,4.6]:
                beam('412F23',(s*2.96,2.11,z),(-s*.57,5.04,z),.25)
                beam('DA9950',(s*2.85,2.27,z+.14),(-s*.62,5.14,z+.14),.065)
                path(oak,[(-s*.52,5,z),(-s*.68,5.37,z),(-s*.95,5.37,z),(-s*1.03,5.53,z)],.115)
            for i in range(2):
                x=s*(1.22+i*.798)
                rod([red,'28585B'][i],(x,1.51,4.08),(x,1.51,4.24),.352,n=12)
                block(cut,(x,1.51,4.25),(.055,.68,.036))
                block(cut,(x,1.51,4.25),(.68,.055,.036))
                ball('DDAC57',(x,1.51,4.29),.107,n=8)
        block('281F1C',(0,1.16,4.117),(1.41,2.25,.129))
        for x in [-.745,.745]:block(oak,(x,1.165,4.19),(.158,2.38,.18))
        block(cut,(0,2.351,4.19),(1.82,.16,.212))
        rod(wood,(0,4.6,-4.9),(0,4.6,4.9),.15)
        end(['Langhus','Gildehall'][variant])
    for i in range(3):
        for j in range(4-i):
            x=(j-1.5+.5*i)*.46
            y=.23+i*.394
            rod([wood,cedar][j%2],(x,y,-1.68),(x,y,1.68),.235,n=9)
            for s in sides:
                rod(cut,(x,y,s*1.67),(x,y,s*1.691),.188,n=9)
                rod(oak,(x,y,s*1.69),(x,y,s*1.7),.092,n=8)
    end('Vedstabel')

def ricky():
    # Red merle, white ruff, tan cheeks, mismatched patches and a red collar.
    fur,cream,grey,dark,tan='FBF6EA','E6DDCD','AE9A93','6B4133','CE8047'
    ball(grey,(0,.686,-.045),(.332,.368,.638),n=14)
    ball(fur,(0,.79,.339),(.38,.459,.354))
    for s in sides:
        for i in range(4):
            ball([cream,dark,tan,fur][(i+int(s))%4],(.255*s,.795+.084*sin(i),-.445+i*.176),(.1,.16,.129),n=8)
            rod(fur,(s*.22,.979,.245+i*.065),(s*(.284-.04*i),.408+.06*i,.294+.103*i),.163,.024,n=7)
        for z in [-.386,.327]:
            hip=(s*.18,.681,z)
            knee=(s*.192,.36,z+(.075 if z<0 else -.022))
            paw=(s*.19,.122,z-(.1 if z<0 else 0))
            ball(fur if z>0 else dark,hip,(.162,.226,.175),n=8)
            rod(fur if z>0 else tan,hip,knee,.144,.085,n=8)
            rod(fur,knee,paw,.089,.071,n=8)
            ball(fur,(paw[0],.086,paw[2]+.048),(.108,.088,.146),n=8)
            end(('Front' if z>0 else 'Back')+('L' if s<0 else 'R'),hip)
    rod('A32632',(0,.98,.37),(0,1.061,.38),.36,.349,n=16)
    ball('FFCB65',(0,.96,.721),(.068,.078,.026))
    end('Ricky')
    ball(fur,(0,1.252,.431),(.328,.31,.306),n=14)
    for s in sides:
        ball(dark if s>0 else grey,(s*.168,1.311,.515),(.157,.22,.204))
        ball(tan,(s*.155,1.172,.619),(.145,.127,.143))
        ball(dark,(s*.304,1.384,.395),(.128,.199,.156),(.22,0,s*.53))
        ball('52322B',(s*.308,1.308,.515),(.108,.161,.075),(.03,0,s*.27))
        ball(tan,(s*.135,1.401,.699),(.066,.033,.032),n=8)
        ball('241C1E',(s*.135,1.316,.713),(.046,.059,.034))
        ball(light,(s*.13,1.333,.741),.014,n=7)
    ball(fur,(0,1.381,.678),(.059,.151,.075))
    ball(dark,(0,1.102,.786),(.132,.065,.164))
    ball('F27B7E',(0,1.076,.87),(.067,.093,.057),(-.28,0,0))
    ball('F3D6AC',(0,1.195,.776),(.145,.094,.192))
    ball('31262A',(0,1.235,.939),(.093,.063,.064))
    end('RickyHead',(0,1.046,.365),'Ricky')
    for k in range(6):
        ball([grey,dark,grey,cream,fur,fur][k],(0,.686+k*.098,-.51-.435*sin(.476*k)),(.131,.168,.159),n=9)
    end('RickyTail',(0,.665,-.485),'Ricky')
    for key in ['FrontL','FrontR','BackL','BackR']:
        from figur import parts
        parts[key].parent=parts['Ricky']
    for s in sides:
        for a in sides:
            ball('C87229',(s*.297,a*.109,0),(.141,.134,.097),n=10)
            ball('F3B954',(s*.295,a*.109,.038),(.128,.119,.078),n=10)
    box('DF9236',(0,0,0),(.7,.216,.171),.055)
    for x in [-.148,0,.148]:
        for s in sides:ball('8F4921',(x,0,s*.084),.023,n=8)
    end('Kjeks')

def equipment():
    rod('72442D',(0,-.19,0),(0,.281,0),.037,.019)
    for s in sides:
        ball(['6DBC44','9CDF61'][int(s>0)],(s*.182,.12+s*.079,0),(.228,.105,.09),(0,0,s*.55),10)
    ball('AD6532',(0,-.22,0),(.221,.156,.18))
    end('Spire')
    rod('77472E',(0,-.28,0),(0,4.47,0),.228,.083)
    for k in range(5):
        r=1.45-.202*k
        y=1.04+.71*k
        rod(['144737','1C5C42','28734B','388B54','60A64D'][k],(0,y,0),(0,y+1.78,0),r,.015,n=9)
        for i in range(4):
            a=i*1.571+k*2.05
            x,z=cos(a)*r,sin(a)*r
            rod(['20543D','276546','34884A','50A056','87BB4E'][k],(.65*x,y-.039,.65*z),(.38*x,y+.94,.38*z),.28*r,.01,n=6)
    end('PlantetGran')

def details(name):
    if name=='Sunniva':
        for s in sides:
            ball('A47654',(s*.293,1.734,-.041),(.102,.369,.178))
            ball('AF242F',(s*.349,.901,.228),(.114,.148,.106))
            ball('B82C4A',(s*.281,.93,.256),.053)
            for y in [1.16,1.38]:
                for x in [.108,.21]:
                    for d in sides:
                        block('C32736',(s*x+d*.016,y,.315-x*.198),(.047,.063,.039),(0,0,-d*.48))
            rod('B92632',(s*.343,1.304,.142),(s*.305,1.351,.132),.04)
        ball('8596AA',(0,2.234,-.037),(.384,.367,.354))
        rod('778DA2',(0,2.046,0),(0,2.216,0),.399,.385,24)
        for k in range(24):
            a=k*pi/12
            rod('AFC1CE',(.397*cos(a),2.052,.397*sin(a)),(.384*cos(a),2.209,.384*sin(a)),.011,n=5)
        rod('E2DCCE',(.121,2.138,.368),(.121,2.138,.4),.059,n=12)
        rod('A9A39A',(0,1.499,0),(0,1.595,0),.282)
        box('333843',(-.294,.854,0),(.218,.271,.176),.05)
    if name=='PerSteinar':
        rod(wood,(0,.934,0),(0,1.026,0),.299)
        block('DAAE57',(0,.982,.317),(.127,.063,.024))
        path(cut,[(-.214,1.541,.2),(0,1.271,.33),(.214,1.541,.2)],.019)
        rod('ECC059',(0,1.28,.308),(0,1.28,.361),.063)
        ball('BB8A53',(0,2.14,-.29),.132)
        for s in sides:
            rod('DB9A52',(s*.374,.959,.174),(s*.353,1.002,.151),.103)
            rod('803922',(s*.025,1.779,.355),(s*.136,1.743,.333),.028)
