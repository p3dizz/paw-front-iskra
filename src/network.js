import {Vector3 as V} from 'three'
import {version} from './core/protocol.js'
import {vec,clamp} from './core/motion.js'
import {clip} from './core/weapons.js'
const position=arr=>new V().fromArray(arr)
const axis=new V(0,1,0)
export class Connection {
  constructor(options,s,callbacks){
    this.seq=0;this.cb=callbacks;this.clock=0;this.frames=[]
    const ws=this.ws=new WebSocket(options.url)
    ws.onopen=()=>ws.send(JSON.stringify({...options,url:undefined,type:'join',v:version,nick:s.nick,style:s.style,weapon:s.weapon}))
    ws.onmessage=e=>{
      const m=JSON.parse(e.data)
      if(m.type==='error'){this.reason=m.message;return}
      if(m.type==='welcome'){
        this.id=m.id;this.g=callbacks.welcome(m);this.me=this.g.actors[m.id];return
      }
      if(m.type!=='world'||!this.g)return
      this.frames.push(m);if(this.frames.length>6)this.frames.shift()
      if(!this.clock||m.t-this.clock>.35)this.clock=m.t-.07
      this.g.events.push(...m.events)
      if(m.ended)this.apply(m,m,1)
    }
    ws.onclose=()=>{if(!this.closed)callbacks.end(this.reason||'Нет соединения с сервером')}
  }
  input(i){
    if(!this.g||this.ws.readyState!==1)return
    this.look=i
    this.seq++;if(this.seq%2&&!i.actions?.length&&!i.fire)return
    this.ws.send(JSON.stringify({...i,type:'input',seq:this.seq}))
  }
  sample(elapsed){
    if(!this.frames.length)return
    this.clock=Math.min(this.clock+elapsed,this.frames.at(-1).t)
    while(this.frames.length>2&&this.frames[1].t<=this.clock)this.frames.shift()
    const [x,y=x]=this.frames;this.apply(x,y,clamp((this.clock-x.t)/(y.t-x.t||1),0,1))
  }
  apply(x,y,t){
    const g=this.g
    for(const k of ['score','seconds','ended','winner','winnerId','feed','hour'])g[k]=y[k]
    g.time=x.t+(y.t-x.t)*t
    for(const [j,c] of g.cars.entries()){
      const row=y.cars[j];c.p.copy(position(x.cars[j])).lerp(position(row),t);c.prev.copy(c.p)
      ;[c.yaw,c.aim,c.pitch,c.speed,c.hp,c.timer,c.flash]=row.slice(3);c.driver=null;c.collider.setEnabled(!c.timer);c.sync()
    }
    for(const [idx,b] of y.actors.entries()){
      const a=g.actors[idx],u=x.actors[idx]
      for(const k of ['team','style','name','hp','kills','deaths','score','dead','lastKiller','grenades','flash','noise','hit','hurt','aim','climbing','grounded','bot'])a[k]=b[k]
      a.p.copy(position(u.p)).lerp(position(b.p),t);a.prev.copy(a.p);a.v.fromArray(b.v)
      a.yaw=a===this.me&&this.look?.yaw!==undefined?this.look.yaw:u.yaw+Math.atan2(Math.sin(b.yaw-u.yaw),Math.cos(b.yaw-u.yaw))*t
      a.pitch=a===this.me&&this.look?.pitch!==undefined?this.look.pitch:u.pitch+(b.pitch-u.pitch)*t
      a.ride=g.cars[b.ride]||null;if(a.ride)a.ride.driver=a
      a.bag.id=b.gun.id;a.bag.slots[b.gun.id]=b.gun;a.bag.timer=b.timer;a.bag.magOut=b.magOut
      a.rope=b.rope&&position(b.rope)
      a.remoteHands=b.hands.map((h,j)=>{const p=position(u.hands[j]).lerp(position(h),t);a.arms[j].pos.copy(p);return p.sub(a.p).applyAxisAngle(axis,-a.yaw)})
    }
    g.points.forEach((p,j)=>{[p.team,p.capture]=y.points[j]});g.flags.forEach((f,j)=>{f.p.fromArray(y.flags[j]);f.carrier=y.flags[j][3];f.drop=y.flags[j][4]})
    g.loot.length=y.loot.length;y.loot.forEach((l,j)=>{if(!g.loot[j]||g.loot[j].gun.id!==l[3])g.loot[j]={p:new V(),gun:clip(l[3])};g.loot[j].p.fromArray(l);g.loot[j].timer=l[4]})
    g.bombs=y.bombs.map(p=>({p:position(p)}));g.broken=new Set(y.broken);g.space.step()
  }
  close(){this.closed=true;this.ws.close()}
}
