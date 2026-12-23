import { navigation } from './navigation.js'

export function random(seed) {
  return () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296)
}

const steel = 0x344b60, stone = 0x827f7c, wood = 0x935637, amber = 0xffa52e
const teams = [0x14b4e2, 0xf45b4c]
const pos = (x,z,y=0) => ({x,y,z})

export function layout(id='front') {
  const small = id === 'cove', radius = small ? 46 : 120, rand = random(8042)
  const boxes=[], spawns=[], bases=[], points=[], vehicles=[], loot=[], zones=[], routes=[]
  const data={id,radius,boxes,spawns,bases,points,vehicles,loot,zones}
  function block(x,z,w,h,d,color,kind,y=0) {
    const b={x,y:y+h/2,z,w,h,d,color,kind}
    boxes.push(b)
    return b
  }
  const zone=(x,z,name)=>zones.push({...pos(x,z),name})
  const gun=(x,z,weapon,y=0)=>loot.push({...pos(x,z,y),weapon})
  const vehicle=(x,z,type,yaw=0)=>vehicles.push({...pos(x,z),type,yaw})
  const crate=(x,z,h=1.34,y=0)=>block(x,z,1.6,h,1.6,0xbd793b,'crate',y)
  const drum=(x,z)=>block(x,z,.86,1.25,.86,0xe64429,'barrel')
  const wall=(x,z,w=4,d=.64)=>block(x,z,w,1.18,d,0xb8b7a2,'cover')
  const tree=(x,z,w,h)=>block(x,z,w,h,w,wood,small?'palm':'tree')
  const bridge=(x,z,w,y,d)=>block(x,z,w,.5,d,steel,'bridge',y-.5)
  const house=(x,z,w,h,d,c)=>block(x,z,w,h,d,c,'building')
  const container=(x,z,c,side=false)=>block(x,z,side?2.8:6,2.7,side?6:2.8,c,'container')
  block(0,0,radius*2,1,radius*2,small?0xf3c887:0x8fb955,'ground',-1)
  points.push(pos(small?-26:-42,0),pos(0,0),pos(small?26:42,0))
  const home=small?27:46
  for(const [team,s] of [1,-1].entries()) {
    const yaw=team*Math.PI, tint=teams[team], z=home*s
    const at=(a,b)=>({...pos(a*s,z+b*s),yaw})
    spawns.push([[0,0],[-4,1],[4,4],[-7,-2],[0,5],[8,1],[-5,6],[7,6]].map(([a,b])=>at(a,b)))
    bases.push(pos(0,z+9*s))
    vehicle(3.45*s,z-4*s,'jeep',yaw)
    vehicle(-13*s,z,'tank',yaw)
    vehicle(10*s,z-7*s,'turret',yaw)
    zone(0,z+3*s,team?'Форт Риф':'Форт Волна')
    gun(-2*s,z-3*s,2+team)
    gun(7*s,z-4*s,4+team)
    gun(-8*s,z+4*s,8+team)
    // Drive-through gate. Staggered landings lead up to its observation deck.
    const gate=z-11*s
    for(const q of [-1,1]) {
      house(q*7.5,gate,5,4.6,5,tint)
      wall(q*3,z+12*s,5)
      block(q*12.5,gate,3,1.8,.22,wood,'fence')
      crate(q*7,z+9*s)
      tree(q*11,z+7*s,small?1:2.1,small?9:16)
    }
    bridge(0,gate,10,4.6,3.6)
    crate(-6*s,gate+6*s)
    block(-6*s,gate+3.6*s,2,2.65,2,steel,'step')
    routes.push([pos(-6*s,gate+7.6*s),pos(-6*s,gate+6*s,1.34),pos(-6*s,gate+3.6*s,2.65),pos(-6*s,gate+1.6*s,4.6),pos(0,gate,4.6),pos(7*s,gate,4.6),pos(7*s,gate-4*s)])
    gun(0,gate,6+team,4.6)
    // Central arcade with a clear lower lane for vehicles.
    const span=small?8:11, h=small?4.2:5.4
    house(span*s,0,6,h,7,small?0x168f99:0xd89055)
    bridge((span-3)*s/2,0,span-3,h,3.8)
    wall(-3.5*s,small?8*s:13*s,4)
    crate(-6.5*s,small?8*s:13*s)
    drum(7*s,small?6*s:10*s)
    gun(4*s,0,12+team,h)
    routes.push([pos((span+1)*s,5*s),pos(span*s,2*s,h),pos(4*s,0,h),pos(0,0,h)])
    if(small) {
      container(17*s,5*s,tint,true)
      container(15*s,-8*s,amber)
      container(25*s,10*s,0x1c909c)
      container(26*s,10*s,0xd45b3c).y+=2.7
      house(32*s,19*s,10,5,10,0xffe0ad)
      tree(23*s,-5*s,1,10)
      tree(31*s,5*s,1,8)
      tree(20*s,19*s,1,7)
      tree(33*s,-31*s,1,11)
      wall(26*s,4*s)
      crate(29*s,-4*s); drum(31*s,-4*s)
      vehicle(21*s,30*s,team?'apc':'truck',yaw)
      vehicle(-23*s,29*s,team?'plane':'heli',yaw)
      gun(26*s,-2*s,team,0); gun(35*s,0,10+team)
      for(let i=0;i<4;i++)block(36*s,(-17+4*i)*s,3,1.2+i*1.1,3,0xa87a5a,'rock')
      continue
    }
    vehicle(19*s,z+4*s,'apc',yaw)
    vehicle(-21*s,z+4*s,'truck',yaw)
    vehicle(31*s,z,'heli',yaw)
    house(-19*s,gate,9,6,8,0xe6ddbd)
    house(21*s,gate-2*s,8,8,9,0x3c8791)
    container(-12*s,z+13*s,tint)
    container(12*s,z+13*s,amber)
    // Split-height central district, alleys open into the east/west crossroads.
    house(13*s,16*s,9,8,12,0xe5c398)
    house(-15*s,19*s,11,5,8,0x5c9b9b)
    house(28*s,14*s,8,11,11,0xe87948)
    bridge(13*s,6.75*s,3,5.4,6.5)
    routes.push([pos(11*s,0,5.4),pos(13*s,8*s,5.4),pos(13*s,12*s,8),pos(13*s,16*s,8),pos(13*s,20*s,8),pos(13*s,24*s)])
    gun(13*s,16*s,6+team,8)
    for(let i=0;i<4;i++)block((20+3*i)*s,-6*s,2.4,1.22*(i+1),2.4,steel,'step')
    wall(-28*s,10*s); wall(33*s,-4*s,.7,6)
    crate(26*s,-15*s); drum(24*s,-15*s)
    container(-31*s,24*s,tint,true)
    crate(38*s,6*s); wall(43*s,-5*s)
    gun(43*s,2*s,team)
  }
  if(small) {
    zone(-26,0,'Причал');zone(0,0,'Перевалка');zone(26,0,'Маяк')
    block(40,4,5,13,5,0xfff4cb,'beacon')
    for(const s of [-1,1])block(0,43*s,68,1,.25,wood,'fence')
  } else {
    zone(0,0,'Старый город');zone(-74,0,'Лес великанов');zone(78,0,'Бархан')
    zone(0,-94,'Северный хребет');zone(0,97,'Аэродром');zone(-76,71,'Полигон')
    zone(70,-66,'Радар');zone(-64,-75,'Лесной пост')
    // Fixed redwood walk, then scatter trunks with clear travel lanes.
    for(let i=0;i<4;i++) {
      const x=-52-i*12,h=5+i
      tree(x,-11,3.6,24+rand()*10)
      bridge(x,-7,6,h,4)
      if(i)bridge(x+6,-7,6,h-.5,2.6)
    }
    routes.push([pos(-47,-7),...Array.from({length:7},(_,i)=>pos(-52-6*i,-7,5+i*.5)),pos(-93,-7)])
    gun(-88,-7,11,8)
    for(let i=0;i<95;i++) {
      const x=-46-rand()*68,z=rand()*139-79
      if(z>49||z< -62||Math.abs(z)<5||Math.abs(x+70)<4||boxes.some(b=>b.kind!=='ground'&&Math.abs(b.x-x)<b.w/2+6&&Math.abs(b.z-z)<b.d/2+6))continue
      tree(x,z,1.5+rand()*2.1,13+rand()*21)
    }
    house(-54,-74,14,7,11,0x976b47);container(-81,-78,0x477969)
    gun(-60,-66,8)
    // Two galleries under the mountain, cross passage and hidden cache.
    for(const x of [-24,0,24]) {
      block(x,-95,16,7,26,stone,'rock')
      block(x,-95,13,5,17,0x636677,'rock',7)
      block(x,-95,8,5,10,0xdce7e9,'rock',12)
    }
    for(const x of [-12,12]) {
      for(const z of [-87,-103])block(x,z,8,4,10,stone,'tunnel',4)
      bridge(x,-95,8,8,6)
      wall(x+2,-92,2); gun(x,-105,10)
      routes.push([pos(x-1,-79),pos(x-1,-93),pos(x,-105),pos(x,-110),pos(0,-110)])
    }
    block(0,-114,64,9,3,stone,'rock');crate(2,-111.65);gun(0,-110,13)
    for(const s of [-1,1]) {
      for(let i=0;i<4;i++) {
        const x=(45+i*19)*s
        block(x,-106,17,9+rand()*9,18,stone,'rock')
      }
      // Open hangars with a traversable roof and side service doors.
      const x=s*33
      for(const q of [-1,1])block(x+q*11,75,1,7,19,steel,'hangar')
      block(x,65,16,7,1,steel,'hangar')
      block(x,75,24,.7,21,0x7094a4,'hangar',7)
      crate(x+7,71);drum(x+7,73);gun(x,68,9)
      vehicle(x,76,'plane',Math.PI)
    }
    vehicle(-89,98,'plane',-Math.PI/2)
    for(let i=0;i<6;i++) {
      block(-98+i*8,59,2,2.8,.35,0xf4d8ac,'target')
      wall(-98+i*8,73,5);gun(-98+i*8,75,i*2)
    }
    block(-78,54,54,4,1,wood,'fence')
    // Sandstone mesas and a pass through the arch.
    for(const s of [-1,1]) {
      for(let i=0;i<5;i++) {
        const x=53+i*14,z=(13+rand()*22)*s,h=3+rand()*8
        block(x,z,10,h,12,0xca7143,'rock')
        block(x,z,7,h*.5,9,0xeab16a,'rock',h)
      }
      block(79,8*s,8,8,6,0xc8683f,'rock')
      container(59,4*s,amber)
      crate(94,4*s);drum(96,4*s)
      gun(88,3*s,11)
    }
    block(79,0,8,3,10,0xd07941,'rock',6)
    house(72,-66,15,11,13,0xe7cf9d).radar=true
    house(91,-62,10,5,10,0xdb9053);gun(82,-61,7)
    container(58,-56,steel);vehicle(94,-76,'jeep',Math.PI)
    for(let i=0;i<5;i++)container(61+i*9,66+i%2*7,i%2?amber:0x248991)
  }
  data.nodes=navigation(data,routes)
  return data
}
