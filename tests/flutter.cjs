// Probe the release signal in the running worklet, including pre-lift load.
const assert=require('node:assert/strict')
const {host,setup}=require('../tools/engine-audio.cjs')
const rms=a=>Math.sqrt(a.reduce((sum,x)=>sum+x*x,0)/a.length)
function release({rate=48000,size=1,boost=14,load=1,valve=0,reopen=1}={}){
 const h=host(rate)
 const d={...setup(1),rpm:5200,gas:1,spin:Math.sqrt(boost/20),boost,load,size,valve}
 h.send(d)
 for(let i=0;i<rate*.25;i+=128)h.block()
 const audio=[],bursts=[]
 const original=h.m.lift.sound
 let hot=false
 h.m.lift.sound=function(pulse,...args){
  if(pulse>0&&!hot)bursts.push({start:audio.length})
  if(!pulse&&hot)bursts.at(-1).end=audio.length
  hot=pulse>0
  const sample=original.call(this,pulse,...args)
  audio.push(sample)
  return sample
 }
 for(let i=0;i<rate*.8;i+=128){
  const t=i/rate
  h.send({...d,vent:i===0?Math.sqrt(boost/10):0,boost:0,gas:+(t>=reopen),load:0,spin:d.spin*Math.exp(-t*1.95)})
  h.block()
 }
 assert.ok(audio.every(Number.isFinite))
 const avgGap=(i,n)=>(bursts[i+n].start-bursts[i].start)/rate/n
 const level=(a,b)=>rms(audio.slice(a*rate,b*rate))
 return {rate,bursts,avgGap,level,audio}
}

// Average 10 ms spectra in 100 Hz bins. The pressure cycles should open
// a wide, moving band of air with little bass or sustained high hiss.
function spectrum({audio,rate},start=0,end=.36){
 const n=rate/100,bins=new Float64Array(Math.floor(n/2))
 for(let k=1;k<bins.length;k++){
  const c=2*Math.cos(2*Math.PI*k/n)
  for(let i=Math.round(start*rate);i+n<=end*rate;i+=n){
   let a=0,b=0
   for(let j=i;j<i+n;j++){
    const next=audio[j]+c*a-b
    b=a;a=next
   }
   bins[k]+=a*a+b*b-c*a*b
  }
 }
 const sum=a=>a.reduce((s,x)=>s+x,0)
 const fraction=(lo,hi)=>sum(bins.slice(lo/100,hi/100))/sum(bins)
 const ridge=100*(30+bins.slice(30,54).indexOf(Math.max(...bins.slice(30,54))))
 return {fraction,ridge}
}
function checkBands(result){
 const {fraction}=spectrum(result)
 assert.ok(fraction(0,1000)<.07,'low pitched flutter')
 assert.ok(fraction(3000,5300)>.35,'air band missing')
 assert.ok(fraction(8000,48000)<.15,'treble hiss dominates')
}
let street
for(const rate of [44100,48000,96000]){
 const result=release({rate})
 if(rate===48000)street=result
 const {audio,bursts,avgGap,level}=result
 const initial=avgGap(0,3)
 assert.ok(initial>.046&&initial<.055)
 assert.ok(Math.abs(avgGap(3,3)-initial)<.006,'early pulses lose their cadence')
 assert.ok(avgGap(7,3)>initial*1.12,'late refill should slow down')
 assert.ok(level(.12,.32)>level(.55,.78)*8)
 for(let i=2;i<=6;i++){
  const {start,end}=bursts[i]
  const x=audio.slice(start,end)
  const gap=audio.slice(end,bursts[i+1].start)
  assert.ok(x.length>rate*.022&&x.length<rate*.037&&gap.length>rate*.011)
  assert.ok(rms(x)>.055&&rms(x)>2.5*rms(gap),'indistinct pressure pulse')
 }
 checkBands(result)
 const front=spectrum(result,0,.10).ridge
 const tail=spectrum(result,.25,.36).ridge
 assert.ok(front>=4600&&tail<=4100&&front-tail>=800,'missing descending air band')
}

const small=release({size:0}),big=release({size:2})
checkBands(small)
checkBands(big)
assert.ok(small.avgGap(0,3)>.035&&small.avgGap(0,3)<.044)
// Big vents once, rebounds in a tight pair, then slows as pressure falls.
assert.ok(big.avgGap(0,1)>.071&&big.avgGap(0,1)<.086)
assert.ok(big.avgGap(1,2)>.044&&big.avgGap(1,2)<.057)
assert.ok(big.avgGap(5,2)>1.4*big.avgGap(1,2))
assert.ok(big.level(.45,.65)>small.level(.45,.65)*4)
const light=release({boost:4}),free=release({load:0})
assert.ok(street.level(.25,.45)>light.level(.25,.45)*2)
assert.ok(street.level(.25,.45)>free.level(.25,.45)*1.2)
assert.ok(release({reopen:.1}).level(.25,.45)<.001)

// Compare normalized treble energy, independently of the quieter return hose.
const brightness=({audio})=>rms(audio.slice(1).map((x,i)=>x-audio[i]))/rms(audio)
const open=release({valve:1}),recirc=release({valve:2})
assert.equal(open.bursts.length,1)
assert.equal(recirc.bursts.length,1)
assert.ok(brightness(open)>brightness(recirc)*1.4)
console.log('Flutter spectrum, refill timing, load, decay, throttle reopening and valve responses passed.')
