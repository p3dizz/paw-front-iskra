import * as T from 'three'
export function arena(){
  const boxes=[]
  const box=(x,y,z,w,h,d,color,kind='wall')=>boxes.push({x,y,z,w,h,d,color,kind})
  box(0,-.5,0,90,1,90,0x7fb778,'ground');box(0,2,-6,6,4,1,0xd27244)
  box(-9,4,-6,2,8,2,0x95512b,'tree');box(9,3,-8,7,6,6,0x2b7183)
  for(let i=-4;i<=4;i++)box(i*5,1,-24,3,2,3,0xcc9c65,'crate')
  const spawns=[0,1].map(t=>Array.from({length:6},(_,i)=>({x:i*3,y:0,z:t?-16:2,yaw:t?Math.PI:0})))
  return {boxes,spawns,radius:45,bases:spawns.map(a=>a[0]),points:[],vehicles:[],loot:[],zones:[],nodes:[]}
}
export function arenaView(scene,data){
  const geo=new T.BoxGeometry();for(const b of data.boxes){const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:b.color}));m.position.copy(b);m.scale.set(b.w,b.h,b.d);scene.add(m)}
  const grid=new T.GridHelper(90,45,0x628f63,0x689d66);grid.position.y=.007;scene.add(grid)
  const crown=new T.Mesh(new T.DodecahedronGeometry(3),new T.MeshStandardMaterial({color:0x238960,flatShading:true}));crown.position.set(-9,9,-7);scene.add(crown)
}
