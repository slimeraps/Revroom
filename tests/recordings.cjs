// Verify each shipped PCM clip and the exact worklet used by the browser.
const assert=require('node:assert/strict')
const {setup,host,attachRecording}=require('../tools/engine-audio.cjs')
const names=new Set()
for(let i=0;i<6;i++){
  const mixed=host(),dry=host()
  const clip=attachRecording(mixed,i)
  if(i===1){
    assert.equal(clip,null,'SR20DET uses the simulator alone')
    continue
  }
  names.add(clip.name)
  assert.ok(clip.data.length>clip.hz*.5)
  const cfg={...setup(i),rpm:clip.rpm,gas:clip.pulling?1:0,load:clip.pulling?1:0}
  const measure=patch=>{
    for(const h of [mixed,dry])h.send({...cfg,...patch})
    let energy=0
    for(let n=0;n<130;n++){
      const x=mixed.block()[0],y=dry.block()[0]
      if(n>=100)for(let j=0;j<x.length;j++)energy+=(x[j]-y[j])**2
    }
    return Math.sqrt(energy/(30*128))
  }
  const rms=measure({})
  assert.ok(rms>.005 && rms<.3,clip.name+' mix '+rms)
  const layer=mixed.m.recording,start=layer.position
  for(let n=0;n<100;n++)layer.step(1.25*clip.rpm,1,1,false)
  const delta=(layer.position-start+clip.data.length)%clip.data.length
  assert.ok(Math.abs(delta-125*clip.hz/mixed.rate)<.001)
  assert.ok(measure({solo:true})<.0001)
  assert.ok(measure({linear:true})<.0001)
  assert.ok(measure({rpm:clip.rpm*.4})<.0001)
  assert.ok(measure({})>.005)
  mixed.send({kind:'recording',clip:null,level:0})
  assert.ok(measure({})<.0001)
  console.log(clip.name, 'active RMS difference',rms.toFixed(3))
}
assert.equal(names.size,5)
