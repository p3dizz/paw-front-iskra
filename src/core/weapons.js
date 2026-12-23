import {dt} from './motion.js'

// name, damage, rounds/min, hip cone, impulse, capacity, spare, seconds, pellets, metres, tracer, oscillator Hz
export const weapons=[
  ['Пульс-9',23,415,.026,.023,18,108,1.1,1,65,0xffeb85,212],
  ['Кремень',55,175,.019,.069,6,54,1.65,1,83,0xff9643,125],
  ['Шквал',19,780,.035,.021,32,192,1.65,1,94,0xffc454,156],
  ['Рой',14,1060,.046,.015,44,220,1.45,1,68,0xffed73,246],
  ['Кайман',33,470,.021,.033,24,144,1.9,1,146,0xfabb65,110],
  ['Грань',46,295,.012,.042,14,98,1.7,1,170,0xff984d,134],
  ['Грохот',17,86,.119,.1,7,49,2.3,9,45,0xff822e,78],
  ['Дуплет',11,205,.092,.068,10,60,2.05,8,42,0xffcc76,97],
  ['Бастион',25,640,.042,.028,85,255,3.4,1,125,0xffbf49,90],
  ['Вьюга',13,1300,.062,.019,150,450,4.3,1,86,0xffde88,163],
  ['Маяк',112,49,.064,.115,5,30,2.6,1,290,0xffb35f,67],
  ['Игла',68,118,.048,.073,9,54,2.2,1,230,0xffdd97,104],
  ['Ион',35,410,.017,.012,22,132,1.85,1,160,0x52ffff,740],
  ['Квазар',84,95,.025,.055,8,48,2.5,1,125,0xef63ff,493]
].map(([name,damage,rpm,spread,kick,mag,reserve,reload,pellets,range,color,hz],id)=>({id,name,damage,rpm,spread,kick,mag,reserve,reload,pellets,range,color,hz}))
export function clip(id){return {id,ammo:weapons[id].mag,reserve:weapons[id].reserve}}
export class Loadout {
  constructor(id=2){
    this.slots=weapons.map(w=>clip(w.id));this.id=id;this.cool=0;this.timer=0;this.bloom=0;this.magOut=false
  }
  get spec(){return weapons[this.id]}
  get gun(){return this.slots[this.id]}
  get progress(){return this.magOut?.52:this.timer>0?1-this.timer/this.spec.reload:0}
  select(id){
    if(!this.slots[id]||id===this.id||this.magOut)return
    this.timer=0;this.id=id;this.cool=Math.max(this.cool,.18);this.bloom=0
  }
  cycle(sign){for(let k=1;k<15;k++){const id=(this.id+k*sign+14)%14;if(this.slots[id])return this.select(id)}}
  drop(){
    if(this.magOut||this.slots.filter(Boolean).length<=1)return
    const g=this.gun;this.slots[this.id]=null;this.cycle(1);return g
  }
  take(g){if(this.magOut)return;this.slots[g.id]=g;this.select(g.id)}
  reload(physical=false){
    if(this.timer||this.magOut||!this.gun.reserve||this.gun.ammo>=this.spec.mag)return false
    if(physical)this.magOut=true;else this.timer=this.spec.reload
    return true
  }
  insert(){
    const n=Math.min(this.spec.mag-this.gun.ammo,this.gun.reserve)
    this.gun.ammo+=n;this.gun.reserve-=n;this.magOut=false;this.timer=0
  }
  tick(){
    this.cool=Math.max(-dt,this.cool-dt);this.bloom=Math.max(0,this.bloom-3*dt)
    if(this.timer>0&&(this.timer-=dt)<=0)this.insert()
  }
  fire(){
    if(this.timer>0||this.magOut||this.cool>0||!this.gun.ammo)return false
    this.gun.ammo--;this.cool+=60/this.spec.rpm;this.bloom=Math.min(1,this.bloom+.19);return true
  }
  cone(aim,running){return this.spec.spread*(aim?(this.id===10||this.id===11?.016:.33):1)*(1+this.bloom*.85+(running?.45:0))}
}
