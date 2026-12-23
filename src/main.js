import * as T from 'three'
import {initPhysics,dt} from './core/motion.js'
import {Game} from './core/game.js'
import {Effects,ViewGun} from './fx.js'
import {createAudio} from './ui/audio.js'
import {arena,arenaView} from './arena.js'
import {Input} from './input.js'
import {Actors} from './actors.js'
import {WorldView,radar} from './world.js'
import {layout} from './map/layout.js'
import {vehicleHint} from './core/vehicles.js'
import {forward} from './core/motion.js'
const canvas=document.querySelector('#view'),renderer=new T.WebGLRenderer({canvas,antialias:true})
const scene=new T.Scene(), camera=new T.PerspectiveCamera(78,1,.035,500)
scene.background=new T.Color(0x83cef6);scene.add(new T.HemisphereLight(0xfff4e4,0x9bc3df,2))
const sun=new T.DirectionalLight(0xffefcc,2);sun.position.set(-5,12,7);scene.add(sun)
function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
addEventListener('resize',resize);resize()
const input=new Input(canvas,{sens:1})
const check=location.search.includes('check'),data=check?arena():layout(location.search.includes('cove')?'cove':'front')
let world
if(check)arenaView(scene,data)
else{scene.clear();renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;world=new WorldView(scene,data,'medium')}
const audio=createAudio(),fx=new Effects(scene),view=new ViewGun(camera);scene.add(camera)
addEventListener('pointerdown',audio.unlock)
const ui=document.querySelector('#ui');ui.style='position:fixed;inset:0;display:grid;place-items:center;pointer-events:none;font:bold 24px Arial;text-shadow:0 1px 4px #112'
await initPhysics()
const game=new Game(data),player=game.add(0,'Хват')
const actors=new Actors(scene)
if(!location.search.includes('check'))for(let j=1;j<=7;j++)game.bot(j%2)
function tick(){
  game.tick(new Map([[player.id,input.read()]]))
  for(const e of game.events.splice(0)){
    if(e.kind==='vehicle')fx.shot(e)
    if(e.kind==='blast')fx.burst(e.p,40,0xff7722,9,.8)
    if(e.kind==='shot'){fx.shot(e,e.id===player.id?view.muzzle():null);if(!e.first)continue;if(e.id===player.id){view.recoil+=player.bag.spec.kick;input.pitch+=player.bag.spec.kick*.33}}
    audio.play(e.kind,e.index)
  }
}
let acc=0,last=performance.now(),manual=false
function draw(alpha){
  actors.update(game,player,alpha)
  camera.position.lerpVectors(player.prev,player.p,alpha);camera.position.y+=1.48
  camera.rotation.set(player.pitch+view.recoil*.19,player.yaw,view.recoil*.045,'YXZ')
  if(player.ride){camera.position.addScaledVector(forward(player.yaw,player.pitch),-8);camera.position.y+=2.3}
  view.update(player,dt,game.time,!player.ride);fx.update(dt);camera.fov=78-view.aim*27;camera.updateProjectionMatrix()
  ui.innerHTML=`${player.hit?'×':'·'}<div style="position:absolute;top:20px">${game.score.join(' : ')} · ${Math.ceil(game.seconds)}</div><div style="position:absolute;bottom:30px;left:32px">${player.hp} HP</div><div style="position:absolute;bottom:30px;right:36px">${player.bag.spec.name} &nbsp; ${player.bag.gun.ammo} / ${player.bag.gun.reserve}</div>`
  if(world){world.update(game.time,camera,10+game.time/60);ui.insertAdjacentHTML('beforeend','<canvas id="radar" width="320" height="320" style="position:absolute;top:15px;left:15px;width:130px;border-radius:50%"></canvas>');radar(document.querySelector('#radar'),game,player)}
  if(player.ride||game.nearby(player))ui.insertAdjacentHTML('beforeend',`<small style="position:absolute;bottom:74px">${player.ride?vehicleHint(player.ride):'E · Войти'}</small>`)
  renderer.render(scene,camera)
}
renderer.setAnimationLoop(t=>{if(manual)return;acc+=Math.min(.15,(t-last)/1000);last=t;while(acc>=dt){tick();acc-=dt}draw(acc/dt)})
if(import.meta.env.DEV)window.paw={player,input,game,step(n){manual=true;while(n--)tick();draw(1)}}
