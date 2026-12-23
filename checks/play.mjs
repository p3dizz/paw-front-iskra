import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
await mkdir('shots',{recursive:true})
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--disable-gpu-sandbox']})
const page=await browser.newPage({viewport:{width:960,height:540}}), errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.log(e)})
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());if(m.type()!=='debug')console.log(m.text().slice(0,240))})
const shot=name=>page.screenshot({path:`shots/${name}.jpg`,quality:85,timeout:15000})
const step=n=>page.evaluate(n=>{paw.step(n);return paw.player.p.toArray()},n)
try {
  await page.goto('http://localhost:5173/?check',{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.paw!==undefined,null,{timeout:20000})
  await step(10);await shot('arena')
  for(const [x,h,n] of [[0,4,116],[-9,8,155],[9,6,134]]){
    await page.evaluate(x=>paw.player.reset({x,y:0,z:2}),x)
    await page.keyboard.down('w');await page.keyboard.down('Space')
    const pos=await step(n);console.log('climb',x,pos);assert.ok(pos[1]>=h-.1)
    await page.keyboard.up('Space');await page.keyboard.up('w');await step(45)
  }
  await shot('roof')
  await page.evaluate(()=>{paw.player.reset({x:0,y:0,z:2});paw.input.yaw=0;paw.input.pitch=0})
  await page.mouse.down();await step(9);await shot('fire');await page.mouse.up()
  assert.ok(await page.evaluate(()=>paw.player.bag.gun.ammo<32))
  await page.keyboard.press('r');await step(120)
  assert.equal(await page.evaluate(()=>paw.player.bag.gun.ammo),32)
  await page.keyboard.press('6');await step(15);await shot('rifle')
  assert.equal(await page.evaluate(()=>paw.player.bag.id),10)
  await page.evaluate(()=>{for(let i=1;i<8;i++)paw.game.bot(i%2);paw.game.actors[1].reset({x:1,y:0,z:-2})})
  await step(12);await shot('bots');await step(360)
  const score=await page.evaluate(()=>paw.game.score);console.log('score',score);assert.ok(score[0]+score[1]>0)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
