// Zero semitones isolates the original physical shaft orders. The default
// pitched paths and real PCM are tested together in turbo-samples.cjs.
const fs=require('node:fs')
const assert=require('node:assert/strict')
const html=fs.readFileSync(require('node:path').join(__dirname,'../outputs/Revroom.html'),'utf8')
const span=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)))
const script=id=>span('<script id="'+id+'"','</script>').split(/^[^>]*>/)[1]
const configure=new Function(span('const engines=','const fields=')+span('function geometry()', 'function adjusted()')+`
 const tuning=presets
 return ix=>{voice=ix; return {...engines[ix],...geometry(),mode:1,on:true,gas:1,pipe:2,route:3,lengthFactor:1,airMix:1.35,size:1,target:14,vent:0,pop:0}}
`)()
class Processor {constructor(){ this.port={postMessage:()=>{}} }}
// Tap the pre-mix channels to distinguish compressor sound from firing and exhaust.
const Motor=new Function('AudioWorkletProcessor','registerProcessor','sampleRate',script('physics')+'\n'+script('motor').replace('let blower=0','this.stream.push(spool,dump);let blower=0')+'\nreturn Motor')(Processor,()=>{},48000)
function render(ix,{valve=0,load=1,boost=14,rpm=5000,size=1,twin=false}={}){
 const m=new Motor()
 const channels=[new Float32Array(128),new Float32Array(128)]
 const d={...configure(ix),turboPitch:0,rpm,size,boost,spin:Math.sqrt(boost/20),spinB:.78,valve,load,twin}
 m.stream=[]
 let shaftHz
 const out=[]
 for(let i=0;i<563;i++){
   const t=(i-225)*128/48000
   const spin=d.spin*Math.exp(-Math.max(0,t)*1.95)
   const gas=t<0?1:0
   m.port.onmessage({data:{...d,spin,gas,load:load*gas,boost:boost*gas,vent:i===225?Math.sqrt(boost/10):0}})
   m.process([],[channels])
   if(i===224)shaftHz=m.rotor.hz
   out.push(...channels[0],...channels[1])
 }
 const a=Float32Array.from(m.stream)
 return {shaftHz,audio:Float32Array.from(out),spool:a.filter((_,i)=>i%2===0),dump:a.filter((_,i)=>i%2===1)}
}
// Compare steady WOT to the first 250 ms of a throttle lift. In each
// render verify that all stereo mix samples stay bounded and finite.
const rms=signal=>Math.sqrt(signal.reduce((sum,x)=>sum+x*x,0)/signal.length)
const pre=a=>a.subarray(14400,28800)
const lift=a=>a.subarray(28800,40800)
function amplitude(a,hz){
 let x=0,y=0
 const omega=2*Math.PI*hz/48000
 for(let i=0;i<a.length;i++){
  x+=Math.cos(i*omega)*a[i]
  y+=Math.sin(i*omega)*a[i]
 }
 return 2*Math.hypot(x,y)/a.length
}
function flutterVariation(a){
 const levels=[]
 for(let i=0;i<a.length;i+=240)levels.push(rms(a.subarray(i,i+240)))
 const mean=levels.reduce((sum,x)=>sum+x,0)/levels.length
 return rms(levels.map(v=>v-mean))/mean
}
const stats=[]
for(const ix of [1,2]){
 const full=render(ix)
 const free=render(ix,{load:0})
 const low=render(ix,{boost:4,rpm:3000})
 const valve=render(ix,{valve:1})
 const recirc=render(ix,{valve:2})
 const twins=render(ix,{twin:true,size:0,rpm:7000})
 for(const result of [full,free,low,valve,recirc,twins]){
  assert.ok(result.audio.every(v=>Number.isFinite(v)&&Math.abs(v)<1))
  assert.equal(rms(pre(result.dump)),0)
  assert.ok(rms(result.dump.subarray(60000))<.1*rms(lift(result.dump)))
 }
 const tone=full.shaftHz
 assert.ok(tone>1950&&tone<2150,'street wheel at full boost')
 assert.ok(low.shaftHz>1000&&low.shaftHz<1150,'street wheel at 4 psi')
 assert.ok(amplitude(pre(full.spool),tone)>amplitude(pre(full.spool),tone+180)*4)
 assert.ok(amplitude(pre(low.spool),low.shaftHz)>amplitude(pre(low.spool),tone)*2)
 const spool=rms(pre(full.spool)),release=rms(lift(full.dump))
 assert.ok(spool>rms(pre(free.spool))*1.05)
 assert.ok(spool>rms(pre(low.spool))*1.4)
 assert.ok(release>rms(lift(low.dump))*1.3)
 assert.ok(flutterVariation(lift(full.dump))>flutterVariation(lift(valve.dump))*1.3)
 assert.ok(rms(lift(valve.dump))>rms(lift(recirc.dump))*2)
 stats.push({engine:configure(ix).id,spool,release,shaftOrder:amplitude(pre(full.spool),tone)})
}
assert.ok(stats[1].shaftOrder>stats[0].shaftOrder*1.12)
console.table(stats)
