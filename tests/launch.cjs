// Exercise charge cuts, overrun combustion, event animation data and output.
const assert = require('node:assert/strict')
const html = require('node:fs').readFileSync(require('node:path').join(__dirname,'../outputs/Revroom.html'),'utf8')
const span = (a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)))
const script = id=>span('<script id="'+id+'"','</script>').replace(/^[^>]*>/,'')
const config = new Function(span('const engines=','const fields=')+span('function geometry()', 'function adjusted()')+`
 const tuning=presets
 voice=1
 return {...engines[voice],...geometry(),mode:1,on:true,pipe:2,route:3,lengthFactor:1,
  airMix:1.35,size:1,target:14,spin:.83,boost:14,gas:1,rpm:5300,limiter:'soft'}
`)()
class Processor {constructor(){this.port={postMessage:d=>this.live=d}}}
const Motor = new Function('AudioWorkletProcessor','registerProcessor','sampleRate',
 script('physics')+'\n'+script('motor')+'\nreturn Motor')(Processor,()=>{},48000)
function run(motor,d,blocks=140){
 motor.port.onmessage({data:{...config,...d}})
 const channels=[new Float32Array(128),new Float32Array(128)]
 for(let k=0;k<blocks;k++){
  motor.process([],[channels])
  for(const ch of channels)assert.ok(ch.every(x=>Math.abs(x)<1))
 }
 assert.equal(motor.live.flashes,motor.live.popCount)
 return motor.live
}
const rig = new Motor()
const warm=run(rig,{rpm:3500,launchLimit:3800})
assert.equal(warm.cutCount,0)
assert.ok(warm.torque>0)
const cut=run(rig,{rpm:3900,launchLimit:3800})
assert.ok(cut.cutCount>0&&cut.limiting&&cut.torque<0&&cut.flashes>0)
const launched=run(rig,{rpm:3900,launchLimit:0})
assert.ok(!launched.limiting&&launched.torque>0)

function lift(popStyle,als=0){
 const motor=new Motor()
 run(motor,{popStyle})
 return run(motor,{gas:0,boost:0,load:0,popStyle,als},220)
}
const natural=lift('natural')
const crackle=lift('crackle')
const gunshot=lift('gunshot')
const antiLag=lift('natural',.88)
assert.ok(crackle.flashes>natural.flashes)
assert.ok(gunshot.flamePower>natural.flamePower)
assert.ok(antiLag.flashes>natural.flashes&&antiLag.temperature>natural.temperature)
assert.ok(antiLag.timing<0&&natural.timing>0)
console.log('Two-step, launch release, anti-lag, afterfire character and flame events passed.')
