import * as T from 'three'
import { random } from './layout.js'

export function terrain(root,data,add,quality) {
  const r=data.radius,cove=data.id==='cove',rand=random(342),n=cove?48:100
  const geo=new T.PlaneGeometry(r*2,r*2,n,n).rotateX(-Math.PI/2).toNonIndexed()
  const p=geo.attributes.position,colors=[]
  const grass=new T.Color(0x93bf5c),sand=new T.Color(0xf3be71),forest=new T.Color(0x4b9b59),snow=new T.Color(0xabc4b5)
  for(let i=0;i<p.count;i+=3) {
    const x=p.getX(i)+Math.sin(p.getZ(i)*.19)*5,z=p.getZ(i)
    const c=cove?sand.clone():grass.clone().lerp(forest,T.MathUtils.smoothstep(-x,33,60))
      .lerp(sand,T.MathUtils.smoothstep(x,26,55)).lerp(snow,T.MathUtils.smoothstep(-z,66,99))
    c.multiplyScalar(.92+rand()*.13)
    for(let j=0;j<3;j++)colors.push(c.r,c.g,c.b)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const mat=new T.MeshStandardMaterial({vertexColors:true}),floor=new T.Mesh(geo,mat)
  floor.receiveShadow=true;root.add(floor)
  const pad=(x,z,w,d,c,y=.014,a=0)=>add('box',x,y-.02,z,w,.04,d,c,a)
  const ivory=0xffedba,asphalt=0x566274,yellow=0xffb828
  pad(0,0,cove?62:98,8,cove?0xd59860:0xb89c73,.009)
  pad(0,0,cove?25:44,cove?21:50,0xa5a48c,.012)
  for(const s of [-1,1]) {
    const base=(cove?27:46)*s
    pad(0,base-2*s,cove?37:46,30,0x909997)
    pad(0,base/2+2*s,10,Math.abs(base)+4,asphalt,.02)
    for(const q of [-1,1]) {
      pad(4.6*q,base/2+2*s,.14,Math.abs(base)+4,ivory,.032)
      for(let i=3;i<Math.abs(base);i+=5)pad(3.95*q,i*s,.09,2.4,yellow,.032)
      for(let i=0;i<3;i++)pad(.52*q,(Math.abs(base)-6-i*1.18)*s,1.28,.28,i?ivory:yellow,.036,-.46*q*s)
      for(let i=0;i<6;i++)pad((5.7+i*.8)*q,base-7.9*s,.38,.8,yellow,.031,.45)
    }
    for(let i=0;i<9;i++)pad((-16+i*4),base+10*s,.09,4,ivory,.024)
    for(let i=0;i<3;i++)pad((i-1)*2.8,base+3*s,2.3,.3,ivory,.037)
    const x=(cove?-23:31)*s,z=cove?29*s:base
    pad(x,z,13,13,asphalt,.019)
    for(let i=0;i<16;i++) {
      const a=i*Math.PI/8
      pad(x+5*Math.sin(a),z+5*Math.cos(a),2,.18,yellow,.03,a)
    }
    pad(x,z,4,.58,ivory,.03)
    for(const q of [-1,1])pad(x+q*1.8,z,.6,6,ivory,.03)
  }
  if(!cove) {
    pad(0,-70,8,16,0x969c86)
    pad(0,98,225,18,asphalt)
    for(let i=-10;i<=10;i++)pad(i*10,98,5,.32,ivory,.025)
    for(const s of [-1,1]) {
      pad(0,98+s*8,225,.23,ivory,.025)
      pad(s*33,76,26,26,0x88979c)
      for(let i=-3;i<=3;i++)pad(s*104,98+i*2,8,.84,ivory,.026)
      pad(s*12,-94,7,37,asphalt)
    }
  }
  // Offshore water, distant islands and snow line are beyond the playable rim.
  pad(0,0,1150,1150,0x1db1bf,-1.1)
  for(let i=0;i<65;i++) {
    const a=i*2.4,dist=(r+15+rand()*52)/Math.max(Math.abs(Math.sin(a)),Math.abs(Math.cos(a)))
    const x=dist*Math.cos(a),z=dist*Math.sin(a),h=cove?5+rand()*20:18+rand()*50
    const w=cove?15+rand()*24:26+rand()*42
    add('cone',x,h*.5-4,z,w,h,w,cove?0x368e83:x>60?0xbe825b:0x577783,a)
    if(!cove&&x<85)add('cone',x,h*.85-3,z,w*.36,h*.31,w*.36,0xe6f5ec,a)
  }
  for(let i=0;i<(cove?130:290);i++) {
    const sign=i%2?1:-1,a=(r+6+rand()*19)*sign,b=(rand()-.5)*r*2.2
    const x=i%4<2?a:b,z=i%4<2?b:a
    if(cove)pad(x,z,rand()*7+.6,.25,0x91f3e2,-1.04)
    else if(x<45)add('cone',x,4,z,6,9+rand()*14,6,i%3?0x21675a:0x2b8670)
    else add('gem',x,2,z,8,rand()*14,8,0xc48055)
  }
  const count=quality==='low'?220:cove?510:1500
  for(let i=0;i<count;i++) {
    const x=(rand()*2-1)*r,z=(rand()*2-1)*r
    if(Math.abs(x)<(cove?31:46)||Math.abs(z)<5||(!cove&&Math.abs(z-98)<13))continue
    const dry=cove||x>35
    for(const q of [-1,0,1])add('box',x+.11*q,.09,z,.09,.19+rand()*.33,.075,dry?0xd8a149:q?0x599645:0xbacf53,0,-q*.42,0,true)
    if(i%3===0)add('gem',x+.4,.06,z,.52,.24,.54,dry?0xce8549:0x8c9273,0,0,0,true)
  }
  return ()=>{geo.dispose();mat.dispose()}
}
