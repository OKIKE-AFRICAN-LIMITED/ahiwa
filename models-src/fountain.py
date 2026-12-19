import sys; sys.path.insert(0, '/home/claude/models')
from common import *
import math
reset()
SEG = 48
stone = mat('stone', srgb('#d8cbb2'), 0.9)
stone_dark = mat('stone_dark', srgb('#b9a98c'), 0.92)
tile = mat('teal_tile', srgb('#0f766e'), 0.35)
brass = mat('brass', srgb('#c9a227'), 0.35, 0.9)
water = mat('water', srgb('#3a9ec2'), 0.05, 0, alpha=0.75, transmission=0.6)
water_fall = mat('water_fall', srgb('#d9f2ff'), 0.05, 0, alpha=0.45, transmission=0.8)

parts = []
# a wide low step to stand on
parts.append(lathe('step', [(0, 0), (2.85, 0), (2.85, 0.12), (2.75, 0.16), (0, 0.16)], SEG, stone_dark, smooth=False))
# the basin wall: outer face with a moulded base and a rounded rim, inner face
wall = [(2.3, 0.16), (2.42, 0.18), (2.42, 0.26), (2.32, 0.30), (2.3, 0.56), (2.36, 0.60), (2.38, 0.66), (2.36, 0.71),
        (2.3, 0.74), (2.18, 0.75), (2.06, 0.74), (2.02, 0.70), (2.02, 0.40)]
parts.append(lathe('basin', wall, SEG, stone))
# a band of teal tiles round the outside
parts.append(lathe('tiles', [(2.305, 0.34), (2.315, 0.34), (2.315, 0.52), (2.305, 0.52)], SEG, tile, smooth=False))
# the floor of the pool
parts.append(lathe('pool_floor', [(0, 0.40), (2.02, 0.40)], SEG, tile, smooth=False))
# the pedestal: a turned column with mouldings
ped = [(0.62, 0.40), (0.62, 0.52), (0.5, 0.58), (0.42, 0.66), (0.44, 0.72), (0.34, 0.78), (0.28, 0.95), (0.25, 1.25),
       (0.27, 1.40), (0.34, 1.46), (0.34, 1.52), (0.28, 1.56)]
parts.append(lathe('pedestal', ped, 32, stone))
# the big bowl, with a thick lip
bowl = [(0.28, 1.56), (0.45, 1.58), (0.75, 1.66), (0.98, 1.80), (1.12, 1.95), (1.16, 2.02), (1.12, 2.07), (1.04, 2.06),
        (0.98, 2.0), (0.9, 1.97), (0, 1.97)]
parts.append(lathe('bowl', bowl, SEG, stone))
# the second, smaller tier
ped2 = [(0.2, 1.97), (0.2, 2.05), (0.15, 2.12), (0.13, 2.35), (0.17, 2.42), (0.17, 2.47)]
parts.append(lathe('pedestal2', ped2, 24, stone))
bowl2 = [(0.17, 2.47), (0.35, 2.52), (0.5, 2.62), (0.54, 2.68), (0.5, 2.72), (0.44, 2.69), (0, 2.69)]
parts.append(lathe('bowl2', bowl2, 32, stone))
# a brass spout on top
spout = [(0.09, 2.69), (0.1, 2.74), (0.06, 2.82), (0.07, 2.9), (0.04, 2.97), (0, 2.99)]
parts.append(lathe('spout', spout, 16, brass))
stone_obj = join('fountain_stone', parts)

# water, kept as separate meshes so the site can animate them
pool = lathe('water_pool', [(0, 0.62), (2.03, 0.62)], SEG, water, smooth=False)
bwat = lathe('water_bowl', [(0, 2.01), (1.0, 2.01)], SEG, water, smooth=False)
b2wat = lathe('water_bowl2', [(0, 2.66), (0.46, 2.66)], 32, water, smooth=False)
# curtains of water falling from each lip, bowing outwards as they drop
def curtain(r0, z0, r1, z1, n=10):
    pts = []
    for i in range(n + 1):
        t = i / n
        r = r0 + (r1 - r0) * (1 - (1 - t) ** 2)
        z = z0 + (z1 - z0) * t * t * 0.35 + (z1 - z0) * t * 0.65
        pts.append((r, z))
    return pts
fall1 = lathe('water_fall', curtain(1.17, 2.03, 1.42, 0.62), SEG, water_fall)
fall2 = lathe('water_fall2', curtain(0.55, 2.68, 0.78, 2.0), 32, water_fall)
# the jet rising from the spout and opening like an umbrella
jet = [(0.03, 2.98), (0.035, 3.3), (0.045, 3.42), (0.07, 3.46), (0.12, 3.44), (0.2, 3.36), (0.3, 3.18), (0.38, 2.96), (0.43, 2.74)]
jet_o = lathe('water_jet', jet, 24, water_fall)
waters = [pool, bwat, b2wat, fall1, fall2, jet_o]
export('/home/claude/models/out/fountain.glb', [stone_obj] + waters)

render_water('water_fall'); render_water('water', streaks=False, color='#2f8fb5')
render_stone('stone', '#d8cbb2'); render_stone('stone_dark', '#b9a98c')
render_setup((6.2, -6.0, 3.0), (0, 0, 1.3), samples=64)
render('/home/claude/models/out/fountain.png')
