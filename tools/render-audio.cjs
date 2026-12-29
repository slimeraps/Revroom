// Render all six engines with repeatable pedal and RPM sweeps. These are
// controlled sound comparisons, not simulated vehicle acceleration times.
const {mkdirSync,writeFileSync}=require('node:fs')
const {join}=require('node:path')
const {setup,host,boostAt}=require('./engine-audio.cjs')
const out=join(__dirname,'../outputs/sounds')
mkdirSync(out,{recursive:true})
const rate=48000
function render(name,base,duration,control){
  const n=rate*duration,bytes=n*4,audio=Buffer.alloc(44+bytes)
  audio.write('RIFF');audio.writeUInt32LE(bytes+36,4);audio.write('WAVEfmt ',8)
  audio.writeUInt32LE(16,16);audio.writeUInt16LE(1,20);audio.writeUInt16LE(2,22)
  audio.writeUInt32LE(rate,24);audio.writeUInt32LE(rate*4,28)
  audio.writeUInt16LE(4,32);audio.writeUInt16LE(16,34);audio.write('data',36)
  audio.writeUInt32LE(bytes,40)
  const h=host(rate)
  let spin=0,boost=0,last=0,peak=0
  for(let i=0;i<n;i+=128){
    const t=i/rate
    const d={...base,...control(t,base)}
    d.vent=last-d.gas>.15?Math.sqrt(boost/10)*(last-d.gas):0
    last=d.gas
    const target=Math.sqrt(boostAt(d)/20)
    spin+=(target-spin)*(1-Math.exp(-128/rate*(target>spin?3.5:1.92)))
    boost+=(20*spin*spin*d.gas-boost)*(1-Math.exp(-128/rate*(d.gas?15:29)))
    h.send({...d,boost,spin,spinB:d.twin?spin*.99:0})
    const channels=h.block()
    for(let j=0;j<128 && i+j<n;j++){
      const gain=.69*Math.min(1,(i+j)/2400,(n-i-j)/7200)
      for(let c=0;c<2;c++){
        const v=channels[c][j]*gain
        if(!Number.isFinite(v)||Math.abs(v)>=1)throw Error('Invalid sample')
        peak=Math.max(peak,Math.abs(v))
        audio.writeInt16LE(Math.round(v*32767),44+4*(i+j)+2*c)
      }
    }
  }
  console.log(name,'peak',peak.toFixed(2),'exhaust pops',h.m.live.popCount,'intake backfires',h.m.live.backCount)
  writeFileSync(join(out,name+'.wav'),audio)
}
const unit=t=>Math.min(1,Math.max(0,t))
function sweep(t,d){
  const idle=d.rpm+6*Math.sin(4.1*t)+4*Math.sin(7.2*t)
  const pedal=unit((t-1.9)/.52)
  const rise=unit((t-1.9)/6.1)
  const rpm=t<8.2?idle+(d.limit-idle)*rise:
    idle+(d.limit-idle)*(1-unit((t-8.2)/3.1))**1.55
  return {rpm,gas:t<8.2?pedal:0,load:t>=1.9?1:0}
}
for(let i=0;i<6;i++){
  const d=setup(i)
  render((i+1)+'-'+d.id,d,12,sweep)
}
// Cammed V8. Intake test at 1s, exhaust test at 2s, then real simulated
// spark cuts at 4500 rpm and a hot throttle lift at 5.5s.
render('7-Backfires',setup(3),8,(t,d)=>({
  previewFire:t===1?'intake':t===2?'exhaust':'',
  rpm:d.rpm+(4500-d.rpm)*unit((t-3)/1.6)*(1-unit((t-5.5)/2))**1.5,
  gas:t<5.5?unit((t-3)*3):0,load:t>=3?1:0,
  limit:4500,limiter:'spark',overrunFuel:.95
}))
