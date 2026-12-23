import {box,barrel,egg,cyl,bake,group} from './shapes.js'
const ink=0x142533,steel=0x445464,bone=0xe4e3cb,orange=0xff8036
export function createWeapon(id){
  const root=group(), k=id>>1, alt=id%2, color=[0x287777,0xe06c3d,0x299e93,0xc8b998,0x7d965f,0xe3cdaa,0xa24933,0xd49337,0x607354,0x3f7482,0xc7bea2,0x669791,0x2ae8e9,0xcc55ff][id]
  const l=[.22,.32,.63,.46,.77,.84,.81,.64,.88,.79,1.08,.94,.68,.8][id], r=k===4?.054:k===3?.043:.029
  const mag=root.userData.mag=group(root,0,-.062,k===0?0:-.155)
  box(root,ink,0,-.055,0,.076,.206,.083).rotation.x=-.22
  box(root,steel,0,.056,-l*.26,.108,.123,l*.62+.09)
  box(root,color,0,.09,-l*.23,.115,.067,l*.59+.08)
  box(root,ink,0,.121,-l*.23,.072,.018,l*.6+.04)
  box(root,orange,0,.075,.056,.076,.024,.009)
  if(k){
    box(root,steel,0,.045,.158,.066,.063,.24);box(root,color,0,.012,.266,.086,.142,.08)
    box(root,ink,0,.012,.308,.09,.166,.024)
    box(root,ink,0,.042,-l*.61,.096,.105,l*.33)
    for(let j=0;j<6;j++)box(root,j===0?orange:steel,0,.054,-l*(.51+j*.045),.104,.111,.018)
    if(k===4||id===7)barrel(mag,ink,0,-.037,0,.109,.134)
    else{box(mag,ink,0,-.027,.01,.077,alt?.168:.214,.095).rotation.x=alt?0:-.18;box(mag,color,0,-.103,.02,.08,.022,.1)}
  }else{
    box(mag,steel,0,-.102,.023,.08,.04,.092)
    if(alt)barrel(root,ink,0,.045,-.09,.079,.104)
  }
  if(k===5||id===5){
    box(root,ink,0,.143,-.11,.058,.048,.118)
    barrel(root,ink,0,.195,-.12,.046,.33);barrel(root,steel,0,.195,.01,.058,.108);barrel(root,0x68e1ee,0,.195,.066,.045,.005)
    barrel(root,color,0,.195,-.223,.05,.052)
  }else{
    for(const s of [-1,1])box(root,ink,s*.035,.147,-.015,.018,.045,.031)
    box(root,orange,0,.142,-l*.52,.012,.034,.022)
  }
  barrel(root,steel,0,.062,-l*.78,r,l*.44);barrel(root,ink,0,.062,-l+.032,r*1.32,.085)
  if(k===3)barrel(root,steel,0,-.012,-l*.79,.032,l*.36)
  if(id===9)for(let j=0;j<6;j++)barrel(root,ink,.058*Math.cos(j*1.047),.062+.058*Math.sin(j*1.047),-l*.81,.019,l*.39)
  if(k===6)for(let j=0;j<5;j++){
    barrel(root,color,0,.062,-l*(.61+j*.07),.083-.004*j,.025)
    for(const s of [-1,1])egg(root,color,.066*s,.058,-j*.05,.016,.018,.02)
  }
  if(id===3)cyl(root,ink,0,-.06,-.285,.027,.185,.027)
  root.userData.muzzle=group(root,0,.062,-l-.017);bake(mag);return bake(root)
}
export function createHand(side,team,fur=0xffc320){
  const root=group(),c=0x294053
  egg(root,c,0,0,0,.112,.093,.125)
  for(let j=0;j<4;j++)egg(root,c,(j-1.5)*.052,.018,-.088,.034,.067,.083-Math.abs(j-1.5)*.01)
  egg(root,steel,-side*.091,.042,-.012,.047,.068,.078)
  for(let j=-1;j<=1;j++)box(root,fur,j*.044,.086,-.025,.028,.016,.068)
  barrel(root,ink,0,0,.089,.101,.073);barrel(root,team?0xf45034:0x27c6dc,0,0,.09,.103,.023)
  barrel(root,fur,0,0,.212,.086,.2)
  barrel(root,0x763721,0,0,.198,.087,.027)
  return bake(root)
}
