import * as T from 'three'
import {buildMap} from './map/index.js'
import {clamp} from './core/motion.js'

const skyVertex=`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
const skyFragment=`varying vec3 v; uniform vec3 sun,horizon,zenith;uniform float daylight;
void main(){vec3 d=normalize(v);float mu=max(0.,dot(d,sun));
vec3 c=mix(horizon,zenith,pow(max(0.,d.y),.48));
c+=vec3(1.,.77,.4)*(smoothstep(.9965,.997,mu)*1.6+pow(mu,26.)*.38)*daylight;
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`
export class WorldView {
  constructor(scene,data,quality){
    this.scene=scene;this.data=data;this.quality=quality
    this.map=buildMap(scene,data,quality)
    const light=this.sun=new T.DirectionalLight(0xffedcc,2.2);light.castShadow=quality!=='low'
    const edge=quality==='high'?2048:1024;light.shadow.mapSize.set(edge,edge)
    Object.assign(light.shadow.camera,{left:-33,right:33,top:33,bottom:-33,near:.5,far:160});light.shadow.bias=-.00036;light.shadow.normalBias=.033
    this.hemi=new T.HemisphereLight(0xc7ecff,0xd7ac85,1.68);scene.add(this.hemi,light,light.target)
    const uniforms={sun:{value:new T.Vector3()},horizon:{value:new T.Color()},zenith:{value:new T.Color()},daylight:{value:1}}
    this.sky=new T.Mesh(new T.SphereGeometry(382,32,18),new T.ShaderMaterial({uniforms,side:T.BackSide,depthWrite:false,vertexShader:skyVertex,fragmentShader:skyFragment}));this.sky.renderOrder=-50;scene.add(this.sky)
    scene.fog=new T.Fog(0xfff3d5,45,210)
    const clouds=this.clouds=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshLambertMaterial({flatShading:true,color:0xfffaf1}),120)
    const o=new T.Object3D()
    for(let j=0;j<120;j++){
      const a=Math.floor(j/5)*2.4,k=j%5,d=117+50*Math.sin(a*13)
      o.position.set(Math.cos(a)*d+k*6,29+12*Math.sin(2*a)+3*Math.sin(k*2),Math.sin(a)*d)
      o.scale.set(7+k,2.1+2.4*Math.abs(Math.sin(j)),7);o.updateMatrix();clouds.setMatrixAt(j,o.matrix)
    }
    scene.add(clouds)
    this.rain=new T.InstancedMesh(new T.BoxGeometry(.018,.42,.018),new T.MeshBasicMaterial({color:0xb0d6e5,transparent:true,opacity:.58}),quality==='low'?310:760)
    this.rain.frustumCulled=false;this.rain.visible=false;scene.add(this.rain)
  }
  update(time,camera,hour=10,weather='clear'){
    this.map.update(time,camera)
    const angle=(hour-6)*Math.PI/12,sun=this.sun,sky=this.sky,uniforms=sky.material.uniforms,day=clamp(Math.sin(angle)*1.42+.2,0,1)
    const dust=weather==='sand',mist=weather==='fog',rain=weather==='rain'
    this.rain.visible=rain||dust
    if(this.rain.visible){
      const mesh=this.rain,o=new T.Object3D();mesh.position.copy(camera.position);mesh.material.color.set(dust?0xe9a74e:0xb0d6e5)
      o.rotation.z=dust?1.48:.18;o.scale.set(dust?2:1,dust?.42:1,1)
      for(let j=0;j<mesh.count;j++){
        o.position.set(((j*13.54+time*(dust?17:1.45))%30)-15,12-((time*(dust?1.3:16)+j*5.891)%20),(j*3.895)%30-15);o.updateMatrix();mesh.setMatrixAt(j,o.matrix)
      }mesh.instanceMatrix.needsUpdate=true
    }
    uniforms.daylight.value=day;uniforms.sun.value.set(Math.cos(angle),Math.max(.21,Math.sin(angle)),.38).normalize()
    uniforms.horizon.value.set(0x1f3555).lerp(new T.Color(dust?0xf6b451:rain?0x9eb8cd:mist?0xd3e0e2:0xfff4da),day)
    uniforms.zenith.value.set(0x0c1532).lerp(new T.Color(dust?0xbc7740:rain||mist?0x607e9e:0x218de7),day)
    sky.position.copy(camera.position);this.clouds.rotation.y=time*.002
    const fog=this.scene.fog;fog.color.copy(uniforms.horizon.value);fog.near=dust||mist?3:rain?20:48;fog.far=dust?46:mist?66:rain?125:210
    sun.target.position.copy(camera.position);sun.position.copy(camera.position).addScaledVector(uniforms.sun.value,84)
    this.hemi.intensity=.62+day*1.17;sun.intensity=.38+(rain||mist?.62:2.12)*day
    sun.color.set(0xff914f).lerp(new T.Color(0xfff0d1),day)
  }
  dispose(){
    this.map.dispose();for(const m of [this.sky,this.clouds,this.rain]){m.geometry.dispose();m.material.dispose();m.dispose?.();m.removeFromParent()}
    this.sun.shadow.dispose();this.scene.remove(this.hemi,this.sun,this.sun.target)
  }
}

export function radar(canvas,g,me){
  if(!canvas)return
  const c=canvas.getContext('2d'),w=canvas.width,scale=w/(g.data.radius*2)
  c.setTransform(1,0,0,1,0,0);c.fillStyle='#142f35';c.fillRect(0,0,w,w);c.translate(w/2,w/2);c.scale(scale,scale)
  for(const [idx,b] of g.data.boxes.entries()){
    if(b.kind==='ground'||g.broken?.has(idx))continue
    c.fillStyle=b.kind==='tree'?'#458459':b.kind==='bridge'?'#bba575':'#52717a';c.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d)
  }
  const dot=(p,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(p.x,p.z,r/scale,0,Math.PI*2);c.fill()}
  for(const v of g.cars)if(!v.timer)dot(v.p,3,'#ffd580')
  for(const a of g.actors)if(a!==me&&!a.dead&&(!g.hostile(me,a)||a.noise||a.p.distanceTo(me.p)<22))dot(a.p,5,g.hostile(me,a)?'#ff674b':'#39ecff')
  for(const p of g.mode==='battle'?g.points:g.mode==='ctf'?g.flags:[]){dot(p.p,9,['#4decff','#ff5534'][p.team]||'#ffefad')}
  c.translate(me.p.x,me.p.z);c.rotate(-me.yaw);c.scale(1/scale,1/scale);c.fillStyle='#fff';c.beginPath();c.moveTo(0,-14);c.lineTo(-10,10);c.lineTo(0,6);c.lineTo(10,10);c.fill()
}
