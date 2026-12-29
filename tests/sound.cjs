// Listen to the worklet's mixed output, not the event flags alone.
const assert = require('node:assert/strict')
const { host, setup } = require('../tools/engine-audio.cjs')

function render(h, d, seconds) {
  h.send(d)
  const blocks = Math.ceil(h.rate * seconds / 128)
  const audio = new Float32Array(blocks * 128)
  for (let i = 0; i < blocks; i++) {
    const [left, right] = h.block()
    for (let j = 0; j < 128; j++) {
      assert.ok(Math.abs(left[j]) < 1 && Math.abs(right[j]) < 1, d.id + ' invalid stereo sample')
    }
    audio.set(left, i * 128)
  }
  return audio
}

function steadyDb(a) {
  const tail = a.subarray(-7200)
  return 10 * Math.log10(tail.reduce((sum, v) => sum + v * v, 0) / tail.length)
}

function difference(a, b) {
  return a.reduce((peak, v, i) => Math.max(peak, Math.abs(v - b[i])), 0)
}

const results = []
for (let i = 0; i < 6; i++) {
  // Hold throttle, boost and crank speed fixed to isolate the effect of road load.
  const h = host()
  const d = { ...setup(i), rpm: 4200, gas: 1 }
  const free = steadyDb(render(h, d, .6))
  const loaded = steadyDb(render(h, { ...d, load: 1 }, .6))
  const lift = render(h, { ...d, load: 1, gas: 0 }, .65)
  const coast = steadyDb(lift)
  assert.ok(loaded > free + 1, d.id + ' load response')
  assert.ok(loaded > coast + 8 && Number.isFinite(coast), d.id + ' overrun response')
  assert.ok(h.m.live.popCount > 0, d.id + ' no lift-off event')
  results.push({ engine: d.id, free: free.toFixed(1), loaded: loaded.toFixed(1), coast: coast.toFixed(1) })
}
console.table(results)

// Compare sample-aligned LS3 renders at a second common device rate.
function audition(previewFire, options = {}) {
  const h = host(44100)
  const d = { ...setup(3), ...options }
  render(h, d, .45)
  const out = render(h, { ...d, previewFire }, .2)
  assert.equal(h.m.live.popCount + h.m.live.backCount, 0)
  return out
}
const idle = audition('')
const exhaust = audition('exhaust')
const intake = audition('intake')
assert.ok(difference(idle, exhaust) > .25)
assert.ok(difference(idle, intake) > .2)
assert.ok(difference(exhaust, intake) > .2)
assert.deepEqual(idle, audition('exhaust', { fireMix: 0 }))
assert.deepEqual(audition('', { solo: true }), audition('intake', { solo: true }))

function liftOff(fireMix) {
  const h = host()
  const d = { ...setup(1), rpm: 5000, load: 1, fireMix }
  render(h, { ...d, gas: 1 }, .5)
  const out = render(h, d, .45)
  return { out, pops: h.m.live.popCount }
}
const wet = liftOff(85)
const muted = liftOff(0)
assert.ok(wet.pops > 0 && wet.pops === muted.pops)
assert.ok(difference(wet.out, muted.out) > .2, 'lift-off events are inaudible in the mix')
