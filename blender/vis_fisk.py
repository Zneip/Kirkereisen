"""Prøvebilde av modellene fra Fisk.blend."""
import bpy
from mathutils import Vector
from pathlib import Path
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=9
scene.cycles.use_denoising=True
scene.render.resolution_x=1380
scene.render.resolution_y=1170
scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.world=bpy.data.worlds.new('Himmellys')
scene.world.color=(.48,.68,.85)
bpy.ops.mesh.primitive_plane_add(size=50,location=(0,1.4,0),rotation=(1.570796,0,0))
back=bpy.data.materials.new('Dyp turkis')
if not back.node_tree:back.use_nodes=True
back.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.009,.065,.083,1)
bpy.context.object.data.materials.append(back)
for loc,power,col in [((1.7,-2.8,3.1),220,(1,.89,.78)),((-1,1,2.5),190,(.75,.91,1)),((-.4,-2,-1.7),49,(.63,.89,1))]:
    bpy.ops.object.light_add(type='AREA',location=loc)
    ob=bpy.context.object
    ob.data.energy=power
    ob.data.color=col
    ob.data.shape='DISK'
    ob.data.size=2.6
    ob.rotation_euler=(-ob.location).to_track_quat('-Z','Y').to_euler()
ink=bpy.data.materials.new('Lys sand')
ink.diffuse_color=(.97,.9,.68,1)
for k,v in zip(['Laks','Sjoorret','Orret','Roye','Torsk','Sei','Hyse','Abbor'],['Laks','Sjøørret','Ørret','Røye','Torsk','Sei','Hyse','Abbor']):
    x,y,z=bpy.data.objects[k].location
    bpy.ops.object.text_add(location=(x,0,z-.422),rotation=(1.570796,0,0))
    text=bpy.context.object.data
    text.body=v
    text.size=.136
    text.align_x='CENTER'
    text.materials.append(ink)
bpy.ops.object.camera_add(location=(.32,-8,.39))
scene.camera=bpy.context.object
scene.camera.data.type='ORTHO'
scene.camera.data.ortho_scale=4.76
scene.camera.rotation_euler=(Vector((0,0,.052))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
scene.render.filepath=str(Path(__file__).resolve().parents[1]/'dist'/'Fisk.png')
bpy.ops.render.render(write_still=True)
