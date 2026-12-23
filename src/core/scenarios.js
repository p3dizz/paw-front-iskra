import {vec,dt} from './motion.js'

export function scenarios(g){
  const me=g.actors[0]
  if(!me)return
  if(g.mode==='training'){
    const spawn=g.data.spawns[0][0],gate=spawn.z-11
    if(!g.phase){
      g.task='01 / 03   W + Space • заберитесь на крышу ворот слева'
      g.guide=vec({x:-6,y:5,z:gate})
      if(me.p.y>4.28&&Math.abs(me.p.z-gate)<4){
        g.phase++;g.event('flag',me)
        const target=g.add(1,'Учебная цель',0,{helmet:1,mask:2,armor:1},{x:2,y:4.65,z:gate,yaw:Math.PI/2})
        target.dummy=true;g.target=target
      }
    }else if(g.phase===1){
      g.task='02 / 03   Посмотрите вдоль крыши • ПКМ прицел, ЛКМ огонь, R магазин'
      g.guide=g.target.p.clone();g.guide.y+=2.25
      if(g.target.dead){g.phase++;g.event('flag',me)}
    }else{
      g.guide=me.ride?vec(g.data.points[1]):g.cars[0].p.clone();g.guide.y+=2.6
      g.task=me.ride?'03 / 03   WASD • доедьте до центрального моста':'03 / 03   Спрыгните к джипу у ворот и нажмите E'
      if(me.ride&&me.p.distanceTo(g.data.points[1])<9)g.phase=3
    }
    g.score=[g.phase,3]
    if(!g.seconds||g.phase===3){g.ended=true;g.winner=g.phase===3?0:1}
  }
  if(g.mode==='waves'){
    if(!g.seconds||me.dead){g.ended=true;g.winner=1;return}
    const enemies=g.actors.filter(a=>a.team===1&&!a.dead)
    g.score=[g.wave,enemies.length];g.task=`Волна ${g.wave} / 5 • ${g.wave===5?'Устраните командира':'Защитите базу'}`
    if(enemies.length)return
    if(g.wave===5){g.ended=true;g.winner=0;return}
    g.gap=(g.gap??(g.wave?5:1))-dt;g.task=`Новая волна через ${Math.ceil(g.gap)} с`
    if(g.gap>0)return
    g.gap=null;g.wave++;me.hp=100;me.grenades=3;me.bag.gun.reserve=me.bag.spec.reserve
    for(const a of [...g.actors])if(a.team)g.remove(a)
    for(let i=0;i<2+g.wave;i++){
      const b=g.bot(1);b.reset(g.data.spawns[1][i]);b.boss=g.wave===5&&i===0
      if(b.boss){b.name='Командир';b.style.body=2;b.weapon=8;b.equip()}
      else b.hp=b.maxHp=35+g.wave*10
    }
    g.event('flag',me)
  }
}
