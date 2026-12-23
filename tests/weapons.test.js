import test from 'node:test'
import assert from 'node:assert/strict'
import {Loadout,weapons} from '../src/core/weapons.js'
import {Game} from '../src/core/game.js'
import {initPhysics} from '../src/core/motion.js'
import {arena} from '../src/arena.js'
await initPhysics()
test('Every weapon respects cadence, conserves rounds and cannot fire during reload',()=>{
  for(const w of weapons){
    const b=new Loadout(w.id);assert.ok(b.fire());assert.ok(!b.fire());assert.ok(b.reload());assert.ok(!b.fire())
    for(let i=0;i<300;i++)b.tick()
    assert.equal(b.gun.ammo,w.mag);assert.equal(b.gun.reserve,w.reserve-1)
    b.gun.ammo=0;b.gun.reserve=2;assert.ok(!b.fire());assert.ok(b.reload(true));assert.ok(!b.fire());b.insert();assert.equal(b.gun.ammo,2);assert.equal(b.gun.reserve,0)
  }
})
test('A wall stops bullets, friendlies are immune, deaths are counted once',()=>{
  const g=new Game(arena()),a=g.add(0,'A',10),b=g.add(1,'B'),c=g.add(0,'C')
  g.fire(a,{aim:true});assert.equal(b.hp,100);g.damage(a,c,200);assert.equal(c.hp,100)
  b.reset({x:0,y:0,z:-2});a.bag.cool=0;g.fire(a,{aim:true});g.damage(a,b,10);assert.equal(b.hp,0);assert.equal(a.kills,1);g.dispose()
})
