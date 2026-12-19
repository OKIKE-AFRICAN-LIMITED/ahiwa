import sys; sys.path.insert(0, '/home/claude/models')
from common import *
import math
reset()
O = '/home/claude/models/out/'
def imp(path, loc=(0, 0, 0), rot=0):
    bpy.ops.import_scene.gltf(filepath=O + path)
    for o in list(bpy.context.selected_objects):
        if o.parent is None:
            o.location = Vector(loc); o.rotation_euler[2] = rot
def tex_mat(name, kind, c1, c2, scale):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = 0.9
    if kind == 'brick':
        t = nt.nodes.new('ShaderNodeTexBrick'); t.inputs['Scale'].default_value = scale
        t.inputs['Color1'].default_value = (*srgb(c1), 1); t.inputs['Color2'].default_value = (*srgb(c2), 1)
        t.inputs['Mortar'].default_value = (*[x * 0.6 for x in srgb(c2)], 1); t.inputs['Mortar Size'].default_value = 0.015
        nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    elif kind == 'voronoi':
        t = nt.nodes.new('ShaderNodeTexVoronoi'); t.inputs['Scale'].default_value = scale
        r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = (*srgb(c2), 1); r.color_ramp.elements[1].color = (*srgb(c1), 1)
        r.color_ramp.elements[0].position = 0.0; r.color_ramp.elements[1].position = 0.12
        nt.links.new(t.outputs['Distance'], r.inputs['Fac']); nt.links.new(r.outputs['Color'], b.inputs['Base Color'])
    else:
        t = nt.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = 12
        r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = (*srgb(c2), 1); r.color_ramp.elements[1].color = (*srgb(c1), 1)
        nt.links.new(t.outputs['Fac'], r.inputs['Fac']); nt.links.new(r.outputs['Color'], b.inputs['Base Color'])
        bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.5
        nt.links.new(t.outputs['Fac'], bump.inputs['Height']); nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
    return m
L = 26
def slab(name, y0, y1, h, m):
    o = box(name, (L, y1 - y0, h), (0, (y0 + y1) / 2, h / 2), m); return o
pav = tex_mat('pav', 'voronoi', '#9c8f80', '#6e6255', 4)
kerb = mat('kerb', srgb('#8a7a66'), 0.9)
grass = tex_mat('grass', 'noise', '#6f9a3a', '#4c7a2a', 30)
side = tex_mat('side', 'brick', '#d8cdbd', '#c4b7a5', 3)
for sgn in (1, -1):
    slab('kerb', 2.5 * sgn if sgn > 0 else -2.65, 2.65 if sgn > 0 else -2.5, 0.09, kerb)
    slab('verge', 2.65 if sgn > 0 else -3.65, 3.65 if sgn > 0 else -2.65, 0.06, grass)
    slab('kerb2', 3.65 if sgn > 0 else -3.75, 3.75 if sgn > 0 else -3.65, 0.08, kerb)
    slab('side', 3.75 if sgn > 0 else -5.15, 5.15 if sgn > 0 else -3.75, 0.05, side)
slab('road', -2.5, 2.5, 0.02, pav)
# stalls both sides, with simple striped awnings, back walls and signs for the picture
cols = ['#c2410c', '#15803d', '#0369a1', '#be185d', '#f4c542']
for i, x in enumerate((-8, 0, 8)):
    for sgn in (1, -1):
        y = 7 * sgn
        imp('stall-frame.glb', (x, y, 0), 0 if sgn > 0 else math.pi)
        c = cols[(i + (sgn > 0)) % len(cols)]
        aw = mat(f'aw{i}{sgn}', srgb(c), 0.9)
        bpy.ops.mesh.primitive_plane_add(size=1, location=(x, y - sgn * 0.2, 3.05))
        p = bpy.context.active_object; p.scale = (4.7, 3.2, 1); p.rotation_euler[0] = sgn * math.atan2(0.4, 2.5); p.data.materials.append(aw)
        box('wall', (4.05, 0.08, 2.9), (x, y + sgn * 1.03, 1.62), mat('wallw', srgb('#c9a37a'), 0.9))
        box('sign', (3.6, 0.07, 0.8), (x, y - sgn * 1.55, 3.25), mat(f'sign{i}{sgn}', srgb('#3b2416'), 0.8))
        box('cloth', (3.6, 0.62, 0.02), (x, y - sgn * 1.32, 0.75), aw)
# short lamps on the verges and a street lamp on each sidewalk
for x in (-11, -5.5, 0, 5.5, 11):
    for sgn in (1, -1):
        imp('bollard-lamp.glb', (x + (0 if sgn > 0 else 2.75), 3.15 * sgn, 0.06))
imp('street-lamp.glb', (-4, 4.6, 0.05), math.pi)
imp('street-lamp.glb', (4, -4.6, 0.05), 0)
for m in bpy.data.materials:
    if m.name.startswith('concrete'): render_stone(m.name, '#b8aa98', 20, 0.2)
render_setup((-17, -2.2, 5.2), (4, 0.3, 1.0), samples=64, ground=True)
render(O + 'set2-street.png')
