// Render all six engines with repeatable pedal and RPM sweeps. These are
// controlled sound comparisons, not simulated vehicle acceleration times.
const {mkdirSync,writeFileSync}=require('node:fs')
const {join}=require('node:path')
const {setup,host,boostAt,attachRecording}=require('./engine-audio.cjs')
const effects=process.argv[2]==='--effects'
const turbos=process.argv[2]==='--turbos'
const six=process.argv[2]==='--six'
const recordings=process.argv[2]==='--recordings'
const dry=turbos&&process.argv.includes('--dry')
const folder=six?'six':recordings?'recordings':effects?'effects':turbos?(dry?'turbos-dry':'turbos'):'sounds'
const destination=(effects||turbos||six||recordings)&&process.argv.slice(3).find(arg=>arg!=='--dry')
const out=destination||join(__dirname,'../outputs',folder)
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
  if(folder==='sounds')attachRecording(h,base.voice)
  let spin=0,boost=0,last=0,peak=0
  for(let i=0;i<n;i+=128){
    const t=i/rate
    const d={...base,...control(t,base)}
    d.vent=last-d.gas>.15?Math.sqrt(boost/10)*(last-d.gas):0
    last=d.gas
    const target=Math.sqrt(boostAt(d)/20)
    const rise=turbos?[6.3,3.35,1.8][d.size]:3.5
    const coast=turbos?[2.7,1.92,1.35][d.size]:1.92
    spin+=(target-spin)*(1-Math.exp(-128/rate*(target>spin?rise:coast)))
    boost+=(20*spin*spin*d.gas-boost)*(1-Math.exp(-128/rate*(d.gas?15:29)))
    h.send({...d,boost,spin,spinB:d.twin?spin*.99:0})
    const channels=h.block()
    for(let j=0;j<128 && i+j<n;j++){
      // The close engine bay mic and fixed gain run hotter than the exterior view.
      const gain=(turbos?.41:.69)*Math.min(1,(i+j)/2400,(n-i-j)/7200)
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
// Controlled effects reel. No engine recording loop or per-clip normalization.
// Use REVROOM_HTML and a second destination to compare the same performance.
if(six){
  // Zero boost keeps the wastegate closed. Capture the unmuffled exhaust
  // at idle, through a free rev and on overrun with no recording or pops.
  render('2JZ-Unmuffled',setup(2),6.5,(t,d)=>({
    target:0,pipe:2,linear:true,solo:true,listener:0,load:0,overrunFuel:0,
    rpm:d.rpm+(6600-d.rpm)*unit((t-1)/3.15)*(1-unit((t-4.35)/1.74))**1.45,
    gas:t<4.35?unit((t-1)*4):0
  }))
  return
}
if(recordings){
  // Trigger the dashboard's recorded-only preview once, on a block boundary.
  for(const [size,label] of ['Small','Street','Big'].entries()){
    render(label,setup(1),3.4,t=>({size,linear:true,previewFire:t===.16?'turbo':''}))
  }
  return
}
if(turbos){
  // Matched SR20 pulls, engine bay mic. Give the big wheel time to build
  // pressure. The simulator sets the boost ceiling and the worklet mixes it.
  for(const [size,label] of ['Small','Street','Big'].entries()){
    render(label,setup(1),5.5,t=>({
      rpm:1950+3950*unit((t-.16)/2.95)-Math.max(0,t-4)*2650,
      size,linear:true,listener:2,turboBlend:dry?0:.75,
      gas:t<4?unit((t-.16)*5):0,load:1,overrunFuel:0
    }))
  }
  return
}
if(effects){
  // Hot V8, with the fuel on overrun left to the live combustion solver.
  render('LS3-Afterfire',setup(3),5,(t,d)=>{
    const first=t<2.25, time=first?t:t-2.25
    const gas=time<1.38?unit((time-.14)*5):0
    const rpm=first?d.rpm:2450
    return {rpm:rpm+(first?4400:3600)*unit((time-.14)/1.24)-Math.max(0,time-1.38)*3150,
      gas,load:gas,popStyle:first?'crackle':'gunshot',overrunFuel:.8}
  })
  // Leave the lift clear of afterfires to hear the whole flutter decay.
  render('SR20DET-Flutter',setup(1),5,t=>({
    rpm:1950+4680*unit((t-.18)/3.02)-Math.max(0,t-3.2)*2650,
    gas:t<3.2?unit((t-.18)*5):0,load:1,overrunFuel:0
  }))
  // Full mix through a shift and a long throttle release on twins.
  render('2JZ-Twins',setup(2),8,t=>{
    const second=t>=2.7,shift=second&&t<2.9,lift=t>=5.7
    const rpm=!second?2200+4720*unit((t-.2)/2.5):
      shift?6920-2620*unit((t-2.7)/.2):
      4300+2590*unit((t-2.9)/2.8)-Math.max(0,t-5.7)*2150
    return {rpm,gas:lift||shift?0:unit((t-.2)*6),load:shift?0:1,
      gear:second?2:1,outputRpm:shift?1930:rpm/(second?2.19:3.58),
      target:18,popStyle:'crackle',overrunFuel:.7}
  })
  return
}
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

// A scripted road demonstration through the same mixer. Use the simulator's
// starter curve then supply controlled crank and transmission shaft speeds.
const html=require('node:fs').readFileSync(join(__dirname,'../outputs/Revroom.html'),'utf8')
const startup=new Function(html.slice(html.indexOf('function startupMotion('),
  html.indexOf('function disengageStarter('))+'return startupMotion')()
render('8-Launch',setup(1),14,(t,d)=>{
  if(t<2)return {...startup(d.voice,t,d.rpm),camLope:65}
  const shift=t>=6&&t<6.2,second=t>=6,lift=t>=9
  const rpm=t<4?d.rpm+(3860-d.rpm)*unit((t-2)/.9):
    !second?3860+2600*unit((t-4)/2):
    shift?6460-2500*unit((t-6)/.2):
    !lift?3960+2670*unit((t-6.2)/2.8):
    (d.rpm+(6630-d.rpm)*(1-unit((t-9)/3))**1.4)*Math.exp(-6*Math.max(0,t-13))
  return {on:t<13,rpm,gas:lift||shift?0:1,launchLimit:t<4?3800:0,
    gear:t>=11.4?0:second?2:1,outputRpm:shift?1805:rpm/(second?2.19:3.58)*unit((t-4)/.5),
    load:t<4||shift||t>=11.4?0:1,gearMix:1.2,listener:t<4?0:t<8.5?1:3,
    als:lift?.88*unit(10-t):0,overrunFuel:.82,popStyle:'crackle'}
})
