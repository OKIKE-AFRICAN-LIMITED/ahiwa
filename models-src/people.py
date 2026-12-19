import sys; sys.path.insert(0, '/home/claude/models')
from common import *
import math, bmesh
reset()
# Every part is built to fill a unit box centred on the origin (three.js: x across,
# y up, z forward). In Blender that is x across, z up, -y forward.
def pm(name): return mat(name, (0.8, 0.8, 0.8), 0.85)

def lathe_ell(name, profile, seg, sx=1.0, sy=1.0, m=None):
    o = lathe(name, profile, seg, m)
    for v in o.data.vertices:
        v.co.x *= sx; v.co.y *= sy
    return o

def finish(o):
    first = next((m for m in o.data.materials if m), None)
    o.data.materials.clear()
    if first: o.data.materials.append(first)
    for p in o.data.polygons: p.material_index = 0
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    for p in o.data.polygons: p.use_smooth = True
    return o

parts = []
# leg: thigh to ankle, round and tapering, with a foot pointing forward at the bottom
leg = lathe_ell('leg', [(0.0, 0.5), (0.46, 0.5), (0.5, 0.42), (0.46, 0.1), (0.36, -0.12), (0.4, -0.22), (0.3, -0.4), (0.26, -0.44), (0.0, -0.44)], 12, 1, 1, pm('leg'))
foot = lathe_ell('foot', [(0, 0.06), (0.3, 0.06), (0.34, 0.0), (0.3, -0.05), (0, -0.06)], 12, 1.0, 1.9, None)
foot.location = (0, -0.22, -0.44)
leg = join('leg', [leg, foot]); finish(leg); parts.append(leg)
# wrapper skirt: flares to the hem, with soft folds
prof = [(0.0, 0.5), (0.72, 0.5), (0.74, 0.3), (0.82, 0.0), (0.92, -0.3), (1.0, -0.48), (0.96, -0.5), (0.0, -0.5)]
sk = lathe('skirt', prof, 24, pm('skirt'))
for v in sk.data.vertices:
    a = math.atan2(v.co.y, v.co.x); r = math.hypot(v.co.x, v.co.y)
    if r > 0.01:
        k = 1 + 0.04 * math.sin(a * 9) * (0.5 - v.co.z)
        v.co.x *= k; v.co.y *= k
finish(sk); parts.append(sk)
# torso: waist, chest and shoulders, flatter front to back, a neck on top
tor = lathe_ell('torso', [(0.0, -0.5), (0.42, -0.5), (0.44, -0.3), (0.46, 0.0), (0.5, 0.25), (0.52, 0.36), (0.48, 0.44), (0.3, 0.49), (0.16, 0.5), (0.0, 0.5)], 20, 1.0, 1.0, pm('torso'))
finish(tor); parts.append(tor)
# arm: shoulder to wrist, with a hand at the end
arm = lathe_ell('arm', [(0, 0.5), (0.42, 0.48), (0.5, 0.35), (0.4, 0.0), (0.34, -0.3), (0.3, -0.36), (0.36, -0.42), (0.34, -0.48), (0.0, -0.5)], 10, 1, 1, pm('arm'))
finish(arm); parts.append(arm)
# head: rounded, a little longer than wide, with a nose and ears
head = lathe_ell('head', [(0, 1.0), (0.45, 0.9), (0.85, 0.5), (1.0, 0.05), (0.92, -0.4), (0.68, -0.78), (0.35, -0.97), (0, -1.0)], 20, 0.95, 1.0, pm('head'))
nose = lathe_ell('nose', [(0, 0.16), (0.12, 0.1), (0.14, -0.08), (0, -0.14)], 8, 1, 1)
nose.location = (0, -0.93, -0.05)
ears = []
for sx in (-1, 1):
    e = lathe_ell('ear', [(0, 0.18), (0.12, 0.12), (0.12, -0.12), (0, -0.18)], 8, 0.5, 1)
    e.location = (sx * 0.93, 0.05, 0.0); ears.append(e)
head = join('head', [head, nose] + ears); finish(head); parts.append(head)
# gele: a tall wrapped head-tie with pleats fanning up at the back
gele = lathe_ell('gele', [(0.0, -0.5), (0.95, -0.5), (1.0, -0.2), (0.95, 0.15), (0.8, 0.45), (0.5, 0.6), (0.0, 0.62)], 24, 1.0, 1.0, pm('gele'))
for v in gele.data.vertices:
    a = math.atan2(v.co.y, v.co.x)
    lift = max(0.0, (v.co.z + 0.5)) * (0.55 if v.co.y > 0 else 0.15)  # rises at the back (+y)
    v.co.z += lift * 0.6 + 0.06 * math.sin(a * 10) * (v.co.z + 0.5)
finish(gele); parts.append(gele)
# fila: a soft round cap, folded to one side
fila = lathe_ell('fila', [(0.0, -0.5), (1.0, -0.5), (1.0, -0.1), (0.9, 0.3), (0.5, 0.5), (0.0, 0.5)], 18, 1, 1, pm('fila'))
for v in fila.data.vertices:
    if v.co.z > 0: v.co.x += 0.25 * v.co.z
finish(fila); parts.append(fila)
# short hair: a cap over the top and back of the head
hair = lathe_ell('hair', [(0.0, 0.62), (0.55, 0.55), (0.95, 0.2), (1.0, -0.15), (0.9, -0.5), (0.0, -0.5)], 18, 1, 1, pm('hair'))
for v in hair.data.vertices:
    if v.co.y < -0.3 and v.co.z < 0.1: v.co.z = 0.1 + (v.co.z - 0.1) * 0.3  # clear the face
finish(hair); parts.append(hair)
# tray: a wide woven dish
tray = lathe('tray', [(0.0, -0.5), (0.8, -0.5), (1.0, 0.2), (1.0, 0.5), (0.92, 0.3), (0.0, 0.0)], 20, pm('tray')); finish(tray); parts.append(tray)
# load: a heap of round fruit
balls = []
import random
random.seed(5)
for k in range(9):
    a = k / 9 * 2 * math.pi; rr = 0.55 if k < 7 else 0.1
    b = lathe_ell('fruit', [(0, 0.3), (0.22, 0.24), (0.3, 0.0), (0.22, -0.24), (0, -0.3)], 10, 1, 1)
    b.location = (rr * math.cos(a), rr * math.sin(a), -0.1 if k < 7 else 0.25 + 0.15 * (k % 2))
    balls.append(b)
load = join('load', balls); load.data.materials.clear(); load.data.materials.append(pm('load')); finish(load); parts.append(load)

# eyes: two dark dots on the front of the head (same unit space as the head)
eyes = []
for sx in (-1, 1):
    e = lathe_ell('eye', [(0, 0.11), (0.1, 0.07), (0.11, 0.0), (0.1, -0.07), (0, -0.11)], 8, 1, 0.6)
    e.location = (sx * 0.34, -0.86, 0.12); eyes.append(e)
ey = join('eyes', eyes); ey.data.materials.clear(); ey.data.materials.append(pm('eyes')); finish(ey); parts.append(ey)
export('/home/claude/models/out/people.glb', parts)
print('PARTS', [(p.name, len(p.data.polygons)) for p in parts])
