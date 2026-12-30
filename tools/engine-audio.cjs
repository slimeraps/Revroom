// Offline host for the same worklet used by Edge. No audio device or npm modules.
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const html = readFileSync(process.env.REVROOM_HTML || join(__dirname,'../outputs/Revroom.html'),'utf8')
function section(a,b){
  const i=html.indexOf(a), j=html.indexOf(b,i)
  if(i<0||j<0)throw Error('Missing Revroom section '+a)
  return html.slice(i,j)
}
const script=id=>section('<script id="'+id+'"','</script>').replace(/^[^>]*>/,'')
const program=script('physics')+'\n'+script('motor')
class Processor {
  constructor(){this.port={postMessage:m=>{this.live=m}}}
}
const motorFor=new Function('AudioWorkletProcessor','registerProcessor','sampleRate',program+'\nreturn Motor')
const {factory,boostAt}=new Function(section('const engines=','const fields=')+
  section('const sparkSliders=', 'for(let i=1;i<=12;i++)')+
  section('function geometry()', 'function adjusted()')+`
  let $
  const tuning=presets, ignition=Object.fromEntries(sparkSliders.map(row=>[row[0],row[5]]))
  const factory=engines.map((item,i)=>{
    voice=i
    return {...item,...geometry(),...ignition,...inductionFor(i),overrunFuel:ignition.liftFuel/100}
  })
  return {factory,boostAt(d){
    voice=d.voice;mode=d.mode;e=d
    const inputs={boost:{value:d.target},size:{selectedIndex:d.size},throttles:{selectedIndex:+d.itb},
      turbos:{selectedIndex:+d.twin},supercharger:{selectedIndex:d.blowerType}}
    $=key=>inputs[key]
    return pressure(d.rpm,d.gas)
  }}
`)()
const idle=[790,915,778,840,930,865]
function setup(i){
  const turbo=factory[i].mode===1
  return {...factory[i],on:true,pipe:2,route:[3,3,3,0,2,2][i],
    limiter:'soft',blowerType:0,lengthFactor:1,airMix:1.35,
    size:1,valve:0,target:turbo?14:0,spin:0,spinB:0,boost:0,vent:0,pop:0,load:0,gas:0,rpm:idle[i]}
}
function host(rate=48000){
  const Motor=motorFor(Processor,()=>{},rate)
  const m=new Motor(),channels=[new Float32Array(128),new Float32Array(128)]
  if(turboSamples)m.port.onmessage({data:turboSamples})
  const outputs=[channels]
  return {m,rate,channels,send(d){m.port.onmessage({data:d})},block(){
    channels[0].fill(0);channels[1].fill(0)
    m.process([],outputs)
    return channels
  }}
}
// Use the same PCM decoder and engine-to-recording map as the browser.
const recordingElement=id=>({textContent:section('id="'+id+'">','</script>').split('>')[1]})
const turboSamples=html.includes('function readTurboSamples()')?
  new Function('$',section('function readPcm(', 'function syncRecording()')+'return readTurboSamples()')(recordingElement):null
const recordingFor=html.includes('const recordingLibrary=')?
  new Function('$',section('const recordingLibrary=', 'function syncRecording()')+`
    return voice=>{
      const key=matchedRecordings[voice]
      if(!key)return null
      return {...recordingLibrary[key], data:readRecording(key)}
    }
  `)(recordingElement):null
function attachRecording(h,voice,level=.45){
  if(!recordingFor)throw Error('This version has no recording library')
  const clip=recordingFor(voice)
  h.send({kind:'recording',clip,level,rpm:clip?.rpm})
  return clip
}
module.exports={setup,host,boostAt,attachRecording}
