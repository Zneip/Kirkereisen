"""Shared vertex-painted model builder. Game axes X right, Y up, Z forward."""
from functools import lru_cache
import bpy, bmesh
from mathutils import Vector, Euler

scene = bpy.context.scene
verts, faces, colors = [], [], []
parts, pivots = {}, {}
shader = bpy.data.materials.new("Turklær")
if not shader.node_tree: shader.use_nodes = True
tree = shader.node_tree
paint = tree.nodes.new("ShaderNodeVertexColor")
paint.layer_name = "Farge"
paint.location = (-480, 120)
surface = tree.nodes.get("Principled BSDF")
surface.inputs["Roughness"].default_value = .72
tree.links.new(paint.outputs["Color"], surface.inputs["Base Color"])

def axes(p):
    x,y,z = p
    return Vector((x,-z,y))

def end(name, pivot=(0,0,0), parent=None):
    origin = axes(pivot)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([v-origin for v in verts], [], faces)
    layer = mesh.color_attributes.new(name='Farge',type='BYTE_COLOR',domain='POINT')
    for attr, col in zip(layer.data, colors):
        attr.color_srgb = col
    mesh.materials.append(shader)
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    obj.location = origin
    if parent:
        obj.parent = parts[parent]
        obj.location -= pivots[parent]
    parts[name], pivots[name] = obj, origin
    verts.clear()
    faces.clear()
    colors.clear()

@lru_cache(None)
def primitive(kind, size, detail, bevel):
    bm = bmesh.new()
    if kind == "box":
        bmesh.ops.create_cube(bm,size=1)
        x,y,z = size
        bmesh.ops.scale(bm, vec=Vector((x,z,y)), verts=bm.verts[:])
        if bevel:
            bmesh.ops.bevel(bm,geom=bm.edges[:],offset=min(bevel,min(size)*.48),segments=detail,affect="EDGES")
    elif kind == "round":
        bmesh.ops.create_uvsphere(bm,u_segments=detail,v_segments=max(4,detail//2),radius=1)
        x,y,z = size
        bmesh.ops.scale(bm, vec=Vector((x,z,y)), verts=bm.verts[:])
    else:
        a,b,h = size
        bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=False,segments=detail,radius1=a,radius2=b,depth=h)
    bm.verts.index_update()
    result = [v.co.copy() for v in bm.verts], [tuple(v.index for v in f.verts) for f in bm.faces]
    bm.free()
    return result

@lru_cache(None)
def color(c):
    return tuple(v/255 for v in bytes.fromhex(c))+(1,)

def emit(c, center, geometry, rotation=None):
    pts,polys=geometry
    base=len(verts)
    for v in pts:
        verts.append(center+(rotation @ v if rotation else v))
        colors.append(color(c))
    faces.extend(tuple(base+i for i in p) for p in polys)

def orientation(rot):
    x,y,z = rot
    return Euler((x,-z,y)).to_matrix()

def box(c,p,size,edge=.025,rot=(0,0,0),n=1):
    emit(c,axes(p),primitive("box",size,n,edge),orientation(rot))

def ball(c,p,size,rot=(0,0,0),n=12):
    if isinstance(size,(float,int)): size=(size,)*3
    emit(c,axes(p),primitive("round",size,n,0),orientation(rot))

def rod(c,a,b,r,r2=None,n=10):
    start,stop=axes(a),axes(b)
    v=stop-start
    emit(c,(start+stop)*.5,primitive("rod",(r,r if r2 is None else r2,v.length),n,0),v.to_track_quat('Z','Y').to_matrix())

def path(c,points,r,n=7):
    for a,b in zip(points,points[1:]):
        rod(c,a,b,r,n=n)
    for v in points[1:-1]: ball(c,v,r,n=8)


