import * as T from 'three'
import { batches, lettering } from './batch.js'
import { terrain } from './terrain.js'
import { random } from './layout.js'

const ink=0x25374b,glass=0x244d62,white=0xfff0cd,orange=0xff9728,red=0xe74d37
const sides=[-1,1]

export function buildMap(scene,data,quality='medium') {
  const root=new T.Group(),batch=batches(root,quality),rand=random(177),signs=[]
  const {add}=batch,small=data.id==='cove'
  const box=(...a)=>add('box',...a),pipe=(...a)=>add('pipe',...a)
  const trim=(x,y,z,w,h,d,c,a=0,r=0)=>add('box',x,y,z,w,h,d,c,a,r,0,true)
  const shadow=(x,z,w,d)=>add('disc',x,.047,z,w,1,d,0x18243b)
  const cleanup=terrain(root,data,add,quality)
  function plaque(text,x,y,z,w,h,s,c=ink){
    box(x,y,z,w,h,.1,c)
    signs.push([text,x,y,z+.06*s,w,h,s])
  }
  function structure(b) {
    const {x,z,w,h,d,color}=b
    box(x,h-.16,z,w+.28,.32,d+.28,ink)
    box(x,.36,z,w+.05,.72,d+.05,0x485769)
    box(x,h-.5,z,w+.1,.29,d+.1,white)
    for(const s of sides){
      const front=z+s*(d/2+.05)
      const count=Math.max(2,Math.floor(w/2.4))
      for(let y=h-1.55;y>1;y-=3) {
        for(let i=0;i<count;i++) {
          const u=x+w*((i+.5)/count-.5)
          box(u,y,front,w/count-.5,1.21,.13,glass)
          trim(u,y+.35,front+.08*s,w/count-.61,.34,.05,0x5591a0)
          trim(u,y-.64,front,w/count-.24,.11,.34,white)
        }
        for(const q of sides)box(x+q*(w/2+.03),y,z,.14,1.18,d*.62,glass)
      }
      trim(x+w*.39*s,h/2,z-d*.5*s,.16,h,.28,ink)
      if(h>5) {
        box(x,.99,front,1.6,1.98,.18,ink)
        trim(x,2.14,front,2.3,.14,.66,orange)
        trim(x+.42,1,front+s*.11,.26,.09,.06,white)
      }
    }
    if(h>6||color===0x168f99) {
      const u=x+w*.32
      pipe(u,h+2,z,.12,4,.12,ink)
      box(u+.85,h+3.1,z,1.7,.94,.06,orange)
      box(u+.5,h+3.1,z,.2,.95,.08,white)
      for(let i=0;i<3;i++)trim(u,h+1+i*.65,z,1.25-i*.25,.08,.08,ink)
    }
    if(b.radar){
      pipe(x,h+1,z,2,2,2,ink)
      add('gem',x,h+4.2,z,9,8,9,0xd5ede9)
      pipe(x,h+4.2,z,9,.21,9,orange)
    }
  }
  data.boxes.forEach((b,index)=>{
    const {x,y,z,w,h,d,color:c,kind:k}=b,top=y+h/2
    if(k==='ground')return // terrain owns the upper face
    if(['crate','cover','fence','barrel'].includes(k))batch.track(index)
    if(y-h/2<.1)shadow(x+.18,z+.19,w*1.58+.7,d*1.58+.7)
    if(!['tree','palm','barrel','fence','beacon'].includes(k))box(x,y,z,w,h,d,c)
    switch(k){
      case 'palm':
      case 'tree': {
        pipe(x,y,z,w*1.07,h,w*1.07,c,Math.PI/10)
        shadow(x+1,z+.6,w*4,w*3)
        for(let i=0;i<6;i++) {
          const a=i*Math.PI/3
          trim(x+Math.sin(a)*w*.48,h*.36,z+Math.cos(a)*w*.48,w*.17,h*.71,w*.13,i%2?0x76472f:0xae6940,a)
        }
        if(k==='palm') {
          for(let i=0;i<11;i++) {
            const a=i*2.4
            add('gem',x+Math.cos(a)*1.55,h+(i%2)*.7,z-Math.sin(a)*1.55,4.7,.49,1.45,i%2?0x68b73d:0x25905d,a,i%2?.38:-.29)
          }
          for(let i=0;i<5;i++)add('gem',x+Math.sin(i)*.45,h-.36,z+Math.cos(i)*.45,.6,.7,.6,0xac561e)
        } else {
          const size=Math.min(h*.68,w*4.6)
          for(let i=0;i<4;i++)add('cone',x,h*(.66+i*.124),z,size*(1-i*.15),h*.37,size*(1-i*.15),[0x145544,0x187758,0x259160,0x59b753][i],i+rand())
          for(let i=0;i<3;i++)trim(x,h*(.36+i*.07),z,w*1.9,.4,.46,c,i,.28)
        }
        break
      }
      case 'beacon':
        pipe(x,y,z,w*1.1,h,d*1.1,c)
        for(const a of [3,8,12])pipe(x,a,z,5.6,1.9,5.6,red)
        pipe(x,h,z,6.4,.5,6.4,ink);pipe(x,h+1,z,3,2,3,0xffc23b)
        add('cone',x,h+2.6,z,5,1.5,5,ink)
        break
      case 'building':structure(b);break
      case 'step':box(x,top-.14,z,w+.02,.23,d+.02,orange);break
      case 'bridge':
        for(const s of sides){
          box(x,y,z+s*d/2,w,.32,.08,orange)
          box(x+s*w/2,y,z,.08,.32,d,orange)
        }
        for(let i=.25;i<w;i+=.48)trim(x-w/2+i,top+.008,z,.032,.02,d,ink)
        break
      case 'crate':
        for(const s of sides){
          box(x+s*.56,y,z,.13,h+.03,d+.04,ink)
          box(x,y,z+s*.56,w+.04,h+.04,.13,ink)
          trim(x,y,z+s*.82,1.31,.13,.06,0xf1bd6a,0,.72)
        }
        break
      case 'cover':
        box(x,top-.23,z,w+.04,.21,d+.04,orange)
        for(const s of sides)box(x+s*w*.32,.19,z+s*d*.32,w>d?.32:w+.4,.38,d>w?.32:d+.4,ink)
        break
      case 'fence':{
        const count=Math.ceil(w/.75)
        for(let i=0;i<count;i++)box(x-w/2+w*(i+.5)/count,y,z,w/count-.055,h,d,c)
        for(const s of sides)box(x,y+h*.31*s,z,w,.16,d+.13,0x684331)
        break
      }
      case 'barrel':
        pipe(x,y,z,w,h,d,c)
        for(const a of [.11,.88])pipe(x,h*a,z,w+.045,.12,d+.045,ink)
        pipe(x,y,z,w+.02,.26,d+.02,white)
        break
      case 'container':
        for(const s of sides){
          box(x,y+1.26*s,z,w+.08,.16,d+.08,ink)
          for(let i=.28;i<Math.max(w,d);i+=.45){
            if(w>d)trim(x-w/2+i,y,z+s*d/2,.12,h,.12,c)
            else trim(x+w*s/2,y,z-d/2+i,.12,h,.12,c)
          }
          for(const q of sides)box(x+w*.49*s,y,z+d*.49*q,.16,h,.16,ink)
        }
        break
      case 'target':
        for(let i=0;i<5;i++)add('pipe',x,1.66,z+.2+i*.02,1.68-i*.32,.035,1.68-i*.32,i%2?white:red,0,0,Math.PI/2)
        break
      case 'rock':
        box(x,top-h*.19,z,w+.09,h*.092,d+.09,x>45&&z> -80?0xe7a15b:0x979490)
        break
      case 'hangar':
        if(w===1)for(let i=-9;i<=9;i+=3)box(x,y,z+i,1.13,h,.22,0x628395)
        if(w===24){
          box(x,7.12,z+10,w,.6,1,orange)
          plaque(x>0?'АНГАР  02':'АНГАР  01',x,7.2,z+10.55,7,1.2,1)
        }
        break
      case 'tunnel':box(x,4.15,z,w,.28,d+.08,orange);break
    }
    batch.track(-1)
  })
  for(const s of sides) {
    const z=(small?16:35)*s,tint=s===1?0x16bced:0xf35b48
    for(const q of sides) {
      plaque(q===s?'ЦЕНТР   ↑':s===1?'01   ВОЛНА':'02   РИФ',0,4.45,z+1.87*q,6.4,1.14,q)
      for(const a of sides){
        box(a*4.12,4.43,z+1.85*q,1.76,.61,.16,tint)
        for(let i=0;i<3;i++)trim(a*(3.62+i*.49),4.43,z+1.96*q,.19,.58,.04,white,0,-a*.45)
      }
    }
    for(const q of sides) {
      box(4.96*q,2,z,.14,4,1.2,ink)
      for(let i=0;i<5;i++)box(4.94*q,.4+.8*i,z,.2,.32,1.21,orange)
      pipe(8.8*q,6.6,z,.105,4,.105,ink)
      box(8.8*q+.91,8,z,1.82,1.2,.04,tint)
      box(8.8*q+.45,8,z,.24,.93,.06,white)
    }
    if(!small) {
      plaque('ПРОХОД   ↑',12*s,5,-81.92,6,1.1,1)
      plaque(s>0?'ВОСТОК   →':'←   ЛЕС',s*11,4.91,3.65*s,5,.88,s)
    }
  }
  const clearSigns=lettering(root,signs)
  batch.finish()
  // A flock circles the objective; wing angles trail the lead bird.
  const birds=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color:ink}),14)
  birds.frustumCulled=false;root.add(birds);scene.add(root)
  const wing=new T.Object3D()
  return {
    destroy(i){batch.show(i,false)},restore(i){batch.show(i,true)},
    update(time,camera){
      batch.update(camera.position)
      for(let i=0;i<7;i++) {
        const a=time*.17-i*.07,r=(small?22:43)+i*(i%2?1:-1)*1.4
        for(const s of sides) {
          wing.position.set(Math.sin(a)*(r+s*.41),24+Math.sin(a*3)+i*.49,Math.cos(a)*(r+s*.41))
          wing.rotation.set(0,a-Math.PI/2,s*(.13+.45*Math.sin(time*5+i)),'YXZ')
          wing.scale.set(.94,.065,.25);wing.updateMatrix();birds.setMatrixAt(i*2+(s+1)/2,wing.matrix)
        }
      }
      birds.instanceMatrix.needsUpdate=true
    },
    dispose(){root.removeFromParent();batch.dispose();cleanup();clearSigns?.();birds.dispose();birds.geometry.dispose();birds.material.dispose()}
  }
}
