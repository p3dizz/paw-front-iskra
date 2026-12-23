import {dt,vec,clamp} from './motion.js'

export const modes={
  tdm:['Team Deathmatch','Командный бой до 50 устранений',600,50],
  ffa:['Free For All','Каждый за себя • 25 устранений',480,25],
  ctf:['Capture the Flag','Захватите вражеский флаг 3 раза',720,3],
  infection:['Infection','Выживите 5 минут или заразите всех касанием',300,0],
  battle:['Military Battle','Удерживайте A, B, C и истощите резервы врага',900,150],
  sandbox:['Sandbox','Полигон • B открывает инструменты',1800,0],
  training:['Training','Высота, стрельба и вождение за 5 минут',300,3],
  waves:['Survival','Пять волн и командир противника',900,5]
}
export function setup(g){
  const m=modes[g.mode];g.seconds=m[2];g.limit=m[3];g.score=g.mode==='battle'?[150,150]:[0,0]
  g.points=g.data.points.map(p=>({p:vec(p),team:-1,capture:0}))
  g.flags=g.data.bases.map((p,team)=>({p:vec(p),base:vec(p),team,carrier:null,drop:0}))
  g.hour=10;g.weather='clear';g.winner=null;g.winnerId=null;g.phase=0;g.wave=0
}
function home(f){f.carrier=null;f.drop=0;f.p.copy(f.base)}
export function dropFlags(g,a){for(const f of g.flags)if(f.carrier===a.id){f.p.copy(a.p);f.carrier=null;f.drop=18;g.event('flag',a)}}
export function onKill(g,a,b){
  dropFlags(g,b)
  if(g.mode==='battle')g.score[b.team]=Math.max(0,g.score[b.team]-1)
  if(g.mode==='tdm'||g.mode==='sandbox')g.score[a.team]++
  if(g.mode==='waves'||g.mode==='training')b.eliminated=true
}
export function goal(g,a){
  if(g.mode==='ctf'){
    const own=g.flags[a.team],enemy=g.flags[1-a.team]
    if(enemy.carrier===a.id)return own.base
    if(own.carrier!=null||own.drop)return own.p
    if(a.id%5===0&&g.actors.length>=5)return own.base
    return enemy.p
  }
  if(g.mode==='battle'&&g.points.length){
    const point=g.points[(a.id>>1)%3]
    return point.team===a.team?g.points.find(p=>p.team!==a.team)?.p||point.p:point.p
  }
  if(g.mode==='infection'||g.mode==='waves')return g.actors.filter(b=>!b.dead&&b.team!==a.team).sort((b,c)=>a.p.distanceTo(b.p)-a.p.distanceTo(c.p))[0]?.p
  if(g.mode==='ffa')return g.data.points[Math.floor(g.time/12+a.id)%3]
}
function finish(g,team){g.winner=team;g.ended=true}
export function updateRules(g){
  const alive=g.actors.filter(a=>!a.dead),m=g.mode
  if(m==='ctf')for(const f of g.flags){
    if(f.carrier!==null){
      const a=alive.find(a=>a.id===f.carrier)
      if(!a){f.carrier=null;f.drop=18;continue}
      f.p.copy(a.p);const own=g.flags[a.team]
      if(a.p.distanceTo(own.base)<2.5&&own.carrier===null&&!own.drop){home(f);g.score[a.team]++;a.score+=350;g.event('flag',a)}
    }else{
      if(f.drop&&(f.drop-=dt)<=0)home(f)
      for(const a of alive)if(f.p.distanceTo(a.p)<2){
        if(a.team!==f.team){f.carrier=a.id;f.drop=0;g.event('flag',a);break}
        if(f.drop){home(f);a.score+=50;g.event('flag',a);break}
      }
    }
  }
  if(m==='battle'){
    for(const point of g.points){
      const near=alive.filter(a=>point.p.distanceTo(a.p)<7),power=near.reduce((n,a)=>n+(a.team?-1:1),0)
      point.capture=clamp(point.capture+dt*power/4,-1,1)
      const team=point.capture>=1?0:point.capture<=-1?1:-1
      if(team!==-1&&point.team!==team){point.team=team;for(const a of near)if(a.team===team){a.score+=120;g.event('flag',a)}}
      if(point.team===0&&point.capture<0||point.team===1&&point.capture>0)point.team=-1
    }
    if(Math.floor(g.time/2)!==Math.floor((g.time-dt)/2))for(const point of g.points)if(point.team>=0)g.score[1-point.team]=Math.max(0,g.score[1-point.team]-1)
    if(!g.score[0]||!g.score[1])g.ended=true
  }
  if(m==='infection'){
    for(const a of alive.filter(a=>a.team))for(const b of alive)if(!b.team&&a.p.distanceTo(b.p)<1.42){
      b.ride?.exit();b.team=1;a.kills++;a.score+=100;b.deaths++;g.event('flag',b);g.feed.unshift(`${a.name}  ☣  ${b.name}`);g.feed.length=Math.min(5,g.feed.length)
    }
    g.score=[0,0];for(const a of g.actors)g.score[a.team]++
    if(!g.score[0]||!g.seconds)finish(g,g.score[0]?0:1)
    return
  }
  if(m==='ffa'){
    const ranking=[...g.actors].sort((a,b)=>b.kills-a.kills||a.deaths-b.deaths)
    g.score=[ranking[0]?.kills||0,ranking[1]?.kills||0]
    if(g.score[0]>=25||!g.seconds){g.winnerId=ranking[0]?.id;g.ended=true}return
  }
  if(m==='waves'||m==='training')return
  if(!g.seconds||g.ended||m!=='battle'&&g.limit&&Math.max(...g.score)>=g.limit)finish(g,g.score[0]===g.score[1]?-1:g.score[0]>g.score[1]?0:1)
}
export function victory(g,a){return g.mode==='ffa'?a.id===g.winnerId:g.winner===a.team}
export function objective(g,a){
  if(g.mode==='battle')return g.points.map((p,i)=>`${'ABC'[i]} · ${['СИНИЕ','АЛЫЕ'][p.team]||Math.round(Math.abs(p.capture)*100)+'%'}`).join('    ')
  if(g.mode==='ctf')return g.flags[1-a.team].carrier===a.id?'Несите флаг на свою базу':g.flags[a.team].carrier!==null?'Верните свой флаг!':'Захватите флаг противника'
  if(g.mode==='infection')return a.team?'Заразите выживших касанием':'Держитесь подальше от заражённых'
  return g.task||modes[g.mode][1]
}
