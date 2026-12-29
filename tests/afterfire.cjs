// Exercise the shared solver without the audio mixer. Run with node tests/afterfire.cjs.
const assert = require('node:assert/strict')
const {readFileSync} = require('node:fs')
const {join} = require('node:path')
const html = readFileSync(join(__dirname, '../outputs/Revroom.html'), 'utf8')
const physics = html.split('<script id="physics"')[1].split('</script>')[0].replace(/^[^>]*>/, '')
const GasEngine = new Function(physics + '\nreturn GasEngine')()
const data = html.slice(html.indexOf('const engines='), html.indexOf('const fields='))
const geometry = html.slice(html.indexOf('function geometry()'), html.indexOf('function adjusted()'))
const engines = new Function(data + geometry + `
 const tuning = presets
 return engines.map((e,i)=>{voice=i;return {...e, ...geometry()}})
`)()
const rate = 24000
function rig(engine, overrides={}) {
  const config = {...engine, mode:0, route:engine.voice<3?3:0, size:1, pipe:2, target:0,
    boost:0, on:true, lengthFactor:1, limiter:'soft', ...overrides}
  const sim = new GasEngine(config,rate)
  let pedal=0
  return function run(rpm, gas, seconds) {
    const exhaust=[], intake=[]
    const prevPop=sim.popCount, prevBack=sim.backCount
    config.load=overrides.load??gas
    for (let i=0; i<seconds*rate; i++) {
      // Match the worklet's throttle smoothing even on abrupt lifts.
      pedal+=(gas-pedal)*.00392
      sim.step(config,rpm,pedal,0,0,false)
      for (const [key,events] of [['firePulse',exhaust],['backPulse',intake]]) {
        if (sim[key]===0) continue
        assert.ok(sim[key]>=.2 && sim[key]<=1.6)
        if(events.length) assert.ok(i/rate-events.at(-1).time>=.047)
        events.push({time:i/rate, strength:sim[key]})
        sim[key]=0
      }
    }
    assert.equal(exhaust.length,sim.popCount-prevPop)
    assert.equal(intake.length,sim.backCount-prevBack)
    return {exhaust,intake}
  }
}
assert.equal(engines.length,6)
for (const engine of engines) {
  const runs=[]
  for (const rpm of [4000,engine.limit]) {
    const run=rig(engine)
    assert.equal(run(Math.min(rpm,engine.limit*.94),1,.45).exhaust.length,0)
    assert.equal(run(rpm,1,.08).exhaust.length,0)
    const {exhaust,intake}=run(rpm,0,.8)
    assert.equal(intake.length,0)
    assert.ok(exhaust.length>=1 && exhaust.length<=4,engine.id+' lift at '+rpm)
    assert.ok(exhaust[0].time>.03 && exhaust[0].time<.12)
    assert.equal(run(rpm,0,.3).exhaust.length,0)
    runs.push(exhaust.map(e=>e.strength.toFixed(2)).join('/'))
  }
  const shift=rig(engine)
  shift(4700,1,.4)
  assert.ok(shift(3900,0,.13).exhaust.length>0)
  assert.equal(shift(3700,1,.25).exhaust.length,0)
  const dry=rig(engine,{overrunFuel:0})
  dry(4000,1,.35)
  assert.equal(dry(4000,0,.6).exhaust.length,0)
  console.log(engine.id,'lift strengths at 4000 rpm and redline', ...runs)
}
for (const limiter of ['spark','fuel']) {
  const run=rig(engines[1],{limiter,overrunFuel:0})
  run(4000,1,.5)
  const {exhaust,intake}=run(engines[1].limit,1,.45)
  assert.equal(exhaust.length>0,limiter==='spark')
  assert.equal(intake.length,0)
}
const lean=rig(engines[1],{missCylinder:2,afr:16,overrunFuel:0})
const result=lean(4500,1,1)
assert.ok(result.intake.length && result.exhaust.length)
assert.equal(rig(engines[3])(4200,0,.4).exhaust.length,0)
const neutral=rig(engines[0],{load:0})
const releases=[]
for(let i=0;i<3;i++){
  neutral(4300,1,.4)
  const pops=neutral(4000,0,.6).exhaust
  assert.ok(pops.length>=1)
  releases.push(pops[0].time)
}
assert.ok(new Set(releases).size>1,'repeated throttle lifts should have varying ignition delays')
