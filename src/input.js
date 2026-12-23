import {clamp,params} from './core/motion.js'
export function debugPanel(){
  const div=document.querySelector('#debug');div.innerHTML='F3 · ФИЗИКА'
  for(const [key,n] of Object.entries(params)){
    const label=document.createElement('label');label.innerHTML=`${key} <input type=range min="${n*.4}" max="${n*2}" step="0.01" value="${n}"><output>${n}</output>`
    label.querySelector('input').oninput=e=>{params[key]=+e.target.value;label.lastChild.value=e.target.value};div.append(label)
  }
  return div
}
export class Input {
  constructor(canvas,settings){
    this.yaw=this.pitch=0;this.keys=new Set();this.actions=[];this.enabled=true
    const debug=debugPanel()
    addEventListener('keydown',e=>{
      if(e.target.matches('input,select,textarea')||e.repeat)return
      if(e.code==='F3'){e.preventDefault();debug.hidden=!debug.hidden;if(!debug.hidden)document.exitPointerLock();return}
      if(e.code==='Escape')return this.pause?.()
      if(!this.enabled)return
      e.preventDefault();this.keys.add(e.code);this.actions.push(e.code)
    })
    addEventListener('keyup',e=>this.keys.delete(e.code))
    addEventListener('blur',()=>this.clear())
    canvas.oncontextmenu=e=>e.preventDefault()
    canvas.onmousedown=e=>{if(!this.enabled)return;this.lock();this.keys.add('m'+e.button);this.actions.push('m'+e.button)}
    addEventListener('mouseup',e=>this.keys.delete('m'+e.button))
    addEventListener('mousemove',e=>{
      if(document.pointerLockElement!==canvas||!this.enabled)return
      const s=.0021*settings.sens*(this.keys.has('m2')?.52:1)
      this.yaw-=e.movementX*s;this.pitch=clamp(this.pitch-e.movementY*s,-1.48,1.48)
    })
    canvas.onwheel=e=>{if(this.enabled)this.actions.push(e.deltaY>0?'next':'prev')}
    this.lock=()=>{if(!document.pointerLockElement&&debug.hidden)canvas.requestPointerLock()?.catch(()=>{})}
  }
  clear(){this.keys.clear();this.actions=[]}
  read(){
    const down=k=>this.keys.has(k),actions=this.actions.splice(0)
    return {yaw:this.yaw,pitch:this.pitch,x:down('KeyD')-down('KeyA'),z:down('KeyW')-down('KeyS'),jump:down('Space'),sprint:down('ShiftLeft'),fire:down('m0')||actions.includes('m0'),aim:down('m2'),hook:down('KeyC'),actions}
  }
}
