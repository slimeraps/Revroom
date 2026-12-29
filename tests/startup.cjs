// Exercise the real starter, combustion, flywheel and output limiter offline.
const assert = require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
const {host,setup}=require('../tools/engine-audio.cjs')
const html=readFileSync(join(__dirname,'../outputs/Revroom.html'),'utf8')
const motion=new Function(html.slice(html.indexOf('function startupMotion('),html.indexOf('function disengageStarter('))+'return startupMotion')()

function play(h,d,n) {
  h.send(d)
  let sum=0,min=Infinity,max=0
  for(let j=0;j<n;j++){
    const [l,r]=h.block()
    for(let k=0;k<128;k++){
      assert.ok(Math.abs(l[k])<1 && Math.abs(r[k])<1,d.id+' invalid stereo output')
      sum+=l[k]*l[k]
    }
    min=Math.min(min,h.m.gas.rpm)
    max=Math.max(max,h.m.gas.rpm)
  }
  return {rms:Math.sqrt(sum/n/128),swing:max-min}
}

const durations=new Set()
for(let i=0;i<6;i++){
  const h=host(i%2?44100:48000),d=setup(i)
  const frame=Math.round(h.rate/128/60)
  let ticks=0,peak=0,starter=0
  for(let j=0;j<105;j++){
    const step=motion(i,j/60,d.rpm)
    const audio=play(h,{...d,...step},frame)
    if(step.cranking){
      assert.equal(h.m.gas.firing,0,d.id+' burning fuel before catch')
      ticks++
      starter+=audio.rms
    }
    peak=Math.max(peak,step.rpm)
  }
  durations.add(ticks)
  assert.ok(ticks>15 && starter/ticks>.01,d.id+' silent starter')
  assert.ok(peak>d.rpm+200 && h.m.gas.firing!==0,d.id+' failed to catch')
  assert.ok(Math.abs(h.m.gas.rpm-d.rpm)<100)
  const normal=play(h,d,350)
  const rough=play(h,{...d,camLope:100},420)
  assert.ok(rough.swing>normal.swing+45,d.id+' missing idle lope')
  const loaded={...d,camLope:100,rpm:3800,gas:1}
  play(h,loaded,120)
  assert.ok(play(h,loaded,100).swing<1,d.id+' idle lope under load')
  const off={...d,on:false,rpm:0}
  const shut=play(h,off,20)
  const tail=play(h,off,550)
  assert.ok(shut.rms>.001 && h.m.fade<.0001 && tail.rms<shut.rms,d.id+' failed to wind down')
  console.log(d.id,'crank frames',ticks,'idle RPM swings',Math.round(normal.swing),Math.round(rough.swing))
}
assert.equal(durations.size,6)
