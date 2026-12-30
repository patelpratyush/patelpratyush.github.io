"""Builds the car's geometry in Blender and bakes what the livery needs.

    python model.py SOURCE.glb WORKDIR      (needs `pip install bpy pillow`)

SOURCE is "F1 2022 concept car" by The_3D_Dude (CC BY 4.0, see public/car/CREDITS.md).
Its bodywork, floor, front wing and suspension arms are kept. The wheels, cockpit, rear
wing elements, mirrors, fin, exhaust, rain light and floor edges are modelled here.
Metres: x forward, y to the car's left, z up, ground at 0.
"""
import math, os, sys
import bpy, bmesh
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

SOURCE, WORK = sys.argv[-2:]
SCALE = 3.6 / 2.72  # to a real 3.6 m wheelbase
TAU = 2 * math.pi
FRONT, REAR = 1.315, -2.287  # axles

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
groups = {}  # material name -> objects


def add(name, obj):
    groups.setdefault(name, []).append(obj)
    return obj


def mesh(name, material, verts, faces, smooth=True):
    data = bpy.data.meshes.new(name)
    data.from_pydata([tuple(v) for v in verts], [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    bm = bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(data)
    bm.free()
    if smooth:
        data.shade_smooth()
        data.set_sharp_from_angle(angle=math.radians(38))
    return add(material, obj)


def grid(name, material, rows, close=False, caps=False):
    """Skins a list of equally long point rows. `close` joins each row into a loop."""
    n = len(rows[0])
    verts = [p for row in rows for p in row]
    faces = []
    for i in range(len(rows) - 1):
        for j in range(n if close else n - 1):
            k = (j + 1) % n
            faces.append((i * n + j, i * n + k, (i + 1) * n + k, (i + 1) * n + j))
    if caps:
        faces += [tuple(range(n)), tuple(range((len(rows) - 1) * n, len(rows) * n))]
    return mesh(name, material, verts, faces)


def modify(obj, kind, **settings):
    mod = obj.modifiers.new(kind, kind)
    for key, value in settings.items():
        setattr(mod, key, value)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)
    return obj


def lathe(name, material, profile, centre, steps=96):
    """Turns (radius, y) points about an axle through `centre`."""
    cx, cy, cz = centre
    rows = []
    for r, y in profile:
        rows.append([(cx + r * math.cos(a), cy + y, cz + r * math.sin(a))
                     for a in np.linspace(0, TAU, steps, endpoint=False)])
    return grid(name, material, rows, close=True)


def smooth_path(points, per=8):
    """Catmull-Rom through the points."""
    pts = [Vector(p) for p in points]
    pts = [pts[0] * 2 - pts[1], *pts, pts[-1] * 2 - pts[-2]]
    out = []
    for a, b, c, d in zip(pts, pts[1:], pts[2:], pts[3:]):
        for i in range(per):
            t = i / per
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3))
    return out + [pts[-2]]


def tube(name, material, path, radius, steps=12, flat=1.0, up=(0, 0, 1), closed=False):
    """A pipe along a path; `flat` squashes it along `up`."""
    path = [Vector(p) for p in path]
    rows = []
    for i, p in enumerate(path):
        before = path[i - 1] if i or closed else p
        after = path[(i + 1) % len(path)] if i < len(path) - 1 or closed else p
        t = (after - before).normalized()
        side = t.cross(Vector(up)).normalized()
        over = side.cross(t)
        r = radius(i / (len(path) - 1)) if callable(radius) else radius
        rows.append([p + side * r * math.cos(a) + over * r * flat * math.sin(a)
                     for a in np.linspace(0, TAU, steps, endpoint=False)])
    if closed:
        rows.append(rows[0])
    return grid(name, material, rows, close=True, caps=not closed)


def box(name, material, centre, size, bevel=0.01, segments=3):
    x, y, z = (s / 2 for s in size)
    v = [(a, b, c) for a in (-x, x) for b in (-y, y) for c in (-z, z)]
    f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    obj = mesh(name, material, v, f, smooth=False)
    if bevel:
        modify(obj, "BEVEL", width=bevel, segments=segments)
    obj.data.shade_smooth()
    obj.data.set_sharp_from_angle(angle=math.radians(50))
    obj.data.transform(Matrix.Translation(centre))
    return obj


def foil(chord_start, chord_end, thick, camber, n=22):
    """Aerofoil loop in the x-z plane from leading to trailing edge."""
    a, b = Vector(chord_start), Vector(chord_end)
    along = b - a
    normal = Vector((-along.y, along.x)).normalized()
    if normal.y < 0:
        normal = -normal
    top, bottom = [], []
    for i in range(n + 1):
        t = (1 - math.cos(math.pi * i / n)) / 2
        half = 5 * thick * (0.2969 * math.sqrt(t) - 0.126 * t - 0.3516 * t**2 + 0.2843 * t**3 - 0.1015 * t**4) + 0.0012
        line = -camber * 4 * t * (1 - t)  # wings push down, so they belly downwards
        top.append(a + along * t + normal * (line + half))
        bottom.append(a + along * t + normal * (line - half))
    return top + bottom[::-1]


def bvh(obj):
    return BVHTree.FromPolygons([v.co[:] for v in obj.data.vertices], [p.vertices[:] for p in obj.data.polygons])


def drop(tree, x, y, z=2.0):
    hit = tree.ray_cast(Vector((x, y, z)), Vector((0, 0, -1)))[0]
    return hit.z if hit else None


def cut(obj, doomed):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if doomed(f)], context="FACES")
    bm.to_mesh(obj.data)
    bm.free()


# ---------------------------------------------------------------- the kept parts
bpy.ops.import_scene.gltf(filepath=SOURCE)
kept = {}
for obj in [o for o in scene.objects if o.type == "MESH"]:
    n = int(obj.name.split("_")[1])
    kept.setdefault("body" if n < 21 else "floor" if 32 <= n <= 37 else n, []).append(obj)
source = {}
for key, objs in kept.items():
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objs:
        world = obj.matrix_world.copy()
        obj.parent = None
        obj.matrix_world = world
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    obj = bpy.context.object
    obj.data.transform(Matrix.Translation((0, -0.007, 0)) @ Matrix.Scale(SCALE, 4))
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.remove_doubles(threshold=1e-5)
    bpy.ops.mesh.separate(type="LOOSE")
    bpy.ops.object.mode_set(mode="OBJECT")
    source[key] = sorted(bpy.context.selected_objects, key=lambda o: -len(o.data.polygons))
for obj in [o for o in scene.objects if o.type != "MESH"]:
    bpy.data.objects.remove(obj)


def halve(obj):
    """The source's halves overlap in slivers along the middle; mirror the left one instead."""
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.bisect_plane(bm, geom=[*bm.verts, *bm.edges, *bm.faces], plane_co=(0, 0.004, 0), plane_no=(0, 1, 0), clear_inner=True)
    for v in bm.verts:
        if v.co.y < 0.0042:
            v.co.y = 0
    bm.to_mesh(obj.data)
    bm.free()
    return modify(obj, "MIRROR", use_axis=(False, True, False), use_clip=True, merge_threshold=0.0005)


def slim(obj, faces, borrow=True):
    """Fewer triangles, but shaded with the full model's normals unless it is a thin shell."""
    full = obj.copy()
    full.data = obj.data.copy()
    scene.collection.objects.link(full)
    obj.data.materials.clear()
    modify(obj, "DECIMATE", ratio=min(1, faces / (2 * len(obj.data.polygons))), use_collapse_triangulate=True)
    obj.data.shade_smooth()
    if not borrow:
        obj.data.set_sharp_from_angle(angle=math.radians(35))
        bpy.data.objects.remove(full)
        return modify(obj, "WEIGHTED_NORMAL", keep_sharp=True)
    mod = obj.modifiers.new("n", "DATA_TRANSFER")
    mod.object = full
    mod.use_loop_data = True
    mod.data_types_loops = {"CUSTOM_NORMAL"}
    mod.loop_mapping = "POLYINTERP_NEAREST"
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier="n")
    bpy.data.objects.remove(full)
    return obj


body, wing = source["body"][:2]
floor = source["floor"][0]
# The floor is a subdivided cage: undoing two levels keeps its flow, where decimating streaks it.
bpy.context.view_layer.objects.active = floor
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.mesh.tris_convert_to_quads(face_threshold=math.radians(60), shape_threshold=math.radians(60))
bpy.ops.object.mode_set(mode="OBJECT")
print("FLOOR quads", len(floor.data.polygons))
modify(floor, "DECIMATE", decimate_type="UNSUBDIV", iterations=2)
print("FLOOR cage", len(floor.data.polygons))
for obj in (body, wing, floor):
    halve(obj)
body_tree, floor_tree = bvh(body), bvh(floor)

# The source closes the cockpit with a flat lid. Open it.
A, B = 0.41, 0.232  # half length and half width of the opening


def in_opening(x, y, grow=0.0):
    return (abs(x) / (A + grow)) ** 2.6 + (abs(y) / (B + grow)) ** 2.6 < 1


cut(body, lambda f: abs(f.calc_center_median().z - 0.7253) < 0.012 and in_opening(*f.calc_center_median().xy))

# Swap the one-piece rear wing for a main plane and a DRS flap; keep its end plates.
cut(wing, lambda f: (lambda c: abs(c.y) < 0.605 and c.z > 0.78 + 0.08 * (abs(c.y) / 0.6) ** 2 + 0.3 * (-2.45 - c.x))(f.calc_center_median()))

add("paint", slim(body, 62000))


def is_carbon(f):
    """Faces that are bare whatever the livery, so they need no room in its texture."""
    c, n = f.calc_center_median(), f.normal
    if c.x > 1.95 or (c.x > 1.7 and abs(c.y) > 0.4):
        return abs(c.y) > 0.165 and not (abs(c.y) > 0.93 and n.y * c.y > 0)
    return n.z < -0.75 and c.z < 0.40


bare = body.copy()
bare.data = body.data.copy()
scene.collection.objects.link(bare)
cut(bare, lambda f: not is_carbon(f))
cut(body, is_carbon)
add("carbon", bare)
add("paint", slim(wing, 7000))
add("carbon", slim(floor, 60000, borrow=False))
for obj in source[41]:
    add("carbon", slim(obj, 1500, borrow=False))
for obj in source[45] + source[47]:
    add("carbon", obj)
for obj in source[26]:
    obj.data.transform(Matrix.Translation((0, 0, -0.05)))
    add("carbon", obj)
for obj in source[28]:  # the front wheels sit a little lower than the source's
    for v in obj.data.vertices:
        v.co.z -= 0.045 * max(0, (abs(v.co.y) - 0.12) / 0.5)
    add("arms", obj)
for obj in source[30]:
    add("arms", obj)
for obj in source["body"][2:] + source["floor"][1:] + source[22] + source[24] + source[39] + source[43]:
    bpy.data.objects.remove(obj)
for obj in groups["arms"] + source[26] + source[45] + source[47]:
    obj.data.materials.clear()
    obj.data.shade_smooth()
    obj.data.set_sharp_from_angle(angle=math.radians(40))

# ---------------------------------------------------------------- wheels
for x, y, half, wide in ((FRONT, 0.835, 0.165, 0.0), (REAR, 0.800, 0.205, 0.02)):
    for s in (1, -1):
        c = (x, s * y, 0.36)
        # Half a slick's section, from the inner bead over the tread: (radius, share of half width)
        side = [(0.226, 0.80), (0.236, 0.90), (0.252, 0.965), (0.272, 0.995), (0.292, 1.0), (0.311, 0.985),
                (0.327, 0.955), (0.340, 0.905), (0.3492, 0.835), (0.3552, 0.74), (0.3582, 0.60), (0.3596, 0.40), (0.36, 0.0)]
        side = [(r, k * half) for r, k in side]
        lathe("tyre", "rubber", [*side, *[(r, -k) for r, k in side[-2::-1]]], c, 112)
        for start in (0.35, 0.35 + math.pi):  # a painted arc either side of the sidewall
            rows = []
            for a in np.linspace(start, start + 1.75, 40):
                rows.append([(x + r * math.cos(a), s * (y + k * half + 0.0007), 0.36 + r * math.sin(a))
                             for r, k in ((0.2985, 0.997), (0.3045, 0.992))])
            grid("stripe", "accent", rows)
        out = s * half
        lathe("rim", "metal", [(0.20, out * 0.55), (0.222, out * 0.8), (0.2295, out * 0.86), (0.2325, out * 0.90),
                               (0.2305, out * 0.925), (0.2255, out * 0.925), (0.2215, out * 0.89), (0.2205, out * 0.80)], c, 112)
        # The cover: a dished disc with ten swept blades pressed into it.
        rows = []
        for r in [0.034, 0.05, 0.06, *np.linspace(0.068, 0.206, 16), 0.212, 0.2175]:
            t = (r - 0.034) / 0.1835
            row = []
            for a in np.linspace(0, TAU, 160, endpoint=False):
                turn = (a * 10 / TAU) % 1
                press = min(1, max(0, (0.27 - abs(turn - 0.5)) / 0.13)) * min(1, max(0, min(t - 0.16, 0.95 - t) / 0.06))
                press = press * press * (3 - 2 * press)
                dish = 0.80 + 0.10 * math.sin(math.pi * min(1, t * 1.05))
                b = s * (a - 1.1 * t)  # the grid sweeps with the blades
                row.append((x + r * math.cos(b), s * (y + half * dish - 0.009 * press), 0.36 + r * math.sin(b)))
            rows.append(row)
        grid("cover", "satin", rows, close=True)
        lathe("hub", "carbon", [(0.036, out * 0.84), (0.036, out * 0.74), (0.0, out * 0.74)], c, 48)
        lathe("nut", "metal", [(0.024, out * 0.72), (0.024, out * 0.86), (0.021, out * 0.885), (0.012, out * 0.885), (0.011, out * 0.80), (0, out * 0.80)], c, 36)
        lathe("nut ring", "accent", [(0.0245, out * 0.80), (0.029, out * 0.80), (0.029, out * 0.845), (0.0245, out * 0.845)], c, 36)
        # Brake drum and duct on the car's side of the wheel.
        inner = -s * half
        drum = 0.055 + wide
        lathe("drum", "carbon", [(0.224, inner * 0.55), (0.222, inner), (0.216, inner - s * drum), (0.205, inner - s * (drum + 0.012)),
                                 (0.10, inner - s * (drum + 0.02)), (0.0, inner - s * (drum + 0.02))], c, 72)
        lathe("back", "carbon", [(0.232, inner * 0.80), (0.215, inner * 0.72)], c, 72)
        yy = s * (y - half - drum - 0.018)
        scoop = [[(x + 0.02 + dx, yy - s * (w * (0.5 + 0.5 * math.cos(a))) , 0.36 + h * math.sin(a)) for a in np.linspace(0, TAU, 28, endpoint=False)]
                 for dx, w, h in ((0.0, 0.012, 0.09), (0.09, 0.035, 0.105), (0.17, 0.05, 0.115), (0.172, 0.044, 0.108), (0.10, 0.028, 0.095))]
        grid("duct", "carbon", scoop, close=True, caps=False)

# ---------------------------------------------------------------- rear wing
def wing_element(name, material, lead, trail, thick, camber, half, lift):
    rows = []
    for y in np.linspace(-half, half, 33):
        k = (abs(y) / half) ** 2.2
        a = (lead[0], lead[1] + lift[0] * k)
        b = (trail[0], trail[1] + lift[1] * k)
        rows.append([(p.x, y, p.y) for p in foil(a, b, thick, camber)])
    return grid(name, material, rows, close=True, caps=True)


wing_element("main plane", "paint", (-2.425, 0.826), (-2.675, 0.945), 0.115 * 0.27, 0.026, 0.645, (0.062, 0.026))
wing_element("flap", "paint", (-2.662, 0.968), (-2.838, 1.066), 0.10 * 0.2, 0.014, 0.645, (0.026, 0.012))
tube("drs pod", "carbon", smooth_path([(-2.44, 0, 0.905), (-2.52, 0, 0.945), (-2.62, 0, 0.985), (-2.70, 0, 1.03)]),
     lambda t: 0.006 + 0.02 * math.sin(math.pi * min(1, t * 0.9 + 0.1)) ** 0.7, 16)
tube("drs rod", "metal", [(-2.66, 0, 1.005), (-2.75, 0, 1.032)], 0.0055, 10)
for s in (1, -1):  # flap pivots
    tube("pivot", "metal", [(-2.70, s * 0.625, 1.015), (-2.70, s * 0.655, 1.017)], 0.011, 14)

# ---------------------------------------------------------------- tail
def rounded(cx, cy, cz, w, h, n=28, power=4.0):
    ring = []
    for a in np.linspace(0, TAU, n, endpoint=False):
        c, s_ = math.cos(a), math.sin(a)
        ring.append((cx, cy + w * abs(c) ** (2 / power) * (1 if c > 0 else -1), cz + h * abs(s_) ** (2 / power) * (1 if s_ > 0 else -1)))
    return ring


grid("crash box", "carbon", [rounded(x, 0, z, w, h) for x, z, w, h in
     ((-2.2, 0.43, 0.10, 0.09), (-2.45, 0.425, 0.065, 0.062), (-2.72, 0.42, 0.05, 0.05), (-2.90, 0.42, 0.045, 0.048), (-2.915, 0.42, 0.040, 0.043))], close=True, caps=True)
box("rain lamp", "carbon", (-2.918, 0, 0.42), (0.02, 0.078, 0.082), 0.006)
for i in range(5):
    for j in range(3):
        box("led", "lamp", (-2.929, (j - 1) * 0.021, 0.42 + (i - 2) * 0.0145), (0.006, 0.017, 0.0105), 0.002, 1)
lathe_pipe = [(0.052, 0.0), (0.050, 0.22), (0.053, 0.40), (0.0545, 0.405), (0.0505, 0.402), (0.047, 0.30), (0.046, 0.05), (0, 0.05)]
rows = [[(-2.22 - y, r * math.cos(a), 0.585 + 0.10 * y + r * math.sin(a)) for a in np.linspace(0, TAU, 40, endpoint=False)] for r, y in lathe_pipe]
grid("exhaust", "exhaust", rows, close=True)
for s in (1, -1):
    rows = [[(-2.22 - y, s * 0.075 + 0.36 * r * math.cos(a), 0.60 + 0.10 * y + 0.36 * r * math.sin(a)) for a in np.linspace(0, TAU, 20, endpoint=False)] for r, y in
            [(r, y * 0.8) for r, y in lathe_pipe]]
    grid("wastegate", "exhaust", rows, close=True)

# Shark fin: a blade standing on the engine cover's spine.
top = smooth_path([(-0.98, 0, 1.050), (-1.25, 0, 1.045), (-1.6, 0, 1.012), (-1.95, 0, 0.945), (-2.10, 0, 0.900)], 7)
rows = []
for p in top:
    foot = drop(body_tree, p.x, 0.007) - 0.02
    t = (p.x + 0.98) / (-2.10 + 0.98)
    lean = 0.055 * t  # the trailing edge leans back
    half = 0.0065
    height = max(p.z, foot + 0.021) - foot
    col = []
    for h in (0, 0.25, 0.5, 0.75, 0.94, 0.985):
        col.append((p.x - lean * h, half * (1 - 0.35 * h), foot + height * h))
    col.append((p.x - lean, 0, foot + height))
    rows.append(col + [(a, -b, c) for a, b, c in col[-2::-1]])
grid("fin", "paint", rows, caps=False)
last = rows[-1]
mesh("fin edge", "paint", last, [tuple(range(len(last)))])

# ---------------------------------------------------------------- cockpit
ANGLES = np.linspace(0, TAU, 96, endpoint=False)


def opening(k, z, dx=0.0, wide=1.0):
    ring = []
    for a in ANGLES:
        c, s_ = math.cos(a), math.sin(a)
        e = 2 / 2.6
        ring.append((dx + A * k * abs(c) ** e * (1 if c > 0 else -1), B * k * wide * abs(s_) ** e * (1 if s_ > 0 else -1), z))
    return ring


grid("tub", "carbon", [opening(1.03, 0.722), opening(1.0, 0.70), opening(0.98, 0.60), opening(0.96, 0.48, 0.01, 0.97), opening(0.90, 0.385, 0.02, 0.92), opening(0.6, 0.36, 0.03, 0.9), opening(0.05, 0.36, 0.03)], close=True)
tube("rim", "upholstery", [Vector(p) for p in opening(1.012, 0.729)], 0.0125, 14, flat=1.0, closed=True)

# Seat: a moulded shell, high at the shoulders.
spine = smooth_path([(-0.30, 0, 0.735), (-0.275, 0, 0.62), (-0.20, 0, 0.50), (-0.08, 0, 0.42), (0.08, 0, 0.40), (0.24, 0, 0.445)], 6)
rows = []
for i, p in enumerate(spine):
    t = i / (len(spine) - 1)
    w = 0.175 - 0.02 * math.cos(t * TAU)
    wrap = 0.10 * (0.55 + 0.45 * math.sin(math.pi * t))
    rows.append([(p.x + (0.75 * wrap * abs(u) ** 3 if t < 0.5 else 0) , w * u, p.z + wrap * abs(u) ** 3 * (0.35 if t < 0.35 else 1)) for u in np.linspace(-1, 1, 21)])
seat = grid("seat", "upholstery", rows)
modify(seat, "SOLIDIFY", thickness=0.018)
# Headrest: a horseshoe of padding round the back of the opening.
path = [(0.10, 0.212), (-0.05, 0.214), (-0.20, 0.205), (-0.31, 0.165), (-0.365, 0.09), (-0.38, 0)]
path = smooth_path([(x, y, 0.752 + 0.03 * max(0, -x - 0.05)) for x, y in path], 7)
path = path + [Vector((p.x, -p.y, p.z)) for p in path[-2::-1]]
rows = []
for i, p in enumerate(path):
    t = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
    side = t.cross(Vector((0, 0, 1))).normalized()
    edge = min(1, 0.35 + min(i, len(path) - 1 - i) / 5)
    ring = []
    for a in np.linspace(0, TAU, 20, endpoint=False):
        c, s_ = math.cos(a), math.sin(a)
        q = 2 / 3.2
        ring.append(p + side * 0.030 * edge * abs(c) ** q * math.copysign(1, c) + Vector((0, 0, 0.052 * edge * abs(s_) ** q * math.copysign(1, s_))))
    rows.append(ring)
grid("headrest", "upholstery", rows, close=True, caps=True)
for s in (1, -1):  # shoulder and lap belts
    for pts, w in (([(-0.285, s * 0.07, 0.735), (-0.245, s * 0.065, 0.63), (-0.165, s * 0.055, 0.525), (-0.05, s * 0.028, 0.455), (0.0, 0, 0.44)], 0.022),
                   ([(-0.12, s * 0.165, 0.50), (-0.05, s * 0.09, 0.452), (0.0, 0, 0.443)], 0.018)):
        path = smooth_path(pts, 7)
        rows = [[p + Vector((0.012, y * w, 0.012)) for y in (-1, 1)] for p in path]
        if abs(pts[0][1]) > 0.1:
            rows = [[p + Vector((x * w, 0, 0.012)) for x in (-1, 1)] for p in path]
        modify(grid("belt", "accent", rows), "SOLIDIFY", thickness=0.003)
lathe_buckle = [(0.0, 0.468), (0.02, 0.467), (0.026, 0.461), (0.026, 0.45)]
grid("buckle", "metal", [[(0.012 + r * math.cos(a), r * math.sin(a), z) for a in np.linspace(0, TAU, 24, endpoint=False)] for r, z in lathe_buckle], close=True)

# Steering wheel, built flat in y-z and then leaned towards the driver.
before = {name: len(objs) for name, objs in groups.items()}
box("wheel body", "carbon", (0, 0, 0), (0.022, 0.20, 0.115), 0.010, 4)
box("wheel lower", "carbon", (0, 0, -0.045), (0.020, 0.13, 0.05), 0.009, 3)
box("screen", "screen", (-0.0125, 0, 0.018), (0.003, 0.092, 0.050), 0.0012, 2)
for s in (1, -1):
    tube("grip", "upholstery", smooth_path([(0, s * 0.092, 0.058), (0, s * 0.128, 0.050), (0, s * 0.140, 0.010), (0, s * 0.134, -0.035), (0, s * 0.098, -0.060)], 6),
         lambda t: 0.0125 + 0.003 * math.sin(math.pi * t), 14, up=(1, 0, 0))
    for dy, dz, m in ((0.064, 0.036, "accent"), (0.064, 0.012, "metal"), (0.080, 0.024, "metal"), (0.064, -0.014, "accent"), (0.046, -0.034, "metal"), (0.022, -0.040, "metal")):
        tube("button", m, [(-0.010, s * dy, dz), (-0.017, s * dy, dz)], 0.0062, 12)
    box("paddle", "metal", (0.018, s * 0.085, 0.01), (0.004, 0.05, 0.05), 0.0018, 2)
place = Matrix.Translation((0.235, 0, 0.672)) @ Matrix.Rotation(math.radians(-22), 4, "Y")
for name, objs in groups.items():
    for obj in objs[before.get(name, 0):]:
        obj.data.transform(place)
tube("column", "carbon", [(0.25, 0, 0.668), (0.42, 0, 0.60)], 0.022, 16)
# Dash cowl between the rim and the halo's foot.
rows = []
for x in np.linspace(0.36, 0.66, 9):
    w = 0.20 - 0.30 * max(0, x - 0.42)
    h = 0.022 * math.sin(math.pi * min(1, (x - 0.33) / 0.40))
    rows.append([(x, w * u, 0.724 + h * (1 - abs(u) ** 3)) for u in np.linspace(-1, 1, 17)])
grid("cowl", "carbon", rows)

# ---------------------------------------------------------------- mirrors
for s in (1, -1):
    shell, glass = [], []
    centre = Vector((0.325, s * 0.545, 0.80))
    for x, k in ((0.060, 0.05), (0.058, 0.35), (0.050, 0.62), (0.036, 0.82), (0.015, 0.95), (-0.012, 1.0), (-0.036, 1.0), (-0.038, 0.97), (-0.030, 0.90)):
        shell.append([centre + Vector((px * 0 + x, py, pz)) for px, py, pz in rounded(0, 0, 0, 0.098 * k, 0.038 * k, 40, 3.4)])
    grid("mirror", "paint", shell, close=True)
    glass = [centre + Vector((-0.031, py, pz)) for _, py, pz in rounded(0, 0, 0, 0.090, 0.0345, 40, 3.4)]
    mesh("mirror glass", "mirror", glass, [tuple(range(40))])
    for x in (0.355, 0.315):
        foot = drop(body_tree, x - 0.06, s * 0.40) or 0.70
        tube("stalk", "carbon", smooth_path([(x - 0.06, s * 0.40, foot - 0.01), (x - 0.03, s * 0.45, foot + 0.045), (x, s * 0.50, 0.785)], 5), 0.0075, 10, flat=0.5)

# ---------------------------------------------------------------- floor and small aero parts
def floor_edge(x):
    y = 0.95
    while y > 0.3:
        if drop(floor_tree, x, y + 0.007) is not None:
            return y, drop(floor_tree, x, y - 0.02) or drop(floor_tree, x, y + 0.007)
        y -= 0.004
    return None


for start, end in ((0.12, -0.42), (-0.46, -0.98), (-1.02, -1.50)):  # edge wings, in three lengths
    for s in (1, -1):
        rows = []
        for x in np.linspace(start, end, 18):
            hit = floor_edge(x)
            if not hit:
                continue
            y, z = hit
            rows.append([(x, s * (y - 0.030), z + 0.016), (x, s * (y - 0.004), z + 0.019), (x, s * (y + 0.014), z + 0.030), (x, s * (y + 0.020), z + 0.052)])
        modify(grid("edge wing", "carbon", rows), "SOLIDIFY", thickness=0.005)
        for x in np.linspace(start - 0.03, end + 0.03, 4):
            y, z = floor_edge(x)
            box("bracket", "metal", (x, s * (y - 0.022), z + 0.009), (0.018, 0.005, 0.02), 0.001, 1)
for s in (1, -1):  # fences at the mouth of the floor
    for y, out in ((0.33, 0.02), (0.41, 0.045), (0.49, 0.075)):
        rows = []
        for t in np.linspace(0, 1, 12):
            x = 0.70 - 0.42 * t
            roof = drop(floor_tree, min(x, 0.60), s * y) or 0.33
            rows.append([(x, s * (y + out * t * t), 0.115 + 0.03 * (1 - t)), (x, s * (y + 0.6 * out * t * t), 0.21), (x, s * (y + 0.3 * out * t * t), max(0.24, roof - 0.004))])
        modify(grid("fence", "carbon", rows), "SOLIDIFY", thickness=0.006)
    tube("nose camera", "carbon", smooth_path([(1.99, s * 0.155, 0.415), (1.94, s * 0.158, 0.418), (1.86, s * 0.158, 0.424), (1.80, s * 0.152, 0.428)], 5),
         lambda t: 0.004 + 0.017 * math.sin(math.pi * min(1, 0.12 + t * 0.85)) ** 0.6, 14)
box("plank", "carbon", (-0.85, 0, 0.098), (2.6, 0.30, 0.012), 0.004)
tube("pitot", "metal", [(1.62, 0, 0.58), (1.62, 0, 0.655), (1.632, 0, 0.665), (1.70, 0, 0.665)], 0.0042, 8)
for x, h in ((0.98, 0.05), (1.06, 0.035)):
    tube("aerial", "carbon", [(x, 0, drop(body_tree, x, 0.007) - 0.005), (x - 0.02, 0, drop(body_tree, x, 0.007) + h)], lambda t: 0.008 - 0.004 * t, 10, flat=0.4, up=(0, 1, 0))
mesh("jack hook", "metal", *(lambda p: (p, [(0, 1, 2, 3)]))([(-2.86, -0.02, 0.36), (-2.86, 0.02, 0.36), (-2.90, 0.02, 0.372), (-2.90, -0.02, 0.372)]))

# ---------------------------------------------------------------- join, unwrap, bake
final = {}
for name, objs in groups.items():
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objs:
        obj.select_set(True)
        obj.data.materials.clear()
        for attr in [a.name for a in obj.data.uv_layers]:
            obj.data.uv_layers.remove(obj.data.uv_layers[attr])
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    obj = bpy.context.object
    obj.name = obj.data.name = name
    obj.data.materials.clear()
    obj.data.materials.append(bpy.data.materials.new(name))
    obj.data.materials[0].use_nodes = True
    final[name] = obj
    print("PART", name, sum(len(p.vertices) - 2 for p in obj.data.polygons))

bpy.ops.object.select_all(action="DESELECT")
paint = final["paint"]
paint.select_set(True)
bpy.context.view_layer.objects.active = paint
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=0.0025, area_weight=0.3)
bpy.ops.object.mode_set(mode="OBJECT")

bpy.ops.mesh.primitive_plane_add(size=1)
ground = bpy.context.object
ground.name = "ground"
ground.data.transform(Matrix.Diagonal((7.4, 3.8, 1, 1)))
ground.data.materials.append(bpy.data.materials.new("ground"))
ground.data.materials[0].use_nodes = True

world = bpy.data.worlds.new("w")
scene.world = world
world.light_settings.distance = 1.6
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.use_denoising = False
SIZE = 4096  # painted at twice the size it ships at


def bake(obj, kind, size, samples, **extra):
    """Bakes into a float image and returns it as a (h, w, 4) array, bottom row first."""
    image = bpy.data.images.new(kind, *size, float_buffer=True, alpha=True)
    image.colorspace_settings.name = "Non-Color"
    nodes = obj.data.materials[0].node_tree.nodes
    node = nodes.new("ShaderNodeTexImage")
    node.image = image
    nodes.active = node
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    scene.cycles.samples = samples
    bpy.ops.object.bake(type=kind, margin=8, use_clear=True, **extra)
    out = np.empty(size[0] * size[1] * 4, np.float32)
    image.pixels.foreach_get(out)
    nodes.remove(node)
    return out.reshape(size[1], size[0], 4)


np.savez(os.path.join(WORK, "bakes.npz"),
         position=bake(paint, "POSITION", (SIZE, SIZE), 1)[..., :3],
         normal=bake(paint, "NORMAL", (SIZE, SIZE), 1, normal_space="OBJECT")[..., :3],
         ao=bake(paint, "AO", (SIZE // 4, SIZE // 4), 48)[..., 0],
         ground=bake(ground, "AO", (768, 384), 192)[..., 0])
scene.cycles.samples = 48
for name, obj in final.items():
    if name in ("paint", "lamp", "mirror"):
        continue
    obj.data.color_attributes.new("ao", "FLOAT_COLOR", "POINT")
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
bpy.data.objects.remove(ground)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(WORK, "car.blend"))
