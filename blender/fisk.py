"""Åtte arter med lokale farger per toppunkt. Snute i +X, rygg i +Z i Blender."""
import bpy, sys
from math import pi, cos, sin, floor
from pathlib import Path
from mathutils import Vector
from random import Random

out = Path(sys.argv[sys.argv.index('--')+1])
bpy.ops.wm.read_factory_settings(use_empty=True)
def rgb(s):
    return tuple((n/255)**2.2 for n in bytes.fromhex(s))+(1,)
def mix(c,d,t):
    return tuple(a+(b-a)*t for a,b in zip(c,d))
def tint(c,t):
    return tuple(min(1,a*t) for a in c[:3])+(1,)

# Belly to back, fin rays, tail fork and depth of the trunk.
species={
    'Laks':('F5F6DF EFF7E7 DDF3F8 C9E8EC 91C9D4 6399AD 316674 1B4350 153442','426878','94BEC5',.108,1),
    'Sjoorret':('FFFFEC F5FBFA EDF2FF CFE4ED B0B8C3 758787 4F5B4B 364436 222D27','574E38','CA9560',.062,1.09),
    'Orret':('FFE8B7 FFE8B0 F5C569 DA9342 B98742 826438 564226 3E3924 302E22','A4592F','F4A34B',.039,1.13),
    'Roye':('FF8A38 F64D24 D3432B 984D42 506267 344449 233947 182F38 112731','42515A','E64728',.112,1.03),
    'Torsk':('FFF2D3 FFF0BD E9C181 D2A055 BD8840 AD7330 92602D 804026 623720','995528','C58242',.016,1.19),
    'Sei':('F4F6D8 D2E6DB 92B9B9 447578 255360 183E4A 123447 0D243B 0F1F32','224557','447379',.158,.92),
    'Hyse':('FFFBF3 F2EEE5 E6E2E3 C2CED4 92A1B3 79899F 5B657B 3F4F6C 252D45','344263','8998B4',.099,1.12),
    'Abbor':('FFE6A4 FFCE69 EDB34C C4AC43 8C9A39 647A33 445623 2A4020 23391F','678046','ED4A15',.125,1.36),
}
def fish(name):
    trout=name=='Orret'
    perch=name=='Abbor'
    cod=name in ('Torsk','Sei','Hyse')
    grad,fin,light,fork,depth=species[name]
    rng=Random(37 if trout else 57)
    verts,colors,polys=[],[],[]
    def pt(p,c):
        verts.append(p)
        colors.append(rgb(c) if isinstance(c,str) else c)
        return len(verts)-1
    def join(a,b):
        for j in range(len(a)):
            k=(j+1)%len(a)
            polys.extend([(a[j],a[k],b[j]),(b[j],a[k],b[k])])
    # Cross sections along the lateral line: station, half-width, depth, lift.
    profile=[
        (-.71,.018,.066,.008),(-.64,.029,.073,.01),(-.54,.049,.095,.012),
        (-.41,.075,.137,.015),(-.24,.101,.173,.016),(-.07,.122,.199,.013),
        (.11,.131,.212,.009),(.27,.132,.213,.004),(.425,.13,.205,0),
        (.55,.121,.184,0),(.64,.107,.158,.007),(.74,.092,.135,.011),
        (.83,.074,.101,.003),(.897,.051,.067,-.009),(.952,.031,.035,-.021),
        (.976,.014,.018,-.024)]
    profile=[(x,w*depth**.66,h*(depth if -.59<x<.64 else 1.03),
              z+(.055 if perch else .022 if cod else 0)*max(0,1-abs(x-.24)*1.7)) for x,w,h,z in profile]
    palette=list(map(rgb,grad.split()))
    rays=20
    def polar(x,w,h,z,a):
        return (x,w*cos(a),z+h*sin(a))
    def skin(a):
        t=min(7.999,4+sin(a)*4)
        return mix(palette[int(t)],palette[int(t)+1],t%1)
    rings=[]
    for i,(x,w,h,z) in enumerate(profile):
        ring=[]
        for j in range(rays):
            a=2*pi*j/rays
            c=skin(a)
            if x>.59 and sin(a)<.55:
                c=mix(c,rgb('BF884F' if trout else '7692A0'),(x-.59)*1.42)
            ring.append(pt(polar(x,w,h,z,a),tint(c,rng.uniform(.91,1.085))))
        if i: join(rings[-1],ring)
        rings.append(ring)
    polys.extend([rings[0][::-1],rings[-1]])
    # Interpolate the actual hull triangles for the spots and gill plates.
    def on(x,a,side,pad=.002):
        i=next(j for j in range(len(profile)-1) if profile[j+1][0]>=x)
        u=(x-profile[i][0])/(profile[i+1][0]-profile[i][0])
        t=a*rays/(2*pi)
        j,k=floor(t)%rays,(floor(t)+1)%rays
        v=t-floor(t)
        l,r,b,d=(Vector(verts[rings[m][n]]) for m,n in [(i,j),(i+1,j),(i,k),(i+1,k)])
        p=(l*(1-u-v)+r*u+b*v) if u+v<=1 else d*(u+v-1)+r*(1-v)+b*(1-u)
        return (x,side*(p.y+pad*cos(a)),p.z+pad*sin(a))
    def spot(x,a,s,r,c,pad=.003,ratio=1):
        ring=[pt(on(x+r*cos(t),a+r*5.2*ratio*sin(t),s,pad),c) for t in [j*pi/4 for j in range(8)]]
        center=pt(on(x,a,s,pad),c)
        for i in range(8):polys.append([center,ring[i-1],ring[i]])
    def trace(path,side,w,c,pad=.003):
        prev=None
        for x,a in path:
            pair=[pt(on(x,a+k*w,side,pad),c) for k in (-1,1)]
            if prev: polys.append([prev[0],prev[1],pair[1],pair[0]])
            prev=pair
    def eye(p,r,c):
        x,y,z=p
        top=pt((x,y,z+r[2]),c)
        prev=None
        for k in range(1,6):
            a=pi*k/6
            v=[pt((x+r[0]*cos(t)*sin(a),y+r[1]*sin(t)*sin(a),z+r[2]*cos(a)),c) for t in [j*pi/6 for j in range(12)]]
            if prev: join(prev,v)
            else:
                for j in range(12):polys.append([top,v[j-1],v[j]])
            prev=v
        low=pt((x,y,z-r[2]),c)
        for j in range(12):polys.append([low,prev[j],prev[j-1]])
    for side in [-1,1]:
        if perch:
            for j in range(6):
                cx=-.49+j*.185
                for i in range(14):
                    a=1.54-i*(.128 if j%2 else .145)
                    x=cx+.026*sin(4*a+j)
                    width=(.015+.042*(1-i/14))*(.83 if j==0 else 1)
                    pair=[pt(on(x+s*width,a,side,.003),'1D3823' if i<10 else '6E7024') for s in (-1,1)]
                    if i:polys.append([prev[0],prev[1],pair[1],pair[0]])
                    prev=pair
        elif name=='Torsk':
            for j in range(5):
                for i in range(10):
                    x=-.56+i*.118+rng.uniform(-.035,.035)
                    a=.29*j-.13+rng.uniform(-.08,.08)
                    spot(x,a,side,rng.uniform(.02,.052),rng.choice(['724523','88502B','98511D']),.005,rng.uniform(.62,1.4))
        elif name=='Hyse':
            spot(.441,.025,side,.079,'182030',.007,1.42)
        elif not cod:
            for j in range(3 if name=='Laks' else 5):
                for i in range(11-j):
                    x=-.47+i*.10+rng.uniform(-.019,.019)+j*.029
                    a=[.22,.54,.89,-.24,-.5][j]+rng.uniform(-.055,.055)
                    r=rng.uniform(.01,.018)*(.94 if j==2 else 1.17 if trout else 1.00)
                    red=trout and (j>=3 or (j==0 and i%2))
                    if trout:spot(x,a,side,r*1.42,'FFDC93',.003)
                    dot='FFC791' if name=='Roye' else 'BC3318' if red else '182934' if not trout else '362E26'
                    spot(x,a,side,r*(1.32 if name=='Roye' else 1),dot,.005,1.1)
            if name!='Roye':
                for x,a in [(.637,.41),(.686,.18),(.657,.04),(.581,.6),(.555,.053)]:
                    spot(x,a,side,.015,'202D39')
        stripe={'Hyse':'162037','Torsk':'FFECC4','Sei':'F7FFFF','Orret':'F7CE7E','Abbor':'A3AA48','Roye':'D9987D'}
        trace([(-.64+i*.08,.04+.31*max(0,sin((i-6)*.197)) if cod and name!='Sei' else -.044+.035*sin(i*.35)) for i in range(16)],side,.044 if cod else .017,stripe.get(name,'DFF7F8'),.008)
        curve=[(.584+.083*t*t+.009*t,t) for t in [-1.15+i*.135 for i in range(16)]]
        trace(curve,side,.064,'6B3923' if trout else '294253',.004)
        trace([(x+.016,a) for x,a in curve],side,.05,'FFDEA7' if trout else 'D7EEE2',.005)
        trace([(.71,-.3),(.74,-.405),(.82,-.412),(.9,-.39),(.934,-.335),(.969,-.22)],side,.065,'402328',.005)
        x,y,z=on(.802,.305,side,.007)
        for off,r,shade in [(0,.047,'152732'),(.009,.04,'F6BF55'),(.016,.028,'091C2A')]:
            eye((x,y+side*off,z),(r,r*.52,r),shade)
        eye((x+.009,y+side*.031,z+.012),(.009,.006,.009),'FFFFFF')
    # Each fin has a curved membrane tapering to a fan of lighter rays.
    def fan(base,outline,pale=False):
        edge=rgb(light if pale else fin)
        root=tint(edge,.47)
        l,r=map(Vector,base)
        prev=None
        for j,outer in enumerate(outline):
            v=j/(len(outline)-1)
            a=l.lerp(r,v)
            b=Vector(outer)
            mid=a.lerp(b,.54)
            mid.y+=.011*sin(v*pi)
            now=[pt(a,root),pt(mid,tint(edge,1.24 if j%2 else .69)),pt(b,tint(edge,1.55 if j%2 else .91))]
            if j==0 and pale and name=='Roye':
                for q in now:colors[q]=rgb('FFFDE5')
            if prev:
                for k in range(2):polys.append([prev[k],prev[k+1],now[k+1],now[k]])
            prev=now

    fan([(-.66,0,.066),(-.66,0,-.063)],
        [(-.988+fork*sin(pi*i/16)**2,.022*sin(pi*i/8),.223*cos(pi*i/16)) for i in range(17)])
    def ridge(x1,x2,h,down=False,spines=False):
        s=-1 if down else 1
        def root(x):
            return on(x,s*pi*.5,1,0)[2]
        tips=[]
        for j in range(17):
            t=j/16
            x=x1+(x2-x1)*t
            v=h*(.35+.7*sin((t+.31)*2.3))*(1-.22*t)
            if spines and j%2:v*=.65
            tips.append((x-v*.56,0,root(x)+s*v))
        fan([(x,0,root(x)*.78) for x in (x1,x2)],tips,down)
    if cod:
        ridge(.5,.2,.218 if name=='Hyse' else .134)
        ridge(.135,-.237,.121)
        ridge(-.311,-.577,.086)
        ridge(.155,-.246,.108,True)
        ridge(-.31,-.577,.082,True)
        if name!='Sei':
            # Tapered chin barbel
            for j in range(7):
                t=j/6
                r=.012*(1-.9*t)
                ring=[pt((.915-.073*t*t+r*cos(k*pi/3),r*sin(k*pi/3),-.057-(.154 if name=='Torsk' else .078)*t),'E3BD7F') for k in range(6)]
                if j:join(prev,ring)
                prev=ring
    elif perch:
        ridge(.46,-.134,.187,spines=True)
        ridge(-.185,-.471,.114)
        ridge(-.21,-.464,.111,True)
    else:
        ridge(.17,-.139,.166)
        ridge(-.43,-.543,.061)
        ridge(-.31,-.495,.109,True)
    for s in (-1,1):
        fan([(.56,s*.092,-.07),(.446,s*.092,-.127)],[(.44,s*.212,-.168),(.39,s*.227,-.184),(.34,s*.218,-.194),(.315,s*.20,-.185),(.287,s*.17,-.167)],True)
        fan([(-.045,s*.05,-.16),(-.139,s*.06,-.139)],[(-.148,s*.121,-.272),(-.184,s*.134,-.266),(-.212,s*.121,-.249),(-.24,s*.103,-.215)],True)
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],polys)
    attr=mesh.color_attributes.new(name='Skjell',type='BYTE_COLOR',domain='POINT')
    for v,c in zip(attr.data,colors):v.color=c
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    mat=bpy.data.materials.new(name+' · skjell')
    mat.use_backface_culling=False
    if not mat.node_tree: mat.use_nodes=True
    tree=mat.node_tree
    color=tree.nodes.new('ShaderNodeVertexColor')
    color.layer_name='Skjell'
    color.location=(-590,250)
    shader=tree.nodes.get('Principled BSDF')
    shader.inputs['Metallic'].default_value=.13 if trout else .24
    shader.inputs['Roughness'].default_value=.39
    tree.links.new(color.outputs['Color'],shader.inputs['Base Color'])
    mesh.materials.append(mat)
    for poly in mesh.polygons: poly.use_smooth=True
    return obj

models=[]
for i,k in enumerate(species):
    obj=fish(k)
    obj.location=((i%2-.5)*2.29,0,(1.5-i//2)*.96)
    models.append(obj)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            v=area.spaces.active
            v.shading.color_type='VERTEX'
            v.overlay.show_overlays=False
            v.region_3d.view_rotation=Vector((.14,1,-.065)).to_track_quat('-Z','Y')
            v.region_3d.view_distance=6.7
            v.region_3d.view_perspective='ORTHO'
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Fisk.blend'),compress=True)
for obj in models:obj.location=(0,0,0)
bpy.ops.export_scene.gltf(filepath=str(out/'fisk.glb'),export_format='GLB',export_yup=True,export_apply=True)
