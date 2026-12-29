// No browser or external samples are needed for the controller and map tests.
const assert = require('node:assert/strict')
const html = require('node:fs').readFileSync(require('node:path').join(__dirname,'../outputs/Revroom.html'),'utf8')
const span = (a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)))
const physics=span('<script id="physics"', '</script>').replace(/^[^>]*>/,'')
const GasEngine=new Function(physics+'\nreturn GasEngine')()
const api=new Function(span('const engines=', 'const fields=')+
 span('function makeTurbo(', 'function commandedBoost(')+
 span('function geometry()', 'function adjusted()')+`
 const tuning=presets
 return {engine:{...engines[voice],...geometry()},makeTurbo,validTurbo,gearTarget,compressorFamily,
   mapPoint,mapEdges,availableBoost,compressorFlow}
`)()
const {engine,makeTurbo,validTurbo,gearTarget,compressorFamily,mapPoint,mapEdges,availableBoost,compressorFlow}=api
const ctrl=makeTurbo(1)
assert.ok(validTurbo(ctrl,1))
ctrl.caps[0]=5
assert.equal(gearTarget(14,ctrl,1,false),5)
assert.equal(gearTarget(14,ctrl,2,false),14)
assert.equal(gearTarget(14,ctrl,0,false),14)
assert.equal(gearTarget(14,ctrl,1,true),14)
assert.equal(gearTarget(3,ctrl,1,false),3)
assert.equal(makeTurbo(1).caps[0],32)
for(const bad of [null,{caps:[32],cooling:71},{...ctrl,cooling:96},{...ctrl,caps:[0,0,0,0,0,-1]}]){
 assert.equal(validTurbo(bad,1),false)
}
const small=compressorFamily(0,false),street=compressorFamily(1,false)
const twin=compressorFamily(1,true)
const demand=(family,psi)=>compressorFlow(family,engine,6500,psi,1)
assert.equal(demand(twin,14)*2,demand(street,14))
const psi=availableBoost(small,engine,6500,25,1)
assert.ok(psi<24&&psi>0)
assert.ok(availableBoost(street,engine,6500,25,1)>psi)
assert.ok(availableBoost(street,engine,1000,25,1)<25)
const {surge,choke}=mapEdges(street,2)
assert.equal(mapPoint(street,surge-1,14.696).state,'Surge')
assert.equal(mapPoint(street,choke+1,14.696).state,'Choke')
const center=mapPoint(street,(surge+choke)/2,14.696)
const edge=mapPoint(street,choke,14.696)
assert.ok(center.efficiency>edge.efficiency)
function heat(point,cooling){
 const d={...engine,boost:14.696,mode:1,pipe:2,route:3,size:1,lengthFactor:1,
   compressorEfficiency:point.efficiency,intercooler:cooling}
 return new GasEngine(d,24000).inTemp
}
assert.ok(heat(center,.71)<heat(edge,.71))
assert.ok(heat(center,.71)<heat(center,0))
console.log('Gear limits, import validation, surge, choke, twin flow, efficiency and intercooler checks passed.')
