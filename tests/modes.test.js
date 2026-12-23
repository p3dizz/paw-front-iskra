import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/core/game.js'
import {initPhysics} from '../src/core/motion.js'
import {updateRules,victory} from '../src/core/rules.js'
import {arena} from '../src/arena.js'
await initPhysics()
function match(mode){const data=arena();data.points=[{x:0,y:0,z:2}];const g=new Game(data,{mode});return [g,g.add(0,'A'),g.add(1,'B')]}
test('TDM and FFA close immediately at the limit',()=>{
  for(const m of ['tdm','ffa']){const [g,a,b]=match(m);a.kills=g.score[0]=g.limit-1;g.damage(a,b,130);g.tick();assert.ok(g.ended&&victory(g,a)&&!victory(g,b));g.dispose()}
})
test('CTF: steal, drop on death, return and secure third point',()=>{
  const [g,a,b]=match('ctf');const flag=g.flags[1];a.p.copy(flag.base);updateRules(g);assert.equal(flag.carrier,a.id)
  a.p.x+=5;g.damage(b,a,130);assert.ok(flag.drop);b.p.copy(a.p);updateRules(g);assert.equal(flag.drop,0)
  a.equip();a.p.copy(flag.base);updateRules(g);g.score[0]=2;a.p.copy(g.flags[0].base);updateRules(g);assert.ok(g.ended&&victory(g,a));g.dispose()
})
test('Infection: touch converts, survivors win after 300 seconds',()=>{
  for(const touch of [true,false]){const [g,a,b]=match('infection');assert.equal(g.seconds,300);if(touch)b.p.copy(a.p);else g.seconds=.01;g.tick();assert.equal(g.winner,touch?1:0);g.dispose()}
})
test('Military Battle: control bleeds tickets',()=>{const [g,a]=match('battle');g.score[1]=1;for(let i=0;i<460;i++)g.tick();assert.ok(g.ended&&victory(g,a));g.dispose()})
