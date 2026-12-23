import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/core/game.js'
import {initPhysics} from '../src/core/motion.js'
import {layout} from '../src/map/layout.js'
import {explode} from '../src/core/destruction.js'
import {Vector3 as V} from 'three'
await initPhysics()
const map=layout('front')
test('Blast destroys cover and barrel chain, colliders are disabled',()=>{
  const g=new Game(map),a=g.add(0,'A');for(const kind of ['crate','barrel','fence','cover']){
    const j=g.data.boxes.findIndex(b=>b.kind===kind);g.impact(g.space.boxes[j],a,170);g.space.step();assert.ok(g.broken.has(j));assert.ok(!g.space.boxes[j].isEnabled())
  }
  assert.ok(g.events.some(e=>e.kind==='blast'));g.dispose()
})
test('Grenade, melee cooldown, grapple release and vehicle respawn',()=>{
  const g=new Game(map),a=g.add(0,'A'),b=g.add(1,'B',0,{}, {x:0,y:0,z:44.5})
  const action=(actions,hook=false)=>g.tick(new Map([[a.id,{actions,hook}]]))
  action(['KeyF']);assert.equal(b.hp,32);action(['KeyF']);assert.equal(b.hp,32)
  for(let i=0;i<35;i++)g.tick();action(['KeyQ']);assert.equal(a.grenades,2);assert.equal(g.bombs.length,1)
  for(let i=0;i<130;i++)g.tick();assert.equal(g.bombs.length,0);assert.ok(g.events.some(e=>e.kind==='blast'))
  a.reset({x:-8,y:0,z:46});action(['KeyC'],true);assert.ok(a.rope);action([]);assert.ok(!a.rope)
  const c=g.cars[0];c.hurt(g,a,600);assert.equal(c.hp,0);assert.ok(c.timer>0);for(let i=0;i<790;i++)g.tick();assert.equal(c.hp,c.spec.hp);g.dispose()
})
test('Training ends only after roof, dummy and drive; fifth wave boss can be defeated',()=>{
  const g=new Game(map,{mode:'training'}),a=g.add(0,'A');a.reset({x:-6,y:4.65,z:35});g.tick();assert.equal(g.phase,1);g.damage(a,g.target,999);g.tick();assert.equal(g.phase,2)
  g.cars[0].enter(a);g.cars[0].p.set(0,.1,0);g.tick();assert.equal(g.winner,0);g.dispose()
  const w=new Game(map,{mode:'waves'}),p=w.add(0,'A');w.wave=4;w.gap=.01;w.tick();assert.equal(w.wave,5);assert.ok(w.actors.find(a=>a.boss).hp>500)
  for(const bot of w.actors.slice(1))w.damage(p,bot,999);w.tick();assert.equal(w.winner,0);w.dispose()
})
