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
// Verbalizers avoid a positional bias toward option 1. No goal-to-label lookup.
// Read the first decoder logits before greedy selection. Never invent a fallback key.
async function score(goal){
 const options=Object.entries(choices)
 const labels=['buttons','words','steps','text','movement','contrast']
 const prompt='Question: '+goal+' What should change?\nOPTIONS:\n'+labels.map(w=>'- '+w).join('\n')+'\nAnswer:'
 const inputs=tokenizer(prompt)
 const ids=labels.map(w=>tokenizer.encode(w,{add_special_tokens:false})[0])
 if(new Set(ids).size!==options.length)throw Error('tokenizer')
 let scores
 class Capture extends tf.LogitsProcessor{
  _call(_,logits){
   scores=ids.map(id=>logits.data[id])
   return logits
  }
 }
 const processors=new tf.LogitsProcessorList()
 processors.push(new Capture())
 await model.generate({...inputs,max_new_tokens:1,do_sample:false,logits_processor:processors})
 if(!scores?.every(Number.isFinite))throw Error('scores')
 const best=scores.indexOf(Math.max(...scores))
 return {setting:options[best][0],scores:scores.map(n=>Number(n.toFixed(3)))}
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
