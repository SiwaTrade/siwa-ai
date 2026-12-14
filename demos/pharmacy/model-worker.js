// No DOM, saved profile, keys, tracking or form values. Accept only a public goal index.
import {goals,choices} from './recommender.js'
let model,tokenizer,tf
async function init(){
 tf=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js')
 tf.env.allowLocalModels=false
 tf.env.backends.onnx.wasm.numThreads=1
 const id='Xenova/flan-t5-small'
 const progress_callback=e=>{
  if(e.status==='progress'&&Number.isFinite(e.progress))postMessage({progress:e.file.split('/').pop()+' '+Math.floor(e.progress)+'%'})
 }
 tokenizer=await tf.AutoTokenizer.from_pretrained(id,{progress_callback})
 model=await tf.AutoModelForSeq2SeqLM.from_pretrained(id,{dtype:'q8',device:'wasm',progress_callback})
}
// Rank independently. Each candidate gets the same yes/no question. The order
// of the public settings is never exposed to the model. Use log P(yes)/P(no).
async function score(goal){
 const options=Object.entries(choices)
 const prompts=options.map(([,setting])=>'Sentence 1: '+goal+'\nSentence 2: I want '+setting.toLowerCase()+'.\nDo these two sentences have the same meaning?\nOPTIONS:\n- yes\n- no')
 const inputs=tokenizer(prompts,{padding:true,truncation:true})
 const [yes,no]=['yes','no'].map(w=>tokenizer.encode(w,{add_special_tokens:false})[0])
 if(yes===no)throw Error('Invalid answer tokens')
 let scores
 class Capture extends tf.LogitsProcessor{
  _call(_,logits){
   const width=logits.dims.at(-1)
   scores=options.map((_,i)=>logits.data[i*width+yes]-logits.data[i*width+no])
   return logits
  }
 }
 const processors=new tf.LogitsProcessorList()
 processors.push(new Capture())
 await model.generate({...inputs,max_new_tokens:1,do_sample:false,logits_processor:processors})
 if(!scores?.every(Number.isFinite))throw Error('Invalid decoder scores')
 // Literal terms matter when two semantic scores are close. One point at
 // most for matching all the content words in a candidate. Same formula for
 // all six. The goal index never takes part in ranking.
 const words=text=>new Set(text.toLowerCase().match(/[a-z]{4,}/g)||[])
 const user=words(goal)
 const overlap=options.map(([,title])=>{
  const terms=words(title)
  return [...terms].filter(t=>user.has(t)).length/Math.max(1,terms.size)
 })
 const rank=scores.map((value,i)=>value+overlap[i])
 const best=rank.indexOf(Math.max(...rank))
 return {setting:options[best][0],overlap:overlap.map(n=>Number(n.toFixed(3))),scores:scores.map(n=>Number(n.toFixed(3)))}
}
self.onmessage=async({data})=>{
 try{
  if(data==='load'){await init();postMessage({ready:true});return}
  if(!Number.isInteger(data)||!goals[data])throw Error('goal')
  if(!model)await init()
  postMessage(await score(goals[data]))
 }catch(e){
  // Public model errors only. No visitor text or credentials enter the worker.
  postMessage({error:String(e.message).slice(0,180)})
 }
}
