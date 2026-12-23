import * as T from 'three'
import {WorldView,radar} from './world.js'
import {Actors} from './actors.js'
import {Effects,ViewGun} from './fx.js'
import {createPaw} from './models/paw.js'
import {createWeapon} from './models/guns.js'
import {createVehicle} from './models/vehicles.js'
import {disposeModel,group,box,bake} from './models/shapes.js'
import {forward,vec,clamp} from './core/motion.js'
import {vehicleHint} from './core/vehicles.js'
import {objective,victory} from './core/rules.js'

export function quality(settings){return settings.quality==='auto'?((navigator.hardwareConcurrency||4)<6?'low':'medium'):settings.quality}
export function resize(r,c,s){
  if(r.xr.isPresenting)return
  const q=quality(s);r.setPixelRatio(Math.min(devicePixelRatio,{low:.8,medium:1,high:1.6}[q]));r.setSize(innerWidth,innerHeight,false)
  c.aspect=innerWidth/innerHeight;c.updateProjectionMatrix();r.shadowMap.enabled=q!=='low';r.shadowMap.type=T.PCFShadowMap
}
export class Display {
  constructor(data,settings,menu=false){
    this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(70,innerWidth/innerHeight,.033,450);this.rig=group(this.scene);this.rig.add(this.camera)
    this.settings=settings;this.world=new WorldView(this.scene,data,quality(settings));this.menu=menu
    if(menu){
      const stage=this.stage=group(this.scene,0,6.39,38);this.podium=group(stage)
      box(this.podium,0x1f3a49,0,-.22,0,7,.38,4);box(this.podium,0x576867,0,-.042,0,7,.084,4)
      for(let j=-6;j<=6;j++)box(this.podium,0xe4b451,j*.51,-.001,-1.62,.29,.011,.39).rotation.y=.37
      bake(this.podium)
      const shade=new T.Mesh(new T.CircleGeometry(1,28),new T.MeshBasicMaterial({color:0x091826,opacity:.34,transparent:true,depthWrite:false}));shade.rotation.x=-Math.PI/2;shade.scale.set(.84,.48,1);shade.position.y=.009;stage.add(shade);this.shade=shade
      this.plane=createVehicle('plane',0);this.plane.scale.setScalar(.82);this.scene.add(this.plane)
      this.key=new T.DirectionalLight(0xfffaf1,1.47);this.key.position.set(-3,6,4);this.scene.add(this.key)
      this.light=new T.PointLight(0xffb043,13,6);this.light.position.set(2,2,-1);stage.add(this.light)
    }else{
      this.actors=new Actors(this.scene);this.fx=new Effects(this.scene);this.view=new ViewGun(this.camera);this.markers=[]
      this.broken=new Set();this.flash=new T.PointLight(0xff9940,0,11);this.scene.add(this.flash);this.lastDust=0
    }
  }
  refresh(){this.world.dispose();this.world=new WorldView(this.scene,this.world.data,quality(this.settings));this.broken?.clear()}
  showcase(t,page){
    const c=this.camera,s=this.settings,armory=page==='armory',id=JSON.stringify([s.style,s.weapon,armory]);const scale=innerWidth/innerHeight
    if(id!==this.look){
      if(this.hero)disposeModel(this.hero)
      this.look=id;this.hero=armory?group():createPaw(0,s.style);this.stage.add(this.hero)
      const gun=createWeapon(s.weapon)
      if(armory){this.hero.add(gun);gun.position.z=(s.weapon<2?.08:.24);this.hero.scale.setScalar(s.weapon<2?2.65:1.64)}else this.hero.userData.socket.add(gun)
    }
    const hero=this.hero,framing=page==='character'||armory?.72:.685
    c.fov=38;c.updateProjectionMatrix();c.position.set(0,7.51,42);c.rotation.set(-.027,0,0)
    hero.position.set((framing-.5)*2*scale*4*Math.tan(c.fov*Math.PI/360),armory?1.03:0,0)
    if(armory)hero.rotation.set(.23,1.34+.31*Math.sin(t*.91),-.13)
    else{hero.rotation.y=Math.PI-.16+.087*Math.sin(t*.52);hero.userData.pose({time:t,speed:0,pitch:.06});hero.userData.socket.rotation.y=.88}
    this.shade.position.x=hero.position.x;this.shade.visible=!armory
    this.plane.position.set(-18+Math.sin(t*.123)*10,15+Math.sin(t*.5),-16);this.plane.rotation.set(-.21,-1.14,-.26)
    this.world.update(t,c,9.7)
  }
  draw(g,a,alpha,elapsed,xr){
    const c=this.camera,v=a.ride,s=this.settings,view=this.view
    this.actors.update(g,a,alpha);this.flash.intensity*=Math.exp(-12*elapsed)
    for(const j of g.broken)if(!this.broken.has(j)){this.broken.add(j);this.world.map.destroy(j);g.space.boxes[j].setEnabled(false)}
    for(const b of g.bombs)this.fx.spawn(b.p,0xe54d26,.045,.205,null,null,0)
    for(const actor of g.actors)if(actor.rope)this.fx.spawn(actor.arms[0].pos,0xffba42,.025,.026,null,actor.rope,0)
    if(g.time-this.lastDust>.065){
      this.lastDust=g.time
      for(const car of g.cars){
        if(car.timer)continue
        if(Math.abs(car.speed)>4&&car.p.y<.2)this.fx.spawn(car.p,0xd1b486,.62,.35,new T.Vector3(0,1.7,0),null,1.8)
        if(car.hp<car.spec.hp*.5)this.fx.spawn(car.center(),0x343b40,1.61,.61,new T.Vector3(Math.random()-.5,2.5,Math.random()-.5),null,.7)
      }
    }
    this.fx.update(elapsed)
    const scope=a.aim&&[10,11].includes(a.bag.id)&&!v&&!xr
    view.update(a,elapsed,g.time,!xr&&!a.dead&&!v&&!scope)
    if(!xr){
      const killer=a.dead&&g.actors.find(b=>b.id===a.lastKiller),follow=killer||a
      this.rig.position.set(0,0,0);this.rig.rotation.set(0,0,0)
      c.position.lerpVectors(follow.prev,follow.p,alpha);c.position.y+=1.48
      const shake=view.recoil*.12+a.hurt*.014*Math.sin(g.time*80)
      c.rotation.set(follow.pitch+shake,follow.yaw,shake*.22,'YXZ')
      if(v||killer){
        c.position.y+=(v?v.spec.h*.76:.74)
        const back=forward(follow.yaw,follow.pitch).negate(),max=v?Math.max(5,v.spec.d*1.39):3.8
        const hit=g.space.ray(c.position,back,max,v?.collider)
        c.position.addScaledVector(back,hit?Math.max(.09,hit.timeOfImpact-.36):max)
        c.rotation.x-=v?.072:.135
      }
      const fov=v?76:scope?23:s.fov-(a.aim?24:0)
      c.fov+=(fov-c.fov)*(1-Math.exp(-elapsed*20));c.updateProjectionMatrix()
    }
    this.world.update(g.time,xr?this.rig:c,g.hour,g.weather)
    const markers=g.mode==='battle'?g.points:g.mode==='ctf'?g.flags:g.guide?[{p:g.guide,team:-1}]:[]
    markers.forEach((p,j)=>{
      let o=this.markers[j]
      if(!o){o=this.markers[j]=group(this.scene);box(o,0xe6e6c3,0,2,0,.064,4,.064);const flag=new T.Mesh(new T.BoxGeometry(1.5,1,.07),new T.MeshBasicMaterial());flag.position.set(.75,3.46,0);o.add(flag)}
      o.position.copy(p.p);o.rotation.y=Math.sin(g.time*2)*.11;o.children[1].material.color.set([0x13bdfc,0xff4321][p.team]??0xffd351)
    })
  }
  dispose(){
    this.world.dispose();this.actors?.dispose();this.fx?.dispose()
    if(this.shade){this.shade.geometry.dispose();this.shade.material.dispose()}
    for(const m of [this.hero,this.podium,this.plane,this.view?.root])if(m)disposeModel(m)
    for(const m of this.markers||[]){m.children[1].geometry.dispose();m.children[1].material.dispose()}
    if(this.view){this.view.flash.geometry.dispose();this.view.flash.material.dispose()}
    this.scene.clear()
  }
}
export function hudState(g,a,code,xp=0){
  const bag=a.bag,v=a.ride,killer=g.actors.find(b=>b.id===a.lastKiller),l=g.nearest(a,g.loot),c=g.nearby(a)
  const zone=g.data.zones.reduce((best,p)=>!best||a.p.distanceTo(p)<a.p.distanceTo(best)?p:best,null)?.name||''
  const hint=v?vehicleHint(v):c&&(!l||l.p.distanceTo(a.p)>1.15)?`E • ${c.spec.name}`:l?`E • ${g.weapons[l.gun.id].name}`:bag.magOut?'Вставьте магазин':!bag.gun.ammo?'R • Перезарядка':''
  return {hp:a.hp,maxHp:a.maxHp,team:a.team,weapon:bag.id,weaponName:bag.spec.name,ammo:bag.gun.ammo,reserve:bag.gun.reserve,reload:bag.progress,hit:a.hit,hurt:a.hurt,aim:a.aim,spread:clamp(bag.cone(a.aim,false)*240,4,26),scope:a.aim&&[10,11].includes(bag.id)&&!v,score:g.mode==='ffa'?[a.kills,Math.max(...g.actors.filter(b=>b!==a).map(b=>b.kills),0)]:g.score,limit:g.limit,seconds:g.seconds,mode:g.mode,hint,zone,objective:objective(g,a),feed:g.feed,vehicle:v?.spec.name||'',vehicleHp:v?Math.ceil(v.hp/v.spec.hp*100):0,dead:a.dead>0,respawn:a.dead,killer:killer?.name||'',kills:a.kills,deaths:a.deaths,xp,won:victory(g,a),draw:g.winner===-1,stats:g.actors.map(({name,team,kills,deaths,score})=>({name,team,kills,deaths,score})).sort((x,y)=>y.score-x.score),code,tools:g.mode==='sandbox',hour:g.hour,weather:g.weather,grenades:a.grenades}
}
export function paintHud(ui,state,g,a){ui.hud(state);radar(document.getElementById('radar'),g,a)}
