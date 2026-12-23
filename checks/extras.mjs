import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
  const p=await b.newPage({viewport:{width:960,height:540}}),errors=[]
  p.on('pageerror',e=>{console.log(e);errors.push(e.message)});p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.addInitScript(()=>localStorage.setItem('pawfront-v1',JSON.stringify({quality:'low'})))
  await p.goto('http://localhost:5173/?manual');await p.waitForFunction(()=>window.paw)
  const step=n=>p.evaluate(n=>paw.step(n),n),shot=k=>p.screenshot({path:`shots/${k}.jpg`}),start=mode=>p.evaluate(mode=>paw.start({mode,map:'front',bots:0}),mode)
  await start('sandbox');await p.keyboard.press('q');await step(2);assert.equal(await p.evaluate(()=>paw.game.bombs.length),1);await step(113);await shot('grenade')
  for(const weather of ['rain','fog','sand']){await p.evaluate(w=>paw.spawn('weather',w),weather);await step(6);await shot(weather)}
  await p.evaluate(()=>{paw.spawn('weather','clear');paw.spawn('hour',23);paw.spawn('vehicle','tank')});await step(5);await shot('night')
  await start('training');await p.evaluate(()=>paw.player.reset({x:-6,y:0,z:46}));await p.keyboard.down('w');await p.keyboard.down('Space');await step(135);await p.keyboard.up('w');await p.keyboard.up('Space')
  await shot('training');console.log('training',await p.evaluate(()=>[paw.game.phase,paw.player.p]));assert.equal(await p.evaluate(()=>paw.game.phase),1)
  await p.evaluate(()=>{paw.input.yaw=-Math.PI/2;paw.input.pitch=0;paw.player.reset({x:-6,y:4.6,z:35})});await p.mouse.down();await step(22);await p.mouse.up();await step(2);assert.equal(await p.evaluate(()=>paw.game.phase),2)
  await start('waves');await step(62);await shot('wave');assert.equal(await p.evaluate(()=>paw.game.wave),1);assert.deepEqual(errors,[])
}finally{await b.close()}
