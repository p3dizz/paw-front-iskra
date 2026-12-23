import {createPaw} from './models/paw.js'
import {createWeapon} from './models/guns.js'
import {disposeModel} from './models/shapes.js'
import {createVehicle} from './models/vehicles.js'
export class Actors {
  constructor(scene){this.scene=scene;this.models=new Map();this.drops=new Map();this.cars=new Map()}
  update(game,local,alpha){
    for(const v of game.cars){
      let m=this.cars.get(v);if(!m){m=createVehicle(v.type);this.cars.set(v,m);this.scene.add(m)}
      m.visible=!v.timer;m.position.lerpVectors(v.prev,v.p,alpha);m.rotation.y=v.yaw
      m.userData.drive({time:game.time,speed:v.speed,yaw:v.aim-v.yaw,pitch:v.pitch,fire:v.flash})
    }
    for(const [a,m] of this.models)if(!game.actors.includes(a)||m.team!==a.team||m.nick!==a.name){disposeModel(m);this.models.delete(a)}
    for(const a of game.actors){
      if(a===local)continue
      let m=this.models.get(a)
      if(!m){m=createPaw(a.team,a.style);m.team=a.team;m.nick=a.name;if(a.boss)m.scale.multiplyScalar(1.6);this.models.set(a,m);this.scene.add(m)}
      m.visible=!a.ride&&(!a.dead||a.dead>1.1);if(!m.visible)continue
      if(m.weapon!==a.bag.id){if(m.gun)disposeModel(m.gun);m.weapon=a.bag.id;m.gun=createWeapon(m.weapon);m.userData.socket.add(m.gun)}
      m.position.lerpVectors(a.prev,a.p,alpha);m.rotation.y=a.yaw
      const ready=a.flash>0||a.aim||a.v.length()<1.3||a.bag.timer>0
      m.gun.visible=ready&&!a.climbing
      m.userData.pose({time:game.time+a.id,speed:a.v.length(),air:!a.grounded,climb:a.climbing,fire:a.flash,reload:a.bag.progress,hit:a.hurt,dead:a.dead?(3-a.dead)/3:0,pitch:a.pitch,ready,hands:a.remoteHands})
    }
    for(const [l,o] of this.drops)if(!game.loot.includes(l)){disposeModel(o);this.drops.delete(l)}
    for(const l of game.loot){let o=this.drops.get(l);if(!o){o=createWeapon(l.gun.id);this.drops.set(l,o);this.scene.add(o)}o.visible=!l.timer;o.rotation.y=game.time;o.position.copy(l.p);o.position.y+=.8+.11*Math.sin(game.time*2)}
  }
  dispose(){for(const m of [...this.models.values(),...this.drops.values(),...this.cars.values()])disposeModel(m)}
}
