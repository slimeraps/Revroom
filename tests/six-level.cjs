// Compare just the tailpipes so the open wastegate and induction can't
// disguise a quiet inline-six. All measurements use the exterior mic.
const assert=require('node:assert/strict')
const {host,setup}=require('../tools/engine-audio.cjs')

function levels(voice,linear,pipe){
  const h=host(),d={...setup(voice),linear,pipe,solo:true,overrunFuel:0}
  function hold(rpm,gas,load=0){
    const spin=load?Math.sqrt(.7):0
    h.send({...d,rpm,gas,load,spin,spinB:d.twin?spin:0,boost:load*14})
    let power=0,peak=0
    for(let k=0;k<155;k++){
      const left=h.block()[0]
      if(k<95)continue
      for(const sample of left){
        power+=sample*sample
        peak=Math.max(peak,Math.abs(sample))
      }
    }
    assert.ok(peak<.87 && power>0,'invalid or saturated exhaust')
    return 10*Math.log10(power/(60*128))
  }
  const idle=hold(d.rpm,0)
  hold(2700,1)
  const rev=hold(4800,1)
  const loaded=hold(6400,1,1)
  return {idle,rev,loaded}
}

for(const linear of [true,false]){
  const sr=levels(1,linear,2),six=levels(2,linear,2),quiet=levels(2,linear,0)
  for(const state of ['idle','rev']){
    const gap=six[state]-sr[state]
    assert.ok(Math.abs(gap)<(linear?2:3),`2JZ ${state} vs SR20DET, ${gap} dB`)
    assert.ok(six[state]-quiet[state]>(linear?8:3),'muffler must remain audible')
  }
  assert.ok(six.loaded>six.rev,'expected the open wastegate under boost')
}
console.log('2JZ exhaust balance, silencing and headroom passed.')
