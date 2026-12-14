"""Flatten the locally downloaded glTFs into metric primitives for simplification."""
from pathlib import Path
from sources import props,extra,cache
import json,sys
import numpy as np
from scipy.spatial.transform import Rotation
from PIL import Image

out=Path("public/salvage")
work=Path(".work/salvage")
out.mkdir(exist_ok=True)
work.mkdir(exist_ok=True)
layers={}
items={}
vegetation=['fern_02','nettle_plant','shrub_01','tree_small_02','jacaranda_tree']
needles=('pine_tree_01','fir_tree_01')
shrubbery=('island_tree_01','island_tree_02')
choice={'pine_tree_01':0,'bark_debris_01':2,'dry_branches_medium_01':0,
        'grass_bermuda_01':11,'wild_rooibos_bush':0,'flower_gazania':4,
        'rollershutter_door':1,'modular_industrial_pipes_01':6}
def file(g,node):
    return g['images'][g['textures'][node['index']]['source']]['uri']
def texture(k,g,index):
    m=g['materials'][index]
    maps=m['pbrMetallicRoughness']
    base=maps.get('baseColorTexture')
    if not base: return None
    source=cache/k/file(g,base)
    if source in layers: return layers[source]
    # Layers 33 through 39 are reserved for botanical cutouts.
    layer=len(layers)+(7 if k in extra else 0)
    layers[source]=layer
    def resized(p):
        return Image.open(p).convert('RGB').resize((512,512),Image.Resampling.LANCZOS)
    albedo=resized(source)
    arm=maps.get('metallicRoughnessTexture')
    mask=Image.new("RGB",albedo.size,(255,159,0))
    if arm:
        mask=resized(cache/k/file(g,arm))
        occ=np.array(mask.getchannel(0))[:,:,None].astype('float32')/255
        albedo=Image.fromarray((np.array(albedo)*(.39+.61*occ)).astype('uint8'))
    if (k in vegetation and ('alphaMode' in m or 'leaves' in m['name'])) or k in ('grass_medium_02','grass_bermuda_01','flower_gazania') or (k=='wild_rooibos_bush' and 'alphaMode' in m) or (k in needles and 'twig' in m['name']):
        alpha=Image.open(cache/k/'alpha.png')
        if alpha.mode.startswith('I'): alpha=Image.fromarray((np.array(alpha)/257).astype('uint8'))
        alpha=alpha.convert('L').resize(albedo.size,Image.Resampling.LANCZOS)
        if k in needles:alpha=alpha.point(lambda x:min(255,x*1.59))
        albedo.putalpha(alpha)
    normal=m.get('normalTexture')
    n=resized(cache/k/file(g,normal)) if normal else Image.new('RGB',albedo.size,(128,128,255))
    n=Image.merge('RGB',[n.getchannel(0),n.getchannel(1),mask.getchannel(1) if arm else Image.new('L',n.size,188)])
    albedo.save(out/(str(layer)+'.webp'),quality=86,method=5)
    n.resize((256,256),Image.Resampling.LANCZOS).save(out/(str(layer)+'-n.webp'),quality=82,method=4)
    return layer
def read_prop(k):
    base=cache/k
    g=json.loads((base/'scene.gltf').read_text())
    buffers=[np.memmap(base/b['uri'],dtype='uint8',mode='r') for b in g['buffers']]
    def read(i):
        a=g['accessors'][i];v=g['bufferViews'][a['bufferView']]
        dtype={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]
        n={'VEC3':3,'SCALAR':1,'VEC2':2}[a['type']]
        offset=v.get('byteOffset',0)+a.get('byteOffset',0)
        stride=np.dtype(dtype).itemsize
        return np.ndarray((a['count'],n),dtype,buffer=buffers[v['buffer']],offset=offset,strides=(v.get('byteStride',stride*n),stride))
    prim=[]
    def visit(number,parent):
        node=g['nodes'][number]
        name=node['name']
        # Some source files lay unconnected colour variants side by side.
        if k in choice and number!=choice[k]:return
        if k=='metal_trash_can' and 'rust' not in name: return
        if k=='fire_hydrant' and 'aged' not in name:return
        if k=='exterior_aircon_unit' and 'rusted' not in name:return
        if k=='vintage_suitcase' and '_02' in name:return
        if k=='fern_02' and number!=0:return
        if k=='nettle_plant' and number!=4:return
        if k in ('grass_medium_02','fir_tree_01') and number!=0:return
        if k=='root_cluster_02' and number!=1:return
        if k=='rubber_boots' and 'dirt' not in name:return
        local=np.eye(4)
        local[:3,3]=node.get('translation',[0,0,0])
        local[:3,:3]=Rotation.from_quat(node.get('rotation',[0,0,0,1])).as_matrix()*node.get('scale',[1,1,1])
        mat=(parent@local).astype('float32')
        for c in node.get('children',[]):visit(c,mat)
        if 'mesh' not in node:return
        for p in g['meshes'][node['mesh']]['primitives']:
            m=g['materials'][p['material']]
            attrs=p['attributes']
            if k in needles and 'twig' in m['name']:
                layer=texture(k,g,p['material'])
                data=read(attrs['POSITION'])
                pts=data[np.random.default_rng(61).choice(len(data),120000,replace=False)]
                pts=pts@mat[:3,:3].T+mat[:3,3]
                top=pts[:,1].max()
                span=np.ptp(pts,axis=0).max()
                grid=np.round(pts/(span/29)).astype('int32')
                _,i,n=np.unique(grid,axis=0,return_index=True,return_counts=True)
                crown=pts[i[n>=6]].copy()
                crown.astype('<f4').tofile(work/(k+'.centres'))
                (work/(k+'.branch')).write_text(str(layer))
                print('Crown',len(crown),top,span,layer)
                continue
            pos=read(attrs['POSITION'])@mat[:3,:3].T+mat[:3,3]
            if k in ('jacaranda_tree','tree_small_02',*shrubbery) and 'leaves' in m['name']:
                # One cluster centre for each part of the actual high-poly crown.
                div=.185 if k=='tree_small_02' or k in shrubbery else .694
                seed=np.random.default_rng(654)
                a=pos[seed.choice(len(pos),60000,replace=False)]
                grid=np.floor(a/div).astype('int32')
                _,index,count=np.unique(grid,axis=0,return_counts=True,return_index=True)
                centres=a[index[count>=6]]
                np.save(work/(k+'.npy'),centres)
                continue
            layer=texture(k,g,p['material'])
            if layer is None: continue
            basecol=m['pbrMetallicRoughness']['baseColorTexture']
            mode=basecol.get('extensions',{}).get('KHR_texture_transform',{})
            uv=read(attrs['TEXCOORD_'+str(basecol.get('texCoord',0))])
            uv=uv*np.array(mode.get('scale',[1,1]),dtype='float32')+np.array(mode.get('offset',[0,0]),dtype='float32')
            normal=read(attrs['NORMAL'])@np.linalg.inv(mat[:3,:3])
            normal=normal/np.maximum(1e-6,np.linalg.norm(normal,axis=1))[:,None]
            tri=read(p['indices']).reshape(-1).astype('uint32')
            prim.append((np.column_stack([pos,normal,uv]).astype('<f4'),tri,layer))
    for r in g['scenes'][g.get('scene',0)]['nodes']:visit(r,np.eye(4))
    if not prim:raise Exception('Empty: '+k)
    lower=np.min([a[:,:3].min(axis=0) for a,_,_ in prim],axis=0)
    upper=np.max([a[:,:3].max(axis=0) for a,_,_ in prim],axis=0)
    centre=(lower+upper)/2
    centre[1]=lower[1]
    if k in ('tree_small_02','jacaranda_tree'):centre[:]=0.
    if k in shrubbery:
        origin=work/(k+'.npy')
        crown=np.load(origin)-centre
        np.save(origin,crown.astype('float32'))
    if k in ('jacaranda_tree','tree_small_02',*shrubbery):
        np.load(work/(k+'.npy')).astype('<f4').tofile(work/(k+'.centres'))
    if k in needles:
        if k=='fir_tree_01':centre[0]=centre[2]=0.
        else:centre[0],centre[2]=-6.,0.
        crown=np.fromfile(work/(k+'.centres'),dtype='<f4').reshape(-1,3)
        crown-=centre
        crown.astype('<f4').tofile(work/(k+'.centres'))
    factor=.1 if k=='steel_frame_shelves_01' else 1
    size=(upper-lower)*factor
    print(k,np.round(size,2))
    record=[]
    for i,(v,t,layer) in enumerate(prim):
        v[:,:3]=(v[:,:3]-centre)*factor
        f=k+'-'+str(i)
        v.tofile(work/(f+'.v'))
        t.tofile(work/(f+'.i'))
        record.append([f,layer])
    items[k]={'size':size.tolist(),'parts':record}

if __name__=='__main__':
    if '--extra' in sys.argv:
        items=json.loads((work/'parts.json').read_text())
        layers={Path(path):i for i,path in enumerate(json.loads((work/'layers.json').read_text()))}
    else:
        for k in props:read_prop(k)
        (work/'layers.json').write_text(json.dumps([str(p) for p in layers]))
    assert len(layers)==33
    for k in extra:read_prop(k)
    (work/'parts.json').write_text(json.dumps(items))
    (work/'layer-count').write_text(str(len(layers)+7))
