"""The twenty-one surviving negatives, photographed at six frames per second.
Prepare with at_glass.py. Blender -b -t 8 -P cast/evacuation.py -- [frames].
"""
from math import sin, cos, pi, radians, exp
from pathlib import Path
from random import Random
import sys
import os
import numpy as np
import bpy
from mathutils import Vector, Euler

root = Path('.work/train').resolve()
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.edit.use_global_undo = False
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
try:
    cycles = bpy.context.preferences.addons['cycles'].preferences
    cycles.compute_device_type = 'METAL'
    cycles.refresh_devices()
    if any(d.type == 'METAL' and d.use for d in cycles.devices):
        sc.cycles.device = 'GPU'
except TypeError:
    pass
sc.render.resolution_x, sc.render.resolution_y = 1800, 800
sc.render.resolution_percentage = int(os.getenv('SIZE', 100))
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_depth = '16'
sc.cycles.samples = int(os.getenv('SAMPLES', 60))
sc.cycles.use_denoising = True
sc.cycles.use_adaptive_sampling = True
sc.cycles.adaptive_threshold = .027
sc.cycles.max_bounces = 5
sc.cycles.glossy_bounces = 2
sc.cycles.transmission_bounces = 3
sc.cycles.sample_clamp_indirect = 3
sc.render.use_persistent_data = True
sc.render.fps = 6
sc.frame_end = 21
sc.world = bpy.data.worlds.new('Dawn')
sc.world.color = (.028, .028, .028)
sc.view_settings.view_transform = 'AgX'
sc.view_settings.look = 'AgX - Medium High Contrast'
r = Random(19451)
U = r.uniform


def grey(x):
    return x, x, x, 1


def surface(name, value, rough=.62, metal=0., freq=0, relief=.0007, emit=0., trans=0.):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.diffuse_color = grey(value)
    links = mat.node_tree.links
    nodes = mat.node_tree.nodes
    shader = nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = grey(value)
    shader.inputs['Metallic'].default_value = metal
    shader.inputs['Roughness'].default_value = rough
    if emit:
        shader.inputs['Emission Color'].default_value = grey(value)
        shader.inputs['Emission Strength'].default_value = emit
    if trans:
        shader.inputs['Transmission Weight'].default_value = trans
        shader.inputs['IOR'].default_value = 1.353
    if freq:
        coord = nodes.new('ShaderNodeTexCoord')
        for scale, coarse in [(freq*.043, True), (freq, False)]:
            noise = nodes.new('ShaderNodeTexNoise')
            links.new(coord.outputs['Object'], noise.inputs['Vector'])
            noise.inputs['Scale'].default_value = scale
            noise.inputs['Detail'].default_value = 5.
            noise.inputs['Roughness'].default_value = .774
            if coarse:
                ramp = nodes.new('ShaderNodeValToRGB')
                for k, amount in enumerate([.29, 1.277]):
                    item = ramp.color_ramp.elements[k]
                    item.position = [.325, .584][k]
                    item.color = grey(value*(amount if metal>.23 else (.618+.382*amount)))
                links.new(noise.outputs['Fac'], ramp.inputs[0])
                links.new(ramp.outputs['Color'], shader.inputs['Base Color'])
            else:
                bump = nodes.new('ShaderNodeBump')
                bump.inputs['Strength'].default_value = .71
                bump.inputs['Distance'].default_value = relief
                links.new(noise.outputs['Fac'], bump.inputs['Height'])
                links.new(bump.outputs[0], shader.inputs['Normal'])
    return mat


dark = surface('Coach enamel', .068, .283, .36, 239, .00087)
body = surface('Putty', .253, .338, .28, 331)
trim = surface('Rubbed brass', .49, .3, .793, 877, .00031)
bright = surface('Polished hard edges', .689, .16, .924)
seal = surface('Rubber', .013, .446, .041, 117)
tar = surface('Unlit', .008, .816)
edge = surface('Felt trim', .029, .671, 0, 222)
plate = surface('Varnish', .031, .229, .46, 276)
cream = surface('Casein paint', .839, .412, .23, 125)
brilliant = surface('Horizon at the roof', .889, .665, emit=3.2)
tube = surface('Ring lamp', .889, .665, emit=17.)
pane = surface('Tempered glass', .829, .092, freq=69, relief=.00031, trans=1.)
rain = surface('Rain drops', .93, .051, trans=1.)
flesh = surface('Wet skin', .231, .416, freq=563, relief=.00023)
knit = surface('Cuff', .097, .932, freq=214, relief=.0022)
oil = surface('Rubberised canvas', .026, .478, .038, 316, .00108)
oil2 = surface('Rubberised canvas, pale', .138, .417, .054, 389, .00081)
fonts = {k: bpy.data.fonts.load(str(root/(k+'.ttf'))) for k in ['text', 'type', 'head']}


def node(part, xyz, mat=None, root=None, title=None):
    ob = bpy.data.objects.new(title or (mat.name if mat else 'Origin'), part)
    if mat:
        part.materials.append(mat)
    sc.collection.objects.link(ob)
    ob.parent = root
    ob.location = xyz
    return ob


def mesh(p, f, mat, xyz=(0, 0, 0), parent=None, smooth=False, bevel=0):
    g = bpy.data.meshes.new(mat.name)
    g.from_pydata(p, [], f)
    ob = node(g, xyz, mat, parent)
    if smooth:
        g.polygons.foreach_set('use_smooth', np.ones(len(g.polygons), dtype='?'))
    if bevel:
        mod = ob.modifiers.new('Break edge', 'BEVEL')
        mod.width = bevel
        mod.segments = 3
        mod.harden_normals = True
        ob.modifiers.new('Weighted normals', 'WEIGHTED_NORMAL')
    return ob


def box(xyz, size, mat, b=0, par=None):
    p = [(i*size[0]/2, j*size[1]/2, k*size[2]/2)
         for k in (-1, 1) for j in (-1, 1) for i in (-1, 1)]
    f = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (1, 3, 7, 5), (3, 2, 6, 7), (2, 0, 4, 6)]
    return mesh(p, f, mat, xyz, par, bevel=b)


def cable(points, radius, mat, par=None, loop=False):
    cu = bpy.data.curves.new(mat.name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = radius
    cu.bevel_resolution = 3
    cu.use_fill_caps = True
    line = cu.splines.new('POLY')
    line.points.add(len(points)-1)
    for v, p in zip(line.points, points):
        v.co = (*p, 1)
    line.use_cyclic_u = loop
    return node(cu, (0, 0, 0), mat, par)


def balls(group, mat, n=16, par=None):
    p, f = [], []
    for (x, y, z), (rx, ry, rz) in group:
        i = len(p)
        for k in range(n//2+1):
            a = (k*2/n-.5)*pi
            for j in range(n):
                t = j*2*pi/n
                p.append((x+rx*cos(t)*cos(a), y+ry*sin(t)*cos(a), z+rz*sin(a)))
                if k > 0:
                    lo = i+(k-1)*n
                    u, v = lo+j, lo+(j+1)%n
                    f.append((u, v, v+n, u+n))
    return mesh(p, f, mat, parent=par, smooth=True)


def text(line, x, y, z, height, face, mat, par):
    cu = bpy.data.curves.new(line, 'FONT')
    cu.body, cu.font = line, fonts[face]
    cu.align_x, cu.align_y = 'CENTER', 'CENTER'
    cu.size, cu.extrude, cu.bevel_depth = height, .0007, .00025
    ob = node(cu, (x, y, z), mat, par)
    ob.rotation_euler[0] = pi/2
    return ob


def light(xyz, point, width, height, watts, par=None):
    d = bpy.data.lights.new('Softbox', 'AREA')
    d.shape = 'RECTANGLE'
    d.size, d.size_y, d.energy = width, height, watts
    ob = node(d, xyz, root=par)
    ob.rotation_euler = (Vector(point)-Vector(xyz)).to_track_quat('-Z', 'Y').to_euler()
    return ob

coach = node(None, (0, 0, 0), title='No. 1')
rv, drops = [], []


def panel(x, y, z, w, d, h, mat, b=0.):
    return box((x, y, z), (w, d, h), mat, b, coach)


def rim(x, w, h, radius, y, depth, mat):
    points = []
    for quadrant in range(4):
        dx = w/2-radius if quadrant in (0, 3) else radius-w/2
        dz = h/2-radius if quadrant < 2 else radius-h/2
        for t in range(11):
            a = (quadrant+t/10)*pi/2
            points.append((x+dx+radius*cos(a), y, 1.27+dz+radius*sin(a)))
    cable(points, depth, mat, coach, True)


# Lower sash, pressed panels and the rounded glazing bead.
for i in range(-3, 4):
    x = i*1.089
    window = .696 if not i else .748
    panel(x, .004, .592, 1.084, .086, .659, dark, .008)
    panel(x, .004, 1.874, 1.084, .086, .509, body, .008)
    for sign in [-1, 1]:
        panel(x+sign*(.271+window*.25), .004, 1.27, .542-window/2, .086, .699, dark if not i else body, .004)
        panel(x, -.035, .877+sign*.008, 1.079, .032, .006, trim, .001)
        panel(x, -.037, 1.683+sign*.073, 1.079, .018, .008, trim, .003)
    panel(x, .003, 1.27, window, .006, .698, pane)
    rim(x, window+.007, .706, .076, -.018, .031, seal)
    rim(x, window+.046, .743, .096, -.044, .011, trim)
    rim(x, window+.063, .76, .104, -.043, .0042, bright)
    rim(x, window-.026, .669, .061, -.024, .007, edge)
    rim(x, window-.004, .69, .063, .026, .023, seal)
    panel(x, -.057, .903, window+.149, .042, .033, trim, .007)
    panel(x, -.031, .738, .994, .037, .009, bright, .002)
    panel(x, -.032, .687, .994, .028, .057, body, .002)
    panel(x, -.035, .644, .994, .023, .009, bright, .002)
    panel(x-.542, -.041, 1.204, .009, .006, 1.552, seal)
    for sign in [-1, 1]:
        for j in range(12):
            rv.append(((x+sign*.518, -.039, .856+.067*j), (.0062, .004, .0062)))
    for j in range(9):
        rv.append(((x+U(-.003, .003)-.421+.105*j, -.039, .834), (.005, .003, .005)))
    for j in range(482):
        a = U(.00053, .0018)*(2.2 if j < 23 else 1.)
        drops.append(((x+U(-.321, .321), -.0005, U(.936, 1.593)), (a, a*.858, a*U(.92, 1.76))))
    for j in range(21):
        a, z = x+U(-.321, .321), U(.993, 1.64)
        cable([(a+U(-.0011, .0011), -.0002, z-h*.0081) for h in range(r.randint(6, 21))],
              U(.00042, .00099), rain, coach)
    if i != 0:
        # Head rests, hand straps, and silhouettes of evacuees.
        for s in [-1, 1]:
            px, y, k = x+U(.119, .29)*s, U(.358, 1.), U(1.074, 1.337)
            balls([((px, y, k-.326), (.214, .158, .348)), ((px, y, k-.117), (.064, .065, .121)),
                   ((px-.012, y-.033, k), (.083, .099, .127)), ((px-.027, y-.006, k+.065), (.094, .115, .108))],
                  tar if (s+i)%3 else edge, 24, coach)
            panel(px+.147, y, 1.023, .102, .596, .448, seal, .048)
        panel(x, .276, 1.332, .014, .029, .744, bright, .006)
    for s in [-1, 1]:
        a = x+s*.258
        panel(a, .868, 1.769, .028, .026, .513, seal, .006)
        cable([(a+.058*sin(j*pi/24), .868, 1.462+.064*cos(j*pi/24)) for j in range(48)], .009, trim, coach, True)
    panel(x, 2.631, 1.258, 1.078, .014, 1.917, brilliant)
    panel(x-.538, 2.401, 1.25, .159, .299, 1.768, tar)
    panel(x, .295, 2.018, 1.013, .044, .039, tube, .016)
    panel(x, 2.2, 1.86, .436, .02, .021, tube, .009)
    panel(x, .499, 2.183, 1.087, 1.364, .139, edge)

balls(rv, trim, 10, coach)
balls(drops, rain, 8, coach)
for x in [-.635, .651]:
    panel(x, -.049, 1.248, .145, .031, .249, seal, .012)
    panel(x, -.065, 1.248, .136, .014, .24, trim, .006)
    panel(x, -.073, 1.248, .124, .006, .226, plate, .002)
    for z in (1.149, 1.343):
        for s in [-1, 1]:
            panel(x+.048*s, -.077, z, .006, .004, .006, bright, .0019)
    text('C A R', x, -.078, 1.314, .036, 'text', cream, coach)
    text('1', x, -.078, 1.227, .166, 'head', cream, coach)
    panel(x, -.078, 1.289, .093, .004, .003, trim)

for x in [-.452, .449]:
    for z in (1.041, 1.397):
        panel(x, -.045, z, .06, .033, .052, dark, .007)
        panel(x, -.067, z, .032, .032, .026, bright, .008)
    cable([(x, -.066, 1.041), (x, -.106, 1.05), (x, -.111, 1.39), (x, -.066, 1.397)], .014, trim, coach)
text('W E S T    S H O R E', 0, -.041, .796, .065, 'text', cream, coach)

# The station sheds are only glimpsed in reflections.
for j in range(12):
    box((.37*j-2.5, -3.4, 1.34), (.031, .252, 2.98), edge)
    box((.37*j-2.491, -3.467, 2.131), (.343, .028, .427), brilliant if j%3 else body)
    box((.37*j-2.476, -3.425, 1.56), (.318, .023, .543), body)
for k in range(6):
    box((.518*k-1.89, -.783, 2.67), (.457, .086, .019), brilliant)
light((-.45, -1.49, 2.38), (.11, 0, 1.1), 1.21, .32, 19)
light((1.32, -.553, 1.86), (0, 0, 1.29), .223, .91, 14)
light((.2, 1.867, 1.576), (0, 0, 1.26), 1.03, .72, 94)
light((-1.65, -.172, 1.821), (-.16, -.263, 1.203), .264, .472, 27)

def cloth(layers, surface, parent, folds, n=64):
    p, f = [], []
    for j, (x, y, z, w, depth) in enumerate(layers):
        for i in range(n):
            a = i*2*pi/n
            pinch = folds*(.63*sin(a*11+j*.379)+.41*cos(a*21-j*1.33)+.47*cos(a*8-j*2.24))
            p.append((x+(w+pinch)*cos(a), y+(depth+pinch)*sin(a), z+.65*pinch))
            if j:
                k = (j-1)*n
                u, v = k+i, k+(i+1)%n
                f.append((u, v, v+n, u+n))
    f.append(tuple(range(len(p)-n, len(p))))
    ob = mesh(p, f, surface, parent=parent, smooth=True)
    ob.modifiers.new('Wet folds', 'SUBSURF').levels = 1
    return ob


def hood(side, mat):
    ob = node(None, (0, 0, 0), title='Waiting' if side == -1 else 'Departing')
    # A hood and cape seen over the shoulder.
    cloth([(0, 0, -.54, .206, .176), (0, 0, -.31, .176, .135),
           (0, 0, -.223, .209, .167), (.013, .016, -.17, .168, .123),
           (0, 0, -.166, .122, .112), (.026, .01, -.132, .116, .11),
           (0, 0, -.077, .109, .129), (0, 0, -.017, .109, .14),
           (0, 0, .051, .116, .164), (0, 0, .09, .102, .163),
           (0, 0, .124, .086, .13), (0, 0, .148, .052, .086),
           (0, 0, .154, .023, .047), (0, 0, .154, .004, .01)], mat, ob, .0098)
    # Cut and sew the crown and sides of the hood. Bind the mouth with
    # narrower tape and gather the skirt into the neck of the coat.
    for k in (-1, 1):
        sidewall = [(k*.098, -.061, -.198), (k*.112, -.029, -.136),
                    (k*.11, -.013, -.105), (k*.107, -.044, -.053),
                    (k*.111, -.036, -.012), (k*.114, -.027, .042),
                    (k*.103, -.019, .081), (k*.085, -.023, .12),
                    (k*.053, -.018, .151), (k*.009, -.019, .159)]
        cable(sidewall, .0022, oil, ob)
        for j in range(1, len(sidewall)):
            v, u = Vector(sidewall[j-1]), Vector(sidewall[j])
            for f in range(5):
                a = Vector((.003*k, -.007, 0)) if j < 7 else Vector((0, -.007, .003))
                cable([v.lerp(u, (f+q)/5)+a for q in (.09, .69)], .00057, body, ob)
    cloth([(0, -.02, -.271, .196, .158),
           (0, -.017, -.248, .211, .177), (0, -.006, -.174, .115, .134),
           (0, -.004, -.214, .172, .152), (0, -.001, -.157, .13, .133),
           (0, .001, -.156, .124, .147), (0, .002, -.116, .103, .122)], mat, ob, .014)
    for j in range(3):
        cable([((.124+.016*j)*cos(t*.082), (.143+.011*j)*sin(t*.082),
                -.167-.019*j+.013*sin(.305*t+.863*j)+.023*cos(.082*t)) for t in range(77)], .003, knit, ob, True)
    for k in (-1, 1):
        cable([(k*.011, -.119, -.181), (k*.014, -.122, -.092), (k*.011, -.133, -.025),
               (k*.013, -.166, .059), (k*.008, -.156, .092), (k*.006, -.082, .145),
               (k*.006, .115, .14)], .0019, seal, ob)
    return ob


anatomy = np.load(root/'glass.npz')


def reach(s, mat):
    ob = node(None, (0, 0, 0), title='At glass')
    p = anatomy['p']
    # Place the thumb to the inside, the splayed fingers apart.
    a = np.stack([s*-p[:, 2]*1.023, s*p[:, 0], -p[:, 1]], axis=-1)
    f = anatomy['f'].copy()
    if np.linalg.det(np.array([[0, 0, -s], [s, 0, 0], [0, -1, 0]])) < 0:
        f = f[:, ::-1]
    mesh(a, f, flesh if s < 0 else edge, parent=ob, smooth=True)
    cloth([(0, s*(.016+max(0, -z-.003)*.398), z, w, d) for z, w, d in [
        (-.072, .037, .023), (-.048, .034, .019), (-.012, .029, .014),
        (.01, .027, .013), (.026, .025, .011)]], flesh if s<0 else edge, ob, .0008)
    cloth([(0, s*(.032+max(0, -z-.027)*.381), z, w, d) for z, w, d in [
        (-.111, .054, .042), (-.074, .048, .037), (-.043, .042, .036),
        (-.031, .043, .036), (-.009, .037, .031), (-.004, .037, .03)]], knit, ob, .002)
    cloth([(s*max(0, -z-.085)*.243, s*(.063+max(0, -z-.049)*.774), z, w*1.05, w)
           for z, w in [(-.431, .086), (-.326, .079), (-.24, .083),
                        (-.211, .075), (-.185, .082), (-.168, .064),
                        (-.147, .067), (-.12, .069), (-.091, .065), (-.084, .049),
                        (-.08, .048), (-.077, .063), (-.051, .061), (-.042, .055)]], mat, ob, .0081)
    balls([((s*.035, s*.013, -.064), (.009, .008, .009))], trim, 14, ob)
    return ob


kit, nell = hood(1, oil2), hood(-1, oil)
inside, outside = reach(1, oil2), reach(-1, oil)
cam = bpy.data.cameras.new('Hand-crank')
eye = node(cam, (0, -2.14, 1.31))
cam.lens = 45
cam.dof.use_dof = True
cam.dof.aperture_fstop = 2.41
cam.dof.aperture_blades = 7
sc.camera = eye
for j in range(1, 22):
    age = (j-13)/6.
    x = 1.39*age + .114*age**2
    coach.location.x = x
    coach.location.z = .0029*sin(j*1.278)
    kit.location = (.263+x, .341, 1.258+.023*cos(j*.39))
    kit.rotation_euler = (.12, -.14, -2.4+.154*age)
    nell.location = (-.329+.093*age, -.488-.017*sin(j*.66), 1.295+.017*sin(j*.851))
    nell.rotation_euler = (-.24+.064*sin(j*.6), .194, -.579-.18*age)
    down = min(1., max(0, 13-j))
    inside.location = (x+.068, .006+.126*down, 1.158-.496*down-.014*max(0, j-13))
    inside.rotation_euler = (.39*down, -.094, 0)
    inside.scale = (.938,)*3
    down = min(1., max(0, (9-j)/2., (j-13)*1.))
    outside.location = (-.065+.032*age, -.005-.233*down-.082*min(1., age**2)-(.132 if 9<=j<=11 else 0), 1.126-.507*down-.057*min(1., age**2))
    outside.rotation_euler = (-.49*down+.064*min(0., age), .141+.26*down, 0)
    outside.scale = (.954,)*3
    eye.location = (.289+.221*age, -2.076+.114*sin(age*1.51), 1.317+.011*cos(j*.71))
    point = Vector((.018+.178*age+.022*sin(age*2.163)+U(-.008, .008), 0, 1.233+.054*sin(age*2.287)+U(-.003, .003)))
    aim = point-eye.location
    eye.rotation_euler = (aim.to_track_quat('-Z', 'Y')@Euler((0, 0, -.019+.013*cos(.63*j))).to_quaternion()).to_euler()
    cam.dof.focus_distance = aim.length
    cam.dof.keyframe_insert(data_path='focus_distance', frame=j)
    for ob in (coach, kit, nell, inside, outside, eye):
        for key in ('location', 'rotation_euler'):
            ob.keyframe_insert(data_path=key, frame=j)
sc.frame_set(13)
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'west-shore.blend'), compress=True)
args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
frames = list(map(int, args)) if args else list(range(1, 22))
for j in frames:
    sc.frame_set(j)
    sc.render.filepath = str(root/f'frame{j:02d}.png')
    bpy.ops.render.render(write_still=True)
