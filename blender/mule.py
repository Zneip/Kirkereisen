"""Børges hus og garasje. Fasaden vender mot -Y, langsiden ligger mot veien."""
import sys
from pathlib import Path
from math import pi
from random import Random
import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from kirker import at, box, drum, finish, out, plate, polygon, roof, strip

wall, board, white, trim = 'E8E7D9', 'D3D6CE', 'FFFDF1', 'A4AEA5'
glass, dark, slate = '315263', '29333B', '41474E'
rng = Random(16)
sides = [-1, 1]


def tiled_roof(w, d, z, rise, over=.28):
    roof(w, d, z, rise, slate, wall, over)
    r, half = w / 2, d / 2 + over
    pitch = rise / r
    edge = r + over
    cols, rows = round(half * 8), round(edge / .32)
    for s in sides:
        # Overlapping courses, raised seams and a white bargeboard under the verge.
        with at(0, 0, 0 if s == 1 else pi):
            def top(x, lift=0):
                return z + rise - x * pitch + .09 + lift
            for j in range(rows):
                a, b = edge*j/rows, edge*(j+1)/rows
                for i in range(cols):
                    u = 2*half*i/cols - half
                    v = u + 2*half/cols - .012
                    polygon(rng.choice(['51565B', '5D6061', '606462', '52575B']),
                            [(a,u,top(a,.006)), (b,u,top(b,.032)),
                             (b,v,top(b,.032)), (a,v,top(a,.006))])
            for i in range(1, cols):
                u = 2*half*i/cols - half
                polygon('797B76', [(0,u-.029,top(0,.031)), (edge,u-.029,top(edge,.031)),
                                   (edge,u+.014,top(edge,.057)), (0,u+.014,top(0,.057))])
            box(dark, edge, 0, top(edge)-.145, .105, 2*half, .145)
            for end in sides:
                with at(0, 0, pi if end == 1 else 0):
                    plate(white, [(0,top(0)-.21),(edge*end,top(edge)-.21),
                                  (edge*end,top(edge)-.058),(0,top(0)-.058)][::end], half+.009)
    box('64696B', 0, 0, z+rise+.11, .19, d+2*over+.08, .105)


def siding(width, height, rise=0):
    count = round(width/.194)
    for i in range(1, count):
        x = (i/count - .5) * width
        box(board, x, -.009, .20, .032, .03, height-.2+rise*(1-abs(2*x/width)))
    for s in sides:
        box(white, s*(width/2-.046), -.015, .15, .13, .082, height-.15)


def windows(x, z, n, size=1.04):
    w, h = n*size, size*.99
    with at(x, 0):
        box(trim, 0, -.042, z-.07, w+.18, .066, h+.16)
        box(white, 0, -.083, z, w+.042, .043, h)
        for j in range(n):
            u = size*(j-(n-1)/2)
            strip(glass, u, z+.061, size-.105, h-.12, .11)
            strip('527985', u, z+h*.63, size-.105, h*.37-.061, .115)
            strip(white, u, z, .033, h, .122)
        for i in [1,2]:
            strip(white, 0, z+i*h/3, w, .036, .124)
        box(trim, 0, -.093, z-.1, w+.26, .19, .095)
        box(white, 0, -.097, z+h+.03, w+.28, .2, .068)


def lamp(x):
    box(dark, x, -.13, 1.53, .16, .18, .33)
    box('FFE39A', x, -.18, 1.59, .168, .184, .22)
    box(dark, x, -.17, 1.81, .205, .25, .058)


def entrance():
    box(trim, -.23, -.06, .14, 1.79, .12, 2)
    box(white, -.23, -.105, .18, 1.62, .09, 1.93)
    strip(glass, -.776, .44, .384, 1.56, .158)
    strip('536E68', .046, .19, .983, 1.84, .156)
    for s in sides:
        for z in [.31,.88]:
            strip('788C7B', .046+s*.214, z, .343, .492, .166)
            strip('486860', .046+s*.214, z+.045, .275, .404, .17)
        strip(glass, .046+s*.126, 1.497, .194, .428, .172)
        strip('73959D', .046+s*.126, 1.83, .194, .087, .174)
    box('E3B960', .45, -.188, 1, .069, .076, .17)
    box('FAD687', .385, -.233, 1.107, .214, .043, .04)
    box(white, -.23, -.162, 2.113, 1.97, .382, .084)
    lamp(.976)
    box('ACAB9E', -.23, -.34, -.07, 2.03, .66, .245)
    box('C1BEAC', -.23, -.74, -.075, 2.26, .31, .165)
    box('695347', .02, -.419, .175, 1.05, .42, .018)
    for x in [-1.45, 1.41]:
        with at(x, -.355):
            drum('AE5434', .01, .174, .32, .224)
            drum('D57749', .27, .235, .07)
            drum('497740', .32, .205, .19, .128)
            for i in range(8):
                with at(0, 0, i*pi/4), at(.148, 0):
                    drum(['CE423B','FFBE4F','FFEBC3'][i%3], .43, .074, rng.uniform(.08,.17), .038, 5)


# Two full storeys. The projecting central gable sits slightly right of the door.
box('98998E', 0, 0, -.49, 10.88, 6.47, .71)
box(wall, 0, 0, .2, 10.8, 6.4, 4.6)
with at(0, 0, pi/2):
    tiled_roof(6.4, 10.8, 4.8, 2.66, .37)
for s in sides:
    with at(s*5.4, 0, s*pi/2):
        siding(6.4, 4.8, 2.66)
        windows(-1.62, 3.23, 2)
        windows(1.56, 3.23, 1)
        windows(.07, 5.08, 1, .89)
        windows(-1.12, .98, 2)
    with at(0, s*3.2, 0 if s < 0 else pi):
        siding(10.8, 4.8)
        for x in [-5.12,5.12]:
            box(dark, x, -.092, .18, .075, .09, 4.48)
        for x,n in [(-3.22,2), (3.63,1)]:
            for z in [.99, 3.29]:
                windows(x, z, n)
        if s > 0:
            for z in [.99,3.29]:
                windows(0, z, 3)
box('96998E', .57, -3.49, -.48, 4.37, .89, .7)
box(wall, .57, -3.49, .2, 4.32, .84, 4.6)
with at(.57, -2.44):
    tiled_roof(4.32, 2.94, 4.8, 1.44, .28)
with at(.57, -3.91):
    siding(4.32, 4.8, 1.44)
    windows(0, 3.31, 3, 1.135)
    windows(1.63, 1.509, 1, .527)
    with at(-.52, 0):
        entrance()
for x in [-2.84, 1.15]:
    box(dark, x, .31, 6.63, .515, .536, 1.39)
    box('1F2932', x, .31, 7.97, .603, .622, .109)
    box(slate, x, .31, 8.08, .399, .435, .092)
# The small projecting balcony on the left end.
box(trim, -5.99, .18, 2.487, 1.33, 3.55, .178)
for y in [-1.49, 1.85]:
    box(white, -6.54, y, -.24, .139, .139, 3.52)
    box(white, -6, y, 3.29, 1.29, .122, .112)
for i in range(17):
    box(white, -6.56, -1.42+i*.2, 2.65, .067, .087, .64)
box(white, -6.56, .18, 3.29, .134, 3.55, .117)
finish('Borge_hus')

with at(8.66, -2.65):
    box('93978C', 0, 0, -.48, 4.98, 5.16, .67)
    box(wall, 0, 0, .183, 4.9, 5.1, 2.226)
    with at(0, 0, pi/2):
        tiled_roof(5.1, 4.9, 2.40, 1.078)
    for s in sides:
        with at(s*2.45, 0, s*pi/2):
            siding(5.1, 2.4, 1.078)
            if s < 0:
                windows(.18, 1.04, 2, .94)
        with at(0, s*2.55, 0 if s < 0 else pi):
            siding(4.9, 2.4)
    with at(0, -2.55):
        box(trim, 0, -.065, .031, 3.87, .079, 2.046)
        for i in range(5):
            box(white, 0, -.129, .076+i*.392, 3.641, .085, .376)
            for j in range(4):
                x = (j-1.5)*.904
                strip('DCDFD4', x, .137+i*.392, .767, .258, .174)
                strip('F2F1E8', x, .167+i*.392, .692, .196, .178)
        box(white, 0, -.099, 2.071, 4.06, .237, .108)
        box(dark, 0, -.202, .84, .251, .048, .054)
        lamp(-2.146)
finish('Borge_garasje')

bpy.ops.export_scene.gltf(filepath=str(out/'mule.glb'), export_format='GLB', export_yup=True)
for area in bpy.context.screen.areas:
    if area.type == 'VIEW_3D':
        view = area.spaces.active
        view.shading.color_type = 'MATERIAL'
        view.region_3d.view_location = (2.5, 0, 3.3)
        view.region_3d.view_distance = 19
        view.region_3d.view_rotation = Vector((-.19,1,-.21)).to_track_quat('-Z','Y')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Mule.blend'))
