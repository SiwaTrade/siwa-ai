import {safeName} from './runtime/runner.js'
import {Engine} from './runtime/engine.js'
import {checkPolicy,privateInput,observeBoundary} from './permission.js'
import {config} from './config.js'
import {goals,loadModel,readChoice} from './recommender.js'

const router='https://openrouter.ai/api/v1'
const localRouter='browser://siwa-local'
const localModel='Xenova/flan-t5-small'
const peerTool=safeName(new URL(config.hosts.passport+'/siwa_ai').pathname)
export function routeFor(provider='byok',key=''){
 if(provider==='byok'){
  if(!/^sk-or-[\w-]{12,250}$/.test(key))throw Error('OpenRouter setup required. Enter a valid OpenRouter key or explicitly choose On this device.')
  return {router,model:'openrouter/free'}
 }
 if(provider!=='local'||key)throw Error('Select an inference provider. Never pass a key to the local classifier.')
 return {router:localRouter,model:localModel}
}
const readTool='website_list_supported_settings'
const stop=()=>{throw Error('No verified suggestion. No settings changed.')}
function call(name,args){
 return {content:'',finishReason:'tool_calls',toolCalls:[{id:'call_'+crypto.randomUUID(),type:'function',function:{name,arguments:JSON.stringify(args)}}]}
}
// FLAN-T5 is not a native function-calling model. Constrain its answer to the
// six choices and encode the selected capability as an OpenAI tool call.
// The upstream runtime owns the dispatch, scopes, consent and iteration.
export function localChat({messages,tools,onContentDelta},prediction,goal){
 const offered=new Set(tools.map(t=>t.function.name))
 const results=messages.filter(m=>m.role==='tool')
 const catalog=results.find(m=>m.name===readTool)
 if(offered.has(readTool)){
  if(!catalog)return call(readTool,{})
  const receipt=JSON.parse(catalog.content)
  if(receipt.status!=='succeeded'||!receipt.result?.supported?.includes(prediction.setting))stop()
 }
 const handoff=results.find(m=>m.name!==readTool)
 if(handoff){
  let answer=handoff.content
  try{answer=JSON.parse(answer)}catch{}
  if(readChoice(answer?.text??answer)!==prediction.setting)stop()
 }else{
  const target=offered.has(peerTool)?peerTool:prediction.setting==='plain_language'?'reader':'layout'
  if(offered.has(target))return call(target,{request:goal})
  if(offered.has('reader')||offered.has('layout')||offered.has(peerTool))stop()
 }
 onContentDelta?.(prediction.setting)
 return {content:prediction.setting,finishReason:'stop',toolCalls:[]}
}
// Only constructed for an explicit local choice. The OpenRouter path uses Engine directly.
class ClassifierEngine extends Engine{
 async _compile(...args){
  const compiled=await super._compile(...args)
  if(this.byokKey||compiled.llm.mock||compiled.llm.baseUrl!==localRouter)stop()
  const chat=async input=>{
    if(input.model!==localModel)stop()
    const span=this.trace.start('model_call',{parent:input.parentSpan,model:'Xenova/flan-t5-small',mock:false})
    try{
     if(!this.prediction&&!input.tools.some(t=>t.function.name===readTool&&!input.messages.some(m=>m.name===readTool))){
      this.prediction=await this.predict()
     }
     const answer=localChat(input,this.prediction,this.goal)
     this.trace.end(span,{choice:this.prediction?.setting})
     return answer
    }catch(e){this.trace.fail(span,e);throw e}
  }
  return {...compiled,llm:{baseUrl:localRouter,mock:false,publisherFunded:false,chat}}
 }
}
// Generate a new object from fixed fields. Never copy request text, provider
// output, request IDs, credentials, trace objects or exception messages.
export function summarizeRun(events,accepted){
 const done=events.filter(e=>e.phase==='end')
 const models=done.filter(e=>e.kind==='model_call')
 const ok=done.filter(e=>e.status==='ok')
 return {
  validSuggestion:accepted===true,
  modelCalls:models.length,
  modelRepliesWithId:models.filter(e=>e.status==='ok'&&e.verifiedReal===true&&e.mock===false).length,
  streamTextEvents:events.filter(e=>e.phase==='update'&&e.kind==='model_call'&&typeof e.streamChunk==='string'&&e.streamChunk.length>0).length,
  catalogReads:ok.filter(e=>e.kind==='tool'&&e.tool===readTool).length,
  specialistsCompleted:ok.filter(e=>e.kind==='agent'&&['reader','layout'].includes(e.agent)).length,
  peerCallsCompleted:ok.filter(e=>e.kind==='remote_call').length,
  httpErrors:[...new Set(models.map(e=>e.httpStatus).filter(n=>Number.isInteger(n)&&n>=400&&n<=599))]
 }
}
export async function recommend({index,provider='byok',key='',note,progress,consent,signal,report,grant=null,stillValid=()=>false,receipt=()=>{}}){
 const goal=goals[index]
 if(!goal||!Number.isInteger(index))throw Error('Choose a public goal.')
 const route=routeFor(provider,key)
 const local=provider==='local'
 const scope=grant&&config.site!=='passport'?privateInput(grant):null
 const publish=line=>{note(line);receipt(line)}
 const observe=scope?observeBoundary(publish):null
 const Runtime=local?ClassifierEngine:Engine
 const engine=new Runtime({originUrl:config.hosts[config.site],byokKey:key,routerOverride:route.router,
  sandboxWorkerUrl:new URL('./runtime/sandbox-worker.js',import.meta.url).href})
 note('Selected router | '+route.router+' | '+route.model)
 engine.trace.note('inference_selection',{router:route.router,model:route.model,provider})
 engine.goal=goal
 let denied=false,accepted=false
 const allowedNames=new Set(['clinic_guide','pharmacy_guide','access_guide','reader','layout',readTool,peerTool])
 const publicName=name=>allowedNames.has(name)?name:'other'
 engine.onConsent=async info=>{
  if(signal.aborted||info.kind!=='network'||info.peerOrigin!==new URL(config.hosts.passport).host)return 'decline'
  if(denied||scope&&!stillValid())return 'decline'
  denied=!(await consent(info,scope?Object.keys(scope.access_needs):[]))||signal.aborted||!!(scope&&!stillValid())
  if(denied&&scope)publish('Peer permission declined or expired. No private fields passed to the peer.')
  return denied?'decline':'allow'
 }
 engine.trace.addEventListener('event',({detail:e})=>{
  observe?.(e)
  if(e.phase==='start'&&e.kind==='agent')note('Agent · '+publicName(e.agent))
  if(e.phase==='start'&&e.kind==='tool')note('Tool · '+publicName(e.tool))
  if(e.phase==='start'&&e.kind==='model_call'&&key)note('Streaming · '+route.model)
  if(e.phase==='end'&&e.status==='error')note('Failed · '+(['agent','tool','model_call','run','remote_call'].includes(e.kind)?e.kind:'operation'))
 })
 let tokens=0,model
 engine.onAnswerDelta=()=>progress('Received '+(++tokens)+' response chunks')
 try{
  const {validation}=await engine.loadTop()
  if(scope&&validation.errors.length)stop()
  if(scope)checkPolicy(engine.top.network,config.site,scope)
  if(engine.top.llm.baseUrl!==route.router||engine.top.llm.mock)stop()
  if(!local&&engine.callerModel()!==route.model)stop()
  if(local){
   // The chosen browser model is inherited by all peer sessions in this turn.
   engine.modelOverride=route.model
   progress('Loading the on-device model…')
   model=await loadModel(progress,signal)
   engine.predict=async()=>{
    const prediction=await model.score(index)
    note('FLAN-T5 | decoder scores '+prediction.scores.join(' / '))
    note('Word overlap | '+prediction.overlap.join(' / '))
    return prediction
   }
  }
  signal.throwIfAborted()
  progress('Running the agent network…')
  // Send the unfiltered two-field test envelope to the real caller loop.
  // The runner independently applies the caller rule before Session.invoke.
  // The model only sees the public goal, tool schemas and public results.
  if(scope){
   if(!stillValid())stop()
   publish('Caller sly_data | access_needs + health_notes (synthetic)')
  }
  const reply=await engine.run(goal,scope?{slyData:scope}:{})
  if(scope&&!stillValid())stop()
  if(scope&&!engine.trace.events.some(e=>e.kind==='remote_call'&&e.phase==='start')&&!denied)
   publish('No peer call observed. No transfer verified.')
  signal.throwIfAborted()
  if(denied||engine.trace.events.some(e=>e.phase==='end'&&e.status==='error'))stop()
  const result=readChoice(reply)
  note('Suggested · '+result)
  accepted=true
  return result
 }finally{
  model?.close()
  engine.resetHistory()
  engine.byokKey=''
  if(engine.top?.llm)engine.top.llm.apiKey=''
  if(!local)report?.(summarizeRun(engine.trace.events,accepted))
 }
}
