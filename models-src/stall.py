import sys; sys.path.insert(0, '/home/claude/models')
from common import *
import math
reset()
post_m = mat('wood_post', srgb('#7a4a2a'), 0.85)
counter_m = mat('wood_counter', srgb('#a06a3c'), 0.8)
trim_m = mat('wood_trim', srgb('#5b3720'), 0.85)
conc = mat('concrete', srgb('#b8aa98'), 0.95)
crate_m = mat('wood_crate', srgb('#b98a55'), 0.9)
sack_m = mat('sack', srgb('#cdb58a'), 1.0)
iron = mat('iron', srgb('#2a2a2a'), 0.6, 0.7)

# three.js stall space: x across, y up, z toward the walkway. Blender: (x, -z3, y3).
def B(x, y3, z3): return (x, -z3, y3)
def bx(name, size3, at3, m, bevel=0.012):
    sx, sy, sz = size3
    return box(name, (sx, sz, sy), B(*at3), m, bevel=bevel)

W = 4.2; PX = W / 2 - 0.07; BZ = -1.05; FZ = 1.45; BT = 3.1; FT = 2.7
parts = {'concrete': [], 'wood_post': [], 'wood_trim': [], 'wood_counter': [], 'detail': []}
# platform with a rounded front edge and a step down to the walkway
parts['concrete'].append(bx('plat', (4.6, 0.16, 3.0), (0, 0.08, 0.1), conc, 0.03))
parts['concrete'].append(bx('step', (3.2, 0.08, 0.34), (0, 0.04, 1.77), conc, 0.02))
# posts: base block, chamfered shaft, cap
for x in (-PX, PX):
    for z, top in ((BZ, BT), (FZ, FT)):
        h = top - 0.16
        parts['wood_trim'].append(bx('pbase', (0.2, 0.18, 0.2), (x, 0.25, z), trim_m, 0.02))
        parts['wood_post'].append(bx('post', (0.13, h - 0.1, 0.13), (x, 0.16 + 0.09 + (h - 0.1) / 2, z), post_m, 0.025))
        parts['wood_trim'].append(bx('pcap', (0.18, 0.06, 0.18), (x, top - 0.02, z), trim_m, 0.015))
# beams
parts['wood_post'].append(bx('fbeam', (W + 0.1, 0.15, 0.15), (0, FT + 0.02, FZ), post_m, 0.02))
parts['wood_post'].append(bx('bbeam', (W + 0.1, 0.15, 0.15), (0, BT + 0.02, BZ), post_m, 0.02))
for x in (-PX, PX):
    parts['wood_post'].append(beam('sbeam', B(x, BT + 0.02, BZ - 0.1), B(x, FT + 0.02, FZ + 0.1), 0.12, post_m))
# knee braces under the front and back beams, and from the posts to the side beams
for z, top in ((FZ, FT), (BZ, BT)):
    for sgn in (-1, 1):
        parts['wood_post'].append(beam('brace', B(sgn * PX, top - 0.5, z), B(sgn * (PX - 0.45), top - 0.05, z), 0.08, post_m))
# counter: a frame of rails and legs with panels between
CZ = 0.9; CY0 = 0.16; CY1 = 1.0
for x in (-1.95, -0.65, 0.65, 1.95):
    parts['wood_trim'].append(bx('leg', (0.1, CY1 - CY0, 0.1), (x, (CY0 + CY1) / 2, CZ + 0.36), trim_m, 0.015))
parts['wood_trim'].append(bx('rail_top', (4.0, 0.1, 0.08), (0, CY1 - 0.06, CZ + 0.38), trim_m, 0.015))
parts['wood_trim'].append(bx('rail_bot', (4.0, 0.12, 0.08), (0, CY0 + 0.08, CZ + 0.38), trim_m, 0.015))
for xc in (-1.3, 0, 1.3):
    parts['wood_counter'].append(bx('panel', (1.18, CY1 - CY0 - 0.24, 0.05), (xc, (CY0 + CY1) / 2, CZ + 0.35), counter_m, 0.01))
parts['wood_counter'].append(bx('cbody', (3.98, CY1 - CY0, 0.7), (0, (CY0 + CY1) / 2, CZ - 0.02), counter_m, 0.01))
# a crate and sacks under the back shelf (near stalls only)
for x in (-1.55, 1.2):
    c = bx('crate', (0.55, 0.38, 0.42), (x, 0.16 + 0.19, -0.7), crate_m, 0.01); parts['detail'].append(c)
    for dy in (0.1, 0.27):
        parts['detail'].append(bx('slat', (0.57, 0.05, 0.44), (x, 0.16 + dy, -0.7), trim_m, 0.005))
def sack(x, z, h):
    prof = [(0, 0), (0.17, 0.0), (0.2, 0.06), (0.21, h * 0.5), (0.17, h * 0.85), (0.08, h), (0.1, h + 0.06), (0, h + 0.08)]
    s = lathe('sack', prof, 12, sack_m)
    for v in s.data.vertices: v.co.x *= 1.0; v.co.y *= 0.8
    s.location = B(x, 0.16, z)
    return s
parts['detail'] += [sack(-0.6, -0.65, 0.42), sack(-0.2, -0.75, 0.36), sack(0.45, -0.68, 0.4)]

out = []
for name, objs in parts.items():
    if not objs: continue
    o = join(f'stall_{name}', objs)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    out.append(o)
export('/home/claude/models/out/stall-frame.glb', out)
