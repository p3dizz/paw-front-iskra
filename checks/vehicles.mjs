import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
  const p=await b.newPage({viewport:{width:960,height:540}}),errors=[]
  p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.goto('http://localhost:5173/?front');await p.waitForFunction(()=>!!window.paw)
  await p.evaluate(()=>{paw.step(0);for(const a of paw.game.actors.slice(1))paw.game.remove(a)})
  for(const type of ['jeep','tank','apc','truck','heli','plane','turret']){
    await p.evaluate(type=>{const c=paw.game.cars.find(c=>c.type===type);paw.player.reset({x:c.p.x+2,y:c.p.y,z:c.p.z});paw.input.yaw=c.yaw;paw.input.pitch=-.17;paw.step(1)},type)
    await p.keyboard.press('e');await p.keyboard.down('w');await p.keyboard.down('Space');await p.mouse.down()
    const result=await p.evaluate(()=>{paw.step(75);const v=paw.player.ride;return [v?.type,v?.p.toArray(),v?.hp]});console.log(result);assert.equal(result[0],type)
    if(['jeep','heli','tank'].includes(type))await p.screenshot({path:`shots/${type}.jpg`})
    await p.mouse.up();await p.keyboard.up('w');await p.keyboard.up('Space');await p.keyboard.press('e');assert.ok(await p.evaluate(()=>{paw.step(1);return !paw.player.ride}))
  }
  assert.deepEqual(errors,[])
}finally{await b.close()}
