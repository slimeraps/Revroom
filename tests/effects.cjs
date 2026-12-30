// Integrated mixer checks with the same underlying engine events on every run.
const assert=require('node:assert/strict')
const {host,setup}=require('../tools/engine-audio.cjs')
const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../outputs/Revroom.html'),'utf8')
const pedal=new Function(html.slice(html.indexOf('let lift=0,liftLock'),html.indexOf('function tick(dt)'))+`
 let gas=0,mode=1,on=true,boost=14
 return (g,psi=14)=>{boost=psi;const v=pedalRelease(1/60,g);gas=g;return v}
`)()
assert.equal(pedal(1),0)
const sweep=Array.from({length:20},(_,i)=>pedal(1-(i+1)/20))
assert.equal(sweep.filter(Boolean).length,1,'one vent during one slider closure')
pedal(1)
assert.ok(pedal(0)>1,'rapid second throttle lift missed')
pedal(1)
assert.equal(pedal(0,.1),0,'vented at negligible boost')

const rms=a=>Math.sqrt(a.reduce((s,v)=>s+v*v,0)/a.length)
function run(changes={}){
 const h=host()
 const d={...setup(1),rpm:5200,spin:.84,gas:1,load:1,boost:14,overrunFuel:0,...changes}
 h.send(d)
 const values=new Float32Array(320*128)
 for(let k=0;k<320;k++){
  if(k===144)h.send({...d,gas:0,boost:0,vent:1.18})
  const [l,r]=h.block()
  assert.ok(l.every(x=>Math.abs(x)<1)&&r.every(x=>Math.abs(x)<1))
  values.set(l,128*k)
 }
 return values
}
const both=run(), noVent=run({releaseMix:0}), noSpool=run({spoolMix:0})
const diff=(a,b)=>a.map((v,i)=>v-b[i])
const full=128*144
assert.deepEqual(both.subarray(0,full),noVent.subarray(0,full))
assert.ok(rms(diff(both,noVent).subarray(full,full+14400))>.06)
assert.ok(rms(diff(both,noSpool).subarray(full-6000,full))>.04)
assert.deepEqual(run({solo:true}),run({solo:true,spoolMix:0,releaseMix:0}))

// Preview releases at idle must never feed air into the physical engine.
// A crackle test is a short, sample-timed sequence, with no fuel injection.
const h=host(44100), idle={...setup(1),popStyle:'crackle'}
function preview(effect,n){
 h.send({...idle,previewFire:effect})
 let peak=0
 for(let i=0;i<n;i++){
  const [l,r]=h.block()
  for(let j=0;j<l.length;j++)peak=Math.max(peak,Math.abs(l[j]),Math.abs(r[j]))
 }
 assert.ok(peak>0&&peak<1)
 assert.equal(h.m.live.popCount+h.m.live.backCount,0)
 assert.equal(h.m.b,0)
}
preview('lift',90)
assert.ok(h.m.lift.count>=4)
assert.equal(h.m.flashes,0)
preview('exhaust',120)
assert.equal(h.m.flashes,4)
preview('exhaust',10)
preview('intake',120)
assert.equal(h.m.flashes,5,'previous preview kept firing')

// Maximum overlapping shots should retain headroom through the listener and room.
const rig=host(),d={...setup(2),gas:1,load:1,rpm:5900,boost:32,target:32,spin:1.26,
 spinB:1.25,popStyle:'gunshot',fireMix:150,releaseMix:1.8,spoolMix:1.8}
rig.send(d)
let flattened=0
for(let i=-180;i<270;i++){
 if(i>=0&&i%18===0)rig.m.ignite(d,false,1.6)
 if(i>=0&&i%26===0)rig.m.ignite(d,true,1.6)
 for(const ch of rig.block())for(const x of ch){
  assert.ok(Number.isFinite(x)&&Math.abs(x)<=.871)
  if(i>=0&&Math.abs(x)>.86)flattened++
 }
}
assert.ok(flattened/(270*256)<.04,'dense impacts are overdriving the limiter')
console.log('Pedal closures, independent faders, previews, exhaust isolation and transient headroom passed')
