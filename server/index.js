import {WebSocketServer} from 'ws'
import {createServer} from 'node:https'
import {readFileSync} from 'node:fs'
import {Room} from './room.js'
import {hello} from '../src/core/protocol.js'
import {initPhysics} from '../src/core/motion.js'

await initPhysics()
const port=Number(process.env.PORT||8080),cert=process.env.PAW_CERT,key=process.env.PAW_KEY
const server=cert&&key?createServer({cert:readFileSync(cert),key:readFileSync(key)}):null
const wss=new WebSocketServer({...(server?{server}:{port}),maxPayload:8192}),rooms=new Map()
if(server)server.listen(port)
console.log(`PAW FRONT ${server?'wss':'ws'} on :${port}`)
wss.on('connection',ws=>{
  let room
  const reject=message=>{ws.send(JSON.stringify({type:'error',message}));ws.close()}
  ws.on('error',err=>console.warn(err.message))
  ws.on('message',buf=>{
    let m;try{m=JSON.parse(buf.toString())}catch{return reject('Ошибка формата')}
    if(room)return room.receive(ws,m)
    const user=hello(m);if(!user)return reject('Неверный код или версия клиента')
    let code=user.code
    if(!code){do{code=Math.floor(Math.random()*36**5).toString(36).toUpperCase().padStart(5,'0')}while(rooms.has(code));rooms.set(code,new Room(code,user))}
    const r=rooms.get(code);if(!r)return reject('Комната не найдена')
    if(!r.join(ws,user))return reject('Комната заполнена или матч завершён')
    room=r
  })
  ws.on('close',()=>{if(room){room.leave(ws);if(!room.clients.size){room.dispose();rooms.delete(room.code)}}})
})
let last=performance.now(),acc=0
setInterval(()=>{
  const now=performance.now();acc+=Math.min(now-last,200);last=now
  while(acc>=1000/60){for(const room of rooms.values())room.step();acc-=1000/60}
},8)
