# Blender -> compact binary car mesh for the WAA scene.
#   Blender -b --factory-startup -P export_car.py -- CarConcept.glb out_dir
# Source model: Khronos "Car Concept" (CC BY 4.0, Eric Chadwick / DGG). Logos, wipers and hidden parts are dropped.
# Output: car.raw (interleaved vertices, then uint16/32 indices) + car.json (draw ranges, wheel pivots, bounds)
# Axes: Blender (x, y, z) becomes GL (x, z, -y): the nose points at +Z, the ground is y = 0.
import bpy, sys, json, math, random
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

glb, outdir = sys.argv[sys.argv.index('--')+1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=glb)

DROP = ('BodyWindshieldWipers', 'Engine', 'Axles', 'License Plate', 'InteriorPedal',
        'InteriorSteeringHandle', 'InteriorSteeringEmblem', 'InteriorFloormats')
for o in list(bpy.data.objects):
    if o.type == 'MESH' and o.name.startswith(DROP):
        bpy.data.objects.remove(o, do_unlink=True)

WHEELS = ('WheelFrontL', 'WheelFrontR', 'WheelRearL', 'WheelRearR')
pivots = {}
for k in WHEELS:
    w = bpy.data.objects[k]
    pivots[k] = w.matrix_world.translation.copy()
    w.rotation_mode = 'XYZ'; w.rotation_euler = (0, 0, 0)
bpy.context.view_layer.update()

# material ids understood by the "misc" shader
MAT = dict(trim=0, cabin=1, seat=2, accent=3, rubber=4, tread=5, rim=6, rimdark=7, disc=8, mirror=9, screen=10, caliper=11)
def misc_id(n):
    if n.startswith('Tireside'): return MAT['rubber']
    if n.startswith('Tiretread'): return MAT['tread']
    if n.startswith('Rim1'): return MAT['rim']
    if n.startswith('Rim2'): return MAT['rimdark']
    if n == 'Disc': return MAT['disc']
    if n == 'Brake': return MAT['caliper']
    if n == 'Mirror': return MAT['mirror']
    if n == 'Dashboard': return MAT['screen']
    if n.startswith('Interior 3'): return MAT['accent']
    if n.startswith('Interior 2'): return MAT['seat']
    if n.startswith('Interior 1') or n.startswith('Panel'): return MAT['cabin']
    return MAT['trim']

RATIO = {'BodyHoodInterior01': 0.3, 'WheelRearLRim': 0.5, 'WheelRearLBrakePad': 0.12, 'InteriorSeatsFrame1': 0.4, 'InteriorSeatsFrame2': 0.4, 'InteriorCage': 0.5,
         'InteriorMid': 0.5, 'InteriorRearPanels': 0.35, 'InteriorPillar': 0.4, 'InteriorRearHatch': 0.5, 'BodyDoorL06': 0.2, 'InteriorDoorL06': 0.2, 'InteriorDoorR06': 0.2,
         'InteriorSteeringCylinder': 0.4, 'InteriorSeatsColor1': 0.6, 'InteriorSeatsColor2': 0.6}

def under(o, name):
    while o:
        if o.name == name: return True
        o = o.parent
    return False

def ppf(name, p):   # full front end coverage, as the shop describes it: hood, bumper, fenders, mirror caps, A-pillars, leading roof edge
    x, y, z = p
    if 'Mirror' in name: return 1
    if name == 'BodyHood' or name == 'BodyHoodTopgrill': return 1
    if name == 'BodyPillars': return 1 if (y < -0.10 and z > 0.80) or y < -1.02 else 0
    if name == 'BodyRoofPanel': return 1 if y < -0.12 else 0
    if name == 'BodyPanelsColor2': return 1 if y < -1.95 else 0
    return 0

groups = {k: dict(pos=[], nrm=[], mat=[], tri=[]) for k in ('paint', 'gloss', 'windshield', 'frontglass', 'rearglass', 'lamps', 'misc', 'wheel')}
occl_v, occl_f = [], []
dep = bpy.context.evaluated_depsgraph_get()
for o in [o for o in bpy.data.objects if o.type == 'MESH']:
    wheel = next((w for w in WHEELS if under(o, w)), None)
    if o.name in RATIO:
        m = o.modifiers.new('d', 'DECIMATE'); m.ratio = RATIO[o.name]
        for p in o.data.polygons: p.use_smooth = True
dep = bpy.context.evaluated_depsgraph_get(); dep.update()
for o in [o for o in bpy.data.objects if o.type == 'MESH']:
    wheel = next((w for w in WHEELS if under(o, w)), None)
    ev = o.evaluated_get(dep); me = ev.to_mesh(); me.calc_loop_triangles()
    M = o.matrix_world; N3 = M.to_3x3().inverted_safe().transposed(); flip = M.determinant() < 0
    V = [M @ v.co for v in me.vertices]; CN = me.corner_normals
    isglass = any(s.material and s.material.name == 'Glass' for s in o.material_slots)
    if not isglass:
        b = len(occl_v); occl_v += V; occl_f += [tuple(b + i for i in t.vertices) for t in me.loop_triangles]
    if wheel and wheel != 'WheelRearL': continue     # one wheel, drawn four times
    for t in me.loop_triangles:
        mn = o.material_slots[t.material_index].material.name if o.material_slots else ''
        if wheel: g, mid = 'wheel', misc_id(mn)
        elif mn.startswith('Paint 1'): g, mid = 'paint', None
        elif mn.startswith('Paint 2'): g, mid = 'gloss', None
        elif mn == 'Glass': g, mid = ('windshield', 1) if o.name == 'BodyWindshield' else ('frontglass', 2) if 'Door' in o.name else ('rearglass', 3 if 'Sides' in o.name else 4)
        elif mn == 'Headlight': g, mid = 'lamps', 1
        elif mn == 'Brakelight': g, mid = 'lamps', 2
        elif mn == 'Signallight': g, mid = 'lamps', 3
        else: g, mid = 'misc', misc_id(mn)
        G = groups[g]; tri = []
        for li, vi in zip(t.loops, t.vertices):
            p = V[vi]; n = (N3 @ Vector(CN[li].vector)).normalized()
            if wheel: p = p - pivots['WheelRearL']
            tri.append(len(G['pos'])); G['pos'].append(tuple(p)); G['nrm'].append(tuple(n)); G['mat'].append(255 * ppf(o.name, p) if mid is None else mid)
        G['tri'].append(tri[::-1] if flip else tri)
    ev.to_mesh_clear()

# low-poly shell used only for pointer ray casts
SHELL = ('BodyHood', 'BodyRearPanelsColor1', 'BodyPillars', 'BodyDoorLColor', 'BodyDoorRColor', 'BodyPanelsColor2', 'BodyRoofPanel', 'BodyWindshield', 'BodyRearwindow', 'BodyDoorLWindow', 'BodyDoorRWindow', 'BodyWindowsRearSides')
sv, sf = [], []
for o in [o for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith(SHELL) and not o.name.endswith('Gasket')]:
    ev = o.evaluated_get(dep); me = ev.to_mesh(); me.calc_loop_triangles(); b = len(sv)
    sv += [o.matrix_world @ v.co for v in me.vertices]; sf += [tuple(b + i for i in t.vertices) for t in me.loop_triangles]; ev.to_mesh_clear()
me = bpy.data.meshes.new('shell'); me.from_pydata(sv, [], sf); so = bpy.data.objects.new('shell', me); bpy.context.scene.collection.objects.link(so)
w = so.modifiers.new('w', 'WELD'); w.merge_threshold = 0.004; m = so.modifiers.new('d', 'DECIMATE'); m.ratio = 3200 / len(sf)
dep.update(); ev = so.evaluated_get(dep); me = ev.to_mesh(); me.calc_loop_triangles(); G = groups['proxy'] = dict(pos=[], nrm=[], mat=[], tri=[])
for t in me.loop_triangles:
    tri = []
    for vi in t.vertices:
        tri.append(len(G['pos'])); G['pos'].append(tuple(me.vertices[vi].co)); G['nrm'].append(tuple(me.vertices[vi].normal)); G['mat'].append(0)
    G['tri'].append(tri)
ev.to_mesh_clear()

# ambient occlusion per vertex, ray cast against the whole car and the floor
b = len(occl_v); occl_v += [Vector(c) for c in ((-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0))]; occl_f += [(b, b+1, b+2), (b, b+2, b+3)]
bvh = BVHTree.FromPolygons(occl_v, occl_f, all_triangles=True)
random.seed(7); DIRS = []
for i in range(56):
    u, v = (i + .5) / 56, (i * 0.61803398875) % 1
    r = math.sqrt(u); DIRS.append((r * math.cos(2*math.pi*v), r * math.sin(2*math.pi*v), math.sqrt(1 - u)))
def ao(p, n, dist):
    n = Vector(n); t = n.orthogonal().normalized(); bt = n.cross(t); p = Vector(p) + n * 0.004; occ = 0.0
    for dx, dy, dz in DIRS:
        h = bvh.ray_cast(p, t*dx + bt*dy + n*dz, dist)
        if h[0] is not None: occ += (1 - h[3] / dist) ** 0.7
    return 1 - occ / len(DIRS)

FMT = np.dtype([('pos', '<i2', 3), ('ao', 'u1'), ('mat', 'u1'), ('nrm', '<i2', 2)])   # 12 bytes
SCALE = 2.6 / 32767
def oct16(n):
    n = np.asarray(n, float); n /= np.abs(n).sum(1, keepdims=True); x, y, z = n[:, 0].copy(), n[:, 1].copy(), n[:, 2]
    neg = z < 0; ox = np.where(neg, (1 - np.abs(y)) * np.where(x >= 0, 1, -1), x); oy = np.where(neg, (1 - np.abs(x)) * np.where(y >= 0, 1, -1), y)
    return np.stack([np.round(ox * 32767), np.round(oy * 32767)], 1).astype('<i2')

allv, alli, ranges = [], [], {}; base = 0; icount = 0
for name, G in groups.items():
    pos = np.array(G['pos'], float); nrm = np.array(G['nrm'], float); mat = np.array(G['mat'], np.uint8)
    P = np.round(np.stack([pos[:, 0], pos[:, 2], -pos[:, 1]], 1) / SCALE).astype('<i2'); Nn = oct16(np.stack([nrm[:, 0], nrm[:, 2], -nrm[:, 1]], 1))
    key = np.zeros(len(P), FMT); key['pos'] = P; key['mat'] = mat; key['nrm'] = Nn // 24 * 24      # merge verts whose normals are within a hair
    _, first, inv = np.unique(key, return_index=True, return_inverse=True)
    arr = np.zeros(len(first), FMT); arr['pos'] = P[first]; arr['mat'] = mat[first]; arr['nrm'] = Nn[first]
    off = pivots['WheelRearL'] if name == 'wheel' else Vector((0, 0, 0)); d = 0.35 if name in ('misc', 'wheel') else 1.1
    arr['ao'] = 255 if name == 'proxy' else [int(round(255 * max(0, min(1, ao(Vector(pos[i]) + off, nrm[i], d))))) for i in first]
    tri = inv.reshape(-1)[np.array(G['tri'])]
    good = (tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2]); tri = tri[good]
    ranges[name] = dict(vstart=base, vcount=len(arr), istart=icount, icount=int(tri.size)); print('GROUP', name, 'verts', len(arr), 'tris', len(tri))
    allv.append(arr); alli.append(tri.astype('<u4') + base); base += len(arr); icount += tri.size
V = np.concatenate(allv); I = np.concatenate([a.reshape(-1) for a in alli]).astype('<u4')
open(outdir + '/car.raw', 'wb').write(V.tobytes() + I.tobytes())
json.dump(dict(scale=2.6, stride=12, vcount=len(V), icount=len(I), ranges=ranges, wheels={k: [round(p.x, 4), round(p.z, 4), round(-p.y, 4)] for k, p in pivots.items()}), open(outdir + '/car.json', 'w'))
print('TOTAL verts', len(V), 'tris', len(I)//3, 'bytes', V.nbytes + I.nbytes)
