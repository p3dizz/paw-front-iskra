import {weapons} from '../core/weapons.js'
export function createAudio(){
  let ctx,out,noise,level=.6,motor,throttle
  function unlock(){
    if(ctx)return ctx.resume()
    ctx=new AudioContext();out=ctx.createGain();out.gain.value=level;out.connect(ctx.destination)
    noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);const a=noise.getChannelData(0)
    for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
  }
  function voice(hz,end,duration,vol,pan,type='sine',delay=0){
    const t=ctx.currentTime+delay,g=ctx.createGain(),p=ctx.createStereoPanner();p.pan.value=pan
    g.connect(p).connect(out);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+duration)
    let osc,filter
    if(type==='noise'){osc=ctx.createBufferSource();osc.buffer=noise;filter=ctx.createBiquadFilter();filter.type='lowpass';osc.connect(filter).connect(g)}
    else{osc=ctx.createOscillator();osc.type=type;osc.connect(g)}
    const f=(filter||osc).frequency;f.setValueAtTime(hz,t);f.exponentialRampToValueAtTime(end,t+duration);osc.start(t);osc.stop(t+duration+.01)
  }
  function play(kind,index=0,gain=1,pan=0){
    if(!ctx||gain<.015)return
    const v=(a,b,d,g,type,t)=>voice(a,b,d,g*gain,pan,type,t)
    if(kind==='shot'){
      const w=weapons[index],d=.16+w.kick*2
      v(w.hz,33,d,.42,index>=12?'triangle':'sine');v(w.hz*29,118,d,.87,'noise');v(660+index*60,90,.06,.095,'square')
      if(index>=12)v(1640,200,d,.18,'sawtooth')
    }else if(['death','blast','vehicle','melee','hurt','jump','step','impact'].includes(kind)){
      const d={death:.44,blast:1.25,vehicle:.55,melee:.22,hurt:.3,jump:.28,step:.11,impact:.17}[kind]
      v(phase(kind),35,d,.29);v(1200+d*2800,90,d,d>.4?.85:.31,'noise')
    }else{
      const seq={reload:[310,460,235],empty:[134],hit:[1020,1560],pickup:[560,890],win:[392,523,659,784],lose:[415,311,207],click:[523],flag:[610,814,990],grapple:[280,770]}[kind]||[320]
      seq.forEach((note,k)=>v(note,kind==='hit'?620:note*.91,seq.length>=3?.23:.087,.145,'triangle',k*(kind==='hit'?.018:.11)))
    }
  }
  function phase(k){return k==='jump'?290:k==='blast'?107:k==='impact'?480:146}
  function engine(type,speed){
    if(!ctx)return
    if(!type){motor?.stop();motor=null;return}
    if(!motor){motor=ctx.createOscillator();motor.type='triangle';throttle=ctx.createGain();throttle.gain.value=.092;motor.connect(throttle).connect(out);motor.start()}
    motor.frequency.setTargetAtTime((type==='plane'?95:type==='heli'?38:49)+Math.abs(speed)*3,ctx.currentTime,.15)
  }
  return {unlock,play,engine,volume(n){level=n;if(out)out.gain.value=n},stop(){engine('')}}
}
