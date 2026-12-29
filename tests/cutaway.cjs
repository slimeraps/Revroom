// The cutaway must match the pressure solver over both revolutions.
const assert = require('node:assert/strict')
const html = require('node:fs').readFileSync(require('node:path').join(__dirname,'../outputs/Revroom.html'),'utf8')
function extract(first,last) {
  const start = html.indexOf(first), end = html.indexOf(last,start)
  assert.ok(start >= 0 && end > start)
  return html.slice(start,end)
}
const GasEngine = new Function(extract('<script id="physics"','</script>').replace(/^[^>]*>/,'')+
  'return GasEngine')()
const {engines, make, cyclePosition} = new Function(
  extract('const engines=', 'const fields=') +
  extract('function geometry()', 'function adjusted()') +
  extract('const wrapCycle=', 'function cycleMode(') + `
  const tuning=presets
  return {engines,cyclePosition,make(i){
    voice=i
    return {...engines[i],...geometry(),mode:0,boost:0,pipe:2,route:3,lengthFactor:1}
  }}
`)()
function near(a,b) {
  assert.ok(Math.abs(a-b)<1e-8, a+' != '+b)
}
for (const {voice} of engines) {
  for (const d of [make(voice),{...make(voice),rodRatio:1.4,cr:14,cam:50,duration:285,evo:30}]) {
    const sim = new GasEngine(d,24000)
    const maxIn = Math.max(...sim.inArea), maxOut = Math.max(...sim.exArea)
    for (let angle=0;angle<=720;angle++) {
      const p = cyclePosition(d,angle)
      near(p.drop, d.stroke*(sim.volume[angle]/sim.swept-1/(d.cr-1)))
      near(Math.hypot(p.x,p.y),d.stroke/2)
      near(Math.hypot(p.x,p.y+p.r+p.rod-p.drop),p.rod)
      near(p.intake,sim.inArea[angle]/maxIn)
      near(p.exhaust,sim.exArea[angle]/maxOut)
    }
    sim.cyl.forEach((c,i)=>{
      near(cyclePosition(d, -720*i/sim.n).phase,c.offset)
    })
  }
}
console.log('Piston travel, crank radius, rod length, valve timing and firing phases match all six engines.')
