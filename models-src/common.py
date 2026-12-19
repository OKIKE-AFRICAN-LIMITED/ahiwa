import bpy, bmesh, math
from mathutils import Vector

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

MATS = {}
def mat(name, color, rough=0.8, metal=0.0, emit=None, emit_strength=0.0, alpha=1.0, transmission=0.0):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = emit_strength
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        m.blend_method = 'BLEND' if hasattr(m, 'blend_method') else None
    if transmission:
        b.inputs['Transmission Weight'].default_value = transmission
    MATS[name] = m
    return m

def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)

def link(obj):
    bpy.context.scene.collection.objects.link(obj)
    return obj

def lathe(name, profile, segments=32, material=None, close_top=False, smooth=True, angle=360):
    """profile: list of (r, z) going upward; spun round the Z axis."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rings = []
    for i in range(segments):
        a = (i / segments) * math.radians(angle)
        ring = [bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for r, z in profile]
        rings.append(ring)
    n = len(profile)
    for i in range(segments):
        j = (i + 1) % segments
        for k in range(n - 1):
            a, b, c, d = rings[i][k], rings[j][k], rings[j][k + 1], rings[i][k + 1]
            try: bm.faces.new((a, b, c, d))
            except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bm.to_mesh(me); bm.free()
    obj = link(bpy.data.objects.new(name, me))
    if material: me.materials.append(material)
    if smooth:
        for p in me.polygons: p.use_smooth = True
    uv_cyl(obj)
    return obj

def uv_cyl(obj):
    me = obj.data
    if not me.uv_layers: me.uv_layers.new()
    uv = me.uv_layers.active.data
    for poly in me.polygons:
        for li in poly.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co
            a = math.atan2(v.y, v.x) / (2 * math.pi) + 0.5
            uv[li].uv = (a * 4, v.z + math.hypot(v.x, v.y) * 0.5)

def box(name, size, loc, material=None, bevel=0.0, segs=1):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.active_object; o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        md = o.modifiers.new('bevel', 'BEVEL'); md.width = bevel; md.segments = segs
    if material: o.data.materials.append(material)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.cube_project(cube_size=1.0); bpy.ops.object.mode_set(mode='OBJECT')
    return o

def cyl(name, r, depth, loc, verts=12, material=None, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot)
    o = bpy.context.active_object; o.name = name
    if material: o.data.materials.append(material)
    return o

def tube_along(name, points, radius, material=None, sides=8):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'
    sp = cu.splines.new('POLY'); sp.points.add(len(points) - 1)
    for p, co in zip(sp.points, points): p.co = (*co, 1)
    cu.bevel_depth = radius; cu.bevel_resolution = max(1, sides // 4 - 1)
    cu.use_fill_caps = True
    o = link(bpy.data.objects.new(name, cu))
    if material: cu.materials.append(material)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.convert(target='MESH')
    return bpy.context.active_object

def join(name, objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    for o in objs:
        bpy.context.view_layer.objects.active = o
        for m in list(o.modifiers):
            bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.active_object; o.name = name
    return o

def export(path, objs):
    for o in objs: fix_normals(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True,
                              export_yup=True, export_texcoords=True, export_normals=True, export_materials='EXPORT')

def render_setup(cam_loc, look_at, res=(1280, 720), samples=48, sun=(0.9, 0.2, 0.6), ground=True, world=(0.75, 0.82, 0.95)):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.samples = samples; sc.cycles.device = 'CPU'
    sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = res
    w = bpy.data.worlds.new('w'); w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (*world, 1)
    w.node_tree.nodes['Background'].inputs[1].default_value = 0.9
    sc.world = w
    ld = bpy.data.lights.new('sun', 'SUN'); ld.energy = 3.5; ld.angle = 0.1
    ls = link(bpy.data.objects.new('sun', ld)); ls.rotation_euler = sun
    if ground:
        bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, 0))
        g = bpy.context.active_object; g.data.materials.append(mat('render_ground', srgb('#b5654a'), 0.95))
    cd = bpy.data.cameras.new('cam'); cd.lens = 40
    c = link(bpy.data.objects.new('cam', cd)); c.location = cam_loc
    d = Vector(look_at) - Vector(cam_loc); c.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    sc.camera = c
    sc.view_settings.view_transform = 'AgX'

def render(path):
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)

def render_water(mname, streaks=True, color='#cdeeff', base_alpha=0.15):
    """Make a water material look like moving water in a still render (render only)."""
    m = bpy.data.materials[mname]
    nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    gl = nt.nodes.new('ShaderNodeBsdfPrincipled')
    gl.inputs['Base Color'].default_value = (*srgb(color), 1)
    gl.inputs['Roughness'].default_value = 0.08
    gl.inputs['Emission Color'].default_value = (*srgb(color), 1)
    gl.inputs['Emission Strength'].default_value = 0.25
    mix = nt.nodes.new('ShaderNodeMixShader')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    if streaks:
        wave = nt.nodes.new('ShaderNodeTexWave'); wave.wave_type = 'BANDS'; wave.bands_direction = 'X'
        wave.inputs['Scale'].default_value = 14; wave.inputs['Distortion'].default_value = 3
        wave.inputs['Detail'].default_value = 2
        mapn = nt.nodes.new('ShaderNodeMapping'); mapn.inputs['Scale'].default_value = (1, 0.15, 1)
        nt.links.new(tc.outputs['UV'], mapn.inputs['Vector'])
        nt.links.new(mapn.outputs['Vector'], wave.inputs['Vector'])
        ramp = nt.nodes.new('ShaderNodeValToRGB')
        ramp.color_ramp.elements[0].position = 0.55; ramp.color_ramp.elements[0].color = (0.04,) * 3 + (1,)
        ramp.color_ramp.elements[1].position = 0.95; ramp.color_ramp.elements[1].color = (0.7,) * 3 + (1,)
        nt.links.new(wave.outputs['Fac'], ramp.inputs['Fac'])
        nt.links.new(ramp.outputs['Color'], mix.inputs['Fac'])
    else:
        noise = nt.nodes.new('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value = 6
        bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.25
        nt.links.new(noise.outputs['Fac'], bump.inputs['Height'])
        nt.links.new(bump.outputs['Normal'], gl.inputs['Normal'])
        gl.inputs['Transmission Weight'].default_value = 0.7
        gl.inputs['IOR'].default_value = 1.33
        mix.inputs['Fac'].default_value = 0.9
    nt.links.new(tr.outputs[0], mix.inputs[1]); nt.links.new(gl.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs['Surface'])

def render_stone(mname, color, scale=8, bumpk=0.3):
    m = bpy.data.materials[mname]; nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    noise = nt.nodes.new('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value = scale; noise.inputs['Detail'].default_value = 8
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    c = srgb(color)
    ramp.color_ramp.elements[0].color = (*[x * 0.82 for x in c], 1); ramp.color_ramp.elements[1].color = (*c, 1)
    nt.links.new(noise.outputs['Fac'], ramp.inputs['Fac']); nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
    bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = bumpk
    nt.links.new(noise.outputs['Fac'], bump.inputs['Height']); nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])

def beam(name, a, b, t, material=None):
    """A square beam of thickness t from point a to point b (Blender coords), made in the mesh itself."""
    a = Vector(a); b = Vector(b); d = (b - a); L = d.length; d.normalize()
    up = Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))
    s1 = d.cross(up).normalized() * (t / 2); s2 = d.cross(s1).normalized() * (t / 2)
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    vs = [bm.verts.new(p + o) for p in (a, b) for o in (s1 + s2, s1 - s2, -s1 - s2, -s1 + s2)]
    for f in [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]:
        bm.faces.new([vs[i] for i in f])
    bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me))
    if material: me.materials.append(material)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.cube_project(cube_size=1.0); bpy.ops.object.mode_set(mode='OBJECT')
    return o

def fix_normals(obj):
    """Point every closed piece's faces outward (lathes drawn top-down came out inside-out)."""
    if obj.type != 'MESH': return
    bm = bmesh.new(); bm.from_mesh(obj.data)
    bm.faces.ensure_lookup_table()
    seen = set()
    for f in bm.faces:
        if f.index in seen: continue
        island = []; stack = [f]; seen.add(f.index)
        while stack:
            g = stack.pop(); island.append(g)
            for e in g.edges:
                for h in e.link_faces:
                    if h.index not in seen: seen.add(h.index); stack.append(h)
        edges = {e for g in island for e in g.edges}
        if all(len(e.link_faces) == 2 for e in edges):
            bmesh.ops.recalc_face_normals(bm, faces=island)
    bm.to_mesh(obj.data); bm.free(); obj.data.update()
