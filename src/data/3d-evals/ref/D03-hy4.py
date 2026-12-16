"""Procedural low-poly pickup truck game asset.

Run with:
    blender --background --factory-startup --python solution.py

Everything is generated from Blender's built-in mesh primitives and procedural
materials.  The finished scene is saved as final.blend in this directory.
"""

import math
import os

import bpy
import bmesh
from mathutils import Vector


# ---------------------------------------------------------------------------
# Scene helpers
# ---------------------------------------------------------------------------

def clear_scene():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    for datablocks in (bpy.data.meshes, bpy.data.materials, bpy.data.curves,
                       bpy.data.cameras, bpy.data.lights):
        for block in list(datablocks):
            if block.users == 0:
                datablocks.remove(block)


def make_material(name, color, roughness=0.6, metallic=0.0, emission=None):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (*color, 1.0)
    bsdf.inputs['Roughness'].default_value = roughness
    bsdf.inputs['Metallic'].default_value = metallic
    if emission is not None:
        bsdf.inputs['Emission Color'].default_value = (*emission, 1.0)
        bsdf.inputs['Emission Strength'].default_value = 0.7
    return mat


def add_mesh(name, verts, faces, materials, face_material_indices=None):
    mesh = bpy.data.meshes.new(name + '_mesh')
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    for mat in materials:
        obj.data.materials.append(mat)
    if face_material_indices:
        for poly, idx in zip(mesh.polygons, face_material_indices):
            poly.material_index = idx
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    return obj


def box(name, center, size, material, rotation=None):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=center)
    obj = bpy.context.object
    obj.name = name
    obj.scale = size
    if rotation is not None:
        obj.rotation_euler = rotation
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(material)
    return obj


def cylinder(name, center, radius, depth, material, vertices=16, axis='Y'):
    rotation = (math.pi / 2, 0, 0) if axis == 'Y' else (0, 0, 0)
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=vertices, radius=radius, depth=depth,
        location=center, rotation=rotation
    )
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(material)
    return obj


def bar_xz(name, p0, p1, y, thickness_y, thickness_z, material):
    """A bar spanning two points in an X-Z side plane."""
    dx = p1[0] - p0[0]
    dz = p1[1] - p0[1]
    length = math.hypot(dx, dz)
    center = ((p0[0] + p1[0]) / 2, y, (p0[1] + p1[1]) / 2)
    return box(
        name, center, (length, thickness_y, thickness_z), material,
        rotation=(0, -math.atan2(dz, dx), 0)
    )


def extrude_profile(name, profile, y0, y1, material):
    """Extrude a concave X-Z outline into a closed low-poly prism."""
    n = len(profile)
    verts = [(x, y0, z) for x, z in profile]
    verts += [(x, y1, z) for x, z in profile]
    faces = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, j + n, i + n))
    return add_mesh(name, verts, faces, [material])


# ---------------------------------------------------------------------------
# Materials
# ---------------------------------------------------------------------------

clear_scene()

paint = make_material('Sunset orange body paint', (0.72, 0.155, 0.045), 0.38, 0.12)
paint_dark = make_material('Shadowed body paint', (0.47, 0.085, 0.025), 0.48, 0.08)
glass = make_material('Smoked blue glass', (0.025, 0.075, 0.095), 0.18, 0.25)
glass_light = make_material('Windshield glass', (0.045, 0.115, 0.135), 0.16, 0.2)
trim = make_material('Satin charcoal trim', (0.055, 0.06, 0.065), 0.62, 0.15)
rubber = make_material('Tire rubber', (0.018, 0.019, 0.021), 0.9, 0.0)
wheel_metal = make_material('Gunmetal wheel', (0.19, 0.21, 0.23), 0.35, 0.72)
bright_metal = make_material('Bright machined metal', (0.55, 0.58, 0.60), 0.28, 0.85)
bed_dark = make_material('Bed liner', (0.085, 0.09, 0.095), 0.88, 0.0)
headlight = make_material('Warm headlamp lens', (0.95, 0.84, 0.55), 0.25, 0.0,
                          emission=(1.0, 0.72, 0.35))
taillight = make_material('Red tail lamp lens', (0.72, 0.025, 0.015), 0.3, 0.0,
                          emission=(0.65, 0.01, 0.0))
floor_mat = make_material('Studio floor', (0.055, 0.065, 0.075), 0.9, 0.0)


# ---------------------------------------------------------------------------
# Main body: a pair of profiled side panels with wheel-arch cutouts
# ---------------------------------------------------------------------------

side_profile = [
    (-3.25, 0.48),
    (-3.28, 1.54),
    (-1.40, 1.54),
    (1.02, 1.50),
    (1.18, 1.43),
    (3.22, 1.38),
    (3.36, 1.08),
    (3.28, 0.48),
    (2.68, 0.48),
    (2.60, 0.75),
    (2.38, 0.97),
    (2.05, 1.06),
    (1.72, 0.97),
    (1.50, 0.75),
    (1.42, 0.48),
    (-1.48, 0.48),
    (-1.58, 0.75),
    (-1.82, 0.98),
    (-2.12, 1.07),
    (-2.42, 0.98),
    (-2.64, 0.75),
    (-2.72, 0.48),
]

extrude_profile('Left profiled body side', side_profile, -1.10, -0.98, paint)
extrude_profile('Right profiled body side', side_profile, 0.98, 1.10, paint)

# Structural core and lower sill, visible through the wheel arches.
box('Chassis core', (0.0, 0, 0.66), (6.48, 1.98, 0.38), trim)
box('Left rocker sill', (-0.02, -1.105, 0.58), (4.25, 0.10, 0.20), trim)
box('Right rocker sill', (-0.02, 1.105, 0.58), (4.25, 0.10, 0.20), trim)

# Hood wedge and front nose close the volume between the side panels.
hood_verts = [
    (1.08, -1.00, 1.43), (3.25, -1.00, 1.36),
    (3.25, 1.00, 1.36), (1.08, 1.00, 1.43),
    (1.08, -1.00, 1.30), (3.25, -1.00, 1.26),
    (3.25, 1.00, 1.26), (1.08, 1.00, 1.30),
]
hood_faces = [
    (0, 1, 2, 3), (7, 6, 5, 4),
    (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0),
]
add_mesh('Sloped hood', hood_verts, hood_faces, [paint])
box('Front nose panel', (3.24, 0, 1.02), (0.22, 2.02, 0.72), paint)
box('Rear tailgate panel', (-3.26, 0, 1.30), (0.16, 2.10, 0.50), paint)

# Subtle hood crease and panel gaps.
box('Hood center crease', (2.15, 0, 1.415), (1.90, 0.055, 0.025), paint_dark,
    rotation=(0, -0.017, 0))
for y in (-0.99, 0.99):
    box(f'Hood seam y{y:+.1f}', (2.15, y, 1.405), (1.85, 0.025, 0.025), paint_dark,
        rotation=(0, -0.017, 0))

# ---------------------------------------------------------------------------
# Cabin with sloped windshield, roof, rear glass and framed side windows
# ---------------------------------------------------------------------------

box('Cabin lower tub', (-0.18, 0, 1.28), (2.52, 2.02, 0.62), paint)

cab_a = (1.02, 1.56)    # windshield base
cab_b = (0.34, 2.50)    # windshield top / roof front
cab_c = (-1.10, 2.50)   # roof rear
cab_d = (-1.44, 1.56)   # rear glass base
cab_profile = [cab_a, cab_b, cab_c, cab_d]

cab_verts = [(x, -0.93, z) for x, z in cab_profile]
cab_verts += [(x, 0.93, z) for x, z in cab_profile]
cab_faces = [(3, 2, 1, 0), (4, 5, 6, 7)]
# Edge 0: windshield, 1: roof, 2: rear glass, 3: underside.
cab_edges = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
cab_faces += cab_edges
add_mesh(
    'Cabin greenhouse', cab_verts, cab_faces,
    [glass, glass_light, paint, trim],
    [0, 0, 1, 2, 0, 3]
)

# Structural window frames on both sides.
for side in (-1, 1):
    y = side * 0.955
    bar_xz(f'{side:+d} A pillar', cab_a, cab_b, y, 0.11, 0.10, paint)
    bar_xz(f'{side:+d} roof rail', cab_b, cab_c, y, 0.11, 0.11, paint)
    bar_xz(f'{side:+d} C pillar', cab_c, cab_d, y, 0.12, 0.11, paint)
    bar_xz(f'{side:+d} belt line', cab_d, cab_a, y, 0.12, 0.10, paint)
    # B pillar splits the side glass into door and rear quarter windows.
    box(f'{side:+d} B pillar', (-0.43, y, 2.025), (0.12, 0.11, 0.90), paint,
        rotation=(0, -0.055, 0))

# Roof cap and windshield/rearwindow center detailing.
box('Roof panel', (-0.38, 0, 2.515), (1.46, 1.90, 0.10), paint)
box('Windshield wiper base', (0.99, 0, 1.60), (0.05, 1.55, 0.06), trim)

# Doors, handles and mirrors.
for side in (-1, 1):
    y = side * 1.112
    box(f'{side:+d} door inset', (-0.16, y, 1.17), (2.08, 0.025, 0.55), paint_dark)
    box(f'{side:+d} door handle', (0.53, side * 1.14, 1.39), (0.28, 0.08, 0.075),
        bright_metal)
    box(f'{side:+d} door seam', (-1.33, side * 1.125, 1.17), (0.025, 0.03, 0.60), trim)
    box(f'{side:+d} mirror stalk', (0.78, side * 1.10, 1.72), (0.30, 0.22, 0.07), trim)
    box(f'{side:+d} mirror housing', (0.72, side * 1.31, 1.79), (0.36, 0.18, 0.25), paint)
    box(f'{side:+d} mirror glass', (0.72, side * 1.405, 1.79), (0.27, 0.025, 0.16), glass)

# ---------------------------------------------------------------------------
# Open cargo bed
# ---------------------------------------------------------------------------

box('Cargo bed floor', (-2.31, 0, 1.12), (1.82, 2.00, 0.12), bed_dark)
box('Cargo bed front wall', (-1.42, 0, 1.35), (0.12, 2.02, 0.50), paint)
for side in (-1, 1):
    box(f'{side:+d} cargo side wall', (-2.31, side * 1.06, 1.36),
        (1.88, 0.14, 0.52), paint)
    box(f'{side:+d} cargo inner liner', (-2.31, side * 0.985, 1.27),
        (1.72, 0.025, 0.30), bed_dark)
    box(f'{side:+d} bed rail cap', (-2.31, side * 1.06, 1.635),
        (1.96, 0.19, 0.075), trim)
box('Tailgate inner liner', (-3.19, 0, 1.30), (0.035, 1.88, 0.40), bed_dark)
box('Tailgate rail cap', (-3.28, 0, 1.635), (0.22, 2.22, 0.075), trim)
box('Tailgate handle', (-3.37, 0, 1.43), (0.07, 0.32, 0.07), bright_metal)

# A few molded bed-floor ribs, kept broad and low-poly.
for x in (-2.90, -2.55, -2.20, -1.85, -1.52):
    box(f'Bed rib {x:.2f}', (x, 0, 1.19), (0.055, 1.82, 0.035), trim)

# ---------------------------------------------------------------------------
# Wheels: faceted tires, tread blocks, gunmetal hubs and wheel-well trim
# ---------------------------------------------------------------------------

wheel_positions = [(-2.12, -1.13), (-2.12, 1.13), (2.05, -1.13), (2.05, 1.13)]
wheel_radius = 0.63

for wx, wy in wheel_positions:
    wz = wheel_radius
    outward = 1 if wy > 0 else -1

    # Dark recess behind the tire keeps the wheel well visually deep.
    cylinder(f'Wheel well ({wx:.2f},{wy:.2f})', (wx, wy - outward * 0.14, wz),
             0.75, 0.05, trim, vertices=16)

    cylinder(f'Tire ({wx:.2f},{wy:.2f})', (wx, wy, wz),
             wheel_radius, 0.36, rubber, vertices=16)
    cylinder(f'Tire sidewall ({wx:.2f},{wy:.2f})',
             (wx, wy + outward * 0.02, wz), 0.53, 0.38, rubber, vertices=16)

    # Chunky, evenly spaced low-poly tread lugs.
    for i in range(14):
        theta = 2 * math.pi * i / 14
        px = wx + 0.615 * math.cos(theta)
        pz = wz + 0.615 * math.sin(theta)
        box(f'Tread ({wx:.2f},{wy:.2f}) {i:02d}', (px, wy, pz),
            (0.18, 0.37, 0.105), rubber,
            rotation=(0, math.pi / 2 - theta, 0))

    cylinder(f'Wheel hub ({wx:.2f},{wy:.2f})',
             (wx, wy + outward * 0.19, wz), 0.355, 0.09, wheel_metal, vertices=12)
    cylinder(f'Wheel center ({wx:.2f},{wy:.2f})',
             (wx, wy + outward * 0.245, wz), 0.155, 0.055, bright_metal, vertices=10)
    for i in range(5):
        theta = 2 * math.pi * i / 5
        cylinder(f'Lug ({wx:.2f},{wy:.2f}) {i}',
                 (wx + 0.245 * math.cos(theta), wy + outward * 0.245,
                  wz + 0.245 * math.sin(theta)),
                 0.035, 0.05, trim, vertices=6)

    # Segmented arch trim follows the cutout in the profiled side panel.
    arch_points = []
    for i in range(9):
        theta = math.pi * i / 8
        arch_points.append((wx + 0.73 * math.cos(theta),
                            wz + 0.73 * math.sin(theta)))
    for i in range(len(arch_points) - 1):
        bar_xz(f'Arch trim ({wx:.2f},{wy:.2f}) {i}',
               arch_points[i], arch_points[i + 1],
               wy + outward * 0.015, 0.10, 0.075, trim)

# ---------------------------------------------------------------------------
# Fascia details: lamps, grille, bumpers and skid plate
# ---------------------------------------------------------------------------

box('Front bumper', (3.42, 0, 0.66), (0.28, 2.32, 0.28), trim)
box('Rear bumper', (-3.39, 0, 0.65), (0.26, 2.30, 0.27), trim)
box('Front skid plate', (3.47, 0, 0.49), (0.20, 1.10, 0.10), wheel_metal)

box('Grille recess', (3.365, 0, 1.02), (0.075, 1.16, 0.46), trim)
for z in (0.86, 0.97, 1.08, 1.19):
    box(f'Grille slat {z:.2f}', (3.41, 0, z), (0.055, 1.08, 0.045), bright_metal)

for side in (-1, 1):
    box(f'{side:+d} headlamp bezel', (3.375, side * 0.79, 1.22),
        (0.08, 0.62, 0.32), trim)
    box(f'{side:+d} headlamp lens', (3.425, side * 0.79, 1.22),
        (0.055, 0.52, 0.235), headlight)
    box(f'{side:+d} tail lamp bezel', (-3.355, side * 0.84, 1.27),
        (0.075, 0.50, 0.38), trim)
    box(f'{side:+d} tail lamp lens', (-3.405, side * 0.84, 1.27),
        (0.055, 0.40, 0.29), taillight)

box('Front license plate', (3.44, 0, 0.76), (0.04, 0.42, 0.15), bright_metal)

# ---------------------------------------------------------------------------
# Presentation scene: floor, camera and three soft studio lights
# ---------------------------------------------------------------------------

box('Studio ground', (0, 0, -0.09), (18, 14, 0.16), floor_mat)

bpy.ops.object.camera_add(location=(6.6, -7.8, 4.7))
camera = bpy.context.object
camera.name = 'Preview camera'
target = Vector((0.0, 0.0, 1.25))
camera.rotation_euler = (target - camera.location).to_track_quat('-Z', 'Y').to_euler()
camera.data.lens = 45
bpy.context.scene.camera = camera


def area_light(name, location, energy, size, color=(1, 1, 1)):
    data = bpy.data.lights.new(name, 'AREA')
    data.energy = energy
    data.shape = 'DISK'
    data.size = size
    data.color = color
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    obj.rotation_euler = (target - obj.location).to_track_quat('-Z', 'Y').to_euler()
    return obj


area_light('Key light', (5.0, -5.0, 8.0), 1100, 5.0)
area_light('Fill light', (-5.0, -4.0, 5.5), 520, 4.0, (0.72, 0.83, 1.0))
area_light('Rim light', (-2.0, 5.0, 6.5), 900, 4.0, (1.0, 0.82, 0.65))

scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 48
scene.cycles.use_denoising = True
scene.render.resolution_x = 1200
scene.render.resolution_y = 800
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.view_settings.view_transform = 'AgX'
scene.world.color = (0.14, 0.16, 0.19)

# Keep a named root collection so the asset is easy to identify in the file.
asset_collection = bpy.data.collections.new('Low-poly pickup truck')
scene.collection.children.link(asset_collection)
for obj in list(scene.collection.objects):
    if obj.name not in {'Preview camera', 'Key light', 'Fill light', 'Rim light'}:
        scene.collection.objects.unlink(obj)
        asset_collection.objects.link(obj)

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(os.getcwd(), 'final.blend'))
print('Saved final.blend with', len(bpy.data.objects), 'objects')
