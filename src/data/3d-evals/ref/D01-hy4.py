"""Low-poly stylized knight with helmet and back-mounted shield.

Run with:
    blender --background --factory-startup --python solution.py

Everything is generated procedurally with bpy/bmesh/mathutils only.
"""

import math
import os

import bpy
from mathutils import Vector


# -----------------------------------------------------------------------------
# Scene setup helpers
# -----------------------------------------------------------------------------

def clear_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for collection in (bpy.data.meshes, bpy.data.curves, bpy.data.cameras,
                       bpy.data.lights, bpy.data.materials):
        for block in list(collection):
            if block.users == 0:
                collection.remove(block)


def activate(obj):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def flat_shade(obj):
    for poly in obj.data.polygons:
        poly.use_smooth = False


def make_material(name, color, metallic=0.0, roughness=0.5):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (color[0], color[1], color[2], 1.0)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (color[0], color[1], color[2], 1.0)
        bsdf.inputs["Metallic"].default_value = metallic
        bsdf.inputs["Roughness"].default_value = roughness
    return mat


def apply_bevel(obj, width):
    if width <= 0:
        return
    activate(obj)
    mod = obj.modifiers.new("LowPolyBevel", "BEVEL")
    mod.width = width
    mod.segments = 1
    bpy.ops.object.modifier_apply(modifier=mod.name)


# -----------------------------------------------------------------------------
# Primitive helpers
# -----------------------------------------------------------------------------

def cube(name, loc, size, mat, bevel=0.0, rot=None):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    ob = bpy.context.object
    ob.name = name
    ob.dimensions = size
    activate(ob)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if rot is not None:
        ob.rotation_euler = rot
    apply_bevel(ob, bevel)
    ob.data.materials.append(mat)
    flat_shade(ob)
    return ob


def cylinder(name, loc, radius, depth, mat, vertices=8, rot=None, radius2=None):
    if radius2 is None:
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=vertices, radius=radius, depth=depth, location=loc
        )
    else:
        bpy.ops.mesh.primitive_cone_add(
            vertices=vertices, radius1=radius, radius2=radius2,
            depth=depth, location=loc
        )
    ob = bpy.context.object
    ob.name = name
    if rot is not None:
        ob.rotation_euler = rot
    ob.data.materials.append(mat)
    flat_shade(ob)
    return ob


def ico(name, loc, scale, mat, subdiv=1, rot=None):
    bpy.ops.mesh.primitive_ico_sphere_add(
        subdivisions=subdiv, radius=1.0, location=loc
    )
    ob = bpy.context.object
    ob.name = name
    ob.scale = scale
    if rot is not None:
        ob.rotation_euler = rot
    activate(ob)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    ob.data.materials.append(mat)
    flat_shade(ob)
    return ob


def segment(name, p1, p2, r1, r2, mat, vertices=8):
    """Tapered cylinder/cone whose local Z axis runs from p1 to p2."""
    p1 = Vector(p1)
    p2 = Vector(p2)
    direction = p2 - p1
    ob = cylinder(name, (0, 0, 0), r1, direction.length, mat,
                  vertices=vertices, radius2=r2)
    ob.location = (p1 + p2) * 0.5
    ob.rotation_mode = "QUATERNION"
    ob.rotation_quaternion = direction.to_track_quat("Z", "Y")
    return ob


def prism_xz(name, pts, y0, y1, mat, bevel=0.0):
    """Extrude a CCW polygon in the XZ plane along Y."""
    n = len(pts)
    verts = [(x, y0, z) for x, z in pts] + [(x, y1, z) for x, z in pts]
    faces = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, n + i, n + j, j))
    mesh = bpy.data.meshes.new(name + "_mesh")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(ob)
    ob.data.materials.append(mat)
    apply_bevel(ob, bevel)
    flat_shade(ob)
    return ob


def scaled_points(pts, cx, cz, factor):
    return [(cx + (x - cx) * factor, cz + (z - cz) * factor) for x, z in pts]


# -----------------------------------------------------------------------------
# Materials
# -----------------------------------------------------------------------------

clear_scene()

MAT = {
    "steel": make_material("Armor Steel", (0.49, 0.55, 0.64), 0.78, 0.32),
    "steel_light": make_material("Polished Steel", (0.68, 0.74, 0.80), 0.82, 0.24),
    "steel_dark": make_material("Dark Steel", (0.20, 0.25, 0.32), 0.72, 0.40),
    "gold": make_material("Antique Gold", (0.76, 0.53, 0.18), 0.85, 0.30),
    "crimson": make_material("Crimson Enamel", (0.42, 0.035, 0.06), 0.10, 0.55),
    "crimson_dark": make_material("Deep Crimson", (0.22, 0.025, 0.045), 0.05, 0.65),
    "navy": make_material("Midnight Tabard", (0.075, 0.12, 0.23), 0.0, 0.80),
    "leather": make_material("Dark Leather", (0.19, 0.105, 0.06), 0.0, 0.75),
    "void": make_material("Visor Shadow", (0.015, 0.02, 0.03), 0.0, 0.90),
    "stone": make_material("Slate Base", (0.11, 0.13, 0.16), 0.0, 0.9),
    "floor": make_material("Floor", (0.055, 0.065, 0.085), 0.0, 0.95),
}


# -----------------------------------------------------------------------------
# Character proportions
#   Z up, character faces -Y, shield is mounted on the back (+Y).
# -----------------------------------------------------------------------------

# ----- Feet and legs ---------------------------------------------------------
for s in (-1, 1):
    hip = (s * 0.30, 0.0, 1.70)
    knee = (s * 0.36, -0.03, 1.13)
    ankle = (s * 0.36, 0.0, 0.43)

    # Dark under-suit and steel thigh plates
    segment(f"ThighUnder_{s}", hip, knee, 0.215, 0.185, MAT["navy"], 8)
    segment(
        f"ThighPlate_{s}",
        Vector(hip) + (Vector(knee) - Vector(hip)) * 0.08,
        Vector(knee) - (Vector(knee) - Vector(hip)) * 0.10,
        0.255, 0.215, MAT["steel"], 8,
    )
    ico(f"HipJoint_{s}", hip, (0.25, 0.23, 0.25), MAT["steel_dark"], 1)

    # Knee cap with gold rim
    ico(f"Knee_{s}", knee, (0.245, 0.235, 0.225), MAT["steel_light"], 1)
    cylinder(f"KneeStud_{s}", (knee[0], knee[1] - 0.22, knee[2]),
             0.075, 0.06, MAT["gold"], 8, rot=(math.radians(90), 0, 0))

    # Greaves
    segment(f"ShinUnder_{s}", knee, ankle, 0.175, 0.145, MAT["navy"], 8)
    segment(
        f"Greave_{s}",
        Vector(knee) + (Vector(ankle) - Vector(knee)) * 0.10,
        Vector(ankle) - (Vector(ankle) - Vector(knee)) * 0.08,
        0.215, 0.165, MAT["steel"], 8,
    )
    # Front shin ridge
    segment(
        f"ShinRidge_{s}",
        (s * 0.36, -0.19, 1.00), (s * 0.36, -0.17, 0.55),
        0.045, 0.035, MAT["gold"], 6,
    )

    # Sabaton boots
    cube(f"Boot_{s}", (s * 0.36, -0.15, 0.21), (0.43, 0.72, 0.36),
         MAT["leather"], bevel=0.055)
    cube(f"ToeCap_{s}", (s * 0.36, -0.43, 0.17), (0.46, 0.30, 0.21),
         MAT["steel_dark"], bevel=0.045)
    cube(f"AnkleGuard_{s}", (s * 0.36, 0.02, 0.40), (0.40, 0.38, 0.17),
         MAT["steel"], bevel=0.035)
    for idx, z in enumerate((0.30, 0.38)):
        cube(f"SabatonBand_{s}_{idx}", (s * 0.36, -0.29, z),
             (0.45, 0.12, 0.045), MAT["steel_light"], bevel=0.015)


# ----- Torso, belt and faulds ------------------------------------------------
cylinder("TabardTorso", (0, 0, 2.34), 0.54, 1.16, MAT["navy"],
         vertices=8, radius2=0.62)
# Flatten front-to-back using object scale, baked in.
tabard = bpy.data.objects["TabardTorso"]
tabard.scale.y = 0.70
activate(tabard)
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

chest_outline = [
    (-0.52, 2.92), (-0.61, 2.48), (-0.45, 2.04),
    (0.0, 1.92), (0.45, 2.04), (0.61, 2.48), (0.52, 2.92),
]
prism_xz("Breastplate", chest_outline, -0.565, -0.435, MAT["steel"], bevel=0.035)
prism_xz("BreastplateInset", scaled_points(chest_outline, 0, 2.42, 0.78),
         -0.585, -0.565, MAT["steel_light"], bevel=0.018)
# Central chest ridge
cube("ChestRidge", (0, -0.59, 2.48), (0.085, 0.06, 0.76),
     MAT["gold"], bevel=0.02)

cylinder("Belt", (0, 0, 1.84), 0.515, 0.19, MAT["leather"], vertices=10)
belt = bpy.data.objects["Belt"]
belt.scale.y = 0.73
activate(belt)
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
cube("BeltBuckle", (0, -0.405, 1.84), (0.24, 0.09, 0.18),
     MAT["gold"], bevel=0.025)

cylinder("Faulds", (0, 0, 1.66), 0.63, 0.36, MAT["steel_dark"],
         vertices=10, radius2=0.49)
faulds = bpy.data.objects["Faulds"]
faulds.scale.y = 0.74
activate(faulds)
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
for i, ang in enumerate((0.0, 0.63, -0.63, math.pi, math.pi - 0.63, math.pi + 0.63)):
    x = math.sin(ang) * 0.49
    y = math.cos(ang) * 0.36
    cube(f"FauldPlate_{i}", (x, y, 1.54), (0.27, 0.16, 0.24),
         MAT["steel"], bevel=0.025, rot=(0, 0, -ang))


# ----- Arms (relaxed A/T-pose) ------------------------------------------------
arm_angle = math.radians(19.0)
for s in (-1, 1):
    shoulder = Vector((s * 0.67, 0.0, 2.76))
    upper = Vector((s * math.cos(arm_angle), 0.0, -math.sin(arm_angle)))
    elbow = shoulder + upper * 0.68
    forearm_dir = Vector((s * math.cos(arm_angle), 0.0, -math.sin(arm_angle)))
    wrist = elbow + forearm_dir * 0.62

    # Shoulder pauldron: layered faceted dome plus a small spike
    ico(f"Pauldron_{s}", (s * 0.72, 0.0, 2.84),
        (0.37, 0.39, 0.29), MAT["steel"], 1)
    ico(f"PauldronTrim_{s}", (s * 0.75, 0.0, 2.71),
        (0.32, 0.35, 0.10), MAT["gold"], 1)
    spike = cylinder(
        f"PauldronSpike_{s}",
        (s * 1.00, 0.0, 2.98), 0.115, 0.36, MAT["steel_light"],
        vertices=5, rot=(0, s * math.radians(32), 0), radius2=0.0,
    )

    # Upper arm
    segment(f"UpperSleeve_{s}", shoulder, elbow, 0.175, 0.165,
            MAT["navy"], 8)
    segment(f"Rerebrace_{s}",
            shoulder + upper * 0.12, elbow - upper * 0.08,
            0.225, 0.195, MAT["steel"], 8)
    ico(f"Elbow_{s}", elbow, (0.215, 0.215, 0.205),
        MAT["steel_dark"], 1)

    # Forearm and gauntlet
    segment(f"ForeSleeve_{s}", elbow, wrist, 0.15, 0.135,
            MAT["navy"], 8)
    segment(f"Vambrace_{s}",
            elbow + forearm_dir * 0.09, wrist - forearm_dir * 0.07,
            0.19, 0.165, MAT["steel_light"], 8)
    ico(f"Gauntlet_{s}", wrist, (0.195, 0.17, 0.18),
        MAT["steel"], 1)
    knuckle = wrist + forearm_dir * 0.16
    cube(f"Knuckles_{s}", knuckle, (0.25, 0.20, 0.12),
         MAT["steel_dark"], bevel=0.025)


# ----- Sword carried in the right hand ---------------------------------------
sword_x = 1.90
blade_outline = [
    (sword_x - 0.075, 2.02),
    (sword_x - 0.055, 1.05),
    (sword_x, 0.86),
    (sword_x + 0.055, 1.05),
    (sword_x + 0.075, 2.02),
]
prism_xz("SwordBlade", blade_outline, -0.035, 0.035,
         MAT["steel_light"], bevel=0.012)
cube("Crossguard", (sword_x, 0, 2.07), (0.58, 0.13, 0.10),
     MAT["gold"], bevel=0.025)
cylinder("SwordGrip", (sword_x, 0, 2.28), 0.062, 0.38,
         MAT["leather"], vertices=8)
ico("SwordPommel", (sword_x, 0, 2.50), (0.10, 0.10, 0.10),
    MAT["gold"], 1)


# ----- Helmet ----------------------------------------------------------------
cylinder("Neck", (0, 0, 3.03), 0.185, 0.28, MAT["steel_dark"], vertices=8)

ico("HelmetDome", (0, 0, 3.43), (0.47, 0.48, 0.51),
    MAT["steel"], subdiv=1)
ico("HelmetCrown", (0, 0, 3.63), (0.42, 0.43, 0.31),
    MAT["steel_light"], subdiv=1)

# Brow band and raised central crest of the helm
cube("BrowBand", (0, -0.43, 3.61), (0.79, 0.15, 0.10),
     MAT["gold"], bevel=0.025)
cube("HelmetKeel", (0, 0.0, 3.89), (0.10, 0.82, 0.09),
     MAT["gold"], bevel=0.02)

# Visor assembly on the front (-Y)
cube("VisorFace", (0, -0.47, 3.43), (0.74, 0.17, 0.31),
     MAT["steel_dark"], bevel=0.045)
cube("VisorSlit", (0, -0.565, 3.47), (0.62, 0.045, 0.075),
     MAT["void"], bevel=0.008)
cube("NasalGuard", (0, -0.57, 3.36), (0.065, 0.05, 0.25),
     MAT["steel_light"], bevel=0.012)
for i, x in enumerate((-0.18, -0.06, 0.06, 0.18)):
    cube(f"BreathVent_{i}", (x, -0.565, 3.30), (0.038, 0.04, 0.125),
         MAT["void"], bevel=0.006)

# Crest / plume: a row of low-poly crimson fins
for i, (y, h) in enumerate(((-0.30, 0.30), (-0.15, 0.38), (0.0, 0.43),
                            (0.15, 0.38), (0.30, 0.30))):
    cylinder(
        f"PlumeFin_{i}", (0, y, 3.92 + h * 0.45), 0.085, h,
        MAT["crimson"], vertices=4, radius2=0.0,
    )
cube("PlumeBase", (0, 0.0, 3.90), (0.13, 0.74, 0.08),
     MAT["crimson_dark"], bevel=0.02)
# Rear of the helm: neck guard and matching band, visible from behind
cube("RearHelmBand", (0, 0.42, 3.58), (0.66, 0.12, 0.09),
     MAT["gold"], bevel=0.02)
cube("NeckGuard", (0, 0.39, 3.17), (0.56, 0.14, 0.29),
     MAT["steel"], bevel=0.045, rot=(math.radians(-12), 0, 0))


# ----- Shield mounted on the back --------------------------------------------
shield_outline = [
    (-0.66, 3.02), (-0.70, 2.36), (-0.42, 1.84), (0.0, 1.52),
    (0.42, 1.84), (0.70, 2.36), (0.66, 3.02),
]
prism_xz("ShieldFrame", shield_outline, 0.44, 0.575,
         MAT["gold"], bevel=0.045)
prism_xz("ShieldFace", scaled_points(shield_outline, 0, 2.30, 0.86),
         0.575, 0.685, MAT["navy"], bevel=0.035)
prism_xz("ShieldInnerPanel", scaled_points(shield_outline, 0, 2.30, 0.70),
         0.685, 0.705, MAT["crimson_dark"], bevel=0.02)

# Shield heraldry: pale cross and central boss
cube("ShieldCrossVertical", (0, 0.715, 2.40), (0.13, 0.055, 1.08),
     MAT["steel_light"], bevel=0.018)
cube("ShieldCrossHorizontal", (0, 0.715, 2.53), (0.80, 0.055, 0.13),
     MAT["steel_light"], bevel=0.018)
cylinder("ShieldBoss", (0, 0.755, 2.40), 0.165, 0.10,
         MAT["gold"], vertices=10, rot=(math.radians(90), 0, 0))
ico("ShieldBossStud", (0, 0.815, 2.40), (0.075, 0.055, 0.075),
    MAT["crimson"], 1)

# Leather shoulder straps running from the back shield over the shoulders
for s in (-1, 1):
    segment(
        f"ShieldStrap_{s}",
        (s * 0.48, 0.52, 2.94),
        (s * 0.50, -0.43, 2.78),
        0.055, 0.055, MAT["leather"], vertices=4,
    )


# -----------------------------------------------------------------------------
# Presentation: pedestal, lights, camera, render
# -----------------------------------------------------------------------------

cube("Floor", (0, 0, -0.26), (200, 200, 0.20), MAT["floor"])
cylinder("Pedestal", (0, 0, -0.09), 1.90, 0.18,
         MAT["stone"], vertices=16)
cylinder("PedestalTrim", (0, 0, -0.005), 1.79, 0.045,
         MAT["steel_dark"], vertices=16)


def area_light(name, loc, energy, size, target=(0, 0, 2.1)):
    data = bpy.data.lights.new(name, type="AREA")
    data.energy = energy
    data.shape = "DISK"
    data.size = size
    ob = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(ob)
    ob.location = loc
    direction = Vector(target) - ob.location
    ob.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    return ob


area_light("KeyLight_RearRight", (5.0, 6.0, 7.0), 1000, 5.0)
area_light("FillLight_FrontLeft", (-5.5, -4.0, 5.0), 550, 5.0)
area_light("RimLight_Left", (-3.5, 4.5, 7.5), 800, 4.0)

world = bpy.data.worlds.new("KnightWorld")
bpy.context.scene.world = world
world.use_nodes = True
background = world.node_tree.nodes.get("Background")
if background:
    background.inputs["Color"].default_value = (0.075, 0.095, 0.14, 1.0)
    background.inputs["Strength"].default_value = 0.45

cam_data = bpy.data.cameras.new("KnightCamera")
camera = bpy.data.objects.new("KnightCamera", cam_data)
bpy.context.collection.objects.link(camera)
camera.location = (5.8, 6.8, 5.7)
target = Vector((0.0, 0.05, 2.12))
camera.rotation_euler = (target - camera.location).to_track_quat("-Z", "Y").to_euler()
cam_data.lens = 52.0
bpy.context.scene.camera = camera

scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 48
if hasattr(scene.cycles, "use_denoising"):
    scene.cycles.use_denoising = True
scene.render.resolution_x = 1000
scene.render.resolution_y = 1000
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"

out_dir = os.getcwd()
blend_path = os.path.join(out_dir, "final.blend")
preview_path = os.path.join(out_dir, "preview.png")

bpy.ops.wm.save_as_mainfile(filepath=blend_path)
scene.render.filepath = preview_path
bpy.ops.render.render(write_still=True)

print(f"Saved: {blend_path}")
print(f"Saved: {preview_path}")
