// Zero semitones isolates the original physical shaft orders. The default
// pitched paths and real PCM are tested together in turbo-samples.cjs.
// Inspect the compressor before the engine, release sound and limiter mask it.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {setup}=require('../tools/engine-audio.cjs')
const html=fs.readFileSync(require('node:path').join(__dirname,'../outputs/Revroom.html'),'utf8')
const script=id=>html.split('<script id="'+id+'"')[1].split('</script>')[0].replace(/^[^>]*>/,'')
const program=script('physics')+'\n'+script('motor').replace('let blower=0','this.spool[j]=spool;let blower=0')
class Processor{
 constructor(){this.port={postMessage:()=>{}};this.spool=new Float32Array(128)}
}
function bench(rate,options={}){
 const Motor=new Function('AudioWorkletProcessor','registerProcessor','sampleRate',program+'\nreturn Motor')(Processor,()=>{},rate)
 const m=new Motor(),channels=[new Float32Array(128),new Float32Array(128)]
 const base={...setup(2),turboPitch:0,twin:false,rpm:5000,spin:.8,boost:12.8,gas:1,load:1,...options}
 return (seconds,changes={})=>{
  m.port.onmessage({data:{...base,...changes}})
  const out=new Float32Array(128*Math.ceil(rate*seconds/128))
  for(let i=0;i<out.length;i+=128){
   m.process([],[channels])
   out.set(m.spool,i)
  }
  assert.ok(out.every(Number.isFinite))
  return out
 }
}
// Average the energy in short windows so small fluctuations in wheel speed
// don't cancel the shaft order across a whole pull.
function order(a,hz,rate=48000){
 const step=Math.round(rate*.04),omega=2*Math.PI*hz/rate
 let energy=0
 for(let i=0;i+step<=a.length;i+=step){
  let x=0,y=0
  for(let j=0;j<step;j++){
   x+=a[i+j]*Math.cos(omega*j)
   y+=a[i+j]*Math.sin(omega*j)
  }
  energy+=x*x+y*y
 }
 return 2/step*Math.sqrt(energy/Math.floor(a.length/step))
}
// Independent target frequencies for a 3 L engine at 5,000 rpm. Check the
// actual audio against these frequencies, including the quieter blade pass.
const take=bench(48000),hz=2020
take(.5)
const full=take(.24)
const fundamental=order(full,hz),second=order(full,hz*2),third=order(full,hz*3)
const coast={gas:0,load:0,spin:.42,boost:0}
take(.25,coast)
const whirr=take(.16,coast)
take(.065)
const tipIn=take(.08)
const off=take(.1,{mode:0,spin:0,boost:0})
assert.ok(second>.22*fundamental && second<.65*fundamental,'second order balance')
assert.ok(third>.12*fundamental && third<second,'third order balance')
assert.ok(third>3*order(full,hz*3+180),'third order is buried in broadband noise')
const coastOrder=order(whirr,1102)
assert.ok(coastOrder>5*order(whirr,hz) && coastOrder<.45*fundamental,'coasting pitch and level')
assert.ok(order(tipIn,hz)>1.2*fundamental && order(tipIn,hz*2)>1.15*second,'no accent after lift')
assert.ok(off.every(x=>x===0),'turbo still audible in naturally aspirated mode')

const twins=bench(44100,{twin:true,spinB:.665})
twins(.5)
const pair=twins(.24)
for(const tone of [2261,1911]){
 assert.ok(order(pair,tone,44100)>4*order(pair,tone+120,44100),'missing twin shaft at '+tone+' Hz')
}

// Unequal bank drive should leave the common inlet audible either way.
const rms=a=>Math.sqrt(a.reduce((sum,x)=>sum+x*x,0)/a.length)
twins(.4,{spinB:0})
const aOnly=twins(.16,{spinB:0})
twins(.4,{spin:0,spinB:.8})
const bOnly=twins(.16,{spin:0,spinB:.8})
assert.ok(rms(bOnly)>.73*rms(aOnly) && rms(aOnly)>.73*rms(bOnly),'unequal inlet response')

const big=bench(48000,{size:2})
big(.5)
const deep=big(.24)
const largeHz=1500
assert.ok(order(deep,largeHz)>4*order(deep,hz),'large rotor should wind up lower')
assert.ok(order(deep,largeHz*6)>2*order(deep,largeHz*6+180),'missing blade pass')
const compact=bench(48000,{size:0})
compact(.5)
const smallPull=compact(.24)
assert.ok(order(smallPull,2363)>4*order(smallPull,hz),'small rotor should wind up higher')

// At maximum boost a small wheel keeps its whistle but sheds high orders.
const small=bench(96000,{size:0,spin:Math.sqrt(32/20),target:32,boost:32})
small(.5)
const fast=small(.24),high=200000/60
const peak=order(fast,high,96000)
assert.ok(peak>.04 && order(fast,high*2,96000)<.2*peak && order(fast,high*3,96000)<.15*peak && order(fast,high*6,96000)<.05*peak,
 'top-end harmonic rolloff')
console.log('Spool orders, lift and reapplication, twin shafts and wheel-size voicing passed')
