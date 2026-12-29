// Exercise the real parameter validator and worklet, including non-uniform firing.
const assert = require('node:assert/strict')
const {setup,host} = require('../tools/engine-audio.cjs')
const html = require('node:fs').readFileSync(require('node:path').join(__dirname,'../outputs/Revroom.html'),'utf8')
const definitions = html.slice(html.indexOf('const crankOrders='), html.indexOf('function applyCrank('))
const {makeCrank,validCrank,configure} = new Function(definitions + `
  let voice
  return {makeCrank,validCrank,configure(i,d){voice=i;crankData[i]=d;return crankConfig()}}
`)()
function render(voice,crank,patch={},h=host()) {
  assert.ok(validCrank(crank,voice))
  const d={...setup(voice),...configure(voice,crank),mode:0,rpm:3400,gas:1,load:1,...patch}
  h.send(d)
  const samples=[]
  for(let i=0;i<110;i++){
    const [left,right]=h.block()
    for(let j=0;j<left.length;j++) {
      assert.ok(Number.isFinite(left[j]+right[j]))
      if(i>90)samples.push(left[j])
    }
  }
  const live=h.m.live
  assert.ok(live.ready && Number.isFinite(live.torque))
  assert.equal(live.crankKey,d.crankKey)
  assert.equal(live.cylinders.length,d.seq.length)
  for(const [slot,cyl] of live.cylinders.entries()){
    assert.equal(cyl.number,crank.order[slot])
    assert.equal(h.m.gas.cyl[slot].offset,(720-crank.angles[slot])%720)
    assert.ok(cyl.peak>100000 && Number.isFinite(cyl.work))
  }
  return {live,samples,h}
}
for (let i=0;i<6;i++){
  const crank=makeCrank(i)
  const normal=render(i,crank)
  const uneven=makeCrank(i)
  uneven.angles[1]+=18
  const changed=render(i,uneven,{},normal.h)
  assert.ok(changed.h.m.gas.uneven)
  assert.notEqual(changed.live.crankKey,normal.live.crankKey)
  assert.ok(changed.samples.some((v,j)=>Math.abs(v-normal.samples[j])>.1))
}
const defaults=makeCrank(1)
for(const invalid of [{order:[1,2,2,3]},{order:[1,2,3,5]},{angles:[0,210,90,540]},
  {angles:[0,12,270,540]},{angles:[0,250,365,708]},{fuel:[0,0,0,31]},
  {loss:[0,-2,0,0]},{spark:[0,0,0,NaN]},{order:null}]){
  assert.equal(validCrank({...defaults,...invalid},1),false)
}
const normal=render(1,defaults)
const changed=makeCrank(1)
changed.order=[2,3,4,1]
changed.angles=[0,270,450,540]
changed.fuel[1]=20; changed.spark[1]=-7
const tuned=render(1,changed)
const first=tuned.live.cylinders[0]
assert.equal(first.number,2)
assert.ok(Math.abs(first.afr-13/1.2)<1e-6)
assert.ok(Math.abs(first.timing-(normal.live.timing-7))<1e-6)
assert.equal(tuned.h.m.gas.cyl[0].runner,3)
changed.loss[1]=45
const worn=render(1,changed)
assert.ok(worn.live.torque<tuned.live.torque)
assert.ok(worn.live.cylinders[0].peak<first.peak)
const disabled=render(1,changed,{missCylinder:2})
assert.equal(disabled.live.misses,2)
assert.equal(disabled.h.m.gas.cyl[0].heat,0)
assert.ok(disabled.h.m.gas.cyl[1].heat>0)
const flat=makeCrank(3)
flat.order=[1,8,3,6,5,4,7,2]
assert.equal(render(3,flat).h.m.gas.cyl.map(z=>z.bank).join(''),'01010101')
console.log('Firing intervals, physical runner routing, cylinder trims, pressure, work and import validation passed.')
