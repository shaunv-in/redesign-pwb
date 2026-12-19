# The password page: the shop's bay door on a snowy evening, path traced straight on so the doorway is a true rectangle.
#   Blender -b --factory-startup -P render_gate.py -- logo.png out_dir [samples]
# gate-shut.png has the door down. gate-open.png has it up, with the light spilling out over the snow.
import bpy, sys, math, random
import numpy as np
from mathutils import Vector, noise
a = sys.argv[sys.argv.index('--')+1:]; logo, out = a[0], a[1]; spp = int(a[2]) if len(a) > 2 else 160
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
DW, DH, WALL_H = 4.3, 3.35, 4.7
def mat(name, col=(.8,.8,.8), rough=.6, em=None, es=1.0, metal=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if em: b.inputs['Emission Color'].default_value = (*em, 1); b.inputs['Emission Strength'].default_value = es
    return m
def box(name, lo, hi, m):
    bpy.ops.mesh.primitive_cube_add(size=1, location=[(p+q)/2 for p, q in zip(lo, hi)]); o = bpy.context.object; o.name = name; o.scale = [q-p for p, q in zip(lo, hi)]; o.data.materials.append(m); return o
# painted cinder block, dirtier near the ground
wall = mat('wall', (.62,.63,.64), .75); nt = wall.node_tree; b = nt.nodes['Principled BSDF']; N = nt.nodes.new; L = nt.links.new
tc = N('ShaderNodeNewGeometry'); sp = N('ShaderNodeSeparateXYZ'); L(tc.outputs['Position'], sp.inputs[0]); cm = N('ShaderNodeCombineXYZ'); L(sp.outputs['X'], cm.inputs['X']); L(sp.outputs['Z'], cm.inputs['Y'])
br = N('ShaderNodeTexBrick'); br.inputs['Scale'].default_value = 1; br.inputs['Brick Width'].default_value = .4; br.inputs['Row Height'].default_value = .2; br.inputs['Mortar Size'].default_value = .007; br.inputs['Mortar Smooth'].default_value = .5; br.inputs['Color1'].default_value = (1,1,1,1); br.inputs['Color2'].default_value = (.9,.9,.9,1); br.inputs['Mortar'].default_value = (0,0,0,1); L(cm.outputs[0], br.inputs['Vector'])
n1 = N('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 34; n1.inputs['Detail'].default_value = 6; L(cm.outputs[0], n1.inputs['Vector']); mx = N('ShaderNodeMath'); mx.operation = 'MULTIPLY_ADD'; mx.inputs[1].default_value = .35; L(n1.outputs[0], mx.inputs[0]); L(br.outputs['Color'], mx.inputs[2])
bp = N('ShaderNodeBump'); bp.inputs['Strength'].default_value = .55; bp.inputs['Distance'].default_value = .02; L(mx.outputs[0], bp.inputs['Height']); L(bp.outputs[0], b.inputs['Normal'])
n2 = N('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 1.4; n2.inputs['Detail'].default_value = 8; L(cm.outputs[0], n2.inputs['Vector']); mr = N('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = 0; mr.inputs['From Max'].default_value = 1.3; ad = N('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; ad.inputs[1].default_value = -1.2; L(n2.outputs[0], ad.inputs[0]); L(sp.outputs['Z'], ad.inputs[2]); ad2 = N('ShaderNodeMath'); ad2.operation = 'ADD'; ad2.inputs[1].default_value = .75; L(ad.outputs[0], ad2.inputs[0]); L(ad2.outputs[0], mr.inputs[0])
cr = N('ShaderNodeMixRGB'); cr.inputs[1].default_value = (.30,.28,.25,1); cr.inputs[2].default_value = (.60,.615,.63,1); L(mr.outputs[0], cr.inputs[0]); L(cr.outputs[0], b.inputs['Base Color'])
trim = mat('trim', (.05,.055,.06), .4, metal=.6); dark = mat('dark', (.004,.004,.005), 1)
box('wl', (-14, 0, 0), (-DW/2, .3, WALL_H), wall); box('wr', (DW/2, 0, 0), (14, .3, WALL_H), wall); box('wt', (-DW/2, 0, DH), (DW/2, .3, WALL_H), wall)
box('cap', (-14, -.06, WALL_H), (14, .36, WALL_H+.12), trim); box('capsnow', (-14, -.03, WALL_H+.12), (14, .3, WALL_H+.26), mat('sn', (.85,.9,.97), .6))
for x in (-DW/2, DW/2): box('jamb', (x-.06, -.02, 0), (x+.06, .28, DH+.06), trim)
box('head', (-DW/2-.06, -.02, DH), (DW/2+.06, .28, DH+.10), trim)
# sectional door, salt thrown up the bottom panels
dm = mat('door', (.60,.61,.62), .42); nt = dm.node_tree; b = nt.nodes['Principled BSDF']; N = nt.nodes.new; L = nt.links.new
g = N('ShaderNodeNewGeometry'); sp = N('ShaderNodeSeparateXYZ'); L(g.outputs['Position'], sp.inputs[0]); ns = N('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 2.2; ns.inputs['Detail'].default_value = 9; L(g.outputs['Position'], ns.inputs['Vector'])
ad = N('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; ad.inputs[1].default_value = -1.5; L(ns.outputs[0], ad.inputs[0]); L(sp.outputs['Z'], ad.inputs[2]); mr = N('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -.75; mr.inputs['From Max'].default_value = .75; L(ad.outputs[0], mr.inputs[0]); cr = N('ShaderNodeMixRGB'); cr.inputs[1].default_value = (.33,.30,.26,1); cr.inputs[2].default_value = (.58,.595,.61,1); L(mr.outputs[0], cr.inputs[0]); L(cr.outputs[0], b.inputs['Base Color'])
door = []; H = DH/6
for i in range(6):
    o = box('panel', (-DW/2+.06, .10, i*H+.008), (DW/2-.06, .16, (i+1)*H-.008), dm); door.append(o); m = o.modifiers.new('b', 'BEVEL'); m.width = .012; m.segments = 3
    for s in range(2): r = box('rib', (-DW/2+.12, .092, i*H+.15+s*.2), (DW/2-.12, .105, i*H+.19+s*.2), dm); door.append(r); m = r.modifiers.new('b', 'BEVEL'); m.width = .006; m.segments = 2
door.append(box('seal', (-DW/2+.05, .09, 0), (DW/2-.05, .17, .03), dark))
inside = box('inside', (-DW/2, .6, 0), (DW/2, .62, DH), dark)
# bollards
yel = mat('yel', (.72,.43,.03), .5)
for x in (-DW/2-.55, DW/2+.55): bpy.ops.mesh.primitive_cylinder_add(radius=.085, depth=1.05, location=(x, -.55, .52), vertices=32); bpy.context.object.data.materials.append(yel); bpy.ops.mesh.primitive_uv_sphere_add(radius=.12, location=(x, -.55, 1.07)); bpy.context.object.scale = (1, 1, .55); bpy.context.object.data.materials.append(bpy.data.materials['sn'])
# snow with two packed tracks up to the door
gx, gy = 260, 150; me = bpy.data.meshes.new('g'); vs = []; fs = []
for j in range(gy):
    y = -.02 - 13.5 * (j/(gy-1))**1.5
    for i in range(gx):
        x = -13 + 26*i/(gx-1); tr = min(abs(abs(x - .10*math.sin(y*.5)) - .84), 9); t = max(0, 1 - tr/.26); apr = max(0, min(1, (3.2 - abs(x))/.9)); bank = max(0, abs(x) - 3.0)
        h = .11*(1 - .80*apr) + .46*(1 - math.exp(-bank*bank*.5)) * (.72 + .5*noise.noise((x*.45, y*.3, 1))) + .035*noise.noise((x*1.7, y*1.3, 0)) + .016*noise.noise((x*7, y*6, 3)); h -= .034*t*apr; h += .010*noise.noise((x*16, y*26, 5))*t
        vs.append((x, y, max(h, .004)))
for j in range(gy-1):
    for i in range(gx-1): k = j*gx+i; fs.append((k, k+1, k+gx+1, k+gx))
me.from_pydata(vs, [], fs); me.update(); go = bpy.data.objects.new('g', me); sc.collection.objects.link(go)
for p in me.polygons: p.use_smooth = True
sm = mat('snow', (.80,.86,.94), .62); nt = sm.node_tree; b = nt.nodes['Principled BSDF']; N = nt.nodes.new; L = nt.links.new
g = N('ShaderNodeNewGeometry'); sp = N('ShaderNodeSeparateXYZ'); L(g.outputs['Position'], sp.inputs[0]); ab = N('ShaderNodeMath'); ab.operation='ABSOLUTE'; L(sp.outputs['X'], ab.inputs[0]); s1 = N('ShaderNodeMath'); s1.operation='SUBTRACT'; s1.inputs[1].default_value=.84; L(ab.outputs[0], s1.inputs[0]); s2 = N('ShaderNodeMath'); s2.operation='ABSOLUTE'; L(s1.outputs[0], s2.inputs[0])
ns = N('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=3.5; ns.inputs['Detail'].default_value=8; L(g.outputs['Position'], ns.inputs['Vector']); ma = N('ShaderNodeMath'); ma.operation='MULTIPLY_ADD'; ma.inputs[1].default_value=.55; L(ns.outputs[0], ma.inputs[0]); L(s2.outputs[0], ma.inputs[2]); mr = N('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=.30; mr.inputs['From Max'].default_value=.60; L(ma.outputs[0], mr.inputs[0]); cr = N('ShaderNodeMixRGB'); cr.inputs[1].default_value=(.19,.175,.155,1); cr.inputs[2].default_value=(.80,.86,.94,1); L(mr.outputs[0], cr.inputs[0]); L(cr.outputs[0], b.inputs['Base Color'])
fb = N('ShaderNodeTexNoise'); fb.inputs['Scale'].default_value=60; fb.inputs['Detail'].default_value=5; L(g.outputs['Position'], fb.inputs['Vector']); bp = N('ShaderNodeBump'); bp.inputs['Strength'].default_value=.35; bp.inputs['Distance'].default_value=.02; L(fb.outputs[0], bp.inputs['Height']); L(bp.outputs[0], b.inputs['Normal'])
me.materials.append(sm)
# the sign
box('signbox', (-1.45, -.16, 3.62), (1.45, -.02, 4.62-.10), mat('sb', (.006,.007,.008), .3)); bpy.ops.mesh.primitive_plane_add(size=1, location=(0, -.166, 4.07)); pl = bpy.context.object; pl.rotation_euler = (math.radians(90), 0, 0); pl.scale = (1.86, 1.86*410/960, 1)
lm = bpy.data.materials.new('logo'); lm.use_nodes = True; nt = lm.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(logo); e = nt.nodes.new('ShaderNodeEmission'); e.inputs[1].default_value = 1.9; t = nt.nodes.new('ShaderNodeBsdfTransparent'); x = nt.nodes.new('ShaderNodeMixShader'); nt.links.new(im.outputs[0], e.inputs[0]); nt.links.new(im.outputs[1], x.inputs[0]); nt.links.new(t.outputs[0], x.inputs[1]); nt.links.new(e.outputs[0], x.inputs[2]); nt.links.new(x.outputs[0], o.inputs[0]); pl.data.materials.append(lm)
def area(loc, rot, size, sy, power, col):
    d = bpy.data.lights.new('a', 'AREA'); d.energy = power; d.color = col; d.shape = 'RECTANGLE'; d.size = size; d.size_y = sy; ob = bpy.data.objects.new('a', d); ob.location = loc; ob.rotation_euler = rot; sc.collection.objects.link(ob); return ob
area((0, -.75, 4.68), (math.radians(-12), 0, 0), 2.6, .08, 60, (1, .93, .82))           # gooseneck wash down the door
for x in (-6.2, 6.2):
    box('pack', (x-.16, -.2, 3.5), (x+.16, 0, 3.72), trim); area((x, -.22, 3.5), (math.radians(-20), 0, 0), .26, .12, 26, (1, .80, .55))
spill = area((0, .45, 1.7), (math.radians(90), 0, 0), DW-.3, DH-.4, 330, (.90, .965, 1)); spill.rotation_euler = (math.radians(-90), 0, 0)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes['Background']; tcw = nt.nodes.new('ShaderNodeTexCoord'); sx = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tcw.outputs['Generated'], sx.inputs[0]); rp = nt.nodes.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].color = (.115,.135,.205,1); rp.color_ramp.elements[0].position = .0; rp.color_ramp.elements[1].color = (.018,.036,.092,1); rp.color_ramp.elements[1].position = .55; nt.links.new(sx.outputs['Z'], rp.inputs[0]); nt.links.new(rp.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = .62
cd = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cd); sc.collection.objects.link(co); sc.camera = co; co.location = (0, -14, 1.7); co.rotation_euler = (math.radians(90), 0, 0); cd.lens = 36*14/13.5; cd.shift_y = (2.075-1.7)/13.5
sc.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices()
for d in pr.devices: d.use = True
sc.cycles.device = 'GPU'; sc.cycles.samples = spp; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6; sc.render.resolution_x = 2400; sc.render.resolution_y = 1680
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .55; sc.render.image_settings.file_format = 'PNG'
for name, shut in (('gate-shut', True), ('gate-open', False)):
    for o in door: o.hide_render = not shut
    spill.hide_render = shut; sc.render.filepath = f'{out}/{name}.png'; bpy.ops.render.render(write_still=True); print('SAVED', name)
