import {vec,dt,forward,clamp} from './motion.js'
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z,a.y-b.y)
const closest=(nodes,p)=>{let m=Infinity,n=0;nodes.forEach((v,j)=>{const d=dist(p,v);if(d<m){m=d;n=j}});return n}
function route(nodes,p,q){
  if(!nodes.length)return []
  const start=closest(nodes,p),end=closest(nodes,q),queue=[start],via=new Map([[start,null]])
  for(let k=0;k<queue.length;k++){
    const id=queue[k];if(id===end)break
    for(const j of nodes[id].links)if(!via.has(j)){via.set(j,id);queue.push(j)}
  }
  const path=[];if(via.has(end))for(let i=end;i!=null;i=via.get(i))path.unshift(vec(nodes[i]))
  return path
}
export function botInput(g,a){
  const mind=a.ai??={scan:Math.random()*.27,path:[],nav:0,fireAt:0,cover:0,last:a.p.clone(),stuck:0}
  const level=g.opt.difficulty??1,t=g.time,eye=a.eyes(),i={actions:[],yaw:a.yaw,pitch:a.pitch,x:0,z:0}
  const infected=g.mode==='infection'&&a.team===1
  const courier=g.mode==='ctf'&&(g.flags[1-a.team].carrier===a.id||a.id%4>=2)
  const assault=g.mode==='battle'&&a.id%4>=2
  if(!courier&&g.mode!=='infection'&&g.mode!=='waves'){
    const car=g.nearby(a)
    if(!a.ride&&car&&['tank','apc','jeep'].includes(car.type)&&a.id%3!==0&&t>(mind.exit||0))i.actions.push('KeyE')
    if(a.ride&&mind.stuck>8){i.actions.push('KeyE');mind.exit=t+9}
  }
  if((mind.scan-=dt)<=0){
    mind.scan=.13+Math.random()*.11
    const old=mind.target;mind.target=null;let best=[42,61,84][level]
    for(const b of g.actors){
      if(!g.hostile(a,b)||b.dead)continue
      const dir=b.eyes().sub(eye),d=dir.length();dir.normalize()
      if(b.noise&&d<57){mind.sound=b.p.clone();mind.heard=t+3}
      if(d>best||d>10&&!b.noise&&forward(a.yaw).dot(dir)<-.32)continue
      const obstruction=g.space.ray(eye,dir,d-.4,a.ride?.collider)
      if(obstruction&&obstruction.collider!==b.ride?.collider)continue
      best=d;mind.target=b
    }
    if(mind.target&&old!==mind.target)mind.fireAt=t+[.7,.38,.21][level]+Math.random()*.23
    mind.miss=(Math.random()-.5)*[.16,.072,.032][level];mind.lift=(Math.random()-.5)*[.1,.05,.022][level]
    if(a.p.distanceTo(mind.last)<.22)mind.stuck++;else mind.stuck=0;mind.last.copy(a.p)
  }
  if(a.bag.gun.ammo<1||(!mind.target&&a.bag.gun.ammo<a.bag.spec.mag*.55))i.actions.push(a.bag.gun.reserve?'KeyR':'next')
  if(!a.ride&&!courier&&g.nearest(a,g.loot,1.6)&&!mind.target&&!g.nearby(a))i.actions.push('KeyE')
  const target=mind.target&&!mind.target.dead?mind.target:null
  let goal=g.goal?.(a)||g.data.bases[1-a.team]
  if(!target&&mind.heard>t&&!courier&&!assault)goal=mind.sound
  if(!a.ride&&!target&&g.mode!=='infection'&&g.mode!=='waves'&&a.id%3===1&&t>(mind.exit||0)){
    const car=g.nearest(a,g.cars.filter(c=>['apc','tank','jeep'].includes(c.type)),13)
    if(car)goal=car.p
  }
  if(courier&&g.flags[a.team].carrier===null){
    const carrying=g.flags[1-a.team].carrier===a.id,side=(a.id%4===2?1:-1)*(carrying?-1:1),sign=(a.team?-1:1)*(carrying?-1:1)
    const flank=g.data.radius>50?36:12
    if(a.p.z*sign>20)goal={x:side*flank,y:0,z:sign*16}
    else if(a.p.z*sign>-24)goal={x:side*flank,y:0,z:-sign*28}
  }
  if(target&&!courier&&!(assault&&a.p.distanceTo(target.p)>12)){
    const dir=target.center().sub(eye),d=dir.length();dir.y+=.19
    goal=target.p
    if(!infected&&(a.bag.timer||a.hp<37)&&t>mind.cover){
      mind.cover=t+1.5;mind.shelter=null;let nearest=12
      for(const c of g.data.boxes){
        if(c.h<1||c.w+c.d>17||dist(a.p,c)>nearest)continue
        const spot=vec(c).sub(target.p);spot.y=0;spot.normalize().multiplyScalar(Math.max(c.w,c.d)*.55+1).add(c);spot.y=a.p.y
        mind.shelter=spot;nearest=dist(a.p,c)
      }
    }
    if(mind.shelter&&t<mind.cover)goal=mind.shelter
    else if(!infected){
      const yaw=Math.atan2(-dir.x,-dir.z)+mind.miss
      const err=Math.atan2(Math.sin(yaw-a.yaw),Math.cos(yaw-a.yaw))
      i.yaw=a.yaw+clamp(err,-.16,.16);i.pitch=Math.atan2(dir.y,Math.hypot(dir.x,dir.z))+mind.lift
      i.fire=t>mind.fireAt&&Math.abs(err)<.16&&Math.sin(t*4+a.id)>-.72;i.aim=d>10
      i.z=d>17?1:d<5?-.62:.07;i.x=Math.sin(t*2.4+a.id)*.71
      return i
    }
  }
  if(!goal)return i
  if(t>mind.nav){
    const delta=vec(goal).sub(a.p);const d=delta.length()
    mind.path=d>6&&g.space.ray(eye,delta.normalize(),d)?route(g.data.nodes,a.p,goal):[];mind.nav=t+1.45
  }
  while(mind.path.length&&dist(mind.path[0],a.p)<2.2)mind.path.shift()
  const point=mind.path[0]||goal,dir=vec(point).sub(a.p)
  i.yaw=Math.atan2(-dir.x,-dir.z);i.pitch*=.85;i.z=dir.length()>.8?1:0;i.sprint=infected||courier||dir.length()>12
  if(courier&&target&&t>mind.fireAt&&forward(i.yaw).dot(target.p.clone().sub(a.p).normalize())>.97)i.fire=true
  i.jump=dir.y>.6||!!g.space.ray(a.center(),forward(i.yaw),1.04)||mind.stuck>2
  if(mind.stuck>4){i.x=1;mind.nav=0}
  return i
}
