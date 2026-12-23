import * as T from 'three'
import {weapons} from './core/weapons.js'
import {vec} from './core/motion.js'
import {createHand,createWeapon} from './models/guns.js'
import {disposeModel,bake,group,box,barrel} from './models/shapes.js'

export class Effects {
  constructor(scene){
    this.count=0;this.pool=Array.from({length:384},()=>({life:0,v:new T.Vector3(),p:new T.Vector3()}))
    this.mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),this.pool.length)
    this.mesh.frustumCulled=false;this.mesh.count=0;scene.add(this.mesh);this.tmp=new T.Object3D()
  }
  spawn(p,color,life,size,v,end,gravity=9){
    const e=this.pool[this.count++%this.pool.length];e.p.copy(p);e.v.copy(v||{x:0,y:0,z:0});Object.assign(e,{color,life,size,end,gravity,duration:life})
  }
  burst(p,count,color,power=3,duration=.4){
    for(let j=0;j<count;j++)this.spawn(p,color,duration*(.5+Math.random()),.02*power,new T.Vector3(Math.random()-.5,Math.random(),Math.random()-.5).multiplyScalar(power))
  }
  shot(e,muzzle){
    const color=weapons[e.index]?.color??0xffc35a
    this.spawn(muzzle||e.p,color,.075,.014,null,vec(e.to),0)
    if(e.contact)this.burst(e.to,5,color)
  }
  update(dt){
    let i=0;const t=this.tmp,m=this.mesh
    for(const e of this.pool)if(e.life>0){
      e.v.y-=dt*e.gravity;e.p.addScaledVector(e.v,dt);t.position.copy(e.p);t.scale.setScalar(e.size*e.life/e.duration)
      if(e.end){t.lookAt(e.end);t.position.lerp(e.end,.5);t.scale.z=e.p.distanceTo(e.end)}
      else t.rotation.set(e.life,e.life*3,0)
      t.updateMatrix();m.setMatrixAt(i,t.matrix);m.setColorAt(i++,new T.Color(e.color));e.life-=dt
    }
    m.count=i;if(i){m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true}
  }
  dispose(){this.mesh.removeFromParent();this.mesh.dispose();this.mesh.geometry.dispose();this.mesh.material.dispose()}
}
export class ViewGun {
  constructor(camera){
    this.root=new T.Group();camera.add(this.root);this.recoil=0;this.aim=0
    this.hands=[-1,1].map(side=>{const g=createHand(side,0);this.root.add(g);g.scale.setScalar(.75);return g})
    this.flash=new T.Mesh(new T.OctahedronGeometry(.075),new T.MeshBasicMaterial({color:0xffd775}));this.flash.visible=false
    const blade=this.blade=group(this.root)
    barrel(blade,0x182e41,0,0,0,.032,.23);box(blade,0xf78c23,0,0,-.1,.04,.18,.027)
    box(blade,0xe6edd9,0,0,-.305,.02,.084,.38);box(blade,0x477086,0,.03,-.305,.023,.027,.38);bake(blade)
  }
  update(a,dt,time,visible){
    this.root.visible=visible;if(!visible)return
    const k=a.bag.id
    if(this.id!==k){
      if(this.gun)disposeModel(this.gun);this.id=k;this.gun=createWeapon(k);this.root.add(this.gun);this.gun.userData.muzzle.add(this.flash)
      this.hands[1].position.set(.033,-.068,.017);this.hands[0].position.set(-.05,-.06,k<2?-.065:-.285)
    }
    this.recoil*=Math.exp(-dt*18);this.aim+=((a.aim?1:0)-this.aim)*(1-Math.exp(-dt*18))
    const bob=Math.min(1,a.v.length()*.14)*(1-this.aim),r=Math.sin(Math.PI*a.bag.progress),s=1-this.aim
    this.root.position.set(.225*s+.011*Math.sin(time*10)*bob,-.192*s-([5,10,11].includes(k)?.276:.181)*this.aim-.09*r+.012*Math.cos(time*18)*bob,-.41+this.recoil*.45+.027*r)
    const swing=Math.sin(Math.PI*a.melee/.52)
    this.blade.visible=!!a.blade&&a.melee>0;this.gun.visible=!this.blade.visible;this.hands[0].visible=!this.blade.visible
    this.root.position.z-=swing*.24;this.root.position.x-=swing*.12
    this.root.rotation.set(.044*s+this.recoil+.22*r,.087*s+.3*r+swing*.43,-.037*s+.74*r-swing*.69)
    this.gun.userData.mag.position.y=-.062-.155*r;this.hands[0].position.y=-.06-.152*r
    this.flash.visible=a.flash>.55;this.flash.rotation.z=time*72;this.flash.scale.set(1,1,2.25)
  }
  muzzle(){return this.gun?.userData.muzzle.getWorldPosition(new T.Vector3())}
}
