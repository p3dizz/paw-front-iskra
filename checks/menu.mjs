import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
await mkdir('shots',{recursive:true})
const b=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
  const p=await b.newPage({viewport:{width:960,height:540}}),errors=[]
  await p.addInitScript(()=>localStorage.setItem('pawfront-v1',JSON.stringify({quality:'low',fps:10})))
  p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});p.on('console',m=>{if(m.type()==='error'){console.log(m.text());errors.push(m.text())}})
  const click=k=>p.locator(`[data-act="${k}"]`).click({timeout:20000}),shot=async name=>{await p.evaluate(()=>paw.step(0));await p.screenshot({path:`shots/${name}.jpg`,quality:88})}
  await p.goto('http://localhost:5173/?manual');await p.waitForFunction(()=>!!window.paw);await p.waitForFunction(()=>paw.display.hero)
  await shot('home');await click('character');await p.selectOption('#body','2');await shot('character');await click('back')
  await click('armory');await click('next');await shot('armory');await click('back')
  await click('settings');await p.selectOption('#quality','low');await click('back');await click('play');await p.selectOption('#mode','ctf');await shot('play');await click('start')
  await p.waitForSelector('#radar');await p.keyboard.down('w');await p.evaluate(()=>paw.step(20));await p.keyboard.up('w');await shot('hud')
  await p.keyboard.press('Escape');await click('leave');await click('sandbox');await click('start');await p.keyboard.press('b');await click('spawn:bot');await click('spawn:weapon');await click('resume')
  assert.equal(await p.evaluate(()=>paw.game.actors.length),2);await p.evaluate(()=>{paw.game.seconds=.01;paw.step(1)});await shot('results');await click('leave');await click('exit');await click('home');assert.deepEqual(errors,[])
}finally{await b.close()}
