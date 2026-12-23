import test from 'node:test'
import assert from 'node:assert/strict'
import {hello,command,version} from '../src/core/protocol.js'
import {initPhysics} from '../src/core/motion.js'
import {Room} from '../server/room.js'
await initPhysics()
test('Wire version, room format, replay and server-only fields',()=>{
  assert.equal(hello({type:'join',code:'!',v:version}),null);assert.equal(hello({type:'join',code:'',v:0}),null)
  assert.equal(command({type:'input',seq:4},4),null)
  const i=command({type:'input',seq:8,x:40,score:80,hp:300,actions:['KeyQ','kill']});assert.equal(i.x,1);assert.deepEqual(i.actions,['KeyQ']);assert.equal(i.hp,undefined);assert.equal(i.score,undefined)
})
test('Eight slots, backfill, authoritative fire and broadcast',()=>{
  const r=new Room('ABCDE',{mode:'tdm',map:'cove'}),user=hello({type:'join',code:'ABCDE',v:1,weapon:10}),s=Array.from({length:9},()=>({readyState:1,bufferedAmount:0,send(m){this.last=JSON.parse(m)}}))
  for(const c of s.slice(0,8))assert.ok(r.join(c,user));assert.ok(!r.join(s[8],user))
  const [a,b]=r.game.actors;b.reset({x:0,y:0,z:23});r.receive(s[0],{type:'input',seq:1,fire:true,aim:true,score:77});for(let j=0;j<3;j++)r.step()
  assert.equal(b.hp,0);assert.equal(a.kills,1);assert.deepEqual(s[1].last.score,[1,0]);assert.equal(s[0].last.actors.length,8)
  r.leave(s[3]);assert.ok(r.game.actors[3].bot);assert.ok(r.join(s[8],user));r.dispose()
})
