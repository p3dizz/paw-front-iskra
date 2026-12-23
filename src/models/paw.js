import * as T from 'three'
import {box,egg,cyl,barrel,bake,group,part} from './shapes.js'
import {createHand} from './guns.js'

const ink=0x112435,rubber=0x253844,cream=0xffefba,orange=0xff7721
const earShape=new T.CylinderGeometry(.1,1,1,6),stripe=0x763721
const coats=[0xffc320,0xff913c,0xffdf87,0xf6f3db]
export function createPaw(team,s={}){
  const root=group(),body=group(root),head=group(body,0,1.412,-.085),face=group(head,0,.037,-.397)
  const cloth=(team?[0x9e3937,0xd75a38,0x7c282d,0xcc5556]:[0x225874,0x316864,0x254269,0x368ba1])[s.uniform||0]
  const sign=team?0xff513c:0x42e0ff,skin=coats[s.skin||0]
  const [width,height]=[[.85,.96],[1,1],[1.19,1.04],[.91,1.09]][s.body??1]
  root.scale.set(width,height,width)
  egg(body,cloth,0,.702,0,.432,.555,.364);egg(body,skin,0,1.04,-.022,.35,.316,.31)
  egg(body,ink,0,.54,0,.447,.11,.384);box(body,0xc5af72,0,.548,-.386,.158,.105,.03)
  if(s.uniform)for(let j=0;j<22;j++){
    const angle=j*2.4,x=Math.sin(angle),z=Math.cos(angle),cam=[0,0x405b42,0x1c314c,0xb4d6d2][s.uniform]
    const patch=box(body,cam,x*.398,.59+(j%4)*.1,z*.336,.105,.068,.062);patch.rotation.y=angle;patch.rotation.z=j%2?.28:-.46
  }
  if(s.armor){
    const vest=[0,rubber,0x585b4e,0x34435a][s.armor]
    egg(body,vest,0,.899,0,.441,.339,.39)
    for(const x of [-.25,.25]){box(body,vest,x,1.04,-.21,.112,.395,.172).rotation.x=.32;box(body,cream,x,1.1,-.282,.089,.067,.041)}
    for(let j=-2;j<3;j++){const z=-.395+.023*j*j;box(body,cloth,j*.138,.753,z,.122,.189,.071);box(body,ink,j*.138,.797,z-.037,.121,.043,.021)}
    for(let j=0;j<s.armor;j++)box(body,sign,0,1.031-.045*j,-.386,.29,.025,.023)
  }
  if(s.pack){
    box(body,rubber,0,.854,.398,.59,.61,.28);box(body,cloth,0,.9,.538,.51,.423,.096)
    for(const x of [-.2,.2])box(body,ink,x,.89,.551,.051,.53,.11)
    for(let j=0;j<s.pack;j++)barrel(body,orange,(j-1)*.16,1.18,.431,.066,.245)
    cyl(body,ink,.224,1.364,.437,.015,.47,.015)
  }
  // Искры: песчаные ушастые разведчики с полосатой кисточкой на хвосте.
  const tail=group(body,0,.475,.249)
  for(let j=0;j<6;j++)egg(tail,[skin,skin,stripe,skin,stripe,cream][j],.108*j,.016*j*j,.11*j,.109,.118,.131)
  bake(tail)
  egg(head,skin,0,0,0,.481,.373,.393)
  egg(head,skin,0,-.103,-.151,.486,.215,.261)
  const ears=[]
  for(const side of [-1,1]){
    const ear=group(head,side*.344,.122,.042);ears.push(ear)
    part(ear,earShape,skin,0,.19,0,.205,.505,.151)
    part(ear,earShape,0xff8652,0,.173,-.077,.135,.348,.093)
    part(ear,earShape,stripe,0,.405,0,.062,.133,.058)
    cyl(ear,stripe,0,.29,0,.095,.038,.093);bake(ear)
    for(let j=0;j<2;j++){
      const mark=egg(head,stripe,side*(.387-j*.025),-.104-j*.065,-.288,.072,.018,.04)
      mark.rotation.z=side*.26
    }
    // Пилотские очки с общей перемычкой, контрастной окантовкой и бликами.
    const x=side*.177
    egg(head,ink,x,.039,-.329,.219,.162,.103)
    egg(head,0x316276,x,.039,-.351,.197,.143,.098)
    egg(face,0xfffae2,x,0,-.014,.145,.115,.049)
    egg(face,0x287f8a,x-side*.022,.001,-.044,.082,.097,.035)
    egg(face,ink,x-side*.024,.001,-.065,.058,.074,.026)
    egg(face,0xffffff,x-side*.024-.018,.039,-.089,.019,.021,.008)
    box(head,ink,x,.156,-.377,.318,.038,.063).rotation.z=side*.13
    egg(head,cream,side*.088,-.128,-.372,.158,.089,.092)
    for(let j=0;j<3;j++)egg(head,stripe,side*(.107+j*.027),-.12-.013*(j%2),-.459+j*.009,.008,.009,.006)
  }
  box(head,ink,0,.087,-.398,.112,.061,.05)
  egg(head,ink,0,-.084,-.455,.066,.043,.048)
  bake(face)
  if(s.helmet){
    const c=[0,cloth,0x606749,ink][s.helmet]
    egg(head,c,0,.213,.026,.456,.245,.419);cyl(head,rubber,0,.206,.012,.448,.083,.432)
    egg(head,c,0,.184,-.159,.441,.049,.349)
    for(const side of [-1,1]){box(head,rubber,side*.407,.033,.043,.106,.226,.226);box(head,sign,side*.463,.056,.043,.012,.058,.173)}
    box(head,ink,0,.294,-.36,.19,.151,.055)
    box(head,sign,0,.298,-.391,.082,.082,.015).rotation.z=team?Math.PI/4:0
    if(s.helmet===3)barrel(head,orange,0,.301,-.429,.057,.104)
  }
  if(s.mask){
    const m=[0,ink,0x375968,0xe6d8b7][s.mask]
    egg(head,m,0,-.194,-.362,.28,.136,.154)
    for(let j=-2;j<=2;j++)box(head,0x5b7180,j*.043,-.194,-.516+.004*j*j,.019,.089,.019)
    for(const x of [-.214,.214]){barrel(head,ink,x,-.181,-.392,.075,.105);barrel(head,s.mask===1?orange:sign,x,-.181,-.452,.061,.025);barrel(head,rubber,x,-.181,-.467,.04,.012)}
  }else{
    egg(head,ink,0,-.189,-.377,.124,.069,.044)
    egg(head,0xfc7962,0,-.225,-.399,.063,.024,.016)
    for(const x of [-.078,.078])egg(head,cream,x,-.201,-.414,.02,.027,.014)
  }
  bake(head);bake(body)
  const arms=[-1,1].map(side=>{
    const foot=group(body,side*.205,.274,0);egg(foot,cloth,0,-.057,0,.149,.172,.155);egg(foot,ink,0,-.164,-.049,.174,.112,.22);bake(foot)
    const shoulder=group(body,side*.392,1.013,0)
    egg(shoulder,cloth,0,0,0,.234,.231,.216);egg(shoulder,sign,side*.006,.026,0,.24,.078,.227)
    box(shoulder,cream,0,.034,-.224,.083,.083,.021).rotation.z=team?Math.PI/4:0;bake(shoulder)
    const arm=group(body);egg(arm,skin,0,0,-.47,.15,.15,.61);barrel(arm,cloth,0,0,-.17,.166,.325);barrel(arm,rubber,0,0,-.39,.152,.113);bake(arm)
    const hand=createHand(side,team,skin);hand.scale.setScalar(1.38);body.add(hand)
    return {side,foot,shoulder,arm,hand}
  })
  root.userData.socket=group(body)
  root.userData.pose=({time=0,speed=0,air=false,climb=false,fire=0,reload=0,hit=0,dead=0,pitch=0,hands,ready=true}={})=>{
    const run=Math.min(1,speed*.18),phase=time*(climb?14:12),r=Math.sin(Math.PI*reload)
    body.position.y=.014*Math.sin(time*3)+.046*Math.abs(Math.sin(phase))*run+(air?.044:0)
    body.rotation.x=-run*.16+hit*.18+Math.min(1,dead*3)*1.47;body.rotation.z=hit*.08
    head.rotation.x=pitch*.55+.035*Math.sin(time*2);head.rotation.y=.044*Math.sin(time*1.4)
    const blink=Math.max(0,1-Math.abs((time+1.25)%3.7-1.85)*13)
    face.scale.y=Math.max(.06,1-blink-hit*.57-dead*3)
    tail.rotation.y=.15+.28*Math.sin(time*3.2)+run*.24*Math.sin(phase)
    ears.forEach((ear,j)=>{ear.rotation.z=(j? -1:1)*(.59+.044*Math.sin(time*4+j)+.27*hit+.17*run)})
    for(let j=0;j<2;j++){
      const {side,arm,hand,foot,shoulder}=arms[j],swing=Math.sin(phase)*side
      foot.rotation.x=air?-.81:swing*run*.68
      if(hands)hand.position.copy(hands[j])
      else if(ready&&!climb){
        hand.position.set(j?.32:-.074,j?.869:.847,j?-.51:-.735);hand.position.y+=pitch*.26-r*.19;hand.position.z+=fire*.069
      }else hand.position.set(side*.541,climb?1.1+.46*swing:.367+.224*run*swing,climb?-.54:-.22+.44*run*swing)
      arm.position.copy(shoulder.position);arm.scale.z=arm.position.distanceTo(hand.position)
      arm.quaternion.setFromUnitVectors(new T.Vector3(0,0,-1),hand.position.clone().sub(arm.position).normalize())
      hand.rotation.x=climb?.74:ready?.1:-.85
    }
    const socket=root.userData.socket;socket.position.copy(arms[1].hand.position);socket.position.y+=.096;socket.rotation.set(pitch+.34*r+fire*.13,.51+.18*r,-r*.65,'YXZ')
  }
  root.userData.pose();return root
}
