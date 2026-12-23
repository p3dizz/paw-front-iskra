import {dt,forward,vec} from './motion.js'
const resistance={crate:48,fence:72,cover:138,barrel:26}
export function impact(g,c,a,n){
  if(c.car)return c.car.hurt(g,a,n)
  const idx=c.boxId,b=g.data.boxes[idx]
  if(!b||!resistance[b.kind]||g.broken.has(idx))return
  const hp=(g.durability.get(idx)??resistance[b.kind])-n
  if(hp>0){g.durability.set(idx,hp);return}
  c.setEnabled(false);g.broken.add(idx);g.durability.delete(idx)
  g.event('debris',a,{p:vec(b),color:b.color})
  if(b.kind==='barrel')explode(g,a,vec(b),7,146)
}
export function explode(g,a,p,r,force){
  g.event('blast',a,{p})
  for(const b of g.actors){
    const delta=b.center().sub(p),dist=delta.length()
    if(dist>=r||b.dead||b.ride||!g.hostile(a,b))continue
    const block=g.space.ray(p,delta.normalize(),dist-.25)
    if(block&&!g.broken.has(block.collider.boxId))continue
    g.damage(a,b,force*(1-dist/r));b.v.addScaledVector(delta,6);b.v.y=5
  }
  for(const c of g.cars){const d=c.center().distanceTo(p);if(d<r)c.hurt(g,a,force*(1-d/r))}
  for(const [j,b] of g.data.boxes.entries())if(resistance[b.kind]&&p.distanceTo(b)<r)impact(g,g.space.boxes[j],a,force*(1-p.distanceTo(b)/r))
}
export function gadget(g,a,key){
  if(g.mode==='infection'&&a.team)return
  const dir=forward(a.yaw,a.pitch),eye=a.eyes()
  if(key==='KeyF'&&!a.melee){
    a.melee=.52;a.blade=true;a.noise=.45;g.event('melee',a)
    const h=g.trace(a,eye,dir,2.3)
    if(h.target)g.damage(a,h.target,68)
    else if(h.solid)impact(g,h.solid,a,68)
  }
  if(key==='KeyQ'&&a.grenades>0&&!a.melee){
    a.grenades--;a.melee=.45;a.blade=false
    const v=dir.multiplyScalar(18).addScaledVector(a.v,.45);v.y+=4
    g.bombs.push({p:eye,v,owner:a,life:1.9});g.event('melee',a)
  }
  if(key==='KeyC'&&!a.rope){
    const hit=g.space.ray(eye,dir,38)
    if(hit&&hit.timeOfImpact>2){a.rope=eye.addScaledVector(dir,hit.timeOfImpact);g.event('grapple',a)}
  }
}
export function updateBombs(g){
  for(let j=g.bombs.length-1;j>=0;j--){
    const b=g.bombs[j];b.life-=dt
    if(b.life<=0){g.bombs.splice(j,1);explode(g,b.owner,b.p,7.5,158);continue}
    b.v.y-=18*dt
    const offset=b.v.clone().multiplyScalar(dt),hit=g.space.sweep(b.p,offset)
    if(hit){
      b.p.addScaledVector(offset,Math.max(0,hit.time_of_impact-.004));b.v.reflect(vec(hit.normal1)).multiplyScalar(.48)
      if(b.v.length()<.5)b.v.set(0,0,0)
    }else b.p.add(offset)
  }
}
