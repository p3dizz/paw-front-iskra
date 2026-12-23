import R from '@dimforge/rapier3d-compat'
import {Vector3 as V, MathUtils} from 'three'

export const dt = 1/60, clamp = MathUtils.clamp, vec = p=>new V(p.x,p.y,p.z)
export function forward(yaw,pitch=0){return new V(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))}
export const params={gravity:22,friction:18,push:1.12,speed:6.6,sprint:10,jump:8.3,climb:5.8,reach:1.65,cap:16,air:4.2}
const rot={x:0,y:0,z:0,w:1}, solid=0x00010001, palm=new R.Ball(.118)
export const initPhysics=()=>R.init()
export class Space {
  constructor(data){
    this.radius=data.radius
    const w=this.world=new R.World({x:0,y:-params.gravity,z:0});w.timestep=dt
    this.boxes=data.boxes.map((b,i)=>{const c=this.box(b); c.boxId=i;return c})
    this.controller=w.createCharacterController(.016)
    this.controller.enableAutostep(.36,.13,true)
    this.controller.enableSnapToGround(.17)
    w.step()
  }
  box({x,y,z,w,h,d}){return this.world.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z).setCollisionGroups(solid))}
  ray(o,d,range,ignore){return this.world.castRay(new R.Ray(o,d),range,true,undefined,solid,ignore)}
  sweep(o,d,shape=palm,ignore){return this.world.castShape(o,rot,d,shape,.002,1,true,undefined,solid,ignore)}
  step(){this.world.step()}
  dispose(){this.world.free()}
}

export class Walker {
  constructor(space,p){
    this.space=space
    const make=(desc)=>space.world.createCollider(desc.setCollisionGroups(0x00020002).setSensor(true))
    this.body=make(R.ColliderDesc.capsule(.49,.36))
    this.arms=[-1,1].map(side=>({side,c:make(R.ColliderDesc.ball(.118)),pos:new V(),offset:new V()}))
    this.reset(p)
  }
  reset(p){
    this.p=vec(p);this.p.y+=.025;this.prev=this.p.clone();this.v=new V();this.yaw=p.yaw||0;this.pitch=0
    this.grounded=false;this.climbing=false;this.phase=0;this.coyote=0;this.buffer=0;this.history=[];this.held=false
    this.body.setTranslation(this.center())
    for(const a of this.arms){a.anchor=null;a.offset.set(a.side*.36,.96,0);a.pos.copy(this.p).add(a.offset);a.c.setTranslation(a.pos)}
  }
  center(){return this.p.clone().add(new V(0,.85,0))}
  eyes(){return this.p.clone().add(new V(0,1.48,0))}
  dispose(){for(const c of [this.body,...this.arms.map(a=>a.c)])this.space.world.removeCollider(c,false)}
  // The two sweeps constrain both the arm segment and the path travelled by the palm.
  reach(a,offset,plant){
    const origin=this.p.clone();origin.y+=1.16
    const d=offset.clone();d.y-=1.16;d.clampLength(0,params.reach)
    const hit=this.space.sweep(origin,d)
    const target=origin.addScaledVector(d,hit?Math.max(0,hit.time_of_impact-.002):1)
    const travel=target.clone().sub(a.pos)
    const contact=travel.lengthSq()>.00001 && this.space.sweep(a.pos,travel)
    if(contact)target.copy(a.pos).addScaledVector(travel,Math.max(0,contact.time_of_impact-.004))
    const shoulder=this.p.clone();shoulder.y+=1.16
    if(!plant || (!hit&&!contact) || a.anchor?.distanceTo(target)>.95||a.anchor?.distanceTo(shoulder)>params.reach)a.anchor=null
    const initial=plant&&(hit||contact)&&!a.anchor
    if(initial)a.anchor=target.clone()
    const delta=a.offset.clone().sub(offset);a.offset.copy(offset)
    a.pos.copy(a.anchor||target)
    if(a.pos.distanceTo(shoulder)>params.reach){
      const pull=a.pos.clone().sub(shoulder).setLength(params.reach),stop=this.space.sweep(shoulder,pull)
      a.pos.copy(shoulder).addScaledVector(pull,stop?Math.max(0,stop.time_of_impact-.003):1)
    }
    a.c.setTranslation(a.pos)
    return a.anchor?(initial?new V():delta):null
  }
  move(i={}){
    const {p,v,space}=this, cfg=params
    this.prev.copy(p);this.yaw=i.yaw??this.yaw;this.pitch=i.pitch??this.pitch
    const front=forward(this.yaw),side=new V(-front.z,0,front.x)
    const wish=front.clone().multiplyScalar(i.z||0).addScaledVector(side,i.x||0).clampLength(0,1)
    const walking=wish.lengthSq()>.01, vr=!!i.hands
    const wall=!vr&&i.jump&&space.ray(this.center(),walking?wish:front,.86)
    this.climbing=!!wall
    const speed=i.sprint?cfg.sprint:cfg.speed
    this.phase+=dt*(wall?2.6:walking?speed*.4:1.2)
    let push=new V(), grips=0
    for(let k=0;k<2;k++){
      const a=this.arms[k], phase=(this.phase+k*.5)%1, stroke=phase<.56
      let offset
      if(vr)offset=vec(i.hands[k])
      else{
        offset=side.clone().multiplyScalar(a.side*.33)
        const swing=stroke?.5-phase/.56:(phase-.56)/.44-.5
        if(wall){offset.addScaledVector(walking?wish:front,stroke?.92:.28);offset.y=1.24+swing*1.24}
        else if(walking && this.grounded){offset.addScaledVector(wish,swing*1.38);offset.y=stroke?-.05:.05+.86*Math.sin((phase-.56)/.44*Math.PI)}
        else {offset.addScaledVector(front,.42);offset.y=.84+.036*Math.sin(this.phase*4+k)}
      }
      const impulse=this.reach(a,offset,vr||stroke&&(walking||wall))
      if(impulse){grips++; push.add(impulse)}
    }
    if(grips)push.multiplyScalar(cfg.push/dt/grips).clampLength(0,cfg.cap)
    this.jumped=false
    if(vr){
      if(grips){v.copy(push);if(!this.held)this.history=[]}
      else if(this.held && this.history.length)v.copy(this.history.reduce((sum,s)=>sum.add(s),new V())).multiplyScalar(1/this.history.length)
      else if(this.grounded)v.multiplyScalar(Math.exp(-cfg.friction*dt))
      this.held=!!grips
    }else{
      const stride=grips&&walking&&this.grounded?clamp(push.dot(wish)/speed,.7,1.25):1
      const gain=1-Math.exp(-dt*(this.grounded||wall?cfg.friction:cfg.air))
      v.x+=(wish.x*speed*stride-v.x)*gain;v.z+=(wish.z*speed*stride-v.z)*gain
      this.coyote=this.grounded?.11:this.coyote-dt
      this.buffer=i.jump&&!this.lastJump?.14:this.buffer-dt;this.lastJump=i.jump
      if(wall){v.y=cfg.climb*(grips?clamp(push.y/cfg.climb,.85,1.15):1);this.buffer=0}
      else if(this.buffer>0&&this.coyote>0){v.y=cfg.jump;this.coyote=this.buffer=0;this.jumped=true}
    }
    if(!wall&&!(vr&&grips))v.y-=cfg.gravity*dt
    if(this.rope){const dir=this.rope.clone().sub(this.center());if(dir.length()<1.8||!i.hook)this.rope=null;else v.lerp(dir.normalize().multiplyScalar(cfg.cap),.31)}
    v.clampLength(0,cfg.cap)
    const ctrl=space.controller
    ctrl.computeColliderMovement(this.body,v.clone().multiplyScalar(dt),undefined,solid)
    const m=ctrl.computedMovement();p.add(m)
    this.grounded=ctrl.computedGrounded()&&v.y<=.01
    if(this.grounded||v.y>0&&m.y<.001)v.y=0
    for(const key of ['x','z'])p[key]=clamp(p[key],1-space.radius,space.radius-1)
    this.body.setTranslation(this.center())
    if(grips){this.history.push(vec(m).multiplyScalar(1/dt));if(this.history.length>5)this.history.shift()}
    if(p.y< -28)this.reset({x:0,y:8,z:0})
  }
}
