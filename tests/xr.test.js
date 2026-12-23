import test from 'node:test'
import assert from 'node:assert/strict'
import {MagazineGesture} from '../src/xr.js'
import {initPhysics,Space,Walker} from '../src/core/motion.js'
import {arena} from '../src/arena.js'
await initPhysics()
test('VR magazine: grip, pull, belt, insertion; waving near gun does not reload',()=>{
  const m=new MagazineGesture();assert.equal(m.update(.1,1.3,false,true,false),undefined);assert.equal(m.phase,0)
  m.update(.1,1.4,true,true,false);assert.equal(m.update(.4,1.2,true,true,false),'removeMag');m.update(.5,.85,true,false,true);assert.equal(m.update(.11,1.3,true,false,true),'insertMag')
})
test('VR floor contact pulls body and carries momentum into release',()=>{
  const s=new Space(arena()),a=new Walker(s,{x:0,y:0,z:2})
  for(let n=0;n<12;n++){a.move({hands:[{x:-.3,y:.04,z:-.52+n*.045},{x:.32,y:1,z:-.38}]});s.step()}
  assert.ok(a.p.z<1.72);const z=a.p.z;a.move({hands:[{x:-.31,y:.42,z:0},{x:.32,y:1,z:-.38}]});assert.ok(a.p.z<z);s.dispose()
})
