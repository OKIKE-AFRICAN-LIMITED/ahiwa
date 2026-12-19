import sys; sys.path.insert(0, '/home/claude/models')
from common import *
from mathutils import Matrix
import math
reset()
bpy.ops.import_scene.gltf(filepath='/home/claude/models/out/people.glb')
SRC = {o.name.split('.')[0]: o for o in bpy.context.selected_objects if o.type == 'MESH'}
for o in SRC.values(): o.hide_render = True; o.hide_viewport = True
C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))  # three -> blender
Ci = C.inverted()
def T(x, y, z): return Matrix.Translation((x, y, z))
def S(x, y, z): return Matrix.Diagonal((x, y, z, 1))
def R(axis, a): return Matrix.Rotation(a, 4, axis)
def limb(px, py, pz, swing, w, ln, d, roll=0):
    m = T(px, py, pz)
    if roll: m = m @ R('Z', roll)
    return m @ R('X', swing) @ T(0, -ln / 2, 0) @ S(w, ln, d)
def boxm(x, y, z, w, h, d): return T(x, y, z) @ S(w, h, d)
mats = {}
def colmat(hexc):
    if hexc not in mats: mats[hexc] = mat('c' + hexc, srgb(hexc), 0.85)
    return mats[hexc]
def put(name, M3, base, hexc):
    src = SRC[name]
    o = src.copy(); o.data = src.data.copy(); o.hide_render = False; o.hide_viewport = False
    link(o)
    o.data.materials.clear(); o.data.materials.append(colmat(hexc))
    o.matrix_world = C @ base @ M3 @ Ci
def person(x, z, yaw, h, woman, top, bottom, skin, hat, hatc, swing=0.0, armL=0.0, armR=0.0, tray=None):
    base = T(x, 0, z) @ R('Y', yaw) @ S(h, h, h)
    put('leg', limb(-0.1, 0.86, 0, swing, 0.13, 0.84, 0.14), base, skin if woman else bottom)
    put('leg', limb(0.1, 0.86, 0, -swing, 0.13, 0.84, 0.14), base, skin if woman else bottom)
    if woman: put('skirt', boxm(0, 0.5, 0, 0.27, 0.76, 0.27), base, bottom)
    put('torso', boxm(0, 1.16, 0, 0.4, 0.6, 0.24) if woman else boxm(0, 1.08, 0, 0.44, 0.76, 0.26), base, top)
    put('arm', limb(-0.235, 1.43, 0, armL, 0.1, 0.62, 0.11, -0.06), base, skin)
    put('arm', limb(0.235, 1.43, 0, armR, 0.1, 0.62, 0.11, 0.06), base, skin)
    put('head', boxm(0, 1.6, 0, 0.13, 0.15, 0.13), base, skin)
    put('eyes', boxm(0, 1.6, 0, 0.13, 0.15, 0.13), base, '#1a1410')
    if hat == 'gele': put('gele', boxm(0, 1.73, -0.01, 0.2, 0.13, 0.18), base, hatc)
    elif hat == 'fila': put('fila', boxm(0.02, 1.73, 0, 0.13, 0.08, 0.13), base, hatc)
    else: put('hair', boxm(0, 1.645, 0.005, 0.138, 0.15, 0.138), base, '#1c1917')
    if tray:
        put('tray', boxm(0, 1.78, 0, 0.32, 0.05, 0.32), base, '#c8a16a')
        put('load', boxm(0, 1.84, 0, 0.26, 0.12, 0.26), base, tray)
person(-1.6, 0, 0.3, 1.0, True, '#c2410c', '#15803d', '#6b4430', 'gele', '#f4c542', 0.22, -2.85, 0.4, '#e85d04')
person(-0.5, 0.6, -0.4, 1.04, False, '#0369a1', '#1f2937', '#4a2e1f', 'fila', '#7c2d12', -0.4, 0.3, -0.3)
person(0.6, 0, 0.2, 0.97, True, '#7c3aed', '#f4c542', '#8a5a3c', 'gele', '#be185d', 0.0, 0.05, -2.4)
person(1.6, 0.5, -0.2, 1.02, False, '#fbf3e4', '#3f2a1d', '#5a3825', 'none', None, 0.3, -0.2, 0.2)
person(2.6, -0.2, 0.5, 0.95, True, '#0f766e', '#dc2626', '#3d2618', 'none', None, -0.22, 0.4, -0.4)
render_setup((0.9, -5.6, 1.5), (0.5, 0, 1.05), samples=64, res=(1280, 720))
render('/home/claude/models/out/set3-people.png')
