"""Reopen each portable file, evaluate each imported action and make a proof."""
from pathlib import Path
import bpy
import numpy as np
import sys

names=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['Clerk','Creel','Toller','Kit']
root=Path('.work/dressed').resolve()
for name in names:
    bpy.ops.wm.open_mainfile(filepath=str(root/(name+'.blend')))
    scene=bpy.context.scene
    arm,=[o for o in scene.objects if o.type=='ARMATURE']
    skin,=[o for o in scene.objects if o.type=='MESH' and o.find_armature()==arm]
    assert scene.camera and arm.animation_data.action.name=='Listen'
    assert all(i.packed_file and i.size[0]==1024 for i in bpy.data.images if i.users and i.source=='FILE')
    assert len(arm.data.bones)>50 and len(skin.data.materials)>=10
    assert all(b.collections for b in arm.data.bones)
    assert len(bpy.data.actions)==5
    scene.frame_set(1)
    for action in bpy.data.actions:
        arm.animation_data.action=action
        prev=None
        peak=0
        for phase in (0,.21,.443,.673,.94):
            scene.frame_set(round(phase*action.frame_range[1]))
            surf=skin.evaluated_get(bpy.context.evaluated_depsgraph_get())
            v=surf.data.vertices
            points=np.array([v[i].co[:] for i in range(0,len(v),367)])
            assert np.all(np.isfinite(points))
            if prev is not None:peak=max(peak,np.linalg.norm(points-prev,axis=1).max())
            prev=points
        assert .005<peak<5
        print('Motion',name,action.name,int(action.frame_range[1]),round(float(peak),4),flush=True)
    arm.animation_data.action=bpy.data.actions['Listen']
    scene.frame_set(37)
    scene.cycles.samples=18
    scene.cycles.max_bounces=4
    scene.render.resolution_percentage=76
    scene.render.filepath=str(root/(name+'.png'))
    bpy.ops.render.render(write_still=True)
    assert (root/(name+'.png')).stat().st_size>22000
