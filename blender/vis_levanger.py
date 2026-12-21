"""Prøvebilde fra prosjektroten med blender -b dist/blender/Levanger-1.blend -P blender/vis_levanger.py."""
import bpy,mathutils
from pathlib import Path
sc=bpy.context.scene
sc.render.engine='CYCLES'
sc.cycles.samples=6
sc.cycles.use_denoising=True
sc.render.resolution_x=860
sc.render.resolution_y=940
sc.render.resolution_percentage=100
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
sc.world=bpy.data.worlds.new('Himmel')
sc.world.color=(.63,.78,1.0)
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.02))
mat=bpy.data.materials.new('Gress')
mat.diffuse_color=(.34,.57,.21,1)
mat.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value=mat.diffuse_color
bpy.context.object.data.materials.append(mat)
bpy.ops.object.light_add(type="SUN",location=(-9,-11,25))
ob=bpy.context.object
ob.data.energy=3.4
ob.data.angle=.17
ob.rotation_euler=mathutils.Vector((.55,.68,-1)).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(15,-30,13))
sc.camera=bpy.context.object
sc.camera.rotation_euler=(mathutils.Vector((-.3,0,6.55))-sc.camera.location).to_track_quat('-Z','Y').to_euler()
sc.camera.data.type='ORTHO'
sc.camera.data.ortho_scale=18
sc.render.filepath=str(Path(__file__).resolve().parents[1]/'dist'/'Levanger-kirke.png')
bpy.ops.render.render(write_still=True)
