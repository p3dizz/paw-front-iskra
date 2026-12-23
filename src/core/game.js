import {Vector3 as V,Ray,Sphere} from 'three'
import {dt,Walker,Space,forward,vec,clamp} from './motion.js'
import {Loadout,clip,weapons} from './weapons.js'
import {botInput} from './ai.js'
import {Vehicle} from './vehicles.js'
import {setup,onKill,dropFlags,goal,updateRules} from './rules.js'
import {scenarios} from './scenarios.js'
import {gadget,updateBombs,impact} from './destruction.js'

export class Fighter extends Walker {
  constructor(space,id,spawn,team,name,weapon=2,style={}){
    super(space,spawn);Object.assign(this,{id,team,name,style,kills:0,deaths:0,score:0,weapon,bot:false})
    this.equip()
  }
  equip(){
    this.hp=this.maxHp=this.boss?650:100;this.bag=new Loadout(this.weapon);this.dead=0;this.hit=this.hurt=this.flash=0;this.noise=0;this.grenades=3;this.melee=0;this.rope=null;this.ride=null;this.lastKiller=null
  }
}
export class Game {
  constructor(data,opt={}){
    this.data=data;this.opt=opt;this.space=new Space(data);this.time=0;this.seq=0;this.actors=[];this.events=[];this.cars=[];this.feed=[]
    this.loot=data.loot.map(p=>({p:vec(p),gun:clip(p.weapon),timer:0,base:true}))
    this.mode=opt.mode||'tdm';this.score=[0,0];this.seconds=600;this.limit=50;this.ended=false
    this.cars=data.vehicles.map(p=>new Vehicle(this,p));this.space.step()
    this.broken=new Set();this.durability=new Map();this.bombs=[]
    setup(this)
  }
  add(team,name,weapon,style,spawn){
    const sp=this.data.spawns[team],id=this.seq++
    const a=new Fighter(this.space,id,spawn||sp[Math.floor(id/2)%sp.length],team,name,weapon,style)
    if(this.mode==='ffa'&&!spawn){const p=this.data.nodes[(id*131+43)%this.data.nodes.length];if(p)a.reset(p)}
    this.actors.push(a);return a
  }
  remove(a){dropFlags(this,a);a.ride?.exit();a.dispose();this.actors.splice(this.actors.indexOf(a),1)}
  goal(a){return goal(this,a)}
  impact(c,a,n){impact(this,c,a,n)}
  nearby(a){return this.nearest(a,this.cars,4.15)}
  bot(team){
    const id=this.seq,names=['Скок','Риф','Шип','Ампер','Капля','Гром','Мох','Лоск','Яр','Фокс','Кварц','Рокот','Блеск','Жук','Пик','Байт']
    const a=this.add(team,names[id%16],(id*5+2)%14,{body:id%4,helmet:1+id%3,mask:id%4,armor:1+id%3,pack:id%3,uniform:id%4})
    a.bot=true;return a
  }
  event(kind,a,extra={}){this.events.push({kind,id:a?.id,p:a?.p.clone(),...extra})}
  hostile(a,b){return a!==b&&(this.mode==='ffa'||a.team!==b.team)}
  damage(a,b,n){
    if(b.dead||!this.hostile(a,b))return
    b.hp=Math.max(0,b.hp-Math.round(n));a.hit=1;b.hurt=1
    this.event('hit',a,{target:b.id,p:b.center()})
    if(b.hp===0){
      b.ride?.exit()
      b.dead=3;b.deaths++;b.lastKiller=a.id;a.kills++;a.score+=100;onKill(this,a,b)
      this.feed.unshift(`${a.name}  ›  ${b.name}`);this.feed.length=Math.min(5,this.feed.length);this.event('death',b)
    }
  }
  trace(a,o,d,range){
    const solid=this.space.ray(o,d,range,a.ride?.collider)
    let dist=solid?.timeOfImpact??range, target, head=false
    const ray=new Ray(o,d),pt=new V()
    for(const b of this.actors){
      if(b.dead||b.ride||!this.hostile(a,b)||b.p.distanceToSquared(o)>(dist+2)**2)continue
      const scale=b.boss?1.6:1
      for(const [y,r] of [[.51,.43],[.98,.43],[1.46,.329]]){
        const center=b.p.clone();center.y+=y*scale
        if(ray.intersectSphere(new Sphere(center,r*scale),pt)&&pt.distanceTo(o)<dist){dist=pt.distanceTo(o);target=b;head=y>1.3}
      }
    }
    return {dist,target,head,to:o.clone().addScaledVector(d,dist),solid:target?null:solid?.collider}
  }
  fire(a,i){
    const bag=a.bag,w=bag.spec
    if(!bag.fire()){
      if(!bag.gun.ammo&&!bag.timer&&!i.hands){if(bag.reload())this.event('reload',a);else if(i.actions?.includes('m0'))this.event('empty',a)}
      return
    }
    a.flash=1;a.noise=1.8
    const cone=bag.cone(i.aim,a.v.length()>5),o=i.origin?vec(i.origin):a.eyes()
    for(let n=0;n<w.pellets;n++){
      const phi=Math.random()*Math.PI*2,r=cone*Math.sqrt(Math.random())
      const d=forward(a.yaw+Math.sin(phi)*r,a.pitch+Math.cos(phi)*r)
      const h=this.trace(a,o,d,w.range)
      const damage=w.damage*(h.head?1.55:1)*clamp(1.45-h.dist/w.range,.55,1)
      if(h.target)this.damage(a,h.target,damage)
      if(h.solid)this.impact?.(h.solid,a,damage,h.to)
      this.event('shot',a,{p:o,to:h.to,index:bag.id,first:n===0,contact:!!(h.solid||h.target)})
    }
  }
  nearest(a,arr,r=2.35){let near;for(const l of arr){if(l.timer||l.driver)continue;const d=a.p.distanceTo(l.p);if(d<r){r=d;near=l}}return near}
  actions(a,i){
    const bag=a.bag
    for(const key of i.actions||[]){
      if(key==='KeyF'||key==='KeyQ'||key==='KeyC')gadget(this,a,key)
      if(/^Digit[1-7]$/.test(key)){const id=(+key.at(-1)-1)*2;bag.select(bag.id===id||!bag.slots[id]?id+1:id)}
      if(key==='next'||key==='prev')bag.cycle(key==='next'?1:-1)
      if(key==='KeyR'&&bag.reload())this.event('reload',a)
      if(key==='removeMag'&&bag.reload(true))this.event('reload',a)
      if(key==='insertMag'&&bag.magOut){bag.insert();this.event('pickup',a)}
      if(key==='KeyG'){
        const gun=bag.drop();if(gun)this.loot.push({p:a.p.clone().addScaledVector(forward(a.yaw),.65),gun,timer:0})
      }
      if(key==='KeyE'){
        const l=this.nearest(a,this.loot)
        if(l){bag.take({...l.gun});if(l.base)l.timer=18;else this.loot.splice(this.loot.indexOf(l),1);this.event('pickup',a)}
      }
    }
  }
  tick(inputs=new Map()){
    if(this.ended)return
    this.time+=dt;this.seconds=Math.max(0,this.seconds-dt)
    if(this.mode!=='sandbox')this.hour=(10+this.time/55)%24
    for(const l of this.loot)l.timer=Math.max(0,l.timer-dt)
    for(const car of this.cars)if(!car.driver)car.step(this)
    for(const a of this.actors){
      for(const k of ['hit','hurt','flash','noise','melee'])a[k]=Math.max(0,a[k]-dt*({hit:4,hurt:2,flash:9}[k]||1))
      if(a.dead){
        if(a.eliminated){a.dead=Math.max(.1,a.dead-dt);continue}
        if((a.dead-=dt)<=0){const sp=this.mode==='ffa'&&this.data.nodes.length?this.data.nodes:this.data.spawns[a.team];a.reset(sp[Math.floor(Math.random()*sp.length)]);a.equip();a.ai=null;this.event('respawn',a)}
        continue
      }
      const i=a.bot?botInput(this,a):inputs.get(a.id)||{}
      if(this.mode==='infection'){if(a.team){i.fire=false;i.sprint=true}i.actions=i.actions?.filter(k=>k!=='KeyE')}
      if(i.actions?.includes('KeyE')){
        if(a.ride){a.ride.exit();continue}
        const c=this.nearby(a);if(c&&!this.nearest(a,this.loot,1.15))c.enter(a)
      }
      if(a.ride){a.ride.step(this,i);continue}
      a.bag.tick();this.actions(a,i);a.move(i);a.aim=!!i.aim
      if(a.jumped)this.event('jump',a)
      if(i.hands)i.origin=a.arms[1].pos
      if(i.fire)this.fire(a,i)
    }
    updateBombs(this);this.space.step()
    updateRules(this);scenarios(this)
  }
  dispose(){this.space.dispose()}
}
