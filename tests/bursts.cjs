// Check pressure fronts and decay before room reflections, then the loaded mix.
// Run with node tests/bursts.cjs.
const assert = require('node:assert/strict')
const {host, setup} = require('../tools/engine-audio.cjs')
const rms = a => Math.sqrt(a.reduce((sum,x)=>sum+x*x,0)/a.length)
const difference = (a,b) => a.map((x,i)=>x-b[i])

for(const hz of [44100,48000,96000]){
  const burst = host(hz).m.bursts[0]
  const slice = (a,start,end) => a.subarray(hz*start/1000,hz*end/1000)
  const attack = a => rms(slice(a,0,10))
  const tail = a => rms(slice(a,35,90))
  // First difference relative to RMS tracks brightness independently of level.
  const brightness = a => rms(difference(a.subarray(1),a))/rms(a)*hz/48000
  function take(style,opts={},variation=.32) {
    const d = {...setup(1),popStyle:style,...opts}
    burst.trigger(d,style==='intake',.65,800,variation)
    return Float32Array.from({length:hz*.25},()=>burst.level>.0002?burst.step(false):0)
  }
  const natural=take('natural'),crackle=take('crackle'),shot=take('gunshot')
  const intake=take('intake'),quiet=take('natural',{pipe:0})
  assert.ok(attack(natural)>.5 && rms(slice(natural,0,2))>attack(natural),'lost pressure front')
  assert.ok(tail(natural)>.03 && brightness(slice(natural,35,90))>.08,'missing textured tail')
  assert.ok(rms(slice(natural,180,240))<.005,'tail hangs')
  assert.ok(tail(shot)>1.5*tail(natural) && tail(crackle)<.65*tail(natural))
  assert.ok(brightness(crackle)>brightness(natural),'crackle lost its edge')
  assert.ok(tail(intake)<.5*tail(natural))
  assert.ok(attack(quiet)<.4*attack(natural) && brightness(quiet)<.5*brightness(natural))
  assert.ok(attack(difference(natural,take('natural',{},-.75)))>.2,'repeated waveform')
  assert.deepEqual(natural,take('natural'),'state leaked from a previous event')
}

// Sample-aligned comparison over a loaded pull. Start with a modest afterfire,
// then sustain a dense train of rich cuts and occasional intake faults.
function pull(fireMix) {
  const h = host(),d = {...setup(1),rpm:5100,load:1,gas:1,spin:.9,boost:12,fireMix}
  h.send(d)
  for(let i=0;i<130;i++)h.block()
  const audio = new Float32Array(128*220)
  for(let i=0;i<220;i++){
    if(i%18===0)h.m.ignite(d,false,i===0?.65:1.6)
    if(i%43===32)h.m.ignite(d,true,.92)
    const [l,r]=h.block()
    assert.ok(l.every(x=>Math.abs(x)<1) && r.every(x=>Math.abs(x)<1))
    audio.set(l,128*i)
  }
  return audio
}
const dry=pull(0), wet=pull(85)
const hit = difference(wet,dry).subarray(0,480)
assert.ok(rms(hit)>.5*rms(dry.subarray(0,480)),'afterfire buried under load')
assert.ok(rms(wet.subarray(4800))>rms(dry.subarray(4800)),'missing repeated cuts')
console.log('Backfire attack, tone, decay, variation and overlapping events passed')
