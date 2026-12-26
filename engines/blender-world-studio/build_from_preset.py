"""
AnimStudio Universal Blender 5.3 World Preset Runner
Reads ANY WorldPreset JSON (presets/worlds/*.json) and builds:
  - World biome (lake_village with shimmering water, boat, Indian homes & hills; shipping_port; cricket_stage)
  - Real 19,158-vertex MPFB2 Hero Cast configured from preset.characters[]
  - Dynamic MPFB2 Population configured from preset.population (count, archetype, spread)
  - Cycles or EEVEE render (renders/worlds/<id>_blender.png) + saved .blend + Unity FBX export!

Usage:
  blender --background --python engines/blender-world-studio/build_from_preset.py -- presets/worlds/lake-village-home.json
"""

import bpy
import bmesh
import json
import math
import random
import os
import sys
from mathutils import Vector

from bl_ext.blender_org.mpfb.services.humanservice import HumanService
from bl_ext.blender_org.mpfb.services.targetservice import TargetService

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, "..", ".."))
OUT_DIR = os.path.join(REPO_ROOT, "renders", "worlds")
UNITY_MODELS_DIR = os.path.join(REPO_ROOT, "engines", "unity-pushpa-studio", "Assets", "Models")


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def get_col(name):
    if name in bpy.data.collections:
        return bpy.data.collections[name]
    col = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(col)
    return col


def link_only(obj, col):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    col.objects.link(obj)


def smooth(obj):
    if obj.type == 'MESH' and obj.data and len(obj.data.polygons) > 0:
        obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
        obj.data.update()


MAT_CACHE = {}


def make_pbr(name, color, roughness=0.5, metallic=0.0, subsurface=0.0, coat=0.0,
             bump_scale=0.0, bump_str=0.05, emission=None, emission_str=0.0):
    if name in MAT_CACHE:
        return MAT_CACHE[name]
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if subsurface > 0 and "Subsurface Weight" in bsdf.inputs:
        bsdf.inputs["Subsurface Weight"].default_value = subsurface
        if "Subsurface Scale" in bsdf.inputs:
            bsdf.inputs["Subsurface Scale"].default_value = 0.012
    if coat > 0 and "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    if emission is not None and emission_str > 0 and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_str
    if bump_scale > 0:
        n = nt.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = bump_scale
        n.inputs["Detail"].default_value = 6.0
        b = nt.nodes.new("ShaderNodeBump")
        b.inputs["Strength"].default_value = bump_str
        b.inputs["Distance"].default_value = 0.005
        nt.links.new(n.outputs["Fac"], b.inputs["Height"])
        nt.links.new(b.outputs["Normal"], bsdf.inputs["Normal"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    MAT_CACHE[name] = mat
    return mat


def make_box(name, size, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, col=None, parent=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= size[0]; v.co.y *= size[1]; v.co.z *= size[2]
    me = bpy.data.meshes.new(name + "_M"); bm.to_mesh(me); bm.free()
    obj = bpy.data.objects.new(name, me)
    obj.location = loc; obj.rotation_euler = rot
    if mat: obj.data.materials.append(mat)
    (col or bpy.context.scene.collection).objects.link(obj)
    if parent: obj.parent = parent
    return obj


def make_cyl(name, r1, r2, depth, loc=(0, 0, 0), rot=(0, 0, 0), segs=18, mat=None, col=None, parent=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=r1, radius2=r2, depth=depth)
    me = bpy.data.meshes.new(name + "_M"); bm.to_mesh(me); bm.free()
    obj = bpy.data.objects.new(name, me)
    obj.location = loc; obj.rotation_euler = rot
    if mat: obj.data.materials.append(mat)
    (col or bpy.context.scene.collection).objects.link(obj)
    if parent: obj.parent = parent
    smooth(obj)
    return obj


def make_sphere(name, r, loc=(0, 0, 0), scale=(1, 1, 1), segs=20, rings=12, mat=None, col=None, parent=None):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=r)
    me = bpy.data.meshes.new(name + "_M"); bm.to_mesh(me); bm.free()
    obj = bpy.data.objects.new(name, me)
    obj.location = loc; obj.scale = scale
    if mat: obj.data.materials.append(mat)
    (col or bpy.context.scene.collection).objects.link(obj)
    if parent: obj.parent = parent
    smooth(obj)
    return obj


# ==============================================================================
# WORLD BUILDERS (LAKE & VILLAGE HOME / SHIPPING PORT / CRICKET STAGE)
# ==============================================================================
def build_indian_home(struct_cfg, col):
    sid = struct_cfg["id"]
    pos = tuple(struct_cfg["position"])
    yaw = math.radians(struct_cfg.get("yawDeg", 0))
    m_wall = make_pbr(f"{sid}_Wall", tuple(struct_cfg["wallColor"]), roughness=0.82, bump_scale=45.0, bump_str=0.06)
    m_roof = make_pbr(f"{sid}_Roof", tuple(struct_cfg["roofColor"]), roughness=0.72, bump_scale=70.0, bump_str=0.10)
    m_wood = make_pbr("Mat_HomeWood", (0.24, 0.12, 0.05), roughness=0.6)
    m_win = make_pbr("Mat_HomeWindowGlow", (1.0, 0.78, 0.35), roughness=0.2, emission=(1.0, 0.72, 0.28), emission_str=3.5)

    root = bpy.data.objects.new(f"Structure_{sid}", None)
    root.location = pos
    root.rotation_euler = (0, 0, yaw)
    col.objects.link(root)

    # Raised plinth + main house walls
    make_box(f"{sid}_Plinth", (4.6, 3.8, 0.25), loc=(0, 0, 0.125), mat=m_wood, col=col, parent=root)
    make_box(f"{sid}_Body", (4.2, 3.4, 2.7), loc=(0, 0, 1.60), mat=m_wall, col=col, parent=root)
    # Sloped terracotta roof (two pitched slabs)
    make_box(f"{sid}_RoofF", (4.8, 2.3, 0.16), loc=(0, -0.95, 3.35), rot=(math.radians(24), 0, 0), mat=m_roof, col=col, parent=root)
    make_box(f"{sid}_RoofB", (4.8, 2.3, 0.16), loc=(0,  0.95, 3.35), rot=(math.radians(-24), 0, 0), mat=m_roof, col=col, parent=root)
    # Front wooden door + warm glowing windows + porch pillars
    make_box(f"{sid}_Door", (0.95, 0.12, 2.0), loc=(0, -1.70, 1.25), mat=m_wood, col=col, parent=root)
    for wx in (-1.35, 1.35):
        make_box(f"{sid}_Win_{wx}", (0.75, 0.12, 0.85), loc=(wx, -1.70, 1.85), mat=m_win, col=col, parent=root)
        make_cyl(f"{sid}_Pillar_{wx}", 0.08, 0.09, 2.6, loc=(wx * 1.3, -2.15, 1.55), mat=m_wood, col=col, parent=root)


def build_lake_village_world(preset, env_col):
    w_cfg = preset["world"]
    # Lush earthy riverbank terrain
    m_grass = make_pbr("Mat_VillageGrass", (0.14, 0.24, 0.10), roughness=0.88, bump_scale=28.0, bump_str=0.08)
    m_path = make_pbr("Mat_VillagePath", (0.32, 0.22, 0.14), roughness=0.90, bump_scale=35.0, bump_str=0.07)
    make_box("VillageGround", (70, 70, 0.3), loc=(0, 6, -0.15), mat=m_grass, col=env_col)
    make_box("CourtyardPath", (6.5, 12.0, 0.04), loc=(0, 1.5, 0.02), mat=m_path, col=env_col)

    # Shimmering Reflective Lake!
    water_cfg = w_cfg.get("water", {})
    if water_cfg.get("enabled", True):
        m_water = make_pbr(
            "Mat_LakeWater", tuple(water_cfg.get("color", [0.04, 0.22, 0.30])),
            roughness=float(water_cfg.get("roughness", 0.06)), metallic=0.12, coat=0.9,
            bump_scale=42.0, bump_str=0.04,
        )
        make_box("ShimmeringLake", (55, 28, 0.08), loc=(4.5, 19.5, 0.04), mat=m_water, col=env_col)
        if water_cfg.get("hasBoat", True):
            m_boat = make_pbr("Mat_BoatWood", (0.26, 0.14, 0.06), roughness=0.55)
            make_sphere("LakeBoatHull", 1.1, loc=(2.8, 12.2, 0.14), scale=(0.55, 1.5, 0.28), mat=m_boat, col=env_col)

    # Distant rolling green hills across the lake
    m_hill = make_pbr("Mat_DistantHills", (0.10, 0.18, 0.12), roughness=0.92)
    for hx, hy, hr, hsz in ((-14, 34, 9.0, 0.45), (0, 38, 12.0, 0.50), (16, 35, 10.0, 0.48)):
        make_sphere(f"Hill_{hx}", hr, loc=(hx, hy, 0.0), scale=(1.6, 0.9, hsz), mat=m_hill, col=env_col)

    # Village Trees
    m_trunk = make_pbr("Mat_TreeTrunk", (0.20, 0.12, 0.06), roughness=0.88)
    m_leaf = make_pbr("Mat_TreeLeaf", (0.12, 0.30, 0.10), roughness=0.78)
    for tx, ty, ts in ((-6.8, 2.2, 1.1), (-1.5, 8.0, 1.3), (5.5, 2.8, 1.0), (8.2, 6.5, 1.2)):
        make_cyl(f"Trunk_{tx}", 0.16 * ts, 0.24 * ts, 2.6 * ts, loc=(tx, ty, 1.3 * ts), mat=m_trunk, col=env_col)
        make_sphere(f"Canopy_{tx}", 1.45 * ts, loc=(tx, ty, 3.0 * ts), scale=(1.1, 1.1, 0.85), mat=m_leaf, col=env_col)

    # Homes from preset.world.structures
    for st in w_cfg.get("structures", []):
        if st.get("kind") == "indian_home":
            build_indian_home(st, env_col)


def build_shipping_port_world(preset, env_col):
    m_ground = make_pbr("Mat_WetConcrete", (0.14, 0.11, 0.08), roughness=0.28, metallic=0.08, bump_scale=35.0, bump_str=0.07)
    m_dark = make_pbr("Mat_ContDark", (0.07, 0.11, 0.10), roughness=0.48, metallic=0.65)
    m_rust = make_pbr("Mat_ContRust", (0.20, 0.11, 0.06), roughness=0.52, metallic=0.58)
    make_box("PortTarmac", (40, 60, 0.2), loc=(0, 12, -0.1), mat=m_ground, col=env_col)
    for side, sx in (("L", -1), ("R", 1)):
        for tier in range(3):
            make_box(f"Cont_{side}_T{tier}", (2.4, 14.0, 2.55),
                     loc=(sx * 3.1, 5.5, tier * 2.6 + 1.28), mat=(m_rust if tier == 1 else m_dark), col=env_col)
    for tier in range(3):
        make_box(f"Cont_Center_T{tier}", (2.3, 3.0, 2.55),
                 loc=(0.0, 6.0, tier * 2.6 + 1.28), mat=m_dark, col=env_col)


def build_cricket_stage_world(preset, env_col):
    m_floor = make_pbr("Mat_StageFloor", (0.22, 0.15, 0.11), roughness=0.85)
    m_orange = make_pbr("Mat_DrapeO", (0.88, 0.34, 0.04), roughness=0.78)
    m_crimson = make_pbr("Mat_DrapeC", (0.46, 0.05, 0.07), roughness=0.78)
    m_white = make_pbr("Mat_BannerWhite", (0.88, 0.89, 0.86), roughness=0.72)
    make_box("StageFloor", (14, 10, 0.2), loc=(0, 1.5, -0.1), mat=m_floor, col=env_col)
    make_box("StageBanner", (5.0, 0.1, 2.4), loc=(0, 2.2, 2.0), mat=m_white, col=env_col)
    for i in range(-14, 15):
        make_cyl(f"Drape_{i}", 0.11, 0.11, 3.8, loc=(i * 0.22, 2.45, 1.9),
                 mat=(m_orange if (i // 3) % 2 == 0 else m_crimson), col=env_col)


# ==============================================================================
# REAL MPFB2 CHARACTER & POPULATION SPAWNER
# ==============================================================================
def extract_garment(human, rig, name, keep_fn, mat, col, offset=0.009, thickness=0.006):
    g = human.copy(); g.data = human.data.copy(); g.name = name
    link_only(g, col); g.parent = rig
    for m in list(g.modifiers):
        if m.type == 'MASK': g.modifiers.remove(m)
    bm = bmesh.new(); bm.from_mesh(g.data)
    h_max = max(v.co.z for v in bm.verts)
    hvg = g.vertex_groups.get("HelperGeometry")
    hidx = hvg.index if hvg else -1
    hverts = {v.index for v in g.data.vertices if any(gr.group == hidx and gr.weight > 0.5 for gr in v.groups)} if hidx >= 0 else set()
    to_del = [f for f in bm.faces if any(v.index in hverts for v in f.verts) or not keep_fn(f.calc_center_median(), h_max)]
    bmesh.ops.delete(bm, geom=to_del, context='FACES')
    loose = [v for v in bm.verts if not v.link_faces]
    if loose: bmesh.ops.delete(bm, geom=loose, context='VERTS')
    bm.to_mesh(g.data); bm.free()
    g.data.materials.clear(); g.data.materials.append(mat); smooth(g)
    d = g.modifiers.new("Off", 'DISPLACE'); d.strength = offset; d.mid_level = 0.0
    sm = g.modifiers.new("SmoothHem", 'SMOOTH'); sm.factor = 0.85; sm.iterations = 10
    s = g.modifiers.new("Thick", 'SOLIDIFY'); s.thickness = thickness; s.offset = 1.0
    return g


def attach_head_features(rig, pid, hair_style, beard_style, col):
    """Attaches real hair, contoured beard/moustache, eyes & eyebrows directly to the head bone!"""
    bpy.context.view_layer.update()
    hb = rig.pose.bones.get("head")
    if not hb:
        return
    hc = hb.head.copy() + Vector((0.0, 0.0, 0.065))
    mc = hb.head.copy() + Vector((0.0, -0.088, 0.004))

    m_hair = make_pbr(f"{pid}_Hair", (0.025, 0.020, 0.018), roughness=0.38, coat=0.22, bump_scale=130.0, bump_str=0.10)
    m_sclera = make_pbr("Mat_EyeSclera", (0.95, 0.94, 0.92), roughness=0.08)
    m_iris = make_pbr("Mat_EyeIris", (0.06, 0.032, 0.018), roughness=0.04, coat=0.9)

    # Real eyes (sclera + dark brown iris) tucked cleanly in eye sockets
    for sx in (-1, 1):
        ex = hb.head.x + sx * 0.031
        ey = hb.head.y - 0.082
        ez = hb.head.z + 0.058
        make_sphere(f"{pid}_EyeW_{sx}", 0.012, loc=(ex, ey, ez), mat=m_sclera, col=col, parent=rig)
        make_sphere(f"{pid}_EyeI_{sx}", 0.0065, loc=(ex, ey - 0.009, ez), scale=(1.0, 0.4, 1.0), mat=m_iris, col=col, parent=rig)
        make_box(f"{pid}_Brow_{sx}", (0.036, 0.009, 0.007), loc=(ex, ey - 0.012, ez + 0.018), mat=m_hair, col=col, parent=rig)

    # Sculpted full hair cap + wavy crown (never bald unless hair_style == "bald"!)
    if hair_style != "bald":
        quiff = 0.022 if hair_style in ("pushpa", "wavy") else 0.010
        make_sphere(f"{pid}_HairCrown", 0.108, loc=(hc.x, hc.y + 0.014, hc.z + 0.042 + quiff * 0.5),
                    scale=(0.98, 1.12, 0.88 + quiff * 2.0), mat=m_hair, col=col, parent=rig)
        make_sphere(f"{pid}_HairBack", 0.095, loc=(hc.x, hc.y + 0.055, hc.z - 0.015),
                    scale=(0.96, 0.78, 1.12), mat=m_hair, col=col, parent=rig)

    # Full contoured beard & moustache (sits cleanly below nose!)
    if beard_style in ("pushpa", "full"):
        make_sphere(f"{pid}_BeardChin", 0.066, loc=(mc.x, mc.y + 0.022, mc.z - 0.034),
                    scale=(1.12, 0.72, 1.08), mat=m_hair, col=col, parent=rig)
        for sx in (-1, 1):
            make_sphere(f"{pid}_BeardJaw_{sx}", 0.042, loc=(mc.x + sx * 0.058, mc.y + 0.045, mc.z - 0.012),
                        scale=(0.68, 0.85, 1.15), mat=m_hair, col=col, parent=rig)
    if beard_style in ("pushpa", "full", "moustache"):
        make_box(f"{pid}_Moustache", (0.072, 0.020, 0.013), loc=(mc.x, mc.y - 0.008, mc.z + 0.010),
                 mat=m_hair, col=col, parent=rig)


def spawn_mpfb_person(cfg, col, is_population=False):
    pid = cfg["id"]

    # If a custom high-detail .glb model exists for this character (e.g. from Image-to-3D), load it directly!
    model_glb = cfg.get("modelGlb")
    if model_glb:
        glb_path = os.path.join(REPO_ROOT, "presets", "characters", model_glb)
        if os.path.isfile(glb_path):
            before = set(bpy.data.objects)
            bpy.ops.import_scene.gltf(filepath=glb_path)
            imported = [o for o in bpy.data.objects if o not in before]
            root = bpy.data.objects.new(f"Char_{pid}_GLB", None)
            root.location = tuple(cfg["position"])
            root.rotation_euler = (0, 0, math.radians(float(cfg.get("yawDeg", 0))))
            col.objects.link(root)
            for o in imported:
                link_only(o, col)
                if o.parent is None:
                    o.parent = root
            print(f"LOADED_GLB_CHARACTER: {glb_path}")
            return root

    macro = TargetService.get_default_macro_info_dict()
    macro["gender"] = 1.0
    macro["age"] = float(cfg.get("age", 0.50))
    macro["muscle"] = float(cfg.get("muscle", 0.60))
    macro["height"] = float(cfg.get("height", 0.58))
    macro["race"] = {"asian": 0.42, "caucasian": 0.40, "african": 0.18}

    human = HumanService.create_human(macro_detail_dict=macro, feet_on_ground=True)
    human.name = f"Char_{pid}_Body"
    link_only(human, col)
    rig = HumanService.add_builtin_rig(human, "default", import_weights=True)
    rig.name = f"Char_{pid}_Rig"
    link_only(rig, col)
    rig.location = tuple(cfg["position"])
    rig.rotation_euler = (0, 0, math.radians(float(cfg.get("yawDeg", 0))))

    m_skin = make_pbr(f"{pid}_Skin", tuple(cfg.get("skinColor", [0.42, 0.25, 0.16])), roughness=0.42, subsurface=0.30)
    m_shirt = make_pbr(f"{pid}_Shirt", tuple(cfg.get("shirtColor", [0.18, 0.42, 0.55])), roughness=0.58)
    m_pant = make_pbr(f"{pid}_Pant", tuple(cfg.get("pantColor", [0.14, 0.14, 0.18])), roughness=0.76)
    m_shoe = make_pbr("Mat_CharShoe", (0.04, 0.035, 0.035), roughness=0.45)
    human.data.materials.clear(); human.data.materials.append(m_skin); smooth(human)

    extract_garment(human, rig, f"{pid}_Shirt", lambda c, h: (0.48 * h < c.z < 0.835 * h) and abs(c.x) < 0.36 * (h / 1.72), m_shirt, col)
    extract_garment(human, rig, f"{pid}_Trousers", lambda c, h: 0.05 * h < c.z < 0.52 * h, m_pant, col)
    extract_garment(human, rig, f"{pid}_Shoes", lambda c, h: c.z <= 0.06 * h, m_shoe, col, offset=0.008, thickness=0.006)

    # Real Hair, Beard, Eyes & Eyebrows (no more bald mannequins!)
    attach_head_features(rig, pid, cfg.get("hairStyle", "wavy"), cfg.get("beardStyle", "moustache" if is_population else "full"), col)

    # Relaxed pose or hero swagger
    action = cfg.get("action", "stand")
    def rot_b(bn, rx=0, ry=0, rz=0):
        pb = rig.pose.bones.get(bn)
        if pb:
            pb.rotation_mode = 'XYZ'
            pb.rotation_euler = (math.radians(rx), math.radians(ry), math.radians(rz))

    if action == "hero_swagger":
        rot_b("spine03", rx=4, rz=-4)
        rot_b("upperarm01.L", rz=14); rot_b("lowerarm01.L", rx=28, rz=-52)
        rot_b("upperarm01.R", rx=8, rz=-24)
    else:
        rot_b("upperarm01.L", rz=-38); rot_b("upperarm01.R", rz=38)
    return rig


def spawn_population(preset, pop_col):
    pop = preset.get("population", {})
    count = int(pop.get("count", 0))
    spread = float(pop.get("spreadRadius", 5.0))
    rng = random.Random(hash(preset["id"]) & 0xFFFFFFFF)
    shirt_palette = [
        [0.78, 0.24, 0.18], [0.18, 0.48, 0.68], [0.85, 0.62, 0.14],
        [0.22, 0.56, 0.34], [0.68, 0.58, 0.42], [0.52, 0.24, 0.58],
    ]
    for i in range(count):
        side = -1 if i % 2 == 0 else 1
        x = side * (1.6 + rng.uniform(0.4, spread * 0.75))
        y = 1.8 + rng.uniform(0.5, spread * 0.85)
        cfg = {
            "id": f"Pop_{i+1}",
            "age": rng.uniform(0.35, 0.68),
            "muscle": rng.uniform(0.45, 0.65),
            "height": rng.uniform(0.50, 0.62),
            "skinColor": [rng.uniform(0.32, 0.48), rng.uniform(0.19, 0.30), rng.uniform(0.12, 0.19)],
            "shirtColor": shirt_palette[i % len(shirt_palette)],
            "pantColor": [0.16, 0.16, 0.20],
            "position": [x, y, 0.0],
            "yawDeg": rng.uniform(-35, 35),
            "action": "stand",
        }
        spawn_mpfb_person(cfg, pop_col, is_population=True)


# ==============================================================================
# LIGHTING, CAMERA, RENDER & UNITY FBX EXPORT
# ==============================================================================
def setup_lighting_camera_render(preset, light_col):
    w_cfg = preset["world"]
    e_cfg = preset["engine"]
    c_cfg = preset["camera"]

    world = bpy.data.worlds.new("PresetWorld")
    bpy.context.scene.world = world
    nt = world.node_tree; nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Color"].default_value = (*w_cfg["skyColor"], 1.0)
    bg.inputs["Strength"].default_value = 0.65
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])

    # Sun Key Light
    sun_d = bpy.data.lights.new("PresetSun", type='SUN')
    sun_d.energy = 4.2
    sun_d.color = tuple(w_cfg["sunColor"])
    sun = bpy.data.objects.new("PresetSun", sun_d)
    sun.rotation_euler = (math.radians(48), math.radians(15), math.radians(-35))
    light_col.objects.link(sun)

    # Warm Rim Backlight
    rim_d = bpy.data.lights.new("PresetRim", type='AREA')
    rim_d.energy = 500.0
    rim_d.color = tuple(w_cfg["sunColor"])
    rim_d.size = 4.0
    rim = bpy.data.objects.new("PresetRim", rim_d)
    rim.location = (0.0, 9.0, 4.5)
    rim.rotation_euler = (math.radians(-65), 0, 0)
    light_col.objects.link(rim)

    # Camera
    target = bpy.data.objects.new("CamTarget", None)
    target.location = tuple(c_cfg["lookAt"])
    light_col.objects.link(target)
    cam_d = bpy.data.cameras.new("PresetCam_Data")
    cam_d.lens = float(c_cfg.get("lensMm", 38))
    cam = bpy.data.objects.new("PresetCam", cam_d)
    cam.location = tuple(c_cfg["position"])
    light_col.objects.link(cam)
    bpy.context.scene.camera = cam
    tr = cam.constraints.new('TRACK_TO')
    tr.target = target; tr.track_axis = 'TRACK_NEGATIVE_Z'; tr.up_axis = 'UP_Y'

    scene = bpy.context.scene
    if e_cfg.get("blenderMode", "cycles") == "cycles":
        scene.render.engine = 'CYCLES'
        scene.cycles.device = 'CPU'
        scene.cycles.samples = int(e_cfg.get("samples", 24))
        scene.cycles.use_denoising = True
        scene.cycles.max_bounces = 4
    else:
        scene.render.engine = 'BLENDER_EEVEE'
        scene.eevee.taa_render_samples = int(e_cfg.get("samples", 24))
    scene.render.resolution_x = int(e_cfg["resolution"]["width"])
    scene.render.resolution_y = int(e_cfg["resolution"]["height"])
    scene.render.image_settings.file_format = 'PNG'
    try:
        scene.view_settings.view_transform = 'AgX'
        scene.view_settings.look = 'AgX - Punchy'
    except Exception:
        pass


def main():
    argv = sys.argv
    args = argv[argv.index("--") + 1:] if "--" in argv else []
    if not args:
        print("Usage: blender --background --python build_from_preset.py -- <preset.json>")
        sys.exit(2)

    preset_path = os.path.abspath(args[0])
    with open(preset_path, "r", encoding="utf-8") as f:
        preset = json.load(f)

    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(UNITY_MODELS_DIR, exist_ok=True)

    clear_scene()
    env_col = get_col("01_World")
    cast_col = get_col("02_HeroCast")
    pop_col = get_col("03_Population")
    light_col = get_col("04_Lighting_Camera")

    biome = preset["world"]["biome"]
    if biome == "lake_village":
        build_lake_village_world(preset, env_col)
    elif biome == "shipping_port":
        build_shipping_port_world(preset, env_col)
    else:
        build_cricket_stage_world(preset, env_col)

    for c_cfg in preset.get("characters", []):
        spawn_mpfb_person(c_cfg, cast_col, is_population=False)

    spawn_population(preset, pop_col)
    setup_lighting_camera_render(preset, light_col)

    pid = preset["id"]
    blend_out = os.path.join(OUT_DIR, f"{pid}.blend")
    png_out = os.path.join(OUT_DIR, f"{pid}_blender.png")
    fbx_out = os.path.join(UNITY_MODELS_DIR, f"World_{pid}.fbx")

    bpy.ops.wm.save_as_mainfile(filepath=blend_out)
    print(f"SAVED_WORLD_BLEND: {blend_out}")

    bpy.context.scene.render.filepath = png_out
    bpy.ops.render.render(write_still=True)
    print(f"RENDERED_WORLD_PNG: {png_out}")

    if preset["engine"].get("unityEnabled", True):
        bpy.ops.export_scene.fbx(
            filepath=fbx_out,
            use_selection=False,
            apply_scale_options='FBX_SCALE_ALL',
            object_types={'ARMATURE', 'MESH'},
            use_mesh_modifiers=True,
            add_leaf_bones=False,
            path_mode='COPY',
            embed_textures=True,
        )
        print(f"EXPORTED_WORLD_FBX: {fbx_out}")


if __name__ == "__main__":
    main()
