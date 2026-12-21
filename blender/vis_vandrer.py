"""Three-quarter studio views of the in-game hiking character."""
from pathlib import Path
from mathutils import Vector
import bpy, math

scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=12
scene.cycles.use_denoising=True
scene.render.resolution_x=1260
scene.render.resolution_y=930
scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.world=bpy.data.worlds.new('Vårlys')
scene.world.color=(.39,.56,.67)
for k in ['Axe','Bridge','Rod']:
    bpy.data.objects[k].hide_render=True
bpy.data.objects['ForearmL'].rotation_euler.x=-.28
bpy.data.objects['ArmR'].rotation_euler.x=-.33
bpy.data.objects['ArmR'].rotation_euler.y=-.1
bpy.data.objects['ForearmR'].rotation_euler.x=-.23
bpy.data.objects['Head'].rotation_euler.z=.12
sources=list(scene.objects)
parents=[bpy.data.objects.new(n,None) for n in ['Front','Back']]
for ob in parents:scene.collection.objects.link(ob)
lookup={}
for ob in sources:
    if ob.hide_render:continue
    copy=ob.copy()
    scene.collection.objects.link(copy)
    lookup[ob]=copy
for ob,copy in lookup.items():
    copy.parent=lookup[ob.parent] if ob.parent else parents[1]
    if not ob.parent: ob.parent=parents[0]
parents[0].location.x=-.767
parents[1].location.x=.73
parents[0].rotation_euler.z=.31
parents[1].rotation_euler.z=math.pi-.48
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,0))
back=bpy.data.materials.new('Skog')
if not back.node_tree:back.use_nodes=True
back.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.018,.109,.111,1)
bpy.context.object.data.materials.append(back)
for loc,power,col in [((-2,-3.4,4.3),285,(1,.82,.69)),((2.8,-1.8,2.7),136,(.86,.94,1)),((0,2,3.9),385,(.86,.96,1))]:
    bpy.ops.object.light_add(type='AREA',location=loc)
    ob=bpy.context.object
    ob.data.energy=power
    ob.data.color=col
    ob.data.shape='DISK'
    ob.data.size=2.8
    ob.rotation_euler=(Vector((0,0,1))-ob.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(0,-8,2.42))
scene.camera=bpy.context.object
scene.camera.data.type='ORTHO'
scene.camera.data.ortho_scale=3.29
scene.camera.rotation_euler=(Vector((0,0,1.05))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
scene.render.filepath=str(Path(__file__).resolve().parents[1]/'dist'/'Vandrer.png')
bpy.ops.render.render(write_still=True)
