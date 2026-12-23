import {layout} from '../src/map/layout.js'
import {Game} from '../src/core/game.js'
import {command,snapshot,version} from '../src/core/protocol.js'
export class Room {
  constructor(code,{mode,map}){
    this.code=code;this.clients=new Map();this.opt={mode,map,difficulty:1};this.frame=0
    this.game=new Game(layout(map),this.opt)
    for(let i=0;i<8;i++)this.game.bot(mode==='infection'?+(i===1):i%2)
  }
  join(socket,user){
    const g=this.game,a=g.actors.find(a=>a.bot);if(!a||g.ended)return false
    a.ride?.exit();a.bot=false;a.name=user.nick;a.style=user.style;a.weapon=user.weapon;a.equip();a.reset(g.data.spawns[a.team][(a.id>>1)%8]);a.ai=null
    this.clients.set(socket,{a,seq:-1,input:{},last:this.frame})
    socket.send(JSON.stringify({type:'welcome',v:version,code:this.code,id:a.id,opt:this.opt}));return true
  }
  leave(socket){const c=this.clients.get(socket);if(!c)return;c.a.bot=true;c.a.name='Бот '+c.a.id;c.a.ai=null;this.clients.delete(socket)}
  receive(socket,m){
    const c=this.clients.get(socket);if(!c)return
    const input=command(m,c.seq);if(!input)return
    c.seq=input.seq;input.actions=[...(c.input.actions||[]),...input.actions].slice(-8);c.input=input;c.last=this.frame
  }
  step(){
    if(this.game.ended)return
    const inputs=new Map()
    for(const c of this.clients.values()){
      if(this.frame-c.last>25)c.input={}
      inputs.set(c.a.id,c.input)
    }
    this.game.tick(inputs);this.frame++
    for(const c of this.clients.values())c.input.actions=[]
    if(this.frame%3===0||this.game.ended){
      const msg=JSON.stringify(snapshot(this.game))
      for(const client of this.clients.keys())if(client.readyState===1&&client.bufferedAmount<262144)client.send(msg)
    }
  }
  dispose(){this.game.dispose()}
}
