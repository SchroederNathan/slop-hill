// Photographs stay here even when the player starts a new journey.
// Keep the contact prints apart from the large negatives. Only the open
// image needs a full-resolution decode, even with a long roll of film.
const stores=['prints','negatives']
function album(){
  return new Promise((resolve,reject)=>{
    // Keep photographs stored before the title changed.
    const task=indexedDB.open('the-bell-below/photographs',1)
    task.onupgradeneeded=()=>{
      const db=task.result
      db.createObjectStore('prints',{keyPath:'id'})
      db.createObjectStore('negatives')
    }
    task.onerror=()=>reject(task.error)
    task.onsuccess=()=>{
      const db=task.result
      db.onversionchange=()=>db.close()
      resolve(db)
    }
  })
}
function query(db,write,run){
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(stores,write?'readwrite':'readonly')
    const result=run(...stores.map(name=>tx.objectStore(name)))
    tx.oncomplete=()=>resolve(result?.result)
    tx.onabort=()=>reject(tx.error)
  })
}

// Private WebKit can accept ordinary bytes in IndexedDB while rejecting
// a Blob in the very same transaction. Read both encodings of old prints.
const photograph=data=>data instanceof ArrayBuffer?new Blob([data],{type:'image/jpeg'}):data

export class Roll {
  constructor(){
    this.loose=new Map()
  }
  open(){
    return this.db??=album().catch(()=>null)
  }
  async keep(print,negative){
    const db=await this.open()
    if(db)try{
      const [thumb,full]=await Promise.all([print.thumb.arrayBuffer(),negative.arrayBuffer()])
      await query(db,true,(list,images)=>{
        list.add({...print,thumb})
        images.add(full,print.id)
      })
      return true
    }catch{}
    // An ephemeral gallery still allows downloads in private browsing
    // or after the browser has refused an additional storage allocation.
    this.loose.set(print.id,{print,negative})
    return false
  }
  async list(){
    const db=await this.open()
    let prints=[]
    if(db){
      prints=await query(db,false,list=>list.getAll())
      for(const p of prints)p.thumb=photograph(p.thumb)
    }
    for(const {print} of this.loose.values())prints.push({...print,temporary:true})
    return prints.sort((a,b)=>b.taken-a.taken)
  }
  async image(id){
    if(this.loose.has(id))return this.loose.get(id).negative
    const db=await this.open()
    return db&&photograph(await query(db,false,(_,images)=>images.get(id)))
  }
  async remove(id){
    if(this.loose.delete(id))return
    const db=await this.open()
    if(!db)throw Error('Local photos are unavailable')
    await query(db,true,(list,images)=>{
      list.delete(id);images.delete(id)
    })
  }
}

// Take both copies while the WebGL drawing buffer is still valid.
function jpeg(canvas,q){
  return new Promise((resolve,reject)=>{
    canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Could not print the photograph')),'image/jpeg',q)
  })
}
export function expose(canvas,info){
  const {width,height}=canvas
  const scale=Math.min(1,352/Math.max(width,height))
  const proof=document.createElement('canvas')
  proof.width=Math.round(width*scale)
  proof.height=Math.round(height*scale)
  const ctx=proof.getContext('2d',{alpha:false})
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(canvas,0,0,proof.width,proof.height)
  const taken=Date.now()
  const id=crypto.randomUUID?.()??taken+'-'+Math.random()
  return Promise.all([jpeg(proof,.867),jpeg(canvas,.963)]).then(([thumb,negative])=>
    [{id,taken,thumb,width,height,...info},negative])
}
