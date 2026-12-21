"""Render the three in-game meshes at a common scale for visual comparison."""
import bpy
import sys
from pathlib import Path
from mathutils import Vector
from math import pi
sys.path.insert(0,str(Path(__file__).resolve().parent))
bpy.ops.wm.read_factory_settings(use_empty=True)
from figur import scene,parts,surface
from vukunokler import keys

keys()
surface.inputs['Metallic'].default_value=.69
surface.inputs['Roughness'].default_value=.46
for name,x,z,angle in [('VukuKey',.13,.02,-.54),('ShedKey',-.55,-.22,-.46),('SacristyKey',.76,.08,-.44)]:
    obj=parts[name]
    obj.location=(x,0,z)
    obj.rotation_euler.y=angle

# Deep teal felt, softly lit from one side.
bpy.ops.mesh.primitive_plane_add(size=15,location=(0,.079,0),rotation=(pi/2,0,0))
felt=bpy.data.materials.new('Filt')
if not felt.node_tree:felt.use_nodes=True
shader=felt.node_tree.nodes.get('Principled BSDF')
shader.inputs['Roughness'].default_value=.93
shader.inputs['Base Color'].default_value=(.013,.077,.083,1)
noise=felt.node_tree.nodes.new('ShaderNodeTexNoise')
noise.inputs['Scale'].default_value=1740
bump=felt.node_tree.nodes.new('ShaderNodeBump')
bump.inputs['Strength'].default_value=.45
bump.inputs['Distance'].default_value=.006
felt.node_tree.links.new(noise.outputs['Fac'],bump.inputs['Height'])
felt.node_tree.links.new(bump.outputs['Normal'],shader.inputs['Normal'])
bpy.context.object.data.materials.append(felt)
scene.world=bpy.data.worlds.new('Studio')
scene.world.color=(.44,.45,.49)
def aim(o):
    o.rotation_euler=(Vector((.11,0,0))-o.location).to_track_quat('-Z','Y').to_euler()
for pos,color,energy,size in [((-1.62,-1.77,1.62),(1,.86,.65),126,1.1),((2.2,-.7,.3),(.72,.84,1),72,.86),((-.4,-2,-1.5),(1,.93,.86),29,1.5)]:
    bpy.ops.object.light_add(type='AREA',location=pos)
    o=bpy.context.object
    o.data.energy,o.data.size,o.data.color=energy,size,color
    aim(o)
bpy.ops.object.camera_add(location=(.41,-5.4,1.14))
scene.camera=cam=bpy.context.object
aim(cam)
cam.data.type='ORTHO'
cam.data.ortho_scale=2.22
scene.render.engine='CYCLES'
scene.cycles.samples=10
scene.render.resolution_percentage=100
scene.render.resolution_x,scene.render.resolution_y=1080,810
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.render.image_settings.file_format='PNG'
scene.render.filepath=str(Path(sys.argv[-1]).resolve()/'Vuku-nokler.png')
bpy.ops.render.render(write_still=True)
