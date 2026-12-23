import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const materials=new Map(),unit=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,14,10),tube=new T.CylinderGeometry(1,1,1,12)
export const group=(root,x=0,y=0,z=0)=>{const o=new T.Group();root?.add(o);o.position.set(x,y,z);return o}
export function part(root,geo,color,x,y,z,w,h,d){
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.78}))
  const m=new T.Mesh(geo,materials.get(color));m.position.set(x,y,z);m.scale.set(w,h,d);root.add(m);return m
}
export const box=(root,c,...a)=>part(root,unit,c,...a), egg=(root,c,...a)=>part(root,sphere,c,...a), cyl=(root,c,...a)=>part(root,tube,c,...a)
export function barrel(root,c,x,y,z,r,l){const o=cyl(root,c,x,y,z,r,l,r);o.rotation.x=Math.PI/2;return o}
const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.7})
export function bake(root){
  const list=[]
  for(const mesh of [...root.children])if(mesh.isMesh){
    mesh.updateMatrix();const g=mesh.geometry.clone().applyMatrix4(mesh.matrix)
    const a=new Float32Array(g.attributes.position.count*3)
    for(let i=0;i<a.length;i+=3)mesh.material.color.toArray(a,i)
    g.setAttribute('color',new T.BufferAttribute(a,3));list.push(g);mesh.removeFromParent()
  }
  if(list.length){const m=new T.Mesh(mergeGeometries(list),mat);m.castShadow=m.receiveShadow=true;root.add(m)}
  return root
}
export function disposeModel(g){g.traverse(o=>{if(o.isMesh&&o.material===mat)o.geometry.dispose()});g.removeFromParent()}
