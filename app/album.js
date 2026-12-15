const $=s=>document.querySelector(s)
const num=i=>String(i).padStart(2,'0')
const label=p=>p.place+' / '+p.focal+' mm · '+p.aperture+' · '+p.film
const fileName=p=>'The Bell Below - '+p.place+' - '+p.taken+'.jpg'
function describe(p){
  return label(p)+' · '+String(p.heading).padStart(3,'0')+'°'
}

export class Album {
  constructor(roll,journey){
    this.roll=roll
    this.journey=journey
    this.root=$('#album')
    this.grid=$('#contact-sheet')
    this.large=$('#lightbox')
    this.image=$('#original')
    this.confirm=$('#discard')
    this.notes=$('#album-notes')
    this.serial=0
    this.index=-1
    this.urls=[]
    this.root.querySelector('#previous-frame').onclick=()=>this.show(this.index-1)
    this.root.querySelector('#next-frame').onclick=()=>this.show(this.index+1)
    $('#all-frames').onclick=()=>this.back()
    $('#remove-frame').onclick=()=>{
      this.confirm.hidden=false
      $('#keep-frame').focus({preventScroll:true})
    }
    $('#keep-frame').onclick=()=>{this.confirm.hidden=true}
    $('#discard-frame').onclick=()=>this.remove()
    $('#take-picture').onclick=()=>{
      if(journey.studio.active){journey.back();return}
      journey.resume()
      journey.photos.open()
    }
  }
  releaseImage(){
    this.image.removeAttribute('src')
    $('#download-frame').removeAttribute('href')
    if(this.url)URL.revokeObjectURL(this.url)
    this.url=null
  }
  release(){
    this.serial++
    this.index=-1
    this.releaseImage()
    for(const url of this.urls)URL.revokeObjectURL(url)
    this.urls=[]
    this.grid.replaceChildren()
    this.large.hidden=true
    this.confirm.hidden=true
    this.root.classList.remove('enlarged')
  }
  async open(){
    this.release()
    const here=this.serial
    this.notes.textContent='Loading photographs…'
    $('#empty-roll').hidden=true
    await this.journey.photos.saving
    if(this.serial!==here)return
    try{
      this.items=await this.roll.list()
      if(this.serial!==here)return
      this.notes.textContent=this.items.length===0?'':this.items.some(p=>p.temporary)?
        'Download temporary prints before closing this tab.':'Saved in this browser'
      $('#empty-roll').hidden=!!this.items.length
      for(const [i,p] of this.items.entries()){
        const button=document.createElement('button')
        button.className='contact'
        const title=document.createElement('span')
        title.textContent=p.place
        const stamp=document.createElement('b')
        stamp.textContent=p.temporary?'Temporary':num(this.items.length-i)
        const picture=new Image()
        this.urls.push(picture.src=URL.createObjectURL(p.thumb))
        picture.alt=label(p)
        picture.loading='lazy'
        button.append(picture,title,stamp)
        button.onclick=()=>this.show(i)
        this.grid.append(button)
      }
    }catch{this.notes.textContent='This browser could not open the album.'}
  }
  async show(i){
    if(i<0||i>=this.items.length)return
    const p=this.items[i],frame=++this.serial
    this.index=i
    this.releaseImage()
    this.confirm.hidden=true
    this.root.classList.add('enlarged')
    this.large.hidden=false
    this.image.src=this.urls[i]
    this.image.alt=describe(p)
    $('#photo-name').textContent=p.place
    $('#photo-spec').textContent=p.focal+' mm  ·  '+p.aperture+'  ·  '+p.film+'  ·  '+p.width+' × '+p.height
    $('#frame-number').textContent=(p.temporary?'Temporary · ':'')+num(this.items.length-i)+' / '+num(this.items.length)
    $('#previous-frame').disabled=i===0
    $('#next-frame').disabled=i===this.items.length-1
    $('#download-frame').download=fileName(p)
    try{
      const photo=await this.roll.image(p.id)
      if(frame!==this.serial)return
      if(!photo)throw Error()
      this.url=URL.createObjectURL(photo)
      this.image.src=$('#download-frame').href=this.url
      $('#all-frames').focus({preventScroll:true})
    }catch{
      if(frame===this.serial)$('#photo-spec').textContent='Original unavailable'
    }
  }
  async remove(){
    if(this.index===-1||this.removing)return
    this.removing=true
    const serial=this.serial
    try{
      await this.roll.remove(this.items[this.index].id)
      if(this.serial===serial)await this.open()
    }catch{
      if(serial===this.serial)$('#photo-spec').textContent='Could not remove this photograph'
    }finally{
      this.removing=false
      this.confirm.hidden=true
    }
  }
  key(code){
    if(this.index===-1||!this.confirm.hidden)return
    if(code==='ArrowRight')this.show(this.index+1)
    if(code==='ArrowLeft')this.show(this.index-1)
  }
  back(){
    if(this.index===-1)return false
    if(!this.confirm.hidden){this.confirm.hidden=true;return true}
    this.releaseImage()
    this.serial++
    this.large.hidden=true
    this.root.classList.remove('enlarged')
    this.grid.children[this.index]?.focus({preventScroll:true})
    this.index=-1
    return true
  }
}
