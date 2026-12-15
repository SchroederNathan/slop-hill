"""Make portable, relightable character files from the checked Blender rigs.

Run with the working directory at the root of The Bell Below.
blender --factory-startup -b --python cast/dressing.py
"""
from pathlib import Path
import bpy
import numpy as np
from mathutils import Vector
import sys

dst=Path('.work/dressed').resolve()
dst.mkdir(exist_ok=True,parents=True)
names=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['Clerk','Creel','Toller','Kit']
# Slot follows _SURFACE.r in cast/model.py. Colour is the original
# vertex dye. The swatches are data textures, including the third
# roughness channel of each -n file.
surfaces=[
    ('Tissue','tissue',.372,.006),('Gum','tissue',.201,.003),
    ('Enamel','nacre',.271,.025),('Sailcloth','duck',.562,.01),
    ('Wool','serge',.763,.00),('Rubber','hide',.47,.00),
    ('Hide','hide',.404,.019),('Brass','oxide',.316,.803),
    ('Cord','duck',.612,.00),('Hair','hide',.287,.00),
    ('Ink','nacre',.617,.00),('Glass','nacre',.113,.012),
    ('Shell','nacre',.368,.04),('Thread','serge',.67,.00),
    ('Phosphor','nacre',.354,.081),('Hood','serge',.614,.00),
]
scale={'tissue':2.61,'oxide':3.91,'hide':3.19,'nacre':2.02,'serge':2.84,'duck':2.84}

def finish(i,pictures):
    title,layer,rough,metal=surfaces[i]
    material=bpy.data.materials.new(title)
    material.use_nodes=True
    nodes=material.node_tree.nodes
    link=material.node_tree.links.new
    bsdf=nodes.get('Principled BSDF')
    bsdf.location=(790,310)
    nodes.get('Material Output').location=(1150,310)
    def node(kind,x,y,label):
        n=nodes.new('ShaderNode'+kind)
        n.location=(x,y)
        n.label=label
        return n
    def math(method,a,b,x,y,label):
        n=node('Math',x,y,label)
        n.operation=method
        link(a,n.inputs[0])
        if isinstance(b,(float,int)):
            n.inputs[1].default_value=b
        else:link(b,n.inputs[1])
        return n
    def swatch(suffix,y):
        file=layer+suffix+'.webp'
        if file not in pictures:
            image=bpy.data.images.load(str(Path('public/cast',file).resolve()))
            assert image.size[0]==1024 and image.size[1]==1024
            image.colorspace_settings.name='Non-Color'
            image.pack()
            image.filepath='//swatches/'+file
            pictures[file]=image
        n=node('TexImage',-754,y,'Roughness' if suffix else 'Fibre and wear')
        n.image=pictures[file]
        n.projection='BOX'
        n.projection_blend=.57
        link(size.outputs['Vector'],n.inputs['Vector'])
        c=node('SeparateColor',-424,y,'Channels')
        link(n.outputs[0],c.inputs[0])
        return c.outputs
    attr=node('Attribute',-1200,30,'Unposed position')
    attr.attribute_name='Tailor'
    size=node('VectorMath',-978,17,'Repeats per metre')
    size.operation='SCALE'
    size.inputs['Scale'].default_value=scale[layer]
    link(attr.outputs['Vector'],size.inputs[0])
    pigment=swatch('',326)
    detail=swatch('-n',-224)
    dye=node('VertexColor',-350,625,'Paint')
    dye.layer_name='Color'
    cavity=node('Attribute',-155,586,'Traced visibility')
    cavity.attribute_name='Visibility'
    gain=node('Math',-189,328,'Surface variation')
    gain.operation='MULTIPLY_ADD'
    link(pigment[0],gain.inputs[0])
    gain.inputs[1].default_value=1.176
    gain.inputs[2].default_value=.466
    light=math('MULTIPLY',gain.outputs[0],cavity.outputs['Fac'],61,315,'Cavity response')
    tint=node('VectorMath',343,531,'Dye and texture')
    tint.operation='SCALE'
    link(dye.outputs[0],tint.inputs[0])
    link(light.outputs[0],tint.inputs['Scale'])
    link(tint.outputs[0],bsdf.inputs['Base Color'])
    gloss=node('Math',-167,-198,'Wet surface')
    gloss.operation='MULTIPLY_ADD'
    gloss.inputs[1].default_value=.334
    gloss.inputs[2].default_value=max(.041,rough-.162)
    link(detail[2],gloss.inputs[0])
    link(gloss.outputs[0],bsdf.inputs['Roughness'])
    bump=node('Bump',332,-66,'Fine relief')
    bump.inputs['Distance'].default_value=.00069
    bump.inputs['Strength'].default_value=.18 if i in (0,1,11,14) else .313
    link(pigment[0],bump.inputs['Height'])
    link(bump.outputs[0],bsdf.inputs['Normal'])
    bsdf.inputs['Metallic'].default_value=metal
    if i in (0,1):
        bsdf.inputs['Subsurface Weight'].default_value=.138
        bsdf.inputs['Subsurface Scale'].default_value=.0028
        bsdf.inputs['Subsurface Radius'].default_value=(1,.391,.195)
    if i in (1,2,7,11,12):
        bsdf.inputs['Coat Weight'].default_value=.214
        bsdf.inputs['Coat Roughness'].default_value=.137
    if i in (3,4,8,13,15):
        bsdf.inputs['Sheen Weight'].default_value=.117
    if i==14:
        bsdf.inputs['Emission Color'].default_value=(.36,.61,.39,1.)
        bsdf.inputs['Emission Strength'].default_value=.63
    return material

def tailor(skin):
    mesh=skin.data
    count=len(mesh.vertices)
    field=mesh.attributes['_SURFACE']
    buf=np.empty((count,4),dtype=np.float32)
    field.data.foreach_get('color',buf.reshape(-1))
    slot=np.rint(buf[:,0]*255).astype('int32')
    corners=np.empty(len(mesh.loops),dtype='int32')
    mesh.loops.foreach_get('vertex_index',corners)
    assert len(corners)==3*len(mesh.polygons)
    labels=np.sort(slot[corners].reshape(-1,3),axis=1)[:,1]
    ids,indices=np.unique(labels,return_inverse=True)
    assert ids.min()>=0 and ids.max()<len(surfaces)
    pictures={}
    mesh.materials.clear()
    for i in ids:mesh.materials.append(finish(i,pictures))
    mesh.polygons.foreach_set('material_index',np.ascontiguousarray(indices,dtype=np.int32).reshape(-1))
    visibility=mesh.attributes.new('Visibility','FLOAT','POINT')
    visibility.data.foreach_set('value',np.clip(.136+.906*buf[:,1],.14,1))
    coords=mesh.attributes.new('Tailor','FLOAT_VECTOR','POINT')
    xyz=np.empty(count*3,dtype=np.float32)
    mesh.vertices.foreach_get('co',xyz)
    coords.data.foreach_set('vector',xyz)
    mesh.update()
    return len(ids),len(pictures)

def rig_groups(arm):
    groups={}
    for bone in arm.data.bones:
        name=bone.name
        if name.startswith(('Thumb','Index','Middle','Ring','Little','Digit','Tip')):
            group='Digits'
        elif name.startswith(('Lip','Taste','Feel','Frill','Fold','Far','Near','Proxy','Head','Jaw','Tongue','Maw','Palate','Lower','Throat','Hood')):
            group='Head and mouth'
        elif name.startswith(('Arm','Crook','Pad','Hip_','Knee','Ankle','Toe')):
            group='Footwork'
        elif name.startswith(('Clavicle','Shoulder','Elbow','Wrist','Cuff')):
            group='Arms'
        elif name.startswith(('Tail','Four','One','Seven','Knot','Fringe','Shawl','Train','Braid','Flounce','Cord','Mast','Seconds','Minutes','Hours','Bell','Clapper')):
            group='Fabric and fittings'
        else:group='Body'
        if group not in groups:groups[group]=arm.data.collections.new(group)
        groups[group].assign(bone)
    for coll in list(arm.data.collections):
        if coll.name not in groups:arm.data.collections.remove(coll)
    arm.name=arm.data.name='Performance'
    arm.show_in_front=True

def studio(scene,skin,name):
    rack=bpy.data.collections.new('Portrait lighting')
    scene.collection.children.link(rack)
    bounds=[skin.matrix_world@Vector(p) for p in skin.bound_box]
    lo,hi=(Vector([selector(v[j] for v in bounds) for j in range(3)]) for selector in (min,max))
    focus=(lo+hi)*.5
    span=max(hi-lo)
    def place(data,offset):
        item=bpy.data.objects.new(data.name,data)
        rack.objects.link(item)
        item.location=focus+Vector(offset)*span
        item.rotation_euler=(focus-item.location).to_track_quat('-Z','Y').to_euler()
        return item
    scene.world=bpy.data.worlds.new('Overcast')
    scene.world.color=(.013,.017,.021)
    cam=bpy.data.cameras.new('Study')
    cam.lens=58
    camera=scene.camera=place(cam,(.83,-2.11,.22 if name!='Creel' else .83))
    for title,power,size,offset,tint in [
        ('Window',63.,.588,(-.878,-.912,.911),(1.,.842,.696)),
        ('Glass',8.,1.31,(.552,-.89,.43),(.601,.797,1.)),
        ('Sky',87.,.776,(.822,.774,.933),(.558,.78,1.)),
        ('Sidelight',27.,.348,(-.937,.382,.115),(1.,.421,.19)),
    ]:
        light=bpy.data.lights.new(title,'AREA')
        light.shape='DISK'
        light.color=tint
        light.size=size*span
        light.energy=power*span**2
        place(light,offset)
    # The stage belongs only to the portrait collection. Deleting the
    # entire collection leaves the production armature and skin intact.
    floor=bpy.data.meshes.new('Slate')
    # A curved backdrop keeps the edge of the floor out of the portrait.
    inward=Vector((-camera.location.x,-camera.location.y,0)).normalized()
    across=Vector((inward.y,-inward.x,0))
    profile=[(-6.,0.),(.51,0.),(1.,0.)]
    profile.extend((1.+.94*np.sin(t),.94*(1.-np.cos(t))) for t in np.linspace(0,np.pi/2,36)[1:])
    profile.extend([(1.94,1.22),(1.94,6.)])
    coords=[tuple(inward*(y*span)+across*(x*span)+Vector((0.,0.,z*span-.014)))
            for y,z in profile for x in (-6.,6.)]
    floor.from_pydata(coords,[],[(k,k+1,k+3,k+2) for k in range(0,len(coords)-2,2)])
    for face in floor.polygons:face.use_smooth=True
    material=bpy.data.materials.new('Rain on slate')
    material.use_nodes=True
    bsdf=material.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value=(.011,.015,.019,1)
    bsdf.inputs['Roughness'].default_value=.525
    bsdf.inputs['Specular IOR Level'].default_value=.192
    tex=material.node_tree.nodes.new('ShaderNodeTexNoise')
    tex.inputs['Scale'].default_value=366.
    tex.inputs['Detail'].default_value=6.
    tex.location=(-643,-25)
    bump=material.node_tree.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value=.413
    bump.inputs['Distance'].default_value=.00241
    bump.location=(-389,-25)
    material.node_tree.links.new(tex.outputs['Fac'],bump.inputs['Height'])
    material.node_tree.links.new(bump.outputs[0],bsdf.inputs['Normal'])
    floor.materials.append(material)
    rack.objects.link(bpy.data.objects.new('Slate',floor))
    for ob in rack.objects:ob.hide_set(True)
    scene.render.engine='CYCLES'
    scene.cycles.samples=48
    scene.cycles.use_denoising=True
    scene.render.resolution_x=scene.render.resolution_y=1440
    scene.render.resolution_percentage=100
    scene.render.fps=30
    scene.render.image_settings.file_format='PNG'
    scene.render.filepath='//portraits/'+name+'-'
    scene.frame_start=0
    scene.frame_end=round(skin.find_armature().animation_data.action.frame_range[1])
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                space.overlay.show_overlays=False
                region=space.region_3d
                region.view_location=focus
                region.view_rotation=camera.rotation_euler.to_quaternion()
                region.view_distance=span*1.71
                space.shading.color_type='VERTEX'
                space.clip_start=.007

for name in names:
    bpy.ops.wm.open_mainfile(filepath=str(Path('.work/rigs',name+'.blend').resolve()),load_ui=True)
    scene=bpy.context.scene
    arm,=[ob for ob in scene.objects if ob.type=='ARMATURE']
    skin,=[ob for ob in scene.objects if ob.type=='MESH' and ob.find_armature()==arm]
    kinds,images=tailor(skin)
    rig_groups(arm)
    studio(scene,skin,name)
    assert arm.animation_data.action.name=='Listen'
    assert all(i.packed_file for i in bpy.data.images if i.users and i.source=='FILE')
    for ob in scene.objects:
        if ob!=skin:ob.select_set(False)
    bpy.context.view_layer.objects.active=skin
    skin.select_set(True)
    target=dst/(name+'.blend')
    bpy.context.preferences.filepaths.save_version=0
    status=bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True)
    assert 'FINISHED' in status and target.stat().st_size>1.e6
    print('Ready',name,'slots',kinds,'packed images',images,'bytes',target.stat().st_size,flush=True)
