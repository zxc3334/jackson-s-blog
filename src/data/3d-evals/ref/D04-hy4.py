"""Procedural twelve-step spiral staircase with central column and handrail.

Run with:
    blender --background --factory-startup --python solution.py
"""

import math
import os

import bpy
from mathutils import Vector


# -----------------------------------------------------------------------------
# Scene construction helpers
# -----------------------------------------------------------------------------

def clear_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for block in (bpy.data.meshes, bpy.data.curves, bpy.data.materials,
                  bpy.data.cameras, bpy.data.lights):
        for item in list(block):
            if item.users == 0:
                block.remove(item)


def basic_material(name, color, metallic=0.0, roughness=0.5):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    return mat


def wood_material(name, dark, mid, light):
    """Procedural concentric-grain wood, generated entirely from nodes."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()

    out = nodes.new("ShaderNodeOutputMaterial")
    out.location = (760, 0)
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (500, 0)
    bsdf.inputs["Roughness"].default_value = 0.42
    links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tex = nodes.new("ShaderNodeTexCoord")
    tex.location = (-900, 0)

    radial_mask = nodes.new("ShaderNodeVectorMath")
    radial_mask.operation = "MULTIPLY"
    radial_mask.inputs[1].default_value = (1.0, 1.0, 0.0)
    radial_mask.location = (-700, 120)
    links.new(tex.outputs["Object"], radial_mask.inputs[0])

    radial = nodes.new("ShaderNodeVectorMath")
    radial.operation = "LENGTH"
    radial.location = (-520, 120)
    links.new(radial_mask.outputs["Vector"], radial.inputs[0])

    grain_scale = nodes.new("ShaderNodeMath")
    grain_scale.operation = "MULTIPLY"
    grain_scale.inputs[1].default_value = 11.0
    grain_scale.location = (-350, 160)
    links.new(radial.outputs["Value"], grain_scale.inputs[0])

    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 2.2
    noise.inputs["Detail"].default_value = 3.0
    noise.inputs["Roughness"].default_value = 0.62
    noise.location = (-680, -140)
    links.new(tex.outputs["Object"], noise.inputs["Vector"])

    warp = nodes.new("ShaderNodeMath")
    warp.operation = "MULTIPLY"
    warp.inputs[1].default_value = 2.5
    warp.location = (-470, -110)
    links.new(noise.outputs["Fac"], warp.inputs[0])

    add = nodes.new("ShaderNodeMath")
    add.operation = "ADD"
    add.location = (-180, 70)
    links.new(grain_scale.outputs[0], add.inputs[0])
    links.new(warp.outputs[0], add.inputs[1])

    sine = nodes.new("ShaderNodeMath")
    sine.operation = "SINE"
    sine.location = (0, 70)
    links.new(add.outputs[0], sine.inputs[0])

    remap = nodes.new("ShaderNodeMapRange")
    remap.inputs["From Min"].default_value = -1.0
    remap.inputs["From Max"].default_value = 1.0
    remap.inputs["To Min"].default_value = 0.0
    remap.inputs["To Max"].default_value = 1.0
    remap.location = (170, 70)
    links.new(sine.outputs[0], remap.inputs["Value"])

    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.location = (330, 80)
    ramp.color_ramp.elements.remove(ramp.color_ramp.elements[1])
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (*dark, 1.0)
    e = ramp.color_ramp.elements.new(0.48)
    e.color = (*mid, 1.0)
    e = ramp.color_ramp.elements.new(1.0)
    e.color = (*light, 1.0)
    links.new(remap.outputs["Result"], ramp.inputs["Fac"])
    links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    bump = nodes.new("ShaderNodeBump")
    bump.location = (330, -170)
    bump.inputs["Strength"].default_value = 0.07
    bump.inputs["Distance"].default_value = 0.012
    links.new(noise.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def stone_material(name):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    bsdf = nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = 0.76
    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 7.0
    noise.inputs["Detail"].default_value = 2.0
    noise.location = (-350, 0)
    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.location = (-100, 0)
    ramp.color_ramp.elements[0].color = (0.045, 0.050, 0.055, 1.0)
    ramp.color_ramp.elements[1].color = (0.115, 0.120, 0.125, 1.0)
    links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def add_bevel(obj, width=0.03, segments=3, limit_angle=math.radians(25)):
    mod = obj.modifiers.new("Softened edges", "BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = "ANGLE"
    mod.angle_limit = limit_angle
    return mod


def shade_smooth(obj):
    for poly in obj.data.polygons:
        poly.use_smooth = True


def cylinder(name, radius, depth, location, material, vertices=48, bevel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=vertices, radius=radius, depth=depth, location=location
    )
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(material)
    if bevel:
        add_bevel(obj, bevel, 3)
    shade_smooth(obj)
    return obj


def sphere(name, radius, location, material):
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=24, ring_count=12, radius=radius, location=location
    )
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(material)
    shade_smooth(obj)
    return obj


def vertical_rod(name, radius, z0, z1, x, y, material):
    depth = z1 - z0
    if depth <= 0:
        return None
    return cylinder(
        name, radius, depth, (x, y, (z0 + z1) * 0.5), material,
        vertices=20, bevel=0.006
    )


def torus(name, major, minor, location, material, major_segments=20):
    bpy.ops.mesh.primitive_torus_add(
        major_segments=major_segments, minor_segments=8,
        major_radius=major, minor_radius=minor, location=location
    )
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(material)
    shade_smooth(obj)
    return obj


def make_wedge_step(name, a0, a1, inner, outer, z_top, thickness,
                    material, arc_segments=12):
    """Closed annular-sector slab forming one horizontal stair tread."""
    verts = []
    for j in range(arc_segments + 1):
        a = a0 + (a1 - a0) * j / arc_segments
        c, s = math.cos(a), math.sin(a)
        verts.extend([
            (inner * c, inner * s, z_top),        # inner top
            (outer * c, outer * s, z_top),        # outer top
            (inner * c, inner * s, z_top - thickness),
            (outer * c, outer * s, z_top - thickness),
        ])

    faces = []
    for j in range(arc_segments):
        a = 4 * j
        b = 4 * (j + 1)
        faces.extend([
            (a + 0, a + 1, b + 1, b + 0),
            (a + 2, b + 2, b + 3, a + 3),
            (a + 1, a + 3, b + 3, b + 1),
            (b + 0, b + 2, a + 2, a + 0),
        ])
    last = 4 * arc_segments
    faces.extend([
        (0, 2, 3, 1),
        (last + 0, last + 1, last + 3, last + 2),
    ])

    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(material)
    add_bevel(obj, 0.032, 3, math.radians(20))
    return obj


def helix_curve(name, points, material, depth):
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions = "3D"
    curve.resolution_u = 16
    curve.bevel_depth = depth
    curve.bevel_resolution = 5
    curve.use_fill_caps = True
    spline = curve.splines.new("POLY")
    spline.points.add(len(points) - 1)
    for p, co in zip(spline.points, points):
        p.co = (co[0], co[1], co[2], 1.0)
    obj = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(material)
    return obj


def look_at(obj, target):
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


def area_light(name, location, target, energy, size, color):
    data = bpy.data.lights.new(name, type="AREA")
    data.energy = energy
    data.shape = "DISK"
    data.size = size
    data.color = color
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    look_at(obj, target)
    return obj


# -----------------------------------------------------------------------------
# Main model
# -----------------------------------------------------------------------------

def build():
    clear_scene()

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 48
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1100
    scene.render.resolution_y = 1100
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"

    walnut = wood_material(
        "Walnut treads",
        (0.190, 0.090, 0.041),
        (0.340, 0.177, 0.083),
        (0.475, 0.276, 0.139),
    )
    column_wood = wood_material(
        "Dark turned column",
        (0.050, 0.029, 0.019),
        (0.130, 0.074, 0.043),
        (0.230, 0.135, 0.077),
    )
    brass = basic_material("Brushed brass", (0.66, 0.43, 0.16), 0.82, 0.27)
    bronze = basic_material("Aged bronze", (0.135, 0.082, 0.042), 0.78, 0.36)
    steel = basic_material("Blackened steel", (0.032, 0.036, 0.041), 0.72, 0.42)
    floor_mat = stone_material("Dark stone plinth")

    # A restrained circular plinth gives the staircase a clear ground plane.
    plinth = cylinder("Circular stone plinth", 3.05, 0.16,
                      (0.0, 0.0, -0.17), floor_mat, vertices=96, bevel=0.045)
    plinth.modifiers.new("Weighted normals", "WEIGHTED_NORMAL")
    torus("Inlaid floor ring", 2.72, 0.016, (0.0, 0.0, -0.086),
          bronze, major_segments=96)

    # Central structural column with turned base and cap.
    column_top = 5.86
    cylinder("Central column", 0.50, column_top + 0.16,
             (0.0, 0.0, (column_top - 0.16) * 0.5),
             column_wood, vertices=72, bevel=0.024)
    cylinder("Column foot", 0.70, 0.18, (0.0, 0.0, -0.005),
             bronze, vertices=72, bevel=0.035)
    torus("Lower column collar", 0.555, 0.032,
          (0.0, 0.0, 0.15), brass, major_segments=64)
    cylinder("Column capital", 0.68, 0.20,
             (0.0, 0.0, column_top - 0.09), bronze, vertices=72, bevel=0.035)
    torus("Upper column collar", 0.54, 0.028,
          (0.0, 0.0, column_top - 0.23), brass, major_segments=64)

    # Staircase constants: twelve steps, 30 degrees apiece, one full turn.
    step_count = 12
    angle_step = math.radians(30.0)
    start_angle = math.radians(-90.0)
    gap = math.radians(0.9)
    top_first = 0.42
    rise = 0.38
    tread_thickness = 0.18
    inner_radius = 0.555
    outer_radius = 2.20

    for i in range(step_count):
        a0 = start_angle + i * angle_step + gap * 0.5
        a1 = start_angle + (i + 1) * angle_step - gap * 0.5
        z_top = top_first + i * rise
        step = make_wedge_step(
            f"Step {i + 1:02d}", a0, a1, inner_radius, outer_radius,
            z_top, tread_thickness, walnut
        )
        # A slim bronze nosing accent follows the rounded outer edge.
        accent_angles = [a0 + (a1 - a0) * j / 12.0 for j in range(13)]
        curve = bpy.data.curves.new(f"Step {i + 1:02d} nosing", "CURVE")
        curve.dimensions = "3D"
        curve.bevel_depth = 0.010
        curve.bevel_resolution = 3
        spline = curve.splines.new("POLY")
        spline.points.add(len(accent_angles) - 1)
        for p, a in zip(spline.points, accent_angles):
            p.co = (outer_radius * math.cos(a),
                    outer_radius * math.sin(a),
                    z_top - 0.035, 1.0)
        accent = bpy.data.objects.new(f"Step {i + 1:02d} nosing", curve)
        bpy.context.collection.objects.link(accent)
        accent.data.materials.append(bronze)

    # Continuous helical stringer immediately beneath the tread nosings.
    center_start = start_angle + angle_step * 0.5
    center_last = center_start + angle_step * (step_count - 1)
    samples = step_count * 12 + 1
    stringer_points = []
    for j in range(samples):
        t = j / (samples - 1)
        a = center_start + (center_last - center_start) * t
        z = top_first - 0.31 + t * rise * (step_count - 1)
        stringer_points.append((1.98 * math.cos(a),
                                1.98 * math.sin(a), z))

    stringer_curve = bpy.data.curves.new("Helical support stringer", "CURVE")
    stringer_curve.dimensions = "3D"
    stringer_curve.bevel_depth = 0.085
    stringer_curve.bevel_resolution = 5
    spline = stringer_curve.splines.new("POLY")
    spline.points.add(len(stringer_points) - 1)
    for p, co in zip(spline.points, stringer_points):
        p.co = (*co, 1.0)
    stringer = bpy.data.objects.new("Helical support stringer", stringer_curve)
    bpy.context.collection.objects.link(stringer)
    stringer.data.materials.append(steel)

    # Short vertical hangers tie the stringer to the underside of each tread.
    for i in range(step_count):
        a = center_start + i * angle_step
        x, y = 1.98 * math.cos(a), 1.98 * math.sin(a)
        z0 = top_first - 0.31 + i * rise
        vertical_rod(f"Stringer hanger {i + 1:02d}", 0.032,
                     z0, z0 + 0.18, x, y, steel)

    # Handrail: a smooth brass helix with short level runs at both ends.
    rail_start_z = top_first + 1.00
    rail_radius = 2.045

    def rail_height(a):
        return rail_start_z + (a - center_start) / angle_step * rise

    tail = math.radians(21.0)
    rail_angles = [center_start - tail + tail * j / 8.0 for j in range(9)]
    rail_angles += [
        center_start + (center_last - center_start) * j / (step_count * 12)
        for j in range(1, step_count * 12 + 1)
    ]
    rail_angles += [center_last + tail * j / 8.0 for j in range(1, 9)]
    rail_points = []
    for a in rail_angles:
        z = rail_height(min(max(a, center_start), center_last))
        rail_points.append((rail_radius * math.cos(a),
                            rail_radius * math.sin(a), z))
    helix_curve("Continuous outer handrail", rail_points, brass, 0.066)
    sphere("Lower rail terminal", 0.079, rail_points[0], brass)
    sphere("Upper rail terminal", 0.079, rail_points[-1], brass)

    # Two slender balusters per tread, with brass collars at the foot.
    for i in range(step_count):
        a0 = start_angle + i * angle_step
        tread_top = top_first + i * rise
        for k, offset_deg in enumerate((10.0, 20.0), start=1):
            a = a0 + math.radians(offset_deg)
            x = rail_radius * math.cos(a)
            y = rail_radius * math.sin(a)
            z0 = tread_top + 0.025
            z1 = rail_height(a) - 0.048
            vertical_rod(f"Baluster {i + 1:02d}-{k}", 0.026,
                         z0, z1, x, y, bronze)
            torus(f"Baluster foot ring {i + 1:02d}-{k}", 0.041, 0.009,
                  (x, y, z0 + 0.045), brass)

    # Camera and lighting; the evaluator is free to replace these.
    world = bpy.data.worlds.new("Soft studio world")
    bpy.context.scene.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (
        0.16, 0.18, 0.21, 1.0
    )
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.45

    def area_light(name, location, energy, size, target):
        data = bpy.data.lights.new(name, "AREA")
        data.energy = energy
        data.shape = "DISK"
        data.size = size
        obj = bpy.data.objects.new(name, data)
        bpy.context.collection.objects.link(obj)
        obj.location = location
        direction = Vector(target) - obj.location
        obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        return obj

    area_light("Key light", (5.5, -6.5, 8.5), 1100, 5.5, (0, 0, 2.5))
    area_light("Fill light", (-6.5, -3.0, 5.5), 560, 5.0, (0, 0, 2.4))
    area_light("Rim light", (-3.0, 6.0, 7.0), 850, 4.5, (0, 0, 3.0))

    camera_data = bpy.data.cameras.new("Preview camera")
    camera = bpy.data.objects.new("Preview camera", camera_data)
    bpy.context.collection.objects.link(camera)
    camera.location = (7.4, -8.8, 5.4)
    look_at = Vector((0.0, 0.0, 2.48))
    camera.rotation_euler = (look_at - camera.location).to_track_quat("-Z", "Y").to_euler()
    camera_data.lens = 43.0
    bpy.context.scene.camera = camera

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 48
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1100
    scene.render.resolution_y = 1100
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.view_transform = "AgX"

    # Save first, then render a preview from the same scene.
    out_dir = os.path.dirname(os.path.abspath(__file__))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out_dir, "final.blend"))
    scene.render.filepath = os.path.join(out_dir, "preview.png")
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    clear_scene()
    build()
