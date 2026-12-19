import sys; sys.path.insert(0, '/home/claude/models')
from common import *
import math, random
reset()
random.seed(3)
M = lambda n, c, r=0.8, me=0.0: mat(n, srgb(c), r, me)
def finish(o, name):
    o.name = name
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    for p in o.data.polygons: p.use_smooth = True
    return o
def J(name, objs): return finish(join(name, objs), name)
out = []
def place(o, x): o.location.x += x; return o
# Items sit on the origin (their base at z=0), front toward -Y; sizes in metres.

# 1 fabric bolt lying on its side: a roll with a spiral end
roll = lathe('r', [(0, -0.3), (0.15, -0.3), (0.16, -0.28), (0.16, 0.28), (0.15, 0.3), (0, 0.3)], 20, M('fabric', '#c2410c', 0.9))
core = lathe('c', [(0, -0.31), (0.04, -0.31), (0.04, 0.31), (0, 0.31)], 10, M('cardboard', '#b08a5a'))
roll = join('fabric_bolt', [roll, core]); roll.rotation_euler[1] = math.pi / 2; roll.location.z = 0.16
out.append(finish(roll, 'fabric_bolt'))
# 2 a shirt on a hanger, for the back wall (hangs from z=0 down)
sh = box('shirt', (0.46, 0.04, 0.62), (0, 0, -0.43), M('cloth', '#15803d', 0.95), 0.02)
shoulders = box('shoulders', (0.74, 0.03, 0.2), (0, 0.004, -0.22), M('cloth', '#15803d', 0.95), 0.012)
sl = [shoulders]
hook = tube_along('hook', [(0, 0, 0.0), (0, 0, -0.06), (-0.22, 0, -0.12), (0.22, 0, -0.12), (0, 0, -0.06)], 0.008, M('hanger', '#3b2a20'))
out.append(J('shirt', [sh] + sl + [hook]))
# 3 a woven basket heaped with produce (the produce is its own part, coloured per stall)
bas = lathe('b', [(0, 0), (0.2, 0.0), (0.3, 0.08), (0.32, 0.18), (0.3, 0.2), (0.28, 0.12), (0, 0.06)], 20, M('basket', '#c9a46a', 0.95))
out.append(finish(bas, 'basket'))
heap = []
for k in range(14):
    a = random.random() * 2 * math.pi; rr = random.random() ** 0.5 * 0.22
    z = 0.16 + (0.22 - rr) * 0.45 + random.random() * 0.02
    f = lathe('f', [(0, 0.06), (0.045, 0.045), (0.06, 0), (0.045, -0.045), (0, -0.06)], 8, M('produce', '#e85d04', 0.6))
    f.location = (rr * math.cos(a), rr * math.sin(a), z); heap.append(f)
out.append(J('produce', heap))
# 4 a bottle of palm oil with a cap
bt = lathe('bt', [(0, 0), (0.07, 0), (0.075, 0.02), (0.075, 0.2), (0.05, 0.26), (0.025, 0.3), (0.025, 0.34), (0, 0.34)], 14, M('bottle', '#b5541e', 0.15))
cap = lathe('cp', [(0, 0.33), (0.03, 0.33), (0.03, 0.37), (0, 0.37)], 10, M('cap', '#1f2937', 0.5))
out.append(J('bottle', [bt, cap]))
# 5 a carved figure: a standing figure on a base
base = lathe('cb', [(0, 0), (0.11, 0), (0.11, 0.04), (0, 0.04)], 12, M('carving', '#6f4a2a', 0.7))
body = lathe('cf', [(0, 0.04), (0.07, 0.04), (0.08, 0.12), (0.06, 0.24), (0.075, 0.32), (0.05, 0.37), (0.06, 0.42), (0.065, 0.48), (0.04, 0.52), (0, 0.53)], 12, M('carving', '#6f4a2a', 0.7))
out.append(J('carving', [base, body]))
# 6 a framed picture for the wall (centred, facing -Y)
fr = box('frame', (0.9, 0.06, 0.7), (0, 0, 0), M('frame', '#5b3a1f'), 0.015)
cv = box('canvas', (0.76, 0.02, 0.56), (0, -0.03, 0), M('canvas', '#0f766e', 0.9))
sun = lathe('sun', [(0, 0.005), (0.09, 0.005), (0.09, -0.005), (0, -0.005)], 16, M('paint', '#f4c542', 0.9))
sun.rotation_euler[0] = math.pi / 2; sun.location = (0.15, -0.045, 0.08)
hill = box('hill', (0.76, 0.01, 0.18), (0, -0.045, -0.19), M('paint2', '#c2410c', 0.9))
out.append(J('picture', [fr, cv, sun, hill]))
# 7 a phone on a little stand, and a radio
ph = box('phone', (0.09, 0.012, 0.18), (0, 0, 0.11), M('device', '#1f2937', 0.4, 0.3), 0.006)
scr = box('screen', (0.08, 0.004, 0.16), (0, -0.007, 0.11), M('screen', '#38bdf8', 0.2))
stand = box('stand', (0.1, 0.06, 0.02), (0, 0.02, 0.01), M('device', '#1f2937', 0.4, 0.3), 0.005)
out.append(J('phone', [ph, scr, stand]))
rad = box('radio', (0.34, 0.12, 0.2), (0, 0, 0.1), M('device', '#1f2937', 0.4, 0.3), 0.02)
gr = []
for sx in (-1, 1):
    g = lathe('spk', [(0, 0.005), (0.055, 0.005), (0.055, -0.005), (0, -0.005)], 14, M('grille', '#9ca3af', 0.6, 0.5))
    g.rotation_euler[0] = math.pi / 2; g.location = (sx * 0.09, -0.062, 0.09); gr.append(g)
ant = tube_along('ant', [(0.12, 0.02, 0.2), (0.18, 0.02, 0.42)], 0.006, M('grille', '#9ca3af', 0.6, 0.5))
out.append(J('radio', [rad] + gr + [ant]))
# 8 a cosmetics jar with a lid, and a tall perfume bottle
jar = lathe('jar', [(0, 0), (0.07, 0), (0.075, 0.01), (0.075, 0.09), (0, 0.09)], 16, M('jar', '#f3e9d2', 0.3))
lid = lathe('lid', [(0, 0.09), (0.078, 0.09), (0.078, 0.12), (0, 0.12)], 16, M('lid', '#be185d', 0.4))
out.append(J('jar', [jar, lid]))
pf = lathe('pf', [(0, 0), (0.045, 0), (0.05, 0.02), (0.05, 0.14), (0.02, 0.16), (0.02, 0.18), (0, 0.18)], 12, M('glass', '#f9a8d4', 0.1))
pc = lathe('pcap', [(0, 0.18), (0.028, 0.18), (0.028, 0.23), (0, 0.24)], 10, M('gold', '#c9a227', 0.3, 0.9))
out.append(J('perfume', [pf, pc]))
# 9 a book (cover coloured per stall, pages cream)
cov = box('cover', (0.32, 0.24, 0.05), (0, 0, 0.025), M('cover', '#1e3a8a', 0.7), 0.004)
pages = box('pages', (0.3, 0.225, 0.042), (0.008, 0, 0.025), M('pages', '#f5ecd7', 0.9))
out.append(J('book', [cov, pages]))
# 10 a clay pot and a rolled woven mat
pot = lathe('pot', [(0, 0), (0.12, 0), (0.22, 0.1), (0.26, 0.22), (0.22, 0.34), (0.12, 0.4), (0.13, 0.44), (0.1, 0.44), (0.09, 0.4), (0, 0.38)], 20, M('clay', '#9a3412', 0.85))
out.append(finish(pot, 'pot'))
mat_r = lathe('mat', [(0, -0.45), (0.17, -0.45), (0.18, -0.43), (0.18, 0.43), (0.17, 0.45), (0, 0.45)], 16, M('weave', '#d9b77c', 0.95))
bands = [lathe('band', [(0.181, z - 0.02), (0.185, z), (0.181, z + 0.02)], 16, M('weave2', '#9a3412', 0.9)) for z in (-0.25, 0.25)]
mr = join('mat', [mat_r] + bands); mr.rotation_euler[1] = math.pi / 2; mr.location.z = 0.18
out.append(finish(mr, 'mat'))
# 11 a wooden crate of goods
cr = box('crate', (0.6, 0.45, 0.32), (0, 0, 0.16), M('crate', '#b98a55', 0.9), 0.01)
sl2 = [box('slat', (0.62, 0.47, 0.04), (0, 0, z), M('slat', '#8a6038', 0.9), 0.005) for z in (0.06, 0.26)]
out.append(J('crate', [cr] + sl2))

export('/home/claude/models/out/goods.glb', out)

# a picture: the goods laid out on two tables
for o in out: o.hide_render = True
def show(name, x, y, z=0.8, rot=0, col=None):
    o = bpy.data.objects[name].copy(); o.data = bpy.data.objects[name].data.copy(); link(o)
    o.hide_render = False; o.location = (x, y, z); o.rotation_euler[2] = rot
    if col:
        for i, m in enumerate(o.data.materials):
            if m and m.name.split('.')[0] in ('fabric', 'cloth', 'produce', 'cover', 'canvas'):
                o.data.materials[i] = mat('show' + col, srgb(col), 0.8)
box('table', (4.4, 1.2, 0.8), (0, 0, 0.4), M('tbl', '#a06a3c'), 0.02)
box('wall', (4.4, 0.06, 1.8), (0, 0.75, 1.7), M('wl', '#d8c3a0'), 0.01)
for i, c in enumerate(['#c2410c', '#15803d', '#7c3aed']): show('fabric_bolt', -2.0 + i * 0.34, -0.1, 0.8, math.pi / 2, c)
for i, c in enumerate(['#0369a1', '#f4c542', '#be185d']): show('shirt', -1.6 + i * 0.85, 0.7, 2.45, 0, c)
for i, c in enumerate(['#e85d04', '#2d6a4f', '#ffba08']):
    show('basket', -1.0 + i * 0.68, -0.25); show('produce', -1.0 + i * 0.68, -0.25, 0.8, 0, c)
for i in range(3): show('bottle', -1.0 + i * 0.17, 0.4)
show('carving', 1.0, 0.3); show('carving', 1.2, 0.36)
show('picture', 1.15, 0.7, 2.25)
show('radio', 1.55, -0.25); show('phone', 1.05, -0.3); show('phone', 1.2, -0.32)
show('jar', 0.15, 0.3); show('jar', 0.32, 0.25); show('perfume', 0.48, 0.32)
for k, c in enumerate(['#1e3a8a', '#be185d', '#15803d']): show('book', -0.35, 0.3, 0.8 + k * 0.05, 0.12 * k, c)
show('pot', -2.6, -0.5, 0); show('mat', 2.55, -0.6, 0, 0.3); show('crate', 2.6, 0.2, 0)
render_setup((0.0, -5.6, 2.3), (0, 0, 1.1), samples=64, res=(1280, 720))
render('/home/claude/models/out/set4-goods.png')
