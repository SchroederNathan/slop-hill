// Touch entries that name an action reuse the icon from the live control.
const sections=[
  ['On foot',[
    ['Walk','WASD','Left stick'],
    ['Look around','Mouse / arrows','Drag right side'],
    ['Run','Hold Shift','Stick to rim'],
    ['Crouch quietly','Hold C','Hold @crouch'],
    ['Jump','Space','@jump'],
    ['Use or read','E','@use'],
    ['Pause','Esc','@pause'],
  ]],
  ['In the fog',[
    ['Strike','Click / J','@swing'],
    ['Heavier strike','Hold click / J','Hold @swing'],
    ['Guard','Hold right click / K','Hold @guard'],
    ['Flashlight','F','@torch'],
    ['Check the time','Hold Q','Hold @watch'],
    ['Show route','R','@compass'],
    ['Exchange book & map','M / Tab','@map'],
  ]],
  ['Instruments',[
    ['Turn or tune','A D / wheel','Drag sideways'],
    ['Read details','H','Describe'],
    ['Confirm','E','Action button'],
    ['Select a jack','1 – 8','Tap a socket'],
    ['Leave','Esc','Leave'],
  ]],
  ['Field kit',[
    ['Binoculars','V','@glasses'],
    ['Raise or lower camera','P','@camera'],
    ['Photo mode','X','@photo'],
    ['Magnify','Wheel / − +','− / +'],
    ['Take a photograph','Click / Space','Shutter'],
    ['View photographs','O','@album'],
  ]],
]

function element(tag,text='',style=''){
  const node=document.createElement(tag)
  node.textContent=text
  node.className=style
  return node
}
export function fieldGuide(touch){
  const list=document.getElementById('guide-actions')
  list.replaceChildren()
  for(const [title,rows] of sections){
    const group=element('div')
    const keys=element('dl')
    group.append(element('h3',title,'fine'),keys)
    for(const [label,keyboard,finger] of rows){
      const [words,icon]=(touch?finger:keyboard).split('@')
      const value=element('dd',words)
      if(icon){
        const button=document.querySelector('#controls [data-action="'+icon+'"]')
        const symbol=button.querySelector('svg').cloneNode(true)
        symbol.setAttribute('role','img')
        symbol.setAttribute('aria-label',button.getAttribute('aria-label'))
        value.append(symbol)
      }
      keys.append(element('dt',label),value)
    }
    list.append(group)
  }
}
