// Run the same trim tables and gas solver as the worklet and dyno.
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
const html=readFileSync(join(__dirname,'../outputs/Revroom.html'),'utf8')
const part=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)))
const {ecuTrim,ecuAfr,sparkAngle,GasEngine}=new Function(
  part('<script id="physics"','</script>').replace(/^[^>]*>/,'')+
  'return {ecuTrim,ecuAfr,sparkAngle,GasEngine}')()
const {setup,host}=require('../tools/engine-audio.cjs')
const {makeEcu,validEcu,configure}=new Function(
  part('const engines=', 'const fields=')+part('const camFields=', 'const camButtons=')+`
  const tuning=presets.map(row=>row.slice())
  return {makeEcu,validEcu,configure(i,ecu,profile=0){
    voice=i;ecuData[i]=ecu
    const [evo,duration,cam,intake,exhaust,ramp]=camChoice(profile)
    tuning[i].splice(1,3,evo,duration,cam)
    Object.assign(ecu,{intake,exhaust,ramp})
    return {...ecuConfig(),evo,duration,cam}
  }}`)()
const ecu=makeEcu(1)
assert.ok(validEcu(ecu,1))
for(const bad of [null,{}, {...ecu,spring:0}, {...ecu,fuel:[5]}, {...ecu,spark:Array(20).fill(13)}]){
  assert.ok(!validEcu(bad,1))
}
const grid=Array.from({length:20},(_,i)=>i)
assert.equal(ecuTrim(grid,-1,0),0)
assert.equal(ecuTrim(grid,10000,1),19)
assert.equal(ecuTrim(grid,2000,1/6),3)
assert.equal(ecuTrim(grid,5000,1),17)
const base={...setup(1),...configure(1,ecu),mode:0,gas:1,rpm:5000}
const richer=makeEcu(1)
richer.fuel[17]=30
richer.spark[17]=-12
const tuned={...base,ecu:richer}
assert.equal(ecuAfr(tuned,5000,1),10)
assert.equal(ecuAfr(tuned,5000,0),13)
assert.equal(sparkAngle(tuned,5000,1,0),sparkAngle(base,5000,1,0)-12)
function dyno(d){
  const sim=new GasEngine(d,24000)
  let sum=0
  for(let j=0;j<7200;j++){
    sim.step(d,d.rpm,d.gas,0,0,false)
    if(j>=4800)sum+=sim.torque
  }
  return {torque:sum/2400,sim}
}
const stock=dyno(base),rich=dyno(tuned)
assert.ok(rich.torque<stock.torque*.9)
assert.equal(rich.sim.mappedAfr,10)
const race=dyno({...base,...configure(1,makeEcu(1),2)})
assert.ok(Math.max(...race.sim.inArea)>Math.max(...stock.sim.inArea)*1.2)
assert.ok(Math.abs(race.torque-stock.torque)>1)
for(let i=0;i<6;i++){
  const cfg={...setup(i),mode:0,gas:1,rpm:setup(i).limit*.92}
  const spring=rate=>dyno({...cfg,...configure(i,{...makeEcu(i),spring:rate},2)})
  const weak=spring(45),strong=spring(170)
  assert.ok(weak.sim.valveFloat>.5 && strong.sim.valveFloat===0)
  assert.ok(weak.torque<strong.torque,cfg.id+' valve float should reduce torque')
}
const h=host()
for(const d of [base,tuned]){
  h.send(d)
  for(let i=0;i<180;i++)h.block()
  assert.ok(Math.abs(h.m.live.mappedAfr-ecuAfr(d,5000,1))<1e-8)
  assert.ok(Math.abs(h.m.live.timing-sparkAngle(d,5000,1,0))<1e-8)
}
console.log('Passed ECU input validation, interpolation, live and dyno trims, cam and spring checks.')
