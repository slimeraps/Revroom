// Run with node tests/induction.cjs. Use the same solver and sound source as the live app.
const assert = require('node:assert/strict')
const html = require('node:fs').readFileSync(require('node:path').join(__dirname,'../outputs/Revroom.html'),'utf8')
const span = (a,b) => html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)))
const script = id => span('<script id="'+id+'"','</script>').split(/^[^>]*>/)[1]
const controls = {
  size:{selectedIndex:1}, boost:{value:14}, throttles:{selectedIndex:0},
  turbos:{selectedIndex:0}, supercharger:{selectedIndex:0}
}
const setup = new Function('$',span('const engines=','const fields=')+span('function geometry()', 'function adjusted()')+`
  const tuning=presets
  return (which,r) => {
    mode=which
    return {...e,...geometry(),...inductionConfig(),mode,rpm:r,boost:pressure(r),target:target(),
      on:true,gas:1,pipe:2,route:3,lengthFactor:1,airMix:1.35,size:size(),spin:.85,spinB:.82,vent:0,pop:0}
  }
`)(k=>controls[k])
class Processor {constructor(){this.port={postMessage:m=>{this.reading=m}}}}
const Motor = new Function('AudioWorkletProcessor','registerProcessor','sampleRate',
  script('physics')+'\n'+script('motor')+'\nreturn Motor')(Processor,()=>{},48000)
function render(d) {
  const engine = new Motor()
  engine.port.onmessage({data:d})
  const channels = [new Float32Array(128),new Float32Array(128)]
  for(let i=0;i<140;i++)engine.process([],[channels])
  assert.ok(engine.reading.ready && Number.isFinite(engine.reading.torque))
  assert.ok(channels.every(ch=>ch.every(v=>Number.isFinite(v) && Math.abs(v)<1)))
  return {sim:engine.gas,samples:channels[0]}
}

// The ITBs open more quickly at part throttle. Their WOT flow is much closer to stock.
const plenum=render({...setup(0,4200),gas:.35})
controls.throttles.selectedIndex=1
const itbs=render({...setup(0,4200),gas:.35})
assert.ok(new Set(itbs.sim.cyl.map(c=>c.intakeP)).size>1)
assert.ok(itbs.sim.torque>plenum.sim.torque+5)
assert.notDeepEqual(itbs.samples,render({...setup(0,4200),gas:.35,solo:true}).samples)

const single=setup(1,2600)
controls.turbos.selectedIndex=1
const pair=setup(1,2600)
assert.ok(pair.boost>single.boost && pair.boost<=pair.target)
const twins=render(pair)
assert.ok(twins.sim.bankShare>0 && twins.sim.bankShare<1)
assert.notDeepEqual(twins.samples,render({...pair,spinB:0}).samples)

const machines=[0,1,2].map(i=>{
  controls.supercharger.selectedIndex=i
  const full=setup(2,7200)
  assert.equal(full.boost,full.target)
  assert.equal(full.twin,false)
  const {sim}=render(setup(2,4200))
  assert.ok(sim.driveLoss>0)
  return {low:setup(2,1800).boost,loss:sim.driveLoss,temp:sim.inTemp}
})
const [roots,screw,centrifugal]=machines
assert.ok(screw.low>roots.low && roots.low>centrifugal.low)
assert.ok(roots.loss>screw.loss && roots.temp>screw.temp)
console.log('Per-cylinder throttles, twin shafts, compressor load, charge heating and sound checks passed.')
