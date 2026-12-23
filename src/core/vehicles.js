import {Vector3 as V,Quaternion} from 'three'
import {vec,forward,clamp,dt} from './motion.js'

export const vehicles=[
  ['tank','Танк «Вал»',3.6,2.7,6,560,11,1.28,115,1.74],
  ['jeep','Джип «Песец»',2.3,2,4,170,23,2.55,19,.095],
  ['apc','Броневик «Панцирь»',3,2.65,5,370,16,1.85,33,.19],
  ['truck','Грузовик «Буран»',2.9,3,6,260,14,1.35,0,0],
  ['heli','Вертолёт «Шмель»',3,3.3,7,265,24,1.8,39,.185],
  ['plane','Штурмовик «Стриж»',9,2.7,7,225,37,1.56,25,.096],
  ['turret','Турель «Око»',1.6,1.9,1.6,290,0,0,28,.087]
].map(([type,name,w,h,d,hp,speed,turn,damage,interval])=>({type,name,w,h,d,hp,speed,turn,damage,interval}))
const up=new V(0,1,0)
export class Vehicle {
  constructor(g,spawn){
    this.spec=vehicles.find(v=>v.type===spawn.type);this.type=spawn.type;this.spawn={...spawn};this.space=g.space
    const {w,h,d}=this.spec
    this.collider=g.space.box({x:spawn.x,y:spawn.y+h*.5,z:spawn.z,w:this.type==='plane'?3:w,h:h*.88,d:d*.88});this.collider.car=this
    this.reset()
  }
  reset(){
    this.p=vec(this.spawn);this.p.y+=.026;this.prev=this.p.clone();this.hp=this.spec.hp;this.yaw=this.aim=this.spawn.yaw||0
    this.speed=this.vy=this.pitch=this.cool=this.timer=this.flash=this.steer=0;this.driver=null;this.collider.setEnabled(true);this.sync()
  }
  center(){return this.p.clone().addScaledVector(up,this.spec.h*.45)}
  sync(){this.collider.setTranslation(this.center());this.collider.setRotation(new Quaternion().setFromAxisAngle(up,this.yaw))}
  enter(a){this.driver=a;a.ride=this;a.rope=null;this.aim=a.yaw}
  exit(){
    const a=this.driver;if(!a)return
    const center=this.center();let spot
    for(const angle of [Math.PI/2,-Math.PI/2,Math.PI,0]){
      const d=forward(this.yaw+angle),n=(Math.abs(angle)===Math.PI/2?this.spec.w:this.spec.d)/2+1.1
      if(this.space.ray(center,d,n+.5,this.collider))continue
      const p=this.p.clone().addScaledVector(d,n);p.y+=.15
      if(Math.max(Math.abs(p.x),Math.abs(p.z))>this.space.radius-1)continue
      spot=p;break
    }
    if(!spot){spot=this.p.clone();spot.y+=this.spec.h+.3}
    this.driver=null;a.ride=null;a.reset({...spot,yaw:this.aim});a.v.copy(forward(this.yaw)).multiplyScalar(this.speed*.46)
  }
  hurt(g,a,n){
    if(this.timer||this.driver&&!g.hostile(a,this.driver))return
    this.hp=Math.max(0,this.hp-Math.round(n));a.hit=1
    if(!this.hp){
      const b=this.driver;this.exit();this.timer=13;this.collider.setEnabled(false)
      g.event('blast',a,{p:this.center()});if(b)g.damage(a,b,999)
      for(const t of g.actors)if(t.p.distanceTo(this.p)<5)g.damage(a,t,85)
    }
  }
  step(g,i={}){
    if(this.timer){if((this.timer-=dt)<=0)this.reset();return}
    this.prev.copy(this.p);this.cool-=dt;this.flash=Math.max(0,this.flash-5*dt)
    const s=this.spec,heli=this.type==='heli',plane=this.type==='plane',pilot=this.driver
    if(pilot){
      this.aim=pilot.yaw=i.yaw??pilot.yaw;this.pitch=pilot.pitch=clamp(i.pitch||0,-1.15,1.15)
      this.steer=i.x||0
      if(pilot.bot){const delta=this.aim-this.yaw;this.steer=clamp(-2*Math.atan2(Math.sin(delta),Math.cos(delta)),-1,1)}
      const throttle=pilot.bot?Math.max(i.z||0,.48):i.z||0
      this.speed+=(s.speed*throttle-this.speed)*(1-Math.exp(-dt*(plane?1.65:heli?2:3.5)))
      this.yaw-=this.steer*dt*s.turn*(this.speed<-.5?-1:1)
      if(heli)this.vy+=((i.jump?9:i.sprint?-8:0)-this.vy)*.09
      else if(plane)this.vy+=(clamp(this.speed/22,0,1)*(i.jump?13:i.sprint?-11:Math.sin(this.pitch)*16+1)-this.vy)*.055
      if(s.damage&&i.fire&&this.cool<=0){
        this.cool=s.interval;this.flash=1;pilot.noise=2
        const o=this.p.clone().addScaledVector(up,s.h*.86),d=forward(this.aim,this.pitch),hit=g.trace(pilot,o,d,245)
        if(hit.target)g.damage(pilot,hit.target,s.damage)
        if(hit.solid)g.impact(hit.solid,pilot,s.damage,hit.to)
        if(this.type==='tank'&&(hit.target||hit.solid)){
          g.event('blast',pilot,{p:hit.to});for(const b of g.actors)if(b!==hit.target&&b.p.distanceTo(hit.to)<4)g.damage(pilot,b,68)
        }
        g.event('vehicle',pilot,{p:o,to:hit.to,index:this.type==='tank'?1:8,contact:!!hit.solid})
      }
    }else this.speed*=.91
    if(!pilot||!heli&&!plane||plane&&this.speed<10)this.vy=Math.max(-17,this.vy-20*dt)
    if(s.speed&&(pilot||Math.abs(this.speed)>.08||this.p.y>.035)){
      const dir=forward(this.yaw).multiplyScalar(dt*this.speed);dir.y=this.vy*dt
      this.sync();const ctrl=this.space.controller;ctrl.computeColliderMovement(this.collider,dir,undefined,0x00010001)
      const m=ctrl.computedMovement();this.p.add(m)
      if(Math.abs(m.y)<.001)this.vy=0
      if(Math.hypot(m.x,m.z)<Math.abs(this.speed)*dt*.32)this.speed*=.55
      for(const k of ['x','z'])this.p[k]=clamp(this.p[k],4-this.space.radius,this.space.radius-4)
      this.p.y=clamp(this.p.y,0,65);this.sync()
    }
    if(pilot){pilot.prev.copy(pilot.p);pilot.p.copy(this.p);pilot.v.copy(forward(this.yaw)).multiplyScalar(this.speed);pilot.body.setTranslation(this.center())}
  }
}
export function vehicleHint(v){return `${v.spec.name}  ·  ${v.type==='turret'?'Мышь — наводка':'WASD — движение'}${['heli','plane'].includes(v.type)?'   Space / Shift — высота':''}${v.spec.damage?'   ЛКМ — огонь':''}   E — выход`}
