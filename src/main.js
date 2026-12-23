import * as T from 'three'
import {initPhysics,Space,Walker,dt} from './core/motion.js'
import {arena,arenaView} from './arena.js'
import {Input} from './input.js'
const canvas=document.querySelector('#view'),renderer=new T.WebGLRenderer({canvas,antialias:true})
const scene=new T.Scene(), camera=new T.PerspectiveCamera(78,1,.035,500)
scene.background=new T.Color(0x83cef6);scene.add(new T.HemisphereLight(0xfff4e4,0x9bc3df,2))
const sun=new T.DirectionalLight(0xffefcc,2);sun.position.set(-5,12,7);scene.add(sun)
function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
addEventListener('resize',resize);resize()
const input=new Input(canvas,{sens:1})
const data=arena();arenaView(scene,data)
const hands=[-1,1].map(side=>{
  const g=new T.Group();scene.add(g)
  for(let k=0;k<6;k++){
    const m=new T.Mesh(new T.DodecahedronGeometry(1,1),new T.MeshStandardMaterial({color:k===5?0x19b8ae:0xff7026}))
    if(!k)m.scale.set(.145,.12,.16)
    else if(k===5){m.scale.set(.095,.12,.22);m.position.z=.21}
    else{m.scale.set(.05,.062,.098);m.position.set((k-2.5)*.07,.04,-.11)}g.add(m)
  }return g
})
await initPhysics()
const space=new Space(data),player=new Walker(space,data.spawns[0][0])
function tick(){player.move(input.read());space.step()}
let acc=0,last=performance.now(),manual=false
function draw(alpha){
  camera.position.lerpVectors(player.prev,player.p,alpha);camera.position.y+=1.48
  camera.rotation.set(player.pitch,player.yaw,0,'YXZ')
  hands.forEach((h,j)=>{h.position.copy(player.arms[j].pos);h.rotation.y=player.yaw})
  renderer.render(scene,camera)
}
renderer.setAnimationLoop(t=>{if(manual)return;acc+=Math.min(.15,(t-last)/1000);last=t;while(acc>=dt){tick();acc-=dt}draw(acc/dt)})
if(import.meta.env.DEV)window.paw={player,input,step(n){manual=true;while(n--)tick();draw(1)}}
