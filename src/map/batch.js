import * as T from 'three'

// Broad silhouettes share a batch across the island. Only the small dressings
// use spatial batches, so distant cells can be dropped even on a short GPU budget.
export function batches(root,quality) {
  const geo={
    box:new T.BoxGeometry(),
    pipe:new T.CylinderGeometry(.5,.5,1,10),
    cone:new T.CylinderGeometry(.045,.5,1,8),
    gem:new T.DodecahedronGeometry(.55),
    disc:new T.CircleGeometry(.5,12).rotateX(-Math.PI/2)
  }
  const solid=new T.MeshStandardMaterial({roughness:.88,flatShading:true})
  const shade=new T.MeshBasicMaterial({transparent:true,opacity:.18,depthWrite:false})
  const matrix=new T.Object3D(),groups=new Map(),edits=new Map(),tiles=[],meshes=[]
  const size=quality==='low'?40:60, range={low:32,medium:58,high:96}[quality]||58
  let owner=-1
  function add(shape,x,y,z,w,h,d,color,ry=0,rz=0,rx=0,lod=false) {
    const tx=Math.round(x/size),tz=Math.round(z/size)
    const key=lod?`${shape}:${tx}:${tz}`:shape
    if(!groups.has(key))groups.set(key,{shape,tx,tz,lod,entries:[]})
    matrix.position.set(x,y,z);matrix.scale.set(w,h,d);matrix.rotation.set(rx,ry,rz,'YXZ');matrix.updateMatrix()
    groups.get(key).entries.push({m:matrix.matrix.clone(),color,owner})
  }
  function finish() {
    for(const {shape,entries,lod,tx,tz} of groups.values()) {
      const mesh=new T.InstancedMesh(geo[shape],shape==='disc'?shade:solid,entries.length)
      mesh.castShadow=shape!=='disc'&&!lod;mesh.receiveShadow=shape!=='disc'
      entries.forEach(({m,color,owner},i)=>{
        mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(color))
        if(owner>=0){
          if(!edits.has(owner))edits.set(owner,[])
          edits.get(owner).push({mesh,i,m})
        }
      })
      mesh.computeBoundingSphere();root.add(mesh);meshes.push(mesh)
      if(lod)tiles.push({mesh,x:tx*size,z:tz*size})
    }
    groups.clear()
  }
  const hidden=new T.Matrix4().makeScale(0,0,0)
  return {
    add,finish,track(i){owner=i},
    show(index,on){
      for(const {mesh,i,m} of edits.get(index)||[]){mesh.setMatrixAt(i,on?m:hidden);mesh.instanceMatrix.needsUpdate=true}
    },
    update({x,y,z}){for(const t of tiles)t.mesh.visible=(x-t.x)**2+(z-t.z)**2+y*y<(range+size*.72)**2},
    dispose(){
      for(const m of meshes)m.dispose()
      for(const g of Object.values(geo))g.dispose()
      solid.dispose();shade.dispose();edits.clear()
    }
  }
}

// One texture atlas and one draw for all lettering, including reverse faces.
export function lettering(root,signs) {
  if(typeof document==='undefined')return
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=signs.length*80
  const ctx=canvas.getContext('2d'),pos=[],uv=[]
  if(!ctx)return
  ctx.font='900 54px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff8dd'
  signs.forEach(([text,x,y,z,w,h,s],i)=>{
    ctx.fillText(text,256,i*80+42,478)
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]) {
      pos.push(x+(u-.5)*w*s,y+(v-.5)*h,z);uv.push(u,1-(i+1-v)/signs.length)
    }
  })
  const geometry=new T.BufferGeometry(),map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  const material=new T.MeshBasicMaterial({map,alphaTest:.42})
  root.add(new T.Mesh(geometry,material))
  return ()=>{geometry.dispose();material.dispose();map.dispose()}
}
