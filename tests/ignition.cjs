// Render the actual worklet without an output device. Run with node tests/ignition.cjs.
const assert = require('node:assert/strict')
const {readFileSync} = require('node:fs')
const {join} = require('node:path')
const html = readFileSync(join(__dirname, '../outputs/Revroom.html'), 'utf8')
const script = id => html.split('<script id="' + id + '"')[1].split('</script>')[0].replace(/^[^>]*>/, '')
class Processor {
  constructor() { this.port = { postMessage: data => { this.live = data } } }
}
const {Motor, sparkAngle} = new Function('AudioWorkletProcessor', 'registerProcessor', 'sampleRate',
  script('physics') + '\n' + script('motor') + '\nreturn {Motor, sparkAngle}')(Processor, () => {}, 48000)

const setup = html.slice(html.indexOf('const engines='), html.indexOf('const fields='))
const geometry = html.slice(html.indexOf('function geometry()'), html.indexOf('function adjusted()'))
const config = new Function(setup + geometry + '\nconst tuning=presets; voice=1; return {...engines[voice], ...geometry()}')()
const base = {...config, on:true, mode:0, pipe:2, route:3, lengthFactor:1, airMix:1.35,
  size:1, target:0, spin:0, boost:0, vent:0, pop:0, gas:1, rpm:3500, sparkLow:-6,
  sparkMid:2, sparkHigh:5, sparkLoad:6, sparkBoost:.3, limiter:'soft', fireMix:65}

function render(options, motor = new Motor()) {
  motor.port.onmessage({data:{...base, ...options}})
  const channels = [new Float32Array(128), new Float32Array(128)]
  let energy = 0
  for (let i = 0; i < 150; i++) {
    assert.equal(motor.process([], [channels]), true)
    for (const x of channels[0]) energy += x*x
  }
  assert.ok(Number.isFinite(energy) && energy > 0)
  assert.ok(motor.live.ready && Number.isFinite(motor.live.torque))
  return {...motor.live, energy, motor}
}

assert.equal(sparkAngle(base, 1000, 1, 0), base.advance - 6)
assert.equal(sparkAngle(base, 2250, 1, 0), base.advance - 2)
assert.equal(sparkAngle(base, 6500, .5, 10), base.advance + 5)
const clean = render({})
const retarded = render({knockRetard:10})
assert.equal(retarded.timing, clean.timing - 10)
assert.ok(Math.abs(retarded.torque - clean.torque) > 1)
assert.equal(clean.firing, 15)
assert.equal(clean.missCount, 0)
for (let cylinder = 1; cylinder <= 4; cylinder++) {
  const miss = render({missCylinder:cylinder})
  assert.equal(miss.misses, 1 << (cylinder-1))
  assert.equal(miss.firing, 15 ^ miss.misses)
  assert.ok(miss.missCount > 0 && miss.torque < clean.torque*.9)
}
const lean = render({afr:16, misfireRate:45})
assert.ok(lean.backCount > 0 && lean.popCount > 0)
assert.notEqual(lean.energy, render({afr:16, misfireRate:45, fireMix:0}).energy)
const noSpark = render({misfireRate:100})
assert.equal(noSpark.misses, 15)
assert.equal(noSpark.firing, 0)
assert.ok(noSpark.torque < 0)
assert.ok(render({gas:0}, clean.motor).popCount > 0)

const rpm = base.limit * .98
const soft = render({rpm})
const below = render({rpm, limiter:'fuel'})
assert.ok(soft.cutCount > 0 && soft.torque < below.torque)
assert.equal(below.cutCount, 0)
for (const limiter of ['fuel', 'spark']) {
  const hard = render({rpm:base.limit, limiter}, below.motor)
  assert.ok(hard.limiting && hard.cutCount > 0 && hard.torque < 0)
  assert.equal(hard.firing, 0)
  assert.equal(hard.popCount > 0, limiter === 'spark')
  assert.ok(!render({rpm:3500, limiter}, hard.motor).limiting)
}
console.log('Timing, cylinder faults, overrun, intake and exhaust pops, and all three limiters passed.')
