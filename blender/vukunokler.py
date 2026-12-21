"""Three lost keys. Vuku outline measured in the supplied photograph's image plane."""
from math import cos, sin, pi
import bmesh
from figur import axes, emit, rod, box, end


def vuku():
    # Keep the open scrolls and negative space visible from either side.
    scale = .00136
    metal, rim, band = '594A42', '806D57', '3B3332'

    def at(x,y,z=0):
        return ((x-332)*scale, (686-y)*scale, z*scale)

    def smith(points, thickness=36, bevel=6, tone=metal):
        # Chamfer flat forged stock, rather than approximating it with wire.
        bm=bmesh.new()
        sides=[[bm.verts.new(axes(at(x,y,z))) for x,y in points] for z in (-thickness/2,thickness/2)]
        a,b=sides
        bm.faces.new(a)
        bm.faces.new(b[::-1])
        for i in range(len(a)):
            bm.faces.new([a[i-1],b[i-1],b[i],a[i]])
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        bmesh.ops.bevel(bm,geom=list(bm.edges),offset=scale*bevel,segments=1,affect='EDGES')
        bmesh.ops.triangulate(bm,faces=list(bm.faces))
        bm.verts.index_update()
        emit(tone,axes((0,0,0)),([v.co.copy() for v in bm.verts],
             [tuple(v.index for v in f.verts) for f in bm.faces]))
        bm.free()

    def symmetric(half):
        return half+[(664-x,y) for x,y in reversed(half)]

    # Small cross and two upward hooks at the crown.
    smith(symmetric([(324,148),(317,151),(311,165),(314,184),(283,180),
        (271,184),(268,196),(276,211),(288,217),(311,219),(308,241),
        (296,256),(275,261),(257,253),(250,233),(240,226),(228,234),
        (224,250),(232,267),(249,282),(277,290),(305,287),(324,277)]))
    # Opposed Cs, with turned-in scrolled terminals.
    scroll=[(243,284),(219,274),(193,274),(168,284),(149,303),(138,330),
        (134,357),(139,385),(153,410),(177,428),(204,436),(229,435),
        (254,425),(272,406),(275,390),(267,378),(251,376),(240,386),
        (238,399),(226,407),(204,406),(186,396),(175,379),(170,356),
        (174,332),(186,315),(202,305),(223,302),(235,310),(237,326),
        (246,338),(259,338),(270,328),(269,309),(259,294)]
    smith(scroll)
    smith([(664-x,y) for x,y in scroll])
    smith(symmetric([(324,429),(292,420),(267,417),(241,426),(229,442),
        (230,461),(241,470),(257,466),(261,449),(274,444),(293,449),
        (304,462),(302,488),(278,487),(265,497),(265,519),(282,532),(316,535)]))
    # Forged joins tie both scrolls to the crown and collar. Recess them
    # slightly so their edges do not flicker against the broad flat faces.
    for side in [-1,1]:
        for x,y in [(244,280),(245,425)]:
            smith([(332+side*(x-332)+16*cos(i*pi/4),y+15*sin(i*pi/4))
                   for i in range(8)],28,3)
    def spindle(y,bottom,r,r2,c):
        rod(c,at(332,y),at(332,bottom),scale*r,scale*r2,14)
    spindle(505,550,48,48,metal)
    spindle(544,559,53,49,rim)
    spindle(559,582,46,43,band)
    spindle(582,595,47,47,rim)
    spindle(595,621,44,36,metal)
    spindle(621,1154,32,34,metal)
    spindle(1145,1162,34,27,band)
    spindle(1162,1220,27,26,metal)
    spindle(1220,1228,26,21,rim)
    # Two offset wards with open rectangular channels and a notched heel.
    smith([(353,893),(400,893),(400,937),(424,937),(424,894),(503,894),
           (503,982),(474,982),(474,941),(450,941),(450,982),(397,982),
           (397,1011),(450,1011),(450,1050),(476,1050),(476,1011),(504,1011),
           (504,1083),(422,1083),(422,1060),(400,1060),(400,1085),(356,1085)],51,5)
    smith([(355,1080),(455,1080),(455,1111),(477,1111),(477,1080),(503,1080),
           (503,1154),(426,1154),(426,1131),(400,1131),(400,1154),(355,1154)],55,5,band)
    end('VukuKey')


def small(name,metal,edge,n,roundness):
    center=.29
    # One closed sweep, so there are no cracks at the corners of the bow.
    points,faces=[],[]
    for i in range(n):
        a=i*2*pi/n
        for k in range(8):
            b=k*pi/4
            r=.036*cos(b)
            points.append(axes((sin(a)*(.172+r),center+cos(a)*(.157*roundness+r),.036*sin(b))))
            u,v=i*8,((i+1)%n)*8
            m=(k+1)%8
            faces.append((u+k,u+m,v+m,v+k))
    emit(metal,axes((0,0,0)),(points,faces))
    rod(metal,(0,-.46,0),(0,.182,0),.041,n=10)
    for y in [.114,.062,-.43]:
        rod(edge,(0,y,0),(0,y+.03,0),.055,n=10)
    box(metal,(.094,-.336,0),(.172,.082,.063),.006)
    for x,h in [(.073,.052),(.154,.085)]:
        box(metal,(x,-.3+h*.5,0),(.05,h,.063),.006)
    end(name)


def keys():
    small('ShedKey','DD8B30','FFCC61',6,.84)
    small('SacristyKey','AFCDD5','597E89',16,1)
    vuku()
