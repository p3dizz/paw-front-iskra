import {group,bake,box,cyl,barrel,egg} from './shapes.js'
const ink=0x182531,steel=0x354759,glass=0x5ebcc6,sand=0xd7b975,light=0xffef9b
export function createVehicle(type,team){
  const root=group(),color=team===0?0x2785a1:team===1?0xbd4941:0x718567,trim=0xff972d
  const turret=group(root),wheels=[],air=type==='heli'||type==='plane',tank=type==='tank',truck=type==='truck'
  let rotor
  if(air){
    const heli=type==='heli'
    egg(root,color,0,1.39,-.62,1.26,1.12,2.67);egg(root,glass,0,1.69,-1.6,1.18,.951,1.69)
    box(root,ink,0,1.76,-2.53,.091,1.26,1.29);box(root,color,0,1.42,2.3,.54,.57,3.28)
    box(root,color,0,2.02,3.36,.22,1.43,1.03).rotation.x=.24
    box(root,trim,0,1.51,3.35,3.24,.14,.7)
    for(const s of [-1,1]){
      box(root,color,1.91*s,1.23,.13,heli?1.65:5.19,.23,1.32).rotation.y=-.18*s
      barrel(root,ink,s*1.74,1.04,-.25,.24,1.39);barrel(root,trim,s*1.74,1.04,-.86,.25,.11)
      barrel(root,steel,s*.947,.152,-.2,.106,3.8);box(root,steel,s*.947,.49,0,.16,.77,.19)
    }
    rotor=group(root,0,heli?2.94:1.4,heli?0:-3.45);cyl(root,ink,0,2.58,0,.16,.69,.16)
    for(const s of [-1,1]){box(rotor,ink,heli?2.15*s:0,heli?0:.62*s,0,heli?4.28:.15,heli?.078:1.21,.24);box(rotor,trim,heli?4.1*s:0,heli?0:1.17*s,0,.23,.15,.25)}bake(rotor);turret.position.set(0,.72,-1.8)
  }else if(type==='turret'){
    cyl(root,steel,0,.263,0,.81,.51,.81);cyl(root,color,0,.77,0,.45,.8,.45);turret.position.y=1.45
  }else{
    const jeep=type==='jeep',w=jeep?2:2.8,d=jeep?3.9:tank||truck?5.9:5
    box(root,ink,0,.63,0,w,.58,d);box(root,color,0,1.03,0,w+.09,.65,d-.23)
    box(root,steel,0,.65,-d/2,w+.19,.245,.25);box(root,ink,0,1.02,-d/2,.8,.35,.06)
    for(let i=-3;i<=3;i++)box(root,steel,i*.097,1.03,-d/2-.047,.056,.281,.06)
    if(!tank){
      const z=truck?-1.52:0,h=jeep?.52:.82
      box(root,glass,0,1.33+h/2,z,w-.23,h,2.29);box(root,color,0,1.35+h,z,w-.12,.14,2.42)
      for(const s of [-1,1])for(const k of [-1,1])box(root,steel,s*(w/2-.128),1.33+h/2,z+1.1*k,.115,h,.15)
      if(truck)box(root,sand,0,1.936,1.17,2.68,1.68,3.35)
    }
    for(const side of [-1,1]){
      if(tank)box(root,ink,side*1.41,.624,0,.76,1.13,5.89)
      box(root,light,side*w*.359,1.005,-d/2,.34,.203,.13);box(root,0xf3512c,side*w*.36,.89,d/2,.31,.19,.1)
      box(root,trim,side*w*.51,1.15,.06,.087,.14,d*.52)
      const n=tank?6:jeep?2:3
      for(let j=0;j<n;j++){
        const wheel=group(root,side*(tank?1.68:w*.475),tank?.56:.49,(j/(n-1)-.5)*(d-1.43));wheels.push(wheel)
        const r=tank?.38:.49
        for(const [c,f,l] of [[ink,1,.4],[steel,.61,.426],[sand,.29,.438]])cyl(wheel,c,0,0,0,r*f,l,r*f).rotation.z=Math.PI/2
        box(wheel,steel,0,0,0,.431,.096,r*1.37);bake(wheel)
      }
    }
    turret.position.y=tank?1.96:jeep?2.13:2.45
  }
  const gun=group(turret)
  if(!truck){
    if(!air){box(turret,color,0,0,0,tank?2.56:.784,tank?1.02:.54,tank?2.57:.81);box(turret,trim,0,.034,0,tank?2.58:.804,.124,tank?2.59:.835)}
    const r=tank?.184:.078,l=tank?4.21:1.71
    barrel(gun,steel,0,0,-l/2,r,l);barrel(gun,ink,0,0,-l+.16,r*1.42,.43);barrel(gun,trim,0,0,-l+.29,r*1.43,.072)
    root.userData.muzzle=group(gun,0,0,-l)
  }
  bake(turret);bake(gun);bake(root)
  root.userData.drive=({time,speed,yaw,pitch,fire})=>{
    turret.rotation.y=yaw;gun.rotation.x=pitch;gun.position.z=fire*.21
    if(rotor)rotor.rotation[type==='plane'?'z':'y']=time*(16+Math.abs(speed)*.34)
    for(const wheel of wheels)wheel.rotation.x=-time*speed*1.8
  }
  return root
}
