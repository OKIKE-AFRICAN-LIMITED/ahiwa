import sys; sys.path.insert(0, '/home/claude/models')
from common import *
import math
mode = sys.argv[-1]
reset()
O = '/home/claude/models/out/'
def imp(path, loc=(0, 0, 0), rot=0):
    bpy.ops.import_scene.gltf(filepath=O + path)
    objs = list(bpy.context.selected_objects)
    for o in objs:
        if o.parent is None:
            o.location = Vector(loc) + o.location; o.rotation_euler[2] += rot
    return objs
imp('fountain.glb')
for k in range(4):
    a = k / 4 * 2 * math.pi + math.pi / 4
    imp('street-lamp.glb', (4.2 * math.cos(a), 4.2 * math.sin(a), 0), a + math.pi / 2)
for k in range(8):
    a = k / 8 * 2 * math.pi
    imp('bollard-lamp.glb', (3.4 * math.cos(a), 3.4 * math.sin(a), 0))
# a string of paper lanterns between two lamps
for k in range(7):
    t = (k + 1) / 8
    x = -5.5 + 11 * t
    imp('paper-lantern.glb', (x, 5.2, 3.2 - 0.6 * math.sin(t * math.pi)))
for m in bpy.data.materials:
    if m.name.startswith('water_fall') or m.name == 'water_fall': render_water(m.name)
    elif m.name.startswith('water'): render_water(m.name, streaks=False, color='#2f8fb5')
    elif m.name.startswith('stone_dark'): render_stone(m.name, '#b9a98c')
    elif m.name.startswith('stone'): render_stone(m.name, '#d8cbb2')
if mode == 'dusk':
    for m in bpy.data.materials:
        b = m.node_tree.nodes.get('Principled BSDF') if m.use_nodes else None
        if b and m.name.startswith(('lamp_glow', 'lantern_paper')):
            b.inputs['Emission Strength'].default_value *= 3
    render_setup((9.5, -9.0, 4.2), (0, 0, 1.6), samples=96, world=(0.08, 0.07, 0.16))
    bpy.data.objects['sun'].data.energy = 0.25
    bpy.data.objects['sun'].data.color = (1.0, 0.55, 0.35)
    for o in [o for o in bpy.data.objects if 'glass' in o.name]:
        ld = bpy.data.lights.new('pl', 'POINT'); ld.energy = 40; ld.color = (1, 0.75, 0.4)
        pl = link(bpy.data.objects.new('pl', ld)); pl.location = o.matrix_world @ o.data.vertices[0].co + Vector((0, 0, 0.05))
else:
    render_setup((9.5, -9.0, 4.2), (0, 0, 1.6), samples=64)
render(O + f'set1-{mode}.png')
