import * as T from 'three'
import {forward,vec,clamp} from './core/motion.js'
import {createHand,createWeapon} from './models/guns.js'
import {disposeModel} from './models/shapes.js'
import {modes} from './core/rules.js'
const up=new T.Vector3(0,1,0),axis=new T.Vector3(0,0,-1)
const blank=()=>({pos:new T.Vector3(),rotation:new T.Quaternion(),buttons:[],axes:[]})
function panel(w,h,width){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace
  const mesh=new T.Mesh(new T.PlaneGeometry(width,width*h/w),new T.MeshBasicMaterial({map:texture,transparent:true,depthTest:false,side:T.DoubleSide}))
  mesh.renderOrder=500;mesh.frustumCulled=false
  mesh.paint=lines=>{
    const ctx=canvas.getContext('2d');ctx.clearRect(0,0,w,h);ctx.fillStyle='#0c2434e8';ctx.fillRect(0,0,w,h);ctx.textAlign='center'
    lines.forEach((line,i)=>{ctx.font=`bold ${Math.floor(Math.min(h/lines.length*.57,w/(line.length*.59+1)))}px Arial`;ctx.fillStyle=i===0?'#ffbf37':'#ffffff';ctx.fillText(line,w/2,h*(i+.69)/lines.length,w-16)})
    texture.needsUpdate=true
  }
  return mesh
}
export class MagazineGesture {
  phase=0
  update(distance,height,grip,canReload,magOut){
    if(!canReload&&!magOut){this.phase=0;return}
    if(this.phase===0&&grip&&distance<.2)this.phase=1
    if(this.phase===1){if(!grip)this.phase=0;else if(distance>.32){this.phase=2;return 'removeMag'}}
    if(this.phase===2&&height<1.02&&distance>.25)this.phase=3
    if(this.phase===3&&distance<.15&&grip&&magOut){this.phase=0;return 'insertMag'}
  }
}
export class XR {
  constructor(renderer,settings,ui,app){
    this.r=renderer;this.settings=settings;this.ui=ui;this.app=app;this.active=false
    navigator.xr?.isSessionSupported('immersive-vr').then(ok=>{if(ok)ui.vr(true)}).catch(()=>{})
  }
  async start(){
    try{
      const session=await navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local-floor']})
      this.session=session;this.active=true;this.r.xr.enabled=true;this.r.xr.setReferenceSpaceType('local-floor');this.r.xr.setFramebufferScaleFactor(.88)
      session.addEventListener('end',()=>this.cleanup(),{once:true})
      await this.r.xr.setSession(session)
      this.mode='tdm';this.map='front';this.yaw=0;this.previous={};this.actions=[];this.controllers=[blank(),blank()];this.gesture=new MagazineGesture();this.menu=true;this.turnLock=false;this.throttle=0
      this.app.start({mode:'sandbox',map:'front',bots:0});this.app.pause();this.attach()
    }catch(e){this.active=false;this.session?.end().catch(()=>{});this.ui.notify(`WebXR: ${e.message}`)}
  }
  attach(){
    const {display:d,a}=this.app.state();this.d=d;this.yaw=a.yaw;this.id=-1;this.lastText='';this.prevPanel=''
    this.palms=[-1,1].map(side=>{const m=createHand(side,a.team);d.scene.add(m);return m})
    this.wrist=panel(512,192,.25);this.board=panel(1024,512,1.27);d.scene.add(this.board,this.wrist)
    this.spare=new T.Mesh(new T.BoxGeometry(.065,.15,.083),new T.MeshStandardMaterial({color:0x294358}));d.scene.add(this.spare)
    this.vignette=new T.Mesh(new T.PlaneGeometry(.34,.34),new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{strength:{value:0}},vertexShader:'varying vec2 t;void main(){t=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 t;uniform float strength;void main(){gl_FragColor=vec4(0.,0.,0.,smoothstep(.24,.48,length(t-.5))*strength);}'}))
    this.vignette.renderOrder=450;d.camera.add(this.vignette);this.vignette.position.z=-.126
  }
  detach(){
    for(const m of [...(this.palms||[]),this.gun])if(m)disposeModel(m)
    for(const m of [this.spare,this.board,this.wrist,this.vignette])if(m){m.material.map?.dispose();m.material.dispose();m.geometry.dispose();m.removeFromParent()}
    this.d=null;this.gun=null
  }
  stop(){this.session?.end().catch(()=>{})}
  cleanup(){
    this.detach();this.active=false;this.r.xr.enabled=false;this.session=null;this.app.leave()
  }
  update(elapsed,frame){
    if(!this.d||!frame)return
    const ref=this.r.xr.getReferenceSpace(),pose=frame.getViewerPose(ref);if(!pose)return
    const head=vec(pose.transform.position),headQ=new T.Quaternion().copy(pose.transform.orientation)
    for(const c of this.controllers){c.buttons=[];c.present=false}
    for(const source of this.session.inputSources){
      const c=this.controllers[source.handedness==='left'?0:1],p=frame.getPose(source.gripSpace||source.targetRaySpace,ref);if(!p)continue
      c.present=true;c.pos.copy(p.transform.position);c.rotation.copy(p.transform.orientation);c.buttons=source.gamepad?.buttons||[];c.axes=source.gamepad?.axes||[]
    }
    this.track(elapsed,head,headQ)
  }
  track(elapsed,head,headQ){
    let {a,g}=this.app.state();const [left,right]=this.controllers
    const held=(c,j)=>!!c.buttons[j]?.pressed,edge=(k,b)=>{const down=b&&!this.previous[k];this.previous[k]=b;return down}
    const grip=held(right,1),off=held(left,1),trigger=held(right,0),confirm=edge('confirm',trigger),b=edge('b',held(right,5)),x=edge('x',held(left,4)),y=edge('y',held(left,5)),primary=edge('a',held(right,4))
    if(b){this.menu=!this.menu;if(this.menu)this.app.pause();else if(!g.ended)this.app.resume()}
    if(g.ended)this.menu=true
    if(this.menu){
      const keys=Object.keys(modes);if(x)this.mode=keys[(keys.indexOf(this.mode)+1)%keys.length];if(y)this.map=this.map==='front'?'cove':'front'
      if(primary){this.stop();return}
      if(confirm){this.detach();this.menu=false;this.app.start({mode:this.mode,map:this.map,bots:this.mode==='sandbox'?0:7});this.attach();return}
    }else{
      if(primary)this.actions.push('KeyE');if(x)this.actions.push('prev');if(y)this.actions.push('next')
    }
    const axisX=right.axes.at(-2)||0
    if(!a.ride&&!this.menu){
      if(this.settings.snap){if(Math.abs(axisX)>.75&&!this.turnLock){this.yaw-=Math.sign(axisX)*this.settings.snap*Math.PI/180;this.turnLock=true}if(Math.abs(axisX)<.33)this.turnLock=false}
      else this.yaw-=axisX*elapsed*1.9
    }
    const q=new T.Quaternion().setFromAxisAngle(up,this.yaw),rig=this.d.rig
    rig.quaternion.copy(q);rig.position.copy(a.p);if(a.ride)rig.position.y+=a.ride.spec.h*.87
    const pos=c=>c.pos.clone().applyQuaternion(q).add(rig.position),eye=head.clone().applyQuaternion(q).add(rig.position)
    const hands=this.controllers.map((c,j)=>{
      const pt=pos(c),h=this.palms[j];h.quaternion.copy(q).multiply(c.rotation);h.position.copy(a.ride||this.menu?pt:a.arms[j].pos);h.visible=c.present
      return pt.sub(a.p)
    })
    if(this.id!==a.bag.id){if(this.gun)disposeModel(this.gun);this.id=a.bag.id;this.gun=createWeapon(this.id);this.d.scene.add(this.gun);this.gesture.phase=0}
    const gun=this.gun;gun.visible=grip&&!this.menu&&!a.ride;gun.position.copy(this.palms[1].position);gun.quaternion.copy(this.palms[1].quaternion)
    const rPos=pos(right),lPos=pos(left),sep=rPos.distanceTo(lPos),dir=axis.clone().applyQuaternion(gun.quaternion)
    const guide=lPos.clone().sub(rPos).normalize(),two=this.id>=2&&off&&sep>.25&&dir.dot(guide)>.47&&!this.gesture.phase&&!a.bag.magOut
    if(two){dir.copy(guide);gun.quaternion.setFromUnitVectors(axis,dir)}
    const socket=gun.userData.mag.getWorldPosition(new T.Vector3())
    if(grip&&!two&&!this.menu){const act=this.gesture.update(lPos.distanceTo(socket),left.pos.y,off,a.bag.gun.ammo<a.bag.spec.mag&&a.bag.gun.reserve>0,a.bag.magOut);if(act)this.actions.push(act)}
    gun.userData.mag.visible=!a.bag.magOut;this.spare.visible=!!a.bag.magOut&&off;this.spare.position.copy(lPos);this.spare.quaternion.copy(this.palms[0].quaternion)
    this.wrist.position.copy(this.palms[0].position).addScaledVector(up,.133);this.wrist.lookAt(eye);this.wrist.visible=!this.menu&&left.present
    const gaze=axis.clone().applyQuaternion(headQ).applyQuaternion(q)
    this.board.position.copy(eye).addScaledVector(gaze,1.52);if(!this.menu)this.board.position.y-=.58
    this.board.lookAt(eye);this.board.scale.setScalar(this.menu?1:.48)
    this.vignette.material.uniforms.strength.value=this.settings.vignette?Math.min(.72,a.v.length()*.055):0
    if(a.ride&&!grip)dir.copy(gaze)
    this.frameInput={hands,origin:this.palms[1].position.clone(),yaw:Math.atan2(-dir.x,-dir.z),pitch:Math.asin(clamp(dir.y,-1,1)),aim:two,fire:!this.menu&&trigger&&(grip||!!a.ride),x:a.ride?axisX:0,z:a.ride?-(left.axes.at(-1)||0):0,jump:a.ride&&held(left,0),sprint:a.ride&&off}
    if(a.ride)this.frameInput.origin=null
  }
  input(){return {...this.frameInput,actions:this.actions?.splice(0)||[]}}
  hud(s){
    if(!this.active||!this.d)return
    const {g,a}=this.app.state(),w=[`${s.hp} HP    ${s.ammo} / ${s.reserve}`,s.weaponName,`${s.score.join(' : ')}    ${Math.ceil(s.seconds)} с`]
    const lines=this.menu?[g.ended?(s.won?'ПОБЕДА':'МАТЧ ЗАВЕРШЁН'):'PAW FRONT',`X   ${modes[this.mode][0]}`,`Y   ${this.map==='front'?'Фронтир':'Бухта'}`,'Trigger — начать    B — продолжить','A — выход из VR']:[s.objective,a.bag.magOut?'Левая рука к поясу, затем к магазину':s.vehicle?'Левый стик • газ, правый • поворот':s.hint||'Grip • оружие    B • меню']
    if(w.join()!==this.lastText){this.wrist.paint(w);this.lastText=w.join()}
    if(lines.join()!==this.prevPanel){this.board.paint(lines);this.prevPanel=lines.join()}
  }
}
