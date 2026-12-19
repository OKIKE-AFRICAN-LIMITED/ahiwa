import sys; sys.path.insert(0, '/home/claude/models')
from common import *
import math
reset()
green = mat('metal_green', srgb('#1f4d3a'), 0.45, 0.5)
gold = mat('brass', srgb('#c9a227'), 0.35, 0.9)
glow = mat('lamp_glow', srgb('#fff2c8'), 0.2, 0, emit=srgb('#ffcf70'), emit_strength=6)
paper = mat('lantern_paper', srgb('#d9342b'), 0.6, 0, emit=srgb('#ff5a3c'), emit_strength=2.5)
dark = mat('lantern_cap', srgb('#2b1d14'), 0.6)

def moved(o, d):
    o.location = d
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    bpy.ops.object.transform_apply(location=True)
    return o

# ---- street lamp (Z up): pole at the origin, arm reaching +Y, lantern hanging at y=0.92
p = []
p.append(lathe('plinth', [(0.0, 0), (0.24, 0), (0.24, 0.08), (0.2, 0.12), (0.2, 0.36), (0.16, 0.42), (0, 0.42)], 8, green, smooth=False))
pole = [(0.13, 0.42), (0.13, 0.48), (0.1, 0.54), (0.085, 0.6), (0.075, 1.2), (0.09, 1.26), (0.09, 1.32), (0.07, 1.38),
        (0.06, 3.7), (0.075, 3.76), (0.075, 3.82), (0.05, 3.9), (0.05, 4.18), (0.08, 4.22), (0.0, 4.28)]
p.append(lathe('pole', pole, 12, green))
pts = [(0, 0.06 + 0.86 * (i / 20), 4.12 + 0.12 * math.sin(i / 20 * math.pi) - 0.08 * (i / 20)) for i in range(21)]
p.append(tube_along('arm', pts, 0.028, green))
scroll = []
for i in range(25):
    a = i / 24 * 1.7 * math.pi
    r = 0.15 * (1 - i / 34)
    scroll.append((0, 0.3 + r * math.sin(a), 3.96 + r * math.cos(a)))
p.append(tube_along('scroll', scroll, 0.014, green))
p.append(tube_along('hook', [(0, 0.92, 4.1), (0, 0.92, 4.06)], 0.014, green))
LZ = 3.86
lan = []
lan.append(lathe('lcap', [(0, 0.22), (0.05, 0.21), (0.2, 0.12), (0.225, 0.1), (0.18, 0.09)], 6, green, smooth=False))
for k in range(6):
    a = k / 6 * 2 * math.pi + math.pi / 6
    lan.append(tube_along(f'post{k}', [(0.155 * math.cos(a), 0.155 * math.sin(a), -0.12), (0.18 * math.cos(a), 0.18 * math.sin(a), 0.1)], 0.011, green))
lan.append(lathe('lbase', [(0.17, -0.12), (0.1, -0.17), (0.04, -0.2), (0.02, -0.26), (0, -0.28)], 6, green, smooth=False))
lan_j = moved(join('lantern_frame', lan), (0, 0.92, LZ))
p.append(lan_j)
body = join('lamp_body', p)
glass = moved(lathe('lamp_glass', [(0, -0.12), (0.15, -0.12), (0.172, 0.09), (0, 0.09)], 6, glow, smooth=False), (0, 0.92, LZ))
export('/home/claude/models/out/street-lamp.glb', [body, glass])

# ---- short lamp for grass verges (bollard), 0.9 m tall, glow band near the top
b = []
b.append(lathe('bbase', [(0, 0), (0.16, 0), (0.16, 0.05), (0.12, 0.09), (0.1, 0.12), (0.1, 0.66), (0.12, 0.68), (0.0, 0.68)], 16, green))
b.append(lathe('bcap', [(0.0, 0.84), (0.14, 0.84), (0.15, 0.86), (0.12, 0.9), (0.05, 0.93), (0, 0.94)], 16, green))
for k in range(4):
    a = k / 4 * 2 * math.pi
    b.append(tube_along(f'bpost{k}', [(0.1 * math.cos(a), 0.1 * math.sin(a), 0.68), (0.1 * math.cos(a), 0.1 * math.sin(a), 0.84)], 0.012, green))
bol = join('bollard_body', b)
bglass = lathe('bollard_glass', [(0, 0.68), (0.085, 0.68), (0.085, 0.84), (0, 0.84)], 16, glow, smooth=False)
export('/home/claude/models/out/bollard-lamp.glb', [bol, bglass])

# ---- paper lantern: ribbed body, dark caps and a tassel, ~0.5 m tall, centred
prof = []
for i in range(13):
    t = i / 12
    z = -0.2 + 0.4 * t
    prof.append((0.07 + 0.15 * math.sin(t * math.pi), z))
body_l = lathe('paper', prof, 16, paper)
ribs = []
for k in range(8):
    a = k / 8 * 2 * math.pi
    ribs.append(tube_along(f'rib{k}', [(((0.07 + 0.15 * math.sin(t / 12 * math.pi)) + 0.004) * math.cos(a), ((0.07 + 0.15 * math.sin(t / 12 * math.pi)) + 0.004) * math.sin(a), -0.2 + 0.4 * t / 12) for t in range(13)], 0.006, dark))
ribs.append(lathe('ltop', [(0, 0.24), (0.08, 0.24), (0.085, 0.2), (0.0, 0.2)], 12, dark, smooth=False))
ribs.append(lathe('lbot', [(0, -0.2), (0.085, -0.2), (0.08, -0.24), (0, -0.24)], 12, dark, smooth=False))
ribs.append(lathe('tassel', [(0, -0.24), (0.025, -0.26), (0.03, -0.38), (0, -0.4)], 8, mat('tassel', srgb('#f2c14e'), 0.7)))
lframe = join('paper_lantern_frame', ribs)
export('/home/claude/models/out/paper-lantern.glb', [body_l, lframe])

