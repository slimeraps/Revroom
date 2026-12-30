// Exercise the shipped PCM and worklet together, including the fixed-gain path.
const assert=require('node:assert/strict')
const {host,setup}=require('../tools/engine-audio.cjs')
const rms=a=>Math.sqrt(a.reduce((sum,x)=>sum+x*x,0)/a.length)
const difference=(a,b)=>rms(a.map((x,i)=>x-b[i]))
const rate=48000,frames=128
function take(size,turboBlend,changes={}){
 const h=host(rate),m=h.m
 const d={...setup(1),size,turboBlend,rpm:5500,spin:Math.sqrt(.7),boost:14,gas:1,
  linear:true,overrunFuel:0,load:1,...changes}
 h.send(d)
 const pull=[],lift=[]
 for(let k=0;k<180;k++){
  const x=h.block()[0]
  if(k>=120)pull.push(...x)
 }
 const bank=m.turboSamples
 assert.equal(m.rotor.loop,bank.loops[size])
 assert.equal(m.rotor.bladeLoop,size===2?bank.blade:null)
 const phase=m.rotor.cursor
 const hz=m.rotor.hz
 h.block()
 const cycles=(1+m.rotor.cursor-phase)%1
 const readRate=cycles*m.rotor.loop.length/frames
 const pitch=2**((d.turboPitch??12)/12)
 // The shaft estimate stays physical. Allow up to 1% bearing modulation.
 assert.ok(Math.abs(readRate*[1050,5730,6800][size]/(hz*pitch)-1)<.01,'spool speed mismatch')
 for(let k=0;k<250;k++){
  const spin=d.spin*Math.exp(-1.92*k*frames/rate)
  h.send({...d,spin,gas:0,boost:0,vent:k===0?Math.sqrt(1.4):0})
  lift.push(...h.block()[0])
 }
 assert.ok(lift.every(x=>Number.isFinite(x)&&Math.abs(x)<=.871))
 return {pull,lift,hz}
}
const bank=host().m.turboSamples
assert.equal(bank.loops.length,3)
for(const clip of [...bank.loops,bank.blade,bank.flutter]){
 assert.ok(rms(clip)>.15&&rms(clip)<.23)
 assert.ok(clip.every(x=>Math.abs(x)<=1))
}
assert.equal(bank.flutter.length,7*1920)
for(let i=0;i<7;i++){
 const packet=bank.flutter.subarray(1920*i,1920*(i+1))
 assert.ok(rms(packet.subarray(480,960))>4*rms(packet.subarray(1632)))
 if(i)assert.ok(difference(packet,bank.flutter.subarray(1920*(i-1),1920*i))>.12)
}
for(let size=0;size<3;size++){
 const dry=take(size,0),wet=take(size,.75)
 assert.ok(difference(wet.pull,dry.pull)>.012,'recorded spool inaudible')
 assert.ok(difference(wet.lift,dry.lift)>.045,'recorded lift inaudible')
 // Check the output, independently of playback cursor math. Measure
 // energy in the old and raised whistle bands with 40 ms windows.
 const power=(values,hz)=>{
  let total=0
  for(let k=0;k+1920<=values.length;k+=1920){
   for(let f=hz-125;f<=hz+125;f+=25){
    let x=0,y=0
    for(let i=0;i<1920;i++){
     const phase=2*Math.PI*f*i/rate
     x+=values[i+k]*Math.cos(phase)
     y+=values[i+k]*Math.sin(phase)
    }
    total+=x*x+y*y
   }
  }
  return total
 }
 const flat=take(size,1,{turboPitch:0}),raised=take(size,1)
 assert.equal(flat.hz,raised.hz)
 assert.ok(power(flat.pull,flat.hz)>power(flat.pull,2*flat.hz)*3,'base pitch')
 assert.ok(power(wet.pull,2*wet.hz)>power(wet.pull,wet.hz)*4,'whistle buried at default blend')
 assert.ok(power(raised.pull,2*raised.hz)>power(raised.pull,raised.hz)*6,'raised pitch')
 if(size===2){
  // Locate the actual attacks in the mix. Unequal gaps are intentional.
  const energy=[]
  for(let j=0;j<480;j++)energy.push(rms(wet.lift.slice(48*j,48*(j+7))))
  const peaks=[]
  for(let j=20;j<460;j++){
   if(energy[j]>.16&&energy[j]===Math.max(...energy.slice(j-19,j+20)))peaks.push(j)
  }
  assert.ok(peaks.length>=6,'missing recorded pressure pulses')
  for(let k=1;k<peaks.length;k++){
   const valley=Math.min(...energy.slice(peaks[k-1],peaks[k]))
   assert.ok(energy[peaks[k]]>valley*1.8,'indistinct attack')
  }
 }
}
// No flutter sample leaks into the other valve options or exhaust isolation.
for(const patch of [{valve:1,spoolMix:0},{valve:2,spoolMix:0},{solo:true}]){
 const dry=take(2,0,patch),wet=take(2,1,patch)
 assert.deepEqual(wet,dry)
}
const h=host(44100)
h.send({...setup(2),size:2,twin:true,spin:.82,spinB:.65,gas:1,rpm:5100,boost:13})
for(let k=0;k<130;k++)h.block()
assert.notEqual(h.m.rotor.cursor,h.m.rotorB.cursor)
assert.notEqual(h.m.rotor.bladeCursor,h.m.rotorB.bladeCursor)
console.log('Turbo recordings, pitch tracking, seven release cuts, twin playback and isolation passed.')
