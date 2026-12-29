// Compare the same crank events and shaft speeds through the four listening paths.
const assert=require('node:assert/strict')
const {host,setup}=require('../tools/engine-audio.cjs')
function take(h,d,n=90){
  h.send(d)
  const out=new Float32Array(128*n)
  for(let i=0;i<n;i++){
    const [l,r]=h.block()
    assert.ok(l.every(v=>Math.abs(v)<1)&&r.every(v=>Math.abs(v)<1))
    out.set(l,i*128)
  }
  return out
}
const rms=a=>Math.sqrt(a.reduce((s,x)=>s+x*x,0)/a.length)
const delta=(a,b)=>a.map((x,i)=>x-b[i])
const d={...setup(3),rpm:3300,gas:.7,load:1}
function sample(config){
  const h=host()
  take(h,{...d,...config},160)
  return take(h,{...d,...config})
}
const positions=[0,1,2,3].map(listener=>sample({listener}))
for(let i=0;i<4;i++)for(let j=0;j<i;j++)assert.ok(rms(delta(positions[i],positions[j]))>.012)
const treble=a=>rms(delta(a.subarray(1),a))
assert.ok(treble(positions[1])<treble(positions[0]))
assert.ok(treble(sample({packing:1}))<treble(positions[0]))
assert.ok(rms(delta(sample({resonator:1,droneHz:220}),positions[0]))>.01)

const speed={gear:2,outputRpm:1500}
const mesh=delta(sample(speed),positions[0])
function amplitude(hz){
  let a=0,b=0
  for(let i=0;i<mesh.length;i++){
    const angle=2*Math.PI*hz*i/48000
    a+=mesh[i]*Math.sin(angle); b+=mesh[i]*Math.cos(angle)
  }
  return Math.hypot(a,b)*2/mesh.length
}
assert.ok(amplitude(1500*52/60)>.008)
assert.ok(amplitude(1300)>amplitude(1400)*10)
assert.deepEqual(sample({...speed,gearMix:0}),positions[0])
assert.deepEqual(sample({...speed,solo:true}),sample({solo:true}))
function shift(gearMix){
  const h=host(44100)
  take(h,{...d,gearMix,gear:1})
  return take(h,{...d,gearMix,gear:2},115)
}
const click=delta(shift(1),shift(0))
assert.ok(rms(click.subarray(0,550))>.02)
assert.ok(rms(click.subarray(6704,7200))>.02)
assert.ok(rms(click.subarray(-1024))<.001)
console.log('Listener positions, silencer, resonator, transmission and shifts passed')
