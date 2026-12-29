// node tests/health.cjs — deterministic checks of the real model and shutdown path.
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const html = readFileSync(join(__dirname, '../outputs/Revroom.html'), 'utf8')
function between(start, end) {
  const from = html.indexOf(start)
  const to = html.indexOf(end, from)
  assert.ok(from >= 0 && to > from, 'Missing section ' + start)
  return html.slice(from, to)
}

const { warmEngine, healthStep } = new Function(
  between('function warmEngine()', 'const health=engines.map') +
  'return {warmEngine, healthStep}'
)()
const stock = { on:true, limit:7200, rpm:6500, gas:1, boost:14, stroke:86, cr:8.5,
  afr:13, baseTiming:19, intakeTemp:35, octane:98, cooling:100, oilLevel:100 }
function run(d, seconds, initial = warmEngine(), hz = 60) {
  let state = initial
  for (let i = 0; i < seconds*hz; i++) state = healthStep(state, d, 1/hz)
  for (const value of Object.values(state)) {
    if (typeof value === 'number') assert.ok(Number.isFinite(value))
  }
  return state
}
const warm = run(stock, 120)
assert.equal(warm.damage, 0)
assert.equal(warm.retard, 0)
assert.ok(warm.coolant > 100 && warm.oil > warm.coolant)
assert.ok(warm.pressure > run({...stock,rpm:850,gas:0,boost:0},1).pressure)
assert.ok(warm.pressure < run(stock,1).pressure)
const cooled = run({...stock,cooling:140},120)
assert.ok(cooled.coolant < warm.coolant && cooled.oil < warm.oil)
const hot = run({...stock,cooling:60},60)
assert.ok(hot.coolant > 118 && hot.damage > 0)
const stopped = run({on:false},60,hot)
assert.ok(stopped.coolant < hot.coolant && stopped.oil < hot.oil)
assert.equal(stopped.damage, hot.damage)
assert.equal(stopped.pressure, 0)

const tuned = {...stock,cr:11.5,baseTiming:23}
const protectedEngine = run(tuned, 4)
assert.ok(protectedEngine.retard > 0 && protectedEngine.knock === 0)
assert.ok(run({...tuned,octane:102},4).retard < protectedEngine.retard)
assert.ok(run({...stock,gas:0,boost:0},5,protectedEngine).retard < .5)
const extreme = {...stock,cr:14,baseTiming:35,afr:16,boost:30}
const knocking = run(extreme, 4)
assert.ok(knocking.knock > .9 && knocking.retard > 9 && knocking.damage > .2)
assert.ok(Math.abs(knocking.damage - run(extreme,4,warmEngine(),30).damage) < .001)
const starved = run({...stock,oilLevel:25}, 3)
assert.ok(starved.lowOil && starved.damage > .1)
assert.equal(run({...stock,oilLevel:25}, 20).damage,1)
const overrev = run({...stock,rpm:8500,stroke:105}, 2)
assert.ok(overrev.overspeed && overrev.damage > .05)

// Exercise the same work and loss calculations as the AudioWorklet and dyno.
const GasEngine = new Function(between('<script id="physics"', '</script>').replace(/^[^>]*>/,'') +
  'return GasEngine')()
function torque(damage) {
  const d = {...stock, damage, voice:1, seq:[1,1,1,1], lit:2, mode:0, boost:0, pipe:2, route:3,
    lengthFactor:1, advance:19, evo:52, duration:238, cam:0, runner:505, primary:38, bore:76, rodRatio:1.725}
  const sim = new GasEngine(d,24000)
  let sum = 0
  for (let i=0; i<12000; i++) {
    sim.step(d,4000,1,0,0,false)
    if(i>=6000) sum+=sim.torque
  }
  return sum/6000
}
const healthyTorque = torque(0)
const wornTorque = torque(.5)
assert.ok(healthyTorque > 0 && wornTorque < .90*healthyTorque)

// Minimal controls emulate engine selection, shutdown and a manual repair.
const controls = {}
const $ = key => controls[key] ??= {style:{}}
for(const key of ['cooling','oilLevel','octane']) $(key).value = stock[key]
$('oilLevel').value=25
const app = new Function('$','e',`
  const orange='orange',dim='grey',engines=[e,e], {rpm,gas,boost}=e
  let voice=0,on=true,live=null,run=[],done=false
  const adjusted=()=>{},stats=()=>{},preview=()=>{}
  $('start').onclick=()=>{on=false}
  ${between('function warmEngine()', 'function meters()')}
  return {healthTick,healthDisplay,healthConfig,engineFailed, running:()=>on, select:i=>voice=i}
`)($,{...stock,advance:stock.baseTiming})
for(let i=0;i<1200;i++) app.healthTick(1/60)
app.healthDisplay()
assert.ok(app.engineFailed() && !app.running())
assert.equal($('healthAlert').textContent,'Failure')
app.select(1)
assert.equal(app.healthConfig().damage,0)
app.select(0)
assert.ok(app.engineFailed())
$('repair').onclick()
assert.ok(!app.engineFailed() && $('healthAlert').hidden)
assert.equal(app.healthConfig().damage,0)
console.log('Passed heat, oil, spark, wear, torque, failure, engine switching and repair checks')

// A ringing burst accompanies firing cylinders only in the full mix.
let Motor
class Processor { constructor(){ this.port={postMessage(){}} } }
new Function('AudioWorkletProcessor','registerProcessor','sampleRate',
  between('<script id="physics"', '</script>').replace(/^[^>]*>/,'') +
  between('<script id="motor"', '</script>').replace(/^[^>]*>/,'')
)(Processor,(_,ctor)=>{ Motor=ctor },48000)
function render(knock,solo) {
  const m=new Motor()
  m.port.onmessage({data:{...stock,knock,solo,voice:1,seq:[1,1,1,1],lit:2,mode:0,
    pipe:2,route:3,lengthFactor:1,advance:19,evo:52,duration:238,cam:0,runner:505,
    primary:38,bore:76,rodRatio:1.725,airMix:1,size:1,spin:0,target:0,boost:0,body:1,bite:1}})
  const audio=[]
  const channels=[new Float32Array(128),new Float32Array(128)]
  for(let i=0;i<160;i++){
    m.process([],[channels])
    for(const samples of channels){
      assert.ok(samples.every(v=>Math.abs(v)<1))
      audio.push(...samples)
    }
  }
  return audio
}
const clean=render(0,false)
const ringing=render(1,false)
assert.ok(ringing.some((v,i)=>Math.abs(v-clean[i])>.025))
assert.deepEqual(render(1,true),render(0,true))
console.log('Passed knock audio, peak and exhaust-only checks')
