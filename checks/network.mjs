import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
  const errors=[]
  async function join(nick,code=''){
    const p=await b.newPage({viewport:{width:800,height:500}})
    p.on('pageerror',e=>{console.log(e);errors.push(e.message)});p.on('console',m=>{if(m.type()==='error'){console.log(m.text());errors.push(m.text())}})
    await p.addInitScript(()=>localStorage.setItem('pawfront-v1',JSON.stringify({quality:'low'})))
    await p.goto('http://localhost:5173/?manual');await p.waitForFunction(()=>window.paw)
    await p.click('[data-act=multi]');await p.fill('#nick',nick);await p.fill('#code',code);await p.click('[data-act=start]')
    await p.waitForFunction(()=>window.paw.game);await p.waitForFunction(()=>document.querySelector('#notice').textContent.includes('Код'))
    return p
  }
  const first=await join('Лотос'),code=await first.evaluate(()=>document.querySelector('#notice').textContent.slice(-5));console.log('room',code)
  const second=await join('Волна',code)
  await first.keyboard.down('w');await first.mouse.down();await first.evaluate(()=>paw.step(4));await second.evaluate(()=>paw.step(5))
  await first.mouse.up();await first.keyboard.up('w');await first.evaluate(()=>paw.step(2));await second.evaluate(()=>paw.step(3))
  for(const p of [first,second]){
    const rows=await p.evaluate(()=>paw.game.actors.map(a=>a.name));console.log(rows);assert.deepEqual(rows.slice(0,2),['Лотос','Волна']);assert.equal(rows.length,8)
  }
  await second.screenshot({path:'shots/network.jpg'});await first.close();await second.evaluate(()=>paw.step(5));assert.deepEqual(errors,[])
}finally{await b.close()}
