"""Verify the animated GLB masters in Blender. Save one editable library per creature."""
import bpy
from pathlib import Path
import sys

names=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['Clerk','Creel','Toller','Kit']
for name in names:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    folder=Path('.work/rigs').resolve()
    scene=bpy.context.scene
    scene.render.fps=30
    scene.render.fps_base=1.
    scene.frame_start=1
    scene.frame_end=165
    status=bpy.ops.import_scene.gltf(filepath=str(folder/(name+'-motion.glb')))
    assert 'FINISHED' in status
    arm,=[o for o in scene.objects if o.type=='ARMATURE']
    skin,=[o for o in scene.objects if o.type=='MESH' and o.find_armature()==arm]
    bones=arm.data.bones
    actions=bpy.data.actions
    print(name,len(bones),'bones',len(skin.data.vertices),'verts',len(skin.data.polygons),'faces',
          len(skin.vertex_groups),'groups',list(actions.keys()),flush=True)
    assert len(bones)>50 and len(skin.data.polygons)>200000
    assert skin.find_armature()==arm and len(skin.vertex_groups)>=len(bones)-1
    assert len(actions)==5
    arm.data.display_type='STICK'
    arm.show_in_front=False
    # Each action must move the imported skin, not just the bone displays.
    for action in actions:
        action.use_fake_user=True
        arm.animation_data.action=action
        arm.animation_data.use_nla=False
        samples=[]
        for phase in (.12,.25,.42,.65,.88):
            lo,hi=action.frame_range
            scene.frame_set(round(lo+(hi-lo)*phase))
            graph=bpy.context.evaluated_depsgraph_get()
            obj=skin.evaluated_get(graph)
            pts=obj.data.vertices
            samples.append([pts[i].co.copy() for i in range(0,len(pts),431)])
        distance=max((a-b).length for sample in samples[1:] for a,b in zip(samples[0],sample))
        print(action.name,tuple(action.frame_range),distance,flush=True)
        assert .005<distance<5.
    arm.animation_data.action=next(a for a in actions if 'Listen' in a.name)
    scene.frame_set(1)
    dest=folder/(name+'.blend')
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.object.select_all(action='DESELECT')
    skin.select_set(True)
    bpy.context.view_layer.objects.active=skin
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                area.spaces.active.shading.color_type='VERTEX'
                region=area.spaces.active.region_3d
                region.view_location=(0.,0.,1. if name!='Creel' else .57)
                region.view_distance=4.3
    status=bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=True)
    assert 'FINISHED' in status and dest.stat().st_size>1.e6
