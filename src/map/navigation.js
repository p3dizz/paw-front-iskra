// Configuration space for a 72 cm capsule, with a steering margin on corners.
export function navigation(data,routes) {
  const {radius,boxes,bases,points,spawns,loot,vehicles}=data
  const step=radius>50?10:6, nodes=[]
  const walls=boxes.filter(b=>b.kind!=='ground'&&b.y-b.h/2<1.82).map(b=>({
    l:b.x-b.w/2-.62,r:b.x+b.w/2+.62,t:b.z-b.d/2-.62,b:b.z+b.d/2+.62
  }))
  function clear(a,b) {
    const dx=b.x-a.x,dz=b.z-a.z
    for(const w of walls) {
      if((a.x<w.l&&b.x<w.l)||(a.x>w.r&&b.x>w.r)||(a.z<w.t&&b.z<w.t)||(a.z>w.b&&b.z>w.b))continue
      if(!dx||!dz)return false
      const u=(w.l-a.x)/dx,v=(w.r-a.x)/dx,p=(w.t-a.z)/dz,q=(w.b-a.z)/dz
      if(Math.max(Math.min(u,v),Math.min(p,q))<=Math.min(Math.max(u,v),Math.max(p,q)))return false
    }
    return true
  }
  function add({x,z,y=0},spacing=0) {
    if(Math.max(Math.abs(x),Math.abs(z))>radius-1||(!y&&!clear({x,z},{x,z})))return -1
    const i=nodes.findIndex(n=>n.y===y&&(x-n.x)**2+(z-n.z)**2<=spacing**2)
    if(i>=0)return i
    nodes.push({x,y,z,links:[]})
    return nodes.length-1
  }
  function link(a,b) {
    if(a<0||b<0||a===b||nodes[a].links.includes(b))return
    nodes[a].links.push(b);nodes[b].links.push(a)
  }
  for(const p of [...points,...bases,...spawns.flat(),...loot,...vehicles])if(!p.y)add(p,1)
  for(const route of routes) {
    let prev=-1
    for(const p of route){const next=add(p);link(prev,next);prev=next}
  }
  for(let x=-radius+step/2;x<radius;x+=step)for(let z=-radius+step/2;z<radius;z+=step)add({x,z},step*.42)
  for(const w of walls) {
    if(Math.max(w.r-w.l,w.b-w.t)<5)continue
    for(const x of [w.l-.6,w.r+.6])for(const z of [w.t-.6,w.b+.6])add({x,z},step*.37)
  }
  for(let i=0;i<nodes.length;i++) {
    const a=nodes[i]
    if(a.y)continue
    for(let j=0;j<i;j++) {
      const b=nodes[j]
      if(!b.y&&(a.x-b.x)**2+(a.z-b.z)**2<(1.65*step)**2&&clear(a,b))link(i,j)
    }
  }
  // Exclude isolated samples between tightly packed props, never bridge through solids.
  const reached=new Set([0])
  for(const i of reached)for(const j of nodes[i].links)reached.add(j)
  const ids=new Map([...reached].map((i,k)=>[i,k]))
  return [...reached].map(i=>({...nodes[i],links:nodes[i].links.map(j=>ids.get(j))}))
}
