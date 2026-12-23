import * as T from 'three'
import {Game} from './core/game.js'
import {initPhysics,dt,forward,clamp,vec} from './core/motion.js'
import {vehicles,Vehicle} from './core/vehicles.js'
import {weapons,clip} from './core/weapons.js'
import {layout} from './map/layout.js'
import {arena} from './arena.js'
import {Display,resize,hudState,paintHud,quality} from './display.js'
import {Input} from './input.js'
import {createAudio} from './ui/audio.js'
import {createUI} from './ui/index.js'
import {XR} from './xr.js'
import {Connection} from './network.js'

const settings={quality:'auto',sens:1,fov:78,volume:.6,fps:0,vignette:true,snap:30,style:{body:1,uniform:0,helmet:1,mask:0,armor:1,pack:1,skin:0},weapon:2,xp:0,nick:'Искра'}
try{Object.assign(settings,JSON.parse(localStorage.getItem('pawfront-v1')))}catch{}
const canvas=document.querySelector('#view'),r=new T.WebGLRenderer({canvas,antialias:quality(settings)!=='low',powerPreference:'high-performance'})
const audio=createAudio(),input=new Input(canvas,settings),check=import.meta.env.DEV&&location.search.includes('check')
audio.volume(settings.volume);input.enabled=false
let g,a,display,ui,manual=false,code='',xr,net,finished=false,acc=0,clock=0,then=performance.now(),lastDraw=0,lastHud=0,prevQ=quality(settings)
const maps=new Map(),frozen=import.meta.env.DEV&&location.search.includes('manual')
function data(id){if(!maps.has(id))maps.set(id,id==='arena'?arena():layout(id));return maps.get(id)}
function scale(){resize(r,display.camera,settings)}
function save(){
  localStorage.setItem('pawfront-v1',JSON.stringify(settings));audio.volume(settings.volume)
  if(quality(settings)!==prevQ){prevQ=quality(settings);display.refresh();scale()}
}
function menu(){display=new Display(data('front'),settings,true);scale();ui.screen('home');input.enabled=false}
function leave(){
  if(xr?.active)xr.stop();net?.close();net=null;code='';audio.stop();input.clear();document.exitPointerLock()
  g?.dispose();g=null;a=null;manual=frozen;display?.dispose();menu()
}
function resume(){
  input.clear();input.enabled=true;ui.screen('game');lastHud=-1;acc=0
  if(!manual&&!xr?.active)input.lock()
}
function pause(page='pause'){
  if(!g||finished)return
  input.clear();input.enabled=false;ui.screen(page);document.exitPointerLock();audio.stop()
}
function start(opt,online=false){
  display?.dispose();g?.dispose();finished=false;manual=frozen||!!opt.manual
  const map=data(opt.map);g=new Game(map,opt);g.weapons=weapons
  a=g.add(0,settings.nick,settings.weapon,{...settings.style})
  if(!online){
    const n=['training','waves'].includes(opt.mode)?0:Math.max(opt.mode==='sandbox'||check?0:1,opt.bots??7)
    for(let j=1;j<=n;j++)g.bot(opt.mode==='infection'?+(j===1):j%2)
  }
  display=new Display(map,settings);scale();input.yaw=a.yaw;input.pitch=0;resume()
  paintHud(ui,hudState(g,a,code),g,a)
}
function spawn(k,val){
  if(!g||g.mode!=='sandbox')return
  if(k==='vehicle'){
    const p=a.p.clone().addScaledVector(forward(a.yaw),6)
    if(Math.max(Math.abs(p.x),Math.abs(p.z))>g.data.radius-5||g.space.ray(a.eyes(),forward(a.yaw),9))return ui.notify('Нужно 9 м свободного места впереди')
    g.cars.push(new Vehicle(g,{...p,type:val,yaw:a.yaw}));ui.notify('Техника поставлена')
  }
  if(k==='weapon'){a.bag.take(clip(val));audio.play('pickup');ui.notify(weapons[val].name)}
  if(k==='bot'){if(g.actors.length>24)return ui.notify('Достигнут предел ботов');g.bot(val);ui.notify('Бот на базе')}
  if(k==='hour')g.hour=val
  if(k==='weather')g.weather=val
}
function connect(opt){
  net?.close();ui.room({message:'Подключение…'})
  try{
    net=new Connection(opt,settings,{
      welcome(m){
        code=m.code;start(m.opt,true)
        for(let i=1;i<8;i++)g.add(i%2,'Боец')
        a=g.actors[m.id];input.yaw=a.yaw;ui.notify('Код комнаты: '+code);return g
      },
      end(message){if(g)leave();net=null;ui.room({message})}
    })
  }catch{net=null;ui.room({message:'Проверьте адрес WebSocket'})}
}
async function fullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{ui.notify('Полный экран недоступен')}}
ui=createUI(document.querySelector('#ui'),{settings,weapons,vehicles,start,spawn,resume,leave,save,click(){audio.play('click')},fullscreen,exit(){if(document.fullscreenElement)document.exitFullscreen()},enterVR(){xr?.start()},connect:opt=>connect(opt)})
input.pause=()=>{if(ui.page==='game')pause();else if(!['home','title'].includes(ui.page))ui.action('back')}
addEventListener('keydown',e=>{if(e.code==='KeyB'&&!e.repeat&&g?.mode==='sandbox'){if(ui.page==='game')pause('tools');else if(ui.page==='tools')resume()}})
addEventListener('pointerdown',audio.unlock);addEventListener('resize',scale)
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&ui.page==='game'&&!manual&&!xr?.active&&document.querySelector('#debug').hidden)pause()})
function event(e){
  const mine=e.id===a.id,kind=e.kind,fx=display.fx,view=display.view
  if(kind==='respawn'&&mine){input.yaw=a.yaw;input.pitch=0}
  if(kind==='shot'||kind==='vehicle'){
    fx.shot(e,mine&&!xr?.active&&kind==='shot'?view.muzzle():null);if(kind==='shot'&&!e.first)return
    if(mine&&!xr?.active&&kind==='shot'){view.recoil+=weapons[e.index].kick;input.pitch=clamp(input.pitch+weapons[e.index].kick*.32,-1.48,1.48)}
  }
  if(kind==='blast'){fx.burst(e.p,45,0xff7527,9,.8);fx.burst(e.p,28,0xffd34d,6,.67);display.flash.position.copy(e.p);display.flash.intensity=88;for(let k=0;k<20;k++)fx.spawn(e.p,0x584e44,1.7,.62,new T.Vector3(Math.random()*4-2,2+Math.random()*3,Math.random()*4-2),null,.7)}
  if(kind==='debris'){fx.burst(e.p,22,e.color,6,.72);return}
  if(kind==='hit'){fx.burst(e.p,7,0xff6b34);if(e.target===a.id)audio.play('hurt');if(!mine)return}
  const rel=e.p?vec(e.p).sub(a.p):new T.Vector3(),gain=mine?1:Math.min(.55,5/(1+rel.length()))
  audio.play(kind,e.index,gain,mine?0:clamp(rel.applyAxisAngle(new T.Vector3(0,1,0),-a.yaw).x*.066,-1,1))
}
function tick(){
  const i=input.enabled?(xr?.active?xr.input():input.read()):{}
  if(net)net.input(i);else g.tick(new Map([[a.id,i]]))
  for(const e of g.events.splice(0))event(e)
  if(a.grounded&&a.v.length()>3&&!a.ride&&Math.floor(g.time*3.5)!==Math.floor((g.time-dt)*3.5))audio.play('step',0,.33)
  if(g.ended&&!finished){
    finished=true;input.enabled=false;document.exitPointerLock();audio.stop()
    const xp=g.mode==='sandbox'?0:a.kills*30+Math.round(a.score*.12)+50
    settings.xp+=xp;save();const state=hudState(g,a,code,xp);ui.hud(state);ui.screen('results');audio.play(state.won?'win':'lose')
  }
}
function draw(alpha,elapsed){
  if(!g)display.showcase(clock,ui.page)
  else{
    if(net)net.sample(elapsed)
    display.draw(g,a,alpha,elapsed,xr?.active)
    if(clock-lastHud>=1/30||manual||xr?.active){const state=hudState(g,a,code);paintHud(ui,state,g,a);xr?.hud(state);lastHud=clock}
    if(input.enabled)audio.engine(a.ride?.type,a.ride?.speed)
  }
  r.render(display.scene,display.camera)
}
await initPhysics();menu();xr=new XR(r,settings,ui,{start,pause,resume,leave,state:()=>({g,a,display})})
if(import.meta.env.DEV){
  if(frozen){manual=true;draw(1,dt)}
  window.paw={get player(){return a},get game(){return g},get display(){return display},ui,input,start,spawn,step(n){manual=true;while(n--){tick();if(n>0&&n%5===0)display.fx.update(dt*5)}draw(1,dt)},resume(){manual=false}}
  if(check||['?front','?cove'].includes(location.search))start({mode:'tdm',map:check?'arena':location.search.slice(1),bots:check?0:7,manual:true})
}
r.setAnimationLoop((t,frame)=>{
  if(manual)return
  const elapsed=Math.min(.15,Math.max(0,(t-then)/1000));then=t;clock+=elapsed
  if(xr?.active)xr.update(elapsed,frame)
  if(g&&(ui.page==='game'||net)&&!finished){acc+=elapsed;while(acc>=dt){tick();acc-=dt}}
  const limit=g?settings.fps:Math.min(30,settings.fps||30)
  if(limit&&!xr?.active&&t-lastDraw<1000/limit-.6)return
  draw(acc/dt,Math.min(.16,(t-lastDraw)/1000));lastDraw=t
})
