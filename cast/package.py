"""Bundle just the checked masters, portable motions and contact prints."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import hashlib
import json
import struct

out=Path('exports')
out.mkdir(exist_ok=True)
path=out/'The-Bell-Below-Rigs.zip'
roster={'Clerk':63,'Creel':74,'Toller':71,'Kit':58}
fields={'Listen','Walk','Reach','Recoil','Recover'}
operator={'Listen','Run','Reach','Brace','Watch'}
files={'README.md':Path('cast/README.md')}
for name,count in roster.items():
    base=Path('.work/dressed',name)
    blend=base.with_suffix('.blend')
    printout=base.with_suffix('.png')
    motion=Path('.work/rigs',name+'-motion.glb')
    buf=motion.read_bytes()
    tag,version,length,jlength,chunk=struct.unpack_from('<4sIII4s',buf)
    assert tag==b'glTF' and version==2 and len(buf)==length and chunk==b'JSON'
    gltf=json.loads(buf[20:20+jlength])
    assert len(gltf['skins'][0]['joints'])==count and len(gltf['meshes'])==4
    assert {a['name'] for a in gltf['animations']}==(operator if name=='Kit' else fields)
    assert all(a['channels'] for a in gltf['animations'])
    assert blend.stat().st_size>5e6 and printout.stat().st_size>22000
    assert printout.stat().st_mtime>=blend.stat().st_mtime>=motion.stat().st_mtime
    for asset in [blend,printout,motion]:files[name+'/'+asset.name]=asset
root='The Bell Below/'
sums=[]
tmp=path.with_suffix('.tmp')
with ZipFile(tmp,'w',compression=ZIP_DEFLATED,compresslevel=6) as z:
    for label,src in files.items():
        data=src.read_bytes()
        sums.append(hashlib.sha256(data).hexdigest()+'  '+label)
        z.writestr(root+label,data)
    z.writestr(root+'SHA256SUMS','\n'.join(sums)+'\n')
with ZipFile(tmp,'r') as z:
    assert z.testzip() is None and len(z.namelist())==14
    for line in z.read(root+'SHA256SUMS').decode().splitlines():
        sha,label=line.split('  ',1)
        assert hashlib.sha256(z.read(root+label)).hexdigest()==sha
tmp.replace(path)
print(path,path.stat().st_size,'bytes',len(sums),'checksums OK')
