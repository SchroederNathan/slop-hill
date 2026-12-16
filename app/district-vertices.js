// Run after lightmap layout on the tightly sized district arrays.
// The hash only suggests a match. Compare each attribute bit for bit
// to preserve hard edges, UV seams, paint, charts and reflection anchors.
// Grass still needs its four original corners to derive the root.
export function compactDistricts(groups){
  const slots=new Uint32Array(32768)
  let dest=new Uint32Array(0)
  for(const g of groups){
    if(g.pass!=='solid')continue
    const {vertices:count,n,idx}=g
    if(count>dest.length)dest=new Uint32Array(2**Math.ceil(Math.log2(count)))
    // Compare float bits (including signed zero) and whole tuples of
    // bytes or shorts. A collision can only cost us a sharing opportunity.
    const p=new Uint32Array(g.p.buffer),uv=new Uint32Array(g.uv.buffer)
    const ink=new Uint32Array(g.ink.buffer),lm=new Uint32Array(g.lm.buffer)
    const end=g.end&&new Uint16Array(g.end.buffer)
    let size=0
    slots.fill(0)
    for(let i=0;i<count;i++){
      const a=i*3,b=i*2
      const slot=Math.imul(p[a]^(p[a+1]*3)^(p[a+2]*13)^uv[b],0x9e3779b1)>>>17
      const j=slots[slot]-1,c=j*3,d=j*2
      if(j>=0&&p[a]===p[c]&&p[a+1]===p[c+1]&&p[a+2]===p[c+2]&&
        uv[b]===uv[d]&&uv[b+1]===uv[d+1]&&ink[i]===ink[j]&&lm[i]===lm[j]&&
        n[a]===n[c]&&n[a+1]===n[c+1]&&n[a+2]===n[c+2]&&(!end||end[i]===end[j])){
        dest[i]=j
        continue
      }
      // The output cursor never passes the input, so every array can
      // be compacted in place. Slots refer to the new vertex numbers.
      if(size!==i){
        const x=size*3,y=size*2
        p[x]=p[a];p[x+1]=p[a+1];p[x+2]=p[a+2]
        n[x]=n[a];n[x+1]=n[a+1];n[x+2]=n[a+2]
        uv[y]=uv[b];uv[y+1]=uv[b+1]
        ink[size]=ink[i];lm[size]=lm[i]
        if(end)end[size]=end[i]
      }
      dest[i]=size++
      slots[slot]=size
    }
    if(size===count)continue
    g.vertices=g.capacity=size
    for(const name of ['p','n','uv','ink','lm','end']){
      const a=g[name]
      if(!a)continue
      const bytes=a.byteLength/count*size
      g[name]=a.buffer.transferToFixedLength?
        new a.constructor(a.buffer.transferToFixedLength(bytes)):a.slice(0,bytes/a.BYTES_PER_ELEMENT)
    }
    // WebGL 2 reserves the largest index for primitive restart.
    if(size<65535&&idx.BYTES_PER_ELEMENT===4)g.idx=new Uint16Array(idx.length)
    for(let i=0;i<idx.length;i++)g.idx[i]=dest[idx[i]]
  }
}
