# Path traced floor shadows, as ratios (with car / without car), so they can move with the car.
#   Blender -b --factory-startup -P bake_floor.py -- CarConcept.glb out_dir
# shadow.png: R = shadow from the five-hex wall light, G = shadow from the ceiling strips, B = ambient contact shadow
import bpy, sys, math
import numpy as np
from mathutils import Vector
glb, outdir = sys.argv[sys.argv.index('--')+1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=glb)
sc = bpy.context.scene; car = [o for o in bpy.data.objects if o.type == 'MESH']
for o in car:
    if o.name.startswith('BodyWindshieldWipers'): o.hide_render = True
for k in ('WheelFrontL', 'WheelFrontR', 'WheelRearL', 'WheelRearR'):
    bpy.data.objects[k].rotation_mode = 'XYZ'; bpy.data.objects[k].rotation_euler = (0, 0, 0)
def mk(name, col=None, em=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); out = nt.nodes.new('ShaderNodeOutputMaterial')
    if em is not None: n = nt.nodes.new('ShaderNodeEmission'); n.inputs[1].default_value = em
    else: n = nt.nodes.new('ShaderNodeBsdfDiffuse'); n.inputs[0].default_value = (col, col, col, 1)
    nt.links.new(n.outputs[0], out.inputs[0]); return m
dark = mk('dark', 0.02); white = mk('white', 0.8)
for o in car:
    o.visible_camera = False
    for s in o.material_slots: s.material = dark
bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0)); bpy.context.object.data.materials.append(white)
def tube(a, b, r, m):
    A, B = Vector(a), Vector(b); d = B - A
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=d.length, location=(A + B) / 2, vertices=12); o = bpy.context.object
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Z', 'Y'); o.data.materials.append(m); o.visible_camera = False; return o
led = mk('led', em=40.0); strip = mk('strip', em=10.0)
WX, CY, CZ, S = -3.6, 0.35, 2.35, 0.62; H = math.sqrt(3) / 2 * S; seg = set()
for ux, uy in ((-1.5*S, H), (-1.5*S, -H), (0, 0), (1.5*S, H), (1.5*S, -H)):
    P = [(round(ux + S*math.cos(math.radians(60*i)), 4), round(uy + S*math.sin(math.radians(60*i)), 4)) for i in range(6)]
    for i in range(6): seg.add(tuple(sorted((P[i], P[(i+1) % 6]))))
hexes = [tube((WX + .05, CY + p[0], CZ + p[1]), (WX + .05, CY + q[0], CZ + q[1]), 0.022, led) for p, q in seg]
strips = [tube((x, y - 1.1, 4.0), (x, y + 1.1, 4.0), 0.05, strip) for x in (1.9, -1.1) for y in (-3.2, 0.0, 3.2)]
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (1, 1, 1, 1)
cd = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cd); sc.collection.objects.link(co); sc.camera = co
cd.type = 'ORTHO'; cd.ortho_scale = 8.0; co.location = (0, 0.24, 20); cd.clip_end = 60      # 8 m x 8 m, centred on the car (gl z = -0.24)
sc.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices()
for d in pr.devices: d.use = True
sc.cycles.device = 'GPU'; sc.cycles.samples = 400; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 3
sc.render.resolution_x = sc.render.resolution_y = 512; sc.view_settings.view_transform = 'Raw'; sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '32'
def shot(name, hx, st, amb, withcar):
    for o in hexes: o.hide_render = not hx
    for o in strips: o.hide_render = not st
    bg.inputs[1].default_value = amb
    for o in car: o.hide_render = (not withcar) or o.name.startswith('BodyWindshieldWipers')
    sc.render.filepath = f'{outdir}/_{name}.exr'; bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(sc.render.filepath); a = np.array(im.pixels[:], np.float32).reshape(512, 512, 4)[:, :, :3].mean(2); return a
ch = []
for n, args in (('hex', (1, 0, 0.0)), ('strip', (0, 1, 0.0)), ('amb', (0, 0, 1.0))):
    a, b = shot(n + '1', *args, True), shot(n + '0', *args, False); ch.append(np.clip(a / np.maximum(b, 1e-4), 0, 1)); print('RATIO', n, float(ch[-1].min()), float(ch[-1].mean()))
img = bpy.data.images.new('shadow', 512, 512, alpha=False, float_buffer=False); px = np.ones((512, 512, 4), np.float32)
for i, c in enumerate(ch): px[:, :, i] = np.sqrt(c)      # sqrt so 8 bits cover the dark end
img.colorspace_settings.name = 'Non-Color'; img.pixels = px.ravel().tolist(); img.filepath_raw = outdir + '/shadow.png'; img.file_format = 'PNG'; img.save()
