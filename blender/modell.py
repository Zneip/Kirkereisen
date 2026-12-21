"""Blender 4.3+ via bpy. Kjøres i en egen, tom Blender-prosess av astra.py."""

import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector

dest = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
dest.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.view_settings.view_transform = "Standard"


def material(name, hexcolor, metal=0.0):
    m = bpy.data.materials.new(name)
    color = tuple((v / 255) ** 2.2 for v in bytes.fromhex(hexcolor)) + (1.0,)
    m.diffuse_color = color
    m.use_nodes = True
    shader = m.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = color
    shader.inputs["Metallic"].default_value = metal
    shader.inputs["Roughness"].default_value = 0.56
    return m


# Fargepalett. Endre disse verdiene og kjør astra.py igjen.
red = material("Falukledd tre", "AF3C28")
edge = material("Malt kant", "D36137")
wood = material("Eik", "804226")
slate = material("Skifer", "31465A")
highlight = material("Mønebeslag", "516578")
cream = material("Lys list", "FFF0CE")
bronze = material("Klokkemalm", "F4B337", 0.24)
gold = material("Lyst messingbeslag", "FFDB66", 0.15)
rock = material("Naturstein", "9C9483")
iron = material("Smijern", "302E37")


def finish(name, mat, bevel=0.0):
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(mat)
    if bevel:
        mod = obj.modifiers.new("Myke kanter", "BEVEL")
        mod.width = bevel
        mod.segments = 1
    return obj


def block(name, pos, size, mat, bevel=0.018):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos)
    bpy.context.object.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(name, mat, bevel)


def beam(name, a, b, w, mat):
    a, b = Vector(a), Vector(b)
    obj = block(name, (a + b) * 0.5, (w, w, (b - a).length), mat, min(0.018, w * 0.12))
    obj.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler()


def turn(name, z1, z2, r1, r2, mat, n=16):
    bpy.ops.mesh.primitive_cone_add(
        vertices=n,
        radius1=r1,
        radius2=r2,
        depth=z2 - z1,
        location=(0, 0, (z1 + z2) / 2),
    )
    return finish(name, mat)


for sign in [-1, 1]:
    for side in [-1, 1]:
        x, y = sign * 0.85, side * 0.78
        block("Fundament", (x, y, 0.115), (0.48, 0.46, 0.23), rock, 0.05)
        block("Hjørnestolpe", (x, y, 1.54), (0.22, 0.22, 2.7), red)
        block("Sokkelbeslag", (x, y, 0.38), (0.26, 0.26, 0.16), wood)
        block("Stolpekrans", (x, y, 2.68), (0.3, 0.3, 0.16), cream)
        beam("Knekt", (x, y, 2.09), (sign * 0.26, y, 2.85), 0.143, edge)
        beam("Skråbånd", (x, y, 0.64), (x, -y, 2.49), 0.14, wood)
        for z in [0.46, 1.02]:
            block("Bunnramme", (0, y, z), (1.84, 0.14, 0.142), red)
    block("Sidebjelke", (sign * 0.85, 0, 0.47), (0.2, 1.69, 0.17), red)
    for j in range(7):
        block(
            "Panelbord",
            ((j - 3) * 0.205, sign * 0.78, 0.74),
            (0.192, 0.081, 0.61),
            edge if j % 2 else red,
            0.008,
        )

block("Bærebjelke", (0, 0, 2.79), (2.1, 0.35, 0.28), wood)
turn("Oppheng", 2.38, 2.75, 0.084, 0.084, iron)
turn("Krone", 2.28, 2.52, 0.31, 0.13, bronze)
turn("Klokke", 1.8, 2.29, 0.405, 0.30, bronze)
turn("Slagring", 1.60, 1.8, 0.58, 0.4, bronze)
turn("Klokkekant", 1.56, 1.63, 0.59, 0.58, gold)
turn("Bånd", 2.16, 2.20, 0.35, 0.35, gold)
turn("Kolbestang", 1.37, 1.57, 0.052, 0.052, iron)
bpy.ops.mesh.primitive_ico_sphere_add(
    subdivisions=2, radius=0.115, location=(0, 0, 1.37)
)
finish("Kolbe", iron)

block("Gesims", (0, 0, 2.91), (2.49, 2.41, 0.20), red)
block("Taklist", (0, 0, 3.02), (2.60, 2.60, 0.095), cream)
roof = turn("Pyramidetak", 3.06, 4.12, 1.98, 0.13, slate, 4)
roof.rotation_euler.z = math.pi / 4
for x in [-1, 1]:
    for y in [-1, 1]:
        beam("Gratbeslag", (x * 1.38, y * 1.38, 3.065), (0, 0, 4.19), 0.065, highlight)
turn("Toppbeslag", 4.05, 4.26, 0.19, 0.104, gold, 8)
block("Kors", (0, 0, 4.54), (0.079, 0.079, 0.71), bronze, 0.01)
block("Korsarm", (0, 0, 4.63), (0.45, 0.079, 0.08), bronze, 0.01)

# The source remains editable. Export only the tower, no staging or lights.
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(
    filepath=str(dest / "klokketarn.glb"),
    export_format="GLB",
    use_selection=True,
    export_apply=True,
    export_yup=True,
    export_cameras=False,
    export_lights=False,
)
bpy.ops.object.select_all(action="DESELECT")
view = (Vector((0, 0, 2.25)) - Vector((5, -9, 5))).to_track_quat("-Z", "Y")
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == "VIEW_3D":
            space = area.spaces.active
            space.overlay.show_overlays = False
            space.shading.color_type = "MATERIAL"
            space.shading.show_cavity = True
            space.region_3d.view_rotation = view
            space.region_3d.view_distance = 8
            space.region_3d.view_location = (0, 0, 2.25)
            space.region_3d.view_perspective = "ORTHO"

bpy.ops.wm.save_as_mainfile(filepath=str(dest / "Klokketarn.blend"), compress=True)
