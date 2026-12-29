// Run with node tests/audio.cjs [path/to/Revroom.html]. No device or browser required.
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const html = readFileSync(process.argv[2] || join(__dirname, '../outputs/Revroom.html'), 'utf8')
const script = id => html.split('<script id="' + id + '"')[1].split('</script>')[0].replace(/^[^>]*>/, '')
const rate = 48000
let Motor
class Processor {
  constructor() {
    this.port = { postMessage: message => { this.latest = message } }
  }
}
const load = new Function('AudioWorkletProcessor', 'registerProcessor', 'sampleRate',
  script('physics') + '\n' + script('motor'))
load(Processor, (name, ctor) => { if (name === 'motor') Motor = ctor }, rate)

// Reuse the actual factory data, leaving browser controls and event handlers out.
const data = html.slice(html.indexOf('const engines='), html.indexOf('const fields='))
const geometry = html.slice(html.indexOf('function geometry()'), html.indexOf('function adjusted()'))
const { engines, configure } = new Function(data + geometry + `
  const tuning = presets
  return { engines, configure(index) { voice = index; return geometry() } }
`)()
assert.equal(engines.length, 6)

function measure(motor, config) {
  motor.port.onmessage({ data: config })
  const channels = [new Float32Array(128), new Float32Array(128)]
  const power = [0, 0]
  let peak = 0
  // One second to settle, one second of steady-state measurements.
  for (let block = 0; block < 750; block++) {
    channels.forEach(buffer => buffer.fill(0))
    assert.equal(motor.process([], [channels]), true)
    channels.forEach((buffer, channel) => {
      for (const sample of buffer) {
        peak = Math.max(peak, Math.abs(sample))
        if (block >= 375) power[channel] += sample * sample
      }
    })
  }
  const label = config.id + ' ' + config.rpm + ' rpm'
  assert.ok(peak <= 1, label + ' exceeds full scale or has invalid samples')
  assert.ok(motor.latest?.ready && Number.isFinite(motor.latest.torque), label + ' missing solver data')
  for (const sum of power) assert.ok(Math.sqrt(sum / rate) > 0.001, label + ' silent channel')
  return { engine: config.id, rpm: config.rpm, peak: +peak.toFixed(4),
    rms: +Math.sqrt((power[0] + power[1]) / (2 * rate)).toFixed(4) }
}

const results = []
for (const engine of engines) {
  const { voice } = engine
  const config = { ...engine, ...configure(voice),
    on: true, mode: 0, pipe: 2, route: [3, 3, 3, 0, 2, 2][voice], lengthFactor: 1,
    airMix: 1.35, size: 1, target: 0, spin: 0, boost: 0, vent: 0, pop: 0 }
  const motor = new Motor()
  results.push(measure(motor, { ...config, rpm: [790, 915, 778, 840, 930, 865][voice], gas: 0 }))
  results.push(measure(motor, { ...config, rpm: 4200, gas: 1 }))
}
console.table(results)
