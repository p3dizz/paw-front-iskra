import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
  for(const enabled of [false,true]){
    const p=await browser.newPage({viewport:{width:800,height:500}}),errors=[]
    p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await p.addInitScript(enabled=>Object.defineProperty(navigator,'xr',{value:{isSessionSupported:async name=>enabled&&name==='immersive-vr',addEventListener(){},removeEventListener(){}}}),enabled)
    await p.goto('http://localhost:5173/?manual');await p.waitForFunction(()=>window.paw);assert.equal(await p.locator('[data-act=vr]').count(),+enabled)
    if(enabled)await p.screenshot({path:'shots/vr-entry.jpg'});assert.deepEqual(errors,[]);await p.close()
  }
}finally{await browser.close()}
