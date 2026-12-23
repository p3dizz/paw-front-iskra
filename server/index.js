import {WebSocketServer} from 'ws'
import {createServer as createHttpServer} from 'node:http'
import {createServer as createHttpsServer} from 'node:https'
import {readFileSync} from 'node:fs'
import {Room} from './room.js'
import {hello} from '../src/core/protocol.js'
import {initPhysics} from '../src/core/motion.js'

await initPhysics()
const port=Number(process.env.PORT||8080),cert=process.env.PAW_CERT,key=process.env.PAW_KEY
const health=(req,res)=>{
  if(req.method==='GET'&&(req.url==='/'||req.url==='/health')){
    res.writeHead(200,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'})
    res.end(JSON.stringify({ok:true,service:'paw-front-iskra',rooms:rooms?.size||0}))
    return
  }
  res.writeHead(404,{'content-type':'text/plain; charset=utf-8'});res.end('Not found')
}
const server=cert&&key
  ?createHttpsServer({cert:readFileSync(cert),key:readFileSync(key)},health)
  :createHttpServer(health)
const wss=new WebSocketServer({server,maxPayload:8192}),rooms=new Map()
server.listen(port,'0.0.0.0',()=>console.log(`PAW FRONT ${cert&&key?'wss':'ws'} on :${port}`))
wss.on('connection',ws=>{
  ws.isAlive=true;ws.on('pong',()=>{ws.isAlive=true})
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
const heartbeat=setInterval(()=>{
  for(const ws of wss.clients){
    if(ws.isAlive===false){ws.terminate();continue}
    ws.isAlive=false;ws.ping()
  }
},30000)
heartbeat.unref()
let last=performance.now(),acc=0
setInterval(()=>{
  const now=performance.now();acc+=Math.min(now-last,200);last=now
  while(acc>=1000/60){for(const room of rooms.values())room.step();acc-=1000/60}
},8)
