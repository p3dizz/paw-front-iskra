import {clamp,vec} from './motion.js'
export const version=1
const actions=new Set(['m0','next','prev','KeyE','KeyR','KeyC','KeyG','KeyF','KeyQ','removeMag','insertMag',...Array.from({length:7},(_,i)=>'Digit'+(i+1))])
const num=(n,min,max)=>Number.isFinite(n)?clamp(n,min,max):0
const byte=(n,limit=3)=>Math.trunc(num(n,0,limit))
export function hello(m){
  if(m?.type!=='join'||m.v!==version||typeof m.code!=='string'||!/^([A-Z0-9]{5})?$/.test(m.code))return null
  const style={};for(const k of ['body','uniform','armor','helmet','mask','pack','skin'])style[k]=byte(m.style?.[k])
  return {code:m.code,map:m.map==='cove'?'cove':'front',mode:['tdm','ctf','battle','ffa','infection'].includes(m.mode)?m.mode:'tdm',nick:String(m.nick||'Хват').slice(0,16),weapon:byte(m.weapon,13),style}
}
export function command(m,last=-1){
  if(m?.type!=='input'||!Number.isSafeInteger(m.seq)||m.seq<=last)return null
  const i={seq:m.seq,yaw:num(m.yaw,-1e5,1e5),pitch:num(m.pitch,-1.5,1.5),x:num(m.x,-1,1),z:num(m.z,-1,1),actions:Array.isArray(m.actions)?m.actions.filter(k=>actions.has(k)).slice(0,6):[]}
  for(const key of ['sprint','jump','hook','aim','fire'])i[key]=m[key]===true
  if(m.hands?.length===2&&Array.isArray(m.hands))i.hands=m.hands.map(p=>({x:num(p?.x,-2,2),y:num(p?.y,-.5,2.7),z:num(p?.z,-2,2)}))
  return i
}
const round=n=>Math.round(n*1000)/1000
const xyz=p=>[round(p.x),round(p.y),round(p.z)]
export function snapshot(g){
  return {type:'world',t:round(g.time),score:g.score,seconds:round(g.seconds),ended:g.ended,winner:g.winner,winnerId:g.winnerId,feed:g.feed,hour:round(g.hour),
    actors:g.actors.map(a=>({id:a.id,name:a.name,style:a.style,team:a.team,bot:a.bot,p:xyz(a.p),v:xyz(a.v),yaw:round(a.yaw),pitch:round(a.pitch),hp:a.hp,kills:a.kills,deaths:a.deaths,score:a.score,dead:round(a.dead),lastKiller:a.lastKiller,gun:a.bag.gun,grenades:a.grenades,magOut:a.bag.magOut,timer:round(a.bag.timer),flash:round(a.flash),noise:round(a.noise),hit:round(a.hit),hurt:round(a.hurt),aim:a.aim,climbing:a.climbing,grounded:a.grounded,hands:a.arms.map(h=>xyz(h.pos)),ride:g.cars.indexOf(a.ride),rope:a.rope&&xyz(a.rope)})),
    cars:g.cars.map(c=>[...xyz(c.p),round(c.yaw),round(c.aim),round(c.pitch),round(c.speed),c.hp,round(c.timer),round(c.flash)]),
    flags:g.flags.map(f=>[...xyz(f.p),f.carrier,round(f.drop)]),points:g.points.map(p=>[p.team,round(p.capture)]),
    loot:g.loot.map(l=>[...xyz(l.p),l.gun.id,round(l.timer)]),broken:[...(g.broken||[])],bombs:(g.bombs||[]).map(b=>xyz(b.p)),events:g.events.splice(0).slice(-100)}
}
