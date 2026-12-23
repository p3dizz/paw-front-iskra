import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
await mkdir('shots',{recursive:true})
const b=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
  const p=await b.newPage({viewport:{width:960,height:540}}),errors=[]
  p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  for(const map of ['front','cove']){
    await p.goto('http://localhost:5173/?'+map);await p.waitForFunction(()=>!!window.paw)
    await p.evaluate(()=>paw.step(1));await p.screenshot({path:`shots/${map}.jpg`})
    await p.keyboard.down('w');await p.keyboard.down('Shift');const z=await p.evaluate(()=>{paw.step(120);return paw.player.p.z})
    console.log(map,z);assert.ok(z<(map==='front'?35:16));await p.keyboard.up('w');await p.keyboard.up('Shift')
    await p.screenshot({path:`shots/${map}-street.jpg`})
  }
  assert.deepEqual(errors,[])
}finally{await b.close()}
