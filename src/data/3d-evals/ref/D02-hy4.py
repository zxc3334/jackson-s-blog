"""Procedural medieval stone watchtower.

Builds a small round stone tower with an arched wooden door, arrow slits,
a corbelled stone cornice and a shingled conical roof.  No external assets.
Run with:
    blender --background --factory-startup --python solution.py
"""

import bpy
import bmesh
import math
import os
import random
from mathutils import Vector

random.seed(1337)
TAU = math.tau


# ---------------------------------------------------------------------------
# scene / helpers
# ---------------------------------------------------------------------------

def reset_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for data in (bpy.data.meshes, bpy.data.materials, bpy.data.cameras, bpy.data.lights):
        for block in list(data):
            if block.users == 0:
                data.remove(block)


def link_object(name, mesh, materials=(), collection=None):
    obj = bpy.data.objects.new(name, mesh)
    (collection or bpy.context.scene.collection).objects.link(obj)
    for mat in materials:
        mesh.materials.append(mat)
    return obj


def mesh_from_data(name, verts, faces, materials=(), face_mats=None, recalc=True):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    if face_mats is not None:
        for poly, idx in zip(mesh.polygons, face_mats):
            poly.material_index = idx
    if recalc:
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(mesh)
        bm.free()
        mesh.update()
    return link_object(name, mesh, materials)


def add_modifier(obj, mod_type, name, **kwargs):
    mod = obj.modifiers.new(name, mod_type)
    for key, value in kwargs.items():
        setattr(mod, key, value)
    return mod


def apply_modifier(obj, mod):
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.select_set(False)


def boolean_cut(target, cutter):
    mod = add_modifier(target, "BOOLEAN", "Opening", operation="DIFFERENCE",
                       solver="EXACT", object=cutter)
    apply_modifier(target, mod)
    bpy.data.objects.remove(cutter, do_unlink=True)


def radial(theta, r):
    return Vector((math.cos(theta) * r, math.sin(theta) * r, 0.0))


def local_to_world(theta, x, r, z):
    d = Vector((math.cos(theta), math.sin(theta), 0.0))
    t = Vector((-math.sin(theta), math.cos(theta), 0.0))
    return d * r + t * x + Vector((0.0, 0.0, z))


# ---------------------------------------------------------------------------
# procedural materials
# ---------------------------------------------------------------------------

def principled_material(name, color, roughness=0.85, metallic=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    nodes.clear()
    out = nodes.new("ShaderNodeOutputMaterial")
    out.location = (700, 0)
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (400, 0)
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    mat.node_tree.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat, bsdf, nodes, mat.node_tree.links


def noise_ramp_material(name, color_a, color_b, scale, bump_scale,
                        bump_strength, bump_distance, roughness=0.9,
                        vector_scale=None):
    mat, bsdf, nodes, links = principled_material(name, color_a, roughness)
    geo = nodes.new("ShaderNodeNewGeometry")
    geo.location = (-900, 0)
    vector = geo.outputs["Position"]

    if vector_scale is not None:
        mul = nodes.new("ShaderNodeVectorMath")
        mul.operation = "MULTIPLY"
        mul.inputs[1].default_value = vector_scale
        mul.location = (-720, 100)
        links.new(vector, mul.inputs[0])
        vector = mul.outputs["Vector"]

    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = scale
    noise.inputs["Detail"].default_value = 4.0
    noise.inputs["Roughness"].default_value = 0.7
    noise.location = (-520, 160)
    links.new(vector, noise.inputs["Vector"])

    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.location = (-280, 180)
    ramp.color_ramp.elements[0].position = 0.22
    ramp.color_ramp.elements[0].color = (*color_a, 1.0)
    ramp.color_ramp.elements[1].position = 0.78
    ramp.color_ramp.elements[1].color = (*color_b, 1.0)
    links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    bump_noise = nodes.new("ShaderNodeTexNoise")
    bump_noise.inputs["Scale"].default_value = bump_scale
    bump_noise.inputs["Detail"].default_value = 3.0
    bump_noise.location = (-520, -160)
    links.new(vector, bump_noise.inputs["Vector"])

    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = bump_strength
    bump.inputs["Distance"].default_value = bump_distance
    bump.location = (-120, -130)
    links.new(bump_noise.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_wood_material():
    mat, bsdf, nodes, links = principled_material("Wood - weathered oak",
                                                  (0.22, 0.12, 0.06), 0.82)
    geo = nodes.new("ShaderNodeNewGeometry")
    geo.location = (-900, 0)

    wave = nodes.new("ShaderNodeTexWave")
    wave.wave_type = "BANDS"
    wave.bands_direction = "X"
    wave.inputs["Scale"].default_value = 13.0
    wave.inputs["Distortion"].default_value = 3.0
    wave.inputs["Detail"].default_value = 2.5
    wave.inputs["Detail Scale"].default_value = 1.4
    wave.location = (-650, 150)
    links.new(geo.outputs["Position"], wave.inputs["Vector"])

    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.location = (-380, 150)
    ramp.color_ramp.elements[0].position = 0.18
    ramp.color_ramp.elements[0].color = (0.11, 0.055, 0.028, 1)
    ramp.color_ramp.elements[1].position = 0.85
    ramp.color_ramp.elements[1].color = (0.38, 0.22, 0.10, 1)
    links.new(wave.outputs["Fac"], ramp.inputs["Fac"])
    links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 24.0
    noise.location = (-620, -150)
    links.new(geo.outputs["Position"], noise.inputs["Vector"])
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.22
    bump.inputs["Distance"].default_value = 0.012
    bump.location = (-180, -150)
    links.new(noise.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def build_materials():
    stone_colors = [
        ((0.31, 0.30, 0.27), (0.57, 0.55, 0.48)),
        ((0.27, 0.27, 0.25), (0.50, 0.50, 0.45)),
        ((0.34, 0.31, 0.26), (0.61, 0.56, 0.47)),
        ((0.25, 0.25, 0.23), (0.48, 0.47, 0.42)),
        ((0.29, 0.32, 0.29), (0.52, 0.55, 0.49)),
    ]
    stone_mats = [
        noise_ramp_material(f"Stone {i+1}", a, b, 4.2 + i * 0.35,
                            32.0, 0.35, 0.028)
        for i, (a, b) in enumerate(stone_colors)
    ]
    dark_stone = noise_ramp_material("Stone - shadowed interior",
                                     (0.045, 0.045, 0.042),
                                     (0.13, 0.13, 0.12), 6.0, 26.0, 0.3, 0.02)
    slate = [
        noise_ramp_material(f"Slate shingle {i+1}", a, b, 7.0,
                            42.0, 0.30, 0.018)
        for i, (a, b) in enumerate([
            ((0.075, 0.085, 0.10), (0.17, 0.19, 0.21)),
            ((0.085, 0.082, 0.078), (0.20, 0.19, 0.18)),
            ((0.065, 0.080, 0.077), (0.16, 0.19, 0.18)),
            ((0.10, 0.10, 0.11), (0.22, 0.22, 0.23)),
        ])
    ]
    wood = make_wood_material()
    dark_wood = noise_ramp_material("Wood - dark fascia",
                                    (0.07, 0.045, 0.028),
                                    (0.18, 0.11, 0.06), 8.0, 30.0, 0.25, 0.015)
    iron = noise_ramp_material("Iron - blackened",
                               (0.025, 0.026, 0.028),
                               (0.095, 0.10, 0.105), 12.0, 40.0, 0.2, 0.008,
                               roughness=0.55)
    iron.node_tree.nodes.get("Principled BSDF").inputs["Metallic"].default_value = 0.65
    ground = noise_ramp_material("Ground - mossy earth",
                                 (0.10, 0.14, 0.075),
                                 (0.27, 0.31, 0.16), 3.2, 18.0, 0.4, 0.05)
    return {
        "stone": stone_mats,
        "dark_stone": dark_stone,
        "slate": slate,
        "wood": wood,
        "dark_wood": dark_wood,
        "iron": iron,
        "ground": ground,
    }


# ---------------------------------------------------------------------------
# procedural geometry
# ---------------------------------------------------------------------------

def build_stone_wall(mats, r_out=2.0, r_in=1.55, height=6.55,
                     courses=15, blocks_per_course=18):
    verts, faces, face_mats = [], [], []
    course_h = height / courses
    angle_step = TAU / blocks_per_course

    for c in range(courses):
        z0 = c * course_h + 0.014
        z1 = (c + 1) * course_h - 0.014
        offset = (0.5 if c % 2 else 0.0) * angle_step
        for b in range(blocks_per_course):
            a0 = b * angle_step + offset + 0.011
            a1 = (b + 1) * angle_step + offset - 0.011
            ro = r_out + random.uniform(-0.022, 0.022)
            ri = r_in + random.uniform(-0.012, 0.012)
            v = [
                local_to_world(a0, 0, ri, z0),
                local_to_world(a1, 0, ri, z0),
                local_to_world(a1, 0, ro, z0),
                local_to_world(a0, 0, ro, z0),
                local_to_world(a0, 0, ri, z1),
                local_to_world(a1, 0, ri, z1),
                local_to_world(a1, 0, ro, z1),
                local_to_world(a0, 0, ro, z1),
            ]
            base = len(verts)
            verts.extend(v)
            block_faces = [
                (3, 2, 6, 7),  # outer
                (0, 4, 5, 1),  # inner
                (4, 7, 6, 5),  # top
                (0, 1, 2, 3),  # bottom
                (0, 3, 7, 4),  # start side
                (1, 5, 6, 2),  # end side
            ]
            faces.extend(tuple(base + i for i in f) for f in block_faces)
            mat_idx = random.randrange(len(mats["stone"]))
            face_mats.extend([mat_idx] * len(block_faces))

    wall = mesh_from_data("Masonry - coursed stone", verts, faces,
                          mats["stone"], face_mats)
    return wall


def arch_profile(width, base_z, spring_z, segments=18):
    half = width / 2.0
    pts = [(-half, base_z), (half, base_z), (half, spring_z)]
    for i in range(1, segments + 1):
        phi = math.pi * i / segments
        pts.append((half * math.cos(phi), spring_z + half * math.sin(phi)))
    return pts


def slit_profile(width, base_z, top_z, shoulder=0.30):
    half = width / 2.0
    return [
        (-half, base_z), (half, base_z),
        (half, top_z - shoulder), (0.0, top_z),
        (-half, top_z - shoulder),
    ]


def extruded_profile(name, profile, theta, r_inner, r_outer, materials,
                     mat_index=0):
    n = len(profile)
    verts = []
    for r in (r_inner, r_outer):
        for x, z in profile:
            verts.append(local_to_world(theta, x, r, z))
    faces = [tuple(range(n, 2 * n)), tuple(reversed(range(n)))]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, n + j, n + i))
    return mesh_from_data(name, verts, faces, materials,
                          [mat_index] * len(faces))


def make_box(name, center, dimensions, rotation_z, material):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=center)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dimensions
    obj.rotation_euler.z = rotation_z
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    obj.data.materials.append(material)
    return obj


def make_annulus(name, r_in, r_out, z0, z1, segments, material):
    verts, faces = [], []
    for i in range(segments):
        a = TAU * i / segments
        verts.extend([
            radial(a, r_in) + Vector((0, 0, z0)),
            radial(a, r_out) + Vector((0, 0, z0)),
            radial(a, r_in) + Vector((0, 0, z1)),
            radial(a, r_out) + Vector((0, 0, z1)),
        ])
    for i in range(segments):
        j = (i + 1) % segments
        a, b = i * 4, j * 4
        faces.extend([
            (a + 1, b + 1, b + 3, a + 3),
            (a, a + 2, b + 2, b),
            (a + 2, a + 3, b + 3, b + 2),
            (a, b, b + 1, a + 1),
        ])
    return mesh_from_data(name, verts, faces, [material])


def make_cone(name, r0, r1, z0, z1, segments, material):
    verts, faces = [], []
    for i in range(segments):
        a = TAU * i / segments
        verts.append(radial(a, r0) + Vector((0, 0, z0)))
        verts.append(radial(a, r1) + Vector((0, 0, z1)))
    for i in range(segments):
        j = (i + 1) % segments
        faces.append((2 * i, 2 * j, 2 * j + 1, 2 * i + 1))
    faces.append(tuple(2 * i for i in reversed(range(segments))))
    return mesh_from_data(name, verts, faces, [material])


def cut_openings(wall, mats, door_theta):
    # Arched doorway cut cleanly through the masonry.
    cutter = extruded_profile("Door cutter", arch_profile(1.18, -0.05, 1.78),
                              door_theta, 1.15, 2.65, [mats["stone"][2]])
    boolean_cut(wall, cutter)

    # Arrow slits: narrow outside, splayed wider inside.
    slit_angles = [
        door_theta + 0.35, door_theta - 0.35,
        door_theta + 1.25, door_theta - 1.25,
        door_theta + math.pi,
    ]
    for k, a in enumerate(slit_angles):
        z_base = 3.72 + (0.10 if k % 2 else 0.0)
        inner = extruded_profile(
            f"Slit {k+1} inner splay", slit_profile(0.50, z_base, 5.18),
            a, 1.14, 1.79, [mats["stone"][3]])
        boolean_cut(wall, inner)
        outer = extruded_profile(
            f"Slit {k+1} outer slot", slit_profile(0.17, z_base, 5.05),
            a, 1.72, 2.65, [mats["stone"][3]])
        boolean_cut(wall, outer)
    return slit_angles


def build_door(mats, theta):
    profile = arch_profile(1.14, 0.02, 1.77, segments=18)
    door = extruded_profile("Arched oak door", profile, theta,
                            1.80, 1.925, [mats["wood"]])

    # Plank seams on the exposed face of the door.
    seams, seam_faces = [], []
    half = 0.57
    for x in (-0.34, -0.12, 0.12, 0.34):
        top = 1.77 + math.sqrt(max(0.0, half * half - x * x)) - 0.045
        z0, z1 = 0.09, top
        w = 0.012
        pts = [(x - w, z0), (x + w, z0), (x + w, z1), (x - w, z1)]
        base = len(seams)
        for px, pz in pts:
            seams.append(local_to_world(theta, px, 1.928, pz))
        seam_faces.append(tuple(base + i for i in range(4)))
    seam_obj = mesh_from_data("Door plank seams", seams, seam_faces,
                              [mats["dark_wood"]], recalc=False)

    # Iron straps and rivets.
    for z, span in ((0.52, 1.00), (1.42, 1.00)):
        strap = make_box("Door iron strap", local_to_world(theta, 0, 1.941, z),
                         (span, 0.035, 0.085), theta + math.pi / 2,
                         mats["iron"])
        for x in (-span * 0.42, span * 0.42):
            bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=6,
                                                 radius=0.035,
                                                 location=local_to_world(
                                                     theta, x, 1.965, z))
            rivet = bpy.context.object
            rivet.name = "Door rivet"
            rivet.data.materials.append(mats["iron"])

    # Ring handle and backplate.
    plate = make_box("Door lock plate", local_to_world(theta, 0.30, 1.95, 1.02),
                     (0.17, 0.03, 0.30), theta + math.pi / 2, mats["iron"])
    bpy.ops.mesh.primitive_torus_add(major_radius=0.105, minor_radius=0.022,
                                     major_segments=20, minor_segments=8,
                                     location=local_to_world(theta, 0.30, 1.985, 1.02))
    ring = bpy.context.object
    ring.name = "Door ring handle"
    ring.rotation_euler = (math.pi / 2, 0, theta + math.pi / 2)
    ring.data.materials.append(mats["iron"])

    # Stone voussoirs around the arch and squared jamb blocks.
    arch_verts, arch_faces, arch_mats = [], [], []
    spring_z, inner_r, outer_r = 1.74, 0.59, 0.82
    n_voussoirs = 11
    for i in range(n_voussoirs):
        a0 = math.pi * i / n_voussoirs + 0.012
        a1 = math.pi * (i + 1) / n_voussoirs - 0.012
        pts = []
        for rr, aa in ((inner_r, a0), (outer_r, a0),
                       (outer_r, a1), (inner_r, a1)):
            pts.append((rr * math.cos(aa), spring_z + rr * math.sin(aa)))
        base = len(arch_verts)
        for rr, aa in ((inner_r, a0), (outer_r, a0),
                       (outer_r, a1), (inner_r, a1)):
            arch_verts.append(local_to_world(theta, rr * math.cos(aa),
                                             2.035, spring_z + rr * math.sin(aa)))
            arch_verts.append(local_to_world(theta, rr * math.cos(aa),
                                             2.145, spring_z + rr * math.sin(aa)))
        arch_faces.extend([
            (base + 1, base + 3, base + 5, base + 7),
            (base + 0, base + 2, base + 6, base + 4),
            (base + 4, base + 5, base + 7, base + 6),
            (base + 0, base + 1, base + 3, base + 2),
            (base + 0, base + 4, base + 6, base + 2),
            (base + 1, base + 3, base + 7, base + 5),
        ])
        idx = random.randrange(len(mats["stone"]))
        arch_mats.extend([idx] * 6)
    voussoirs = mesh_from_data("Door stone arch", arch_verts, arch_faces,
                               mats["stone"], arch_mats)

    for side in (-1, 1):
        jamb = make_box("Door stone jamb",
                        local_to_world(theta, side * 0.70, 2.075, 0.90),
                        (0.23, 0.15, 1.80), theta + math.pi / 2,
                        random.choice(mats["stone"]))
        bpy.ops.object.select_all(action="DESELECT")
    return door


def build_cornice_and_corbels(mats):
    make_annulus("Stone cornice", 1.94, 2.27, 6.48, 6.78, 48,
                 random.choice(mats["stone"]))
    corbel_verts, corbel_faces, corbel_mats = [], [], []
    n = 22
    for i in range(n):
        a = TAU * i / n
        w = 0.19
        base = len(corbel_verts)
        for r, z in ((1.96, 6.18), (2.19, 6.18),
                     (2.19, 6.50), (1.96, 6.50)):
            for da in (-w, w):
                corbel_verts.append(local_to_world(a, da, r, z))
        # indices: 0..7: bottom in/out left/right, top ...
        corbel_faces.extend([
            (base + 1, base + 3, base + 7, base + 5),
            (base + 0, base + 4, base + 6, base + 2),
            (base + 4, base + 5, base + 7, base + 6),
            (base + 0, base + 2, base + 3, base + 1),
            (base + 0, base + 1, base + 5, base + 4),
            (base + 2, base + 6, base + 7, base + 3),
        ])
        idx = random.randrange(len(mats["stone"]))
        corbel_mats.extend([idx] * 6)
    mesh_from_data("Stone corbels", corbel_verts, corbel_faces,
                   mats["stone"], corbel_mats)


def build_roof(mats, z_base=6.86, r_base=2.32, height=2.62):
    make_annulus("Wooden eaves band", 2.05, 2.36, z_base - 0.10, z_base + 0.04,
                 48, mats["dark_wood"])
    make_cone("Roof underlay", r_base, 0.035, z_base, z_base + height,
              64, mats["dark_wood"])

    verts, faces, face_mats = [], [], []
    rows = 13
    pitch = height / rows
    tile_h = pitch * 1.28
    for row in range(rows):
        z0 = z_base + row * pitch
        z1 = min(z_base + height + 0.02, z0 + tile_h)
        r0 = r_base * (1.0 - (z0 - z_base) / height) + 0.045
        r1 = max(0.045, r_base * (1.0 - (z1 - z_base) / height) + 0.045)
        mid_r = (r0 + r1) * 0.5
        count = max(9, int(TAU * mid_r / 0.29))
        step = TAU / count
        stagger = (0.5 if row % 2 else 0.0) * step
        for k in range(count):
            a0 = k * step + stagger + step * 0.018
            a1 = (k + 1) * step + stagger - step * 0.018
            base = len(verts)
            for rr, zz in ((r0, z0), (r1, z1)):
                for rra in (rr - 0.022, rr):
                    for a in (a0, a1):
                        verts.append(radial(a, rra) + Vector((0, 0, zz)))
            # 0,1 inner bottom; 2,3 outer bottom; 4,5 inner top; 6,7 outer top
            faces.extend([
                (base + 2, base + 3, base + 7, base + 6),
                (base + 0, base + 4, base + 5, base + 1),
                (base + 0, base + 2, base + 6, base + 4),
                (base + 1, base + 5, base + 7, base + 3),
                (base + 0, base + 1, base + 3, base + 2),
                (base + 4, base + 6, base + 7, base + 5),
            ])
            idx = random.randrange(len(mats["slate"]))
            face_mats.extend([idx] * 6)
    mesh_from_data("Conical slate shingles", verts, faces,
                   mats["slate"], face_mats)

    # Small iron finial at the apex.
    bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=0.09, radius2=0.0,
                                    depth=0.42,
                                    location=(0, 0, z_base + height + 0.18))
    finial = bpy.context.object
    finial.name = "Roof finial"
    finial.data.materials.append(mats["iron"])
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8,
                                         radius=0.075,
                                         location=(0, 0, z_base + height + 0.42))
    knob = bpy.context.object
    knob.name = "Finial knob"
    knob.data.materials.append(mats["iron"])


def build_ground(mats):
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=13.0, depth=0.20,
                                        location=(0, 0, -0.14))
    ground = bpy.context.object
    ground.name = "Ground"
    ground.data.materials.append(mats["ground"])

    # Rough foundation ring and a few scattered rocks.
    make_annulus("Stone foundation", 1.95, 2.34, 0.0, 0.26, 48,
                 random.choice(mats["stone"]))
    for i in range(22):
        a = TAU * i / 22 + random.uniform(-0.10, 0.10)
        r = random.uniform(2.55, 4.4)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1.0,
                                              location=radial(a, r) + Vector(
                                                  (0, 0, random.uniform(-0.02, 0.03))))
        rock = bpy.context.object
        rock.name = "Scattered rock"
        rock.scale = (random.uniform(0.10, 0.24),
                      random.uniform(0.09, 0.20),
                      random.uniform(0.05, 0.11))
        rock.rotation_euler = (random.random(), random.random(), random.random())
        rock.data.materials.append(random.choice(mats["stone"]))


def add_lighting_and_camera():
    scene = bpy.context.scene
    world = bpy.data.worlds.new("Overcast sky") if not scene.world else scene.world
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.42, 0.50, 0.62, 1.0)
    bg.inputs["Strength"].default_value = 0.55

    sun_data = bpy.data.lights.new("Warm sunlight", "SUN")
    sun_data.energy = 2.2
    sun_data.color = (1.0, 0.91, 0.78)
    sun_data.angle = math.radians(6)
    sun = bpy.data.objects.new("Sun", sun_data)
    scene.collection.objects.link(sun)
    sun.rotation_euler = (math.radians(38), math.radians(-32), math.radians(-28))

    fill_data = bpy.data.lights.new("Cool fill", "AREA")
    fill_data.energy = 1100
    fill_data.color = (0.86, 0.91, 1.0)
    fill_data.shape = "DISK"
    fill_data.size = 9.0
    fill = bpy.data.objects.new("Cool fill light", fill_data)
    scene.collection.objects.link(fill)
    fill.location = (5.5, -8.0, 8.5)
    fill.rotation_euler = (Vector((0, 0, 3.2)) - fill.location).to_track_quat(
        "-Z", "Y").to_euler()

    cam_data = bpy.data.cameras.new("Preview camera")
    cam_data.lens = 39.0
    cam = bpy.data.objects.new("Preview camera", cam_data)
    scene.collection.objects.link(cam)
    cam.location = (8.6, -12.0, 7.3)
    target = Vector((0.0, 0.0, 4.7))
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam


def main():
    reset_scene()
    mats = build_materials()
    door_theta = -math.pi / 2

    wall = build_stone_wall(mats)
    cut_openings(wall, mats, door_theta)

    # Bevel the masonry after the openings are cut so slit/door edges catch light.
    bevel = add_modifier(wall, "BEVEL", "Stone edge chamfer",
                         width=0.022, segments=2,
                         limit_method="ANGLE", angle_limit=math.radians(35))
    apply_modifier(wall, bevel)
    smooth = add_modifier(wall, "WEIGHTED_NORMAL", "Weighted normals",
                          keep_sharp=True, weight=40)

    # Dark inner lining seen through the openings.
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=1.49, depth=6.6,
                                        location=(0, 0, 3.3))
    lining = bpy.context.object
    lining.name = "Dark interior lining"
    lining.data.materials.append(mats["dark_stone"])

    build_door(mats, door_theta)
    build_cornice_and_corbels(mats)
    build_roof(mats)
    build_ground(mats)
    add_lighting_and_camera()

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 40
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1000
    scene.render.resolution_y = 1000
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.film_transparent = False
    try:
        scene.view_settings.view_transform = "AgX"
    except TypeError:
        pass

    out_blend = os.path.abspath("final.blend")
    out_preview = os.path.abspath("preview.png")
    bpy.ops.wm.save_as_mainfile(filepath=out_blend)
    scene.render.filepath = out_preview
    bpy.ops.render.render(write_still=True)
    print(f"Saved {out_blend} and {out_preview}")


if __name__ == "__main__":
    main()
