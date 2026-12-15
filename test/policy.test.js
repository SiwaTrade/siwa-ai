import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {initial,select,validMessage,filterContext,checkedRewrite} from '../src/policy.js'
import {readFileSync} from 'node:fs'
process.env.SIWA_TEST='1'
const {origins,names}=await import('../build.js')
const {servers}=await import('../server.js')
after(()=>servers.forEach(s=>s.close()))
const {AgentNetwork,validateNetwork}=await import('../test-dist/passport/runtime/kernel.js')
const {register}=await import('../test-dist/passport/siwa.js')
const json=f=>JSON.parse(readFileSync('test-dist/passport/'+f))
const entry=json('agent-manifest.json').networks[0]
const fixture=()=>json(entry.hocon)
test('empty permission list blocks all context',()=>assert.deepEqual(filterContext({access_needs:initial},[]),{}))
test('medical data, injected nested strings and invalid values are discarded',()=>{
 const source={diagnosis:'TEST',access_needs:{text_scale:9,high_contrast:'yes',history:'TEST',large_targets:true,plain_language:{note:'TEST'}}}
 assert.deepEqual(filterContext(source,['access_needs']),{access_needs:{large_targets:true}})
})
test('share only the selected fields',()=>assert.deepEqual(select(initial,['text_scale']),{text_scale:1.25}))
test('reject inherited properties',()=>assert.deepEqual(select(Object.create(initial)),{}))
test('require correct window, origin, type and request ID',()=>{
 const source={},id=crypto.randomUUID(),origin=origins.clinic,data={type:'request',id}
 const ok=patch=>validMessage({source,origin,data,...patch},source,origin,id,'request')
 assert.ok(ok({}));for(const o of [{source:{}},{origin:origins.pharmacy},{data:{...data,id:crypto.randomUUID()}},{data:{...data,type:'ready'}}])assert.ok(!ok(o))
})
test('unknown rewrite cannot change a medical or numerical instruction',()=>assert.equal(checkedRewrite('NIK','Take 20 tablets'),'Indonesian identification number'))
test('reference network rejects unknown tool references',()=>{
 const g=fixture()
 assert.deepEqual(validateNetwork(new AgentNetwork(g,entry.name)).errors,[])
 g.tools[0].tools.push('not_in_this_network')
 assert.ok(validateNetwork(new AgentNetwork(g,entry.name)).errors.length)
})
test('display actions reject unknown fields, invalid values and unsupported commands',()=>{
 const sdk=register({},()=>{})
 for(const args of [{history:true},{text_scale:3},{plain_language:1}])assert.throws(()=>sdk.dispatch('apply',args))
 assert.throws(()=>sdk.dispatch('purchase'))
})
for(const site of names)test(site+' public manifest, network and links return CORS',async()=>{
 for(const name of ['agent-manifest.json','links.json',(site==='passport'?'siwa_ai':site)+'.network.json']){
 const r=await fetch(origins[site]+'/'+name,{headers:{Origin:'https://demo.example'}})
 assert.equal(r.status,200);assert.equal(r.headers.get('access-control-allow-origin'),'*');await r.json()
 }
})
test('local phrase service rejects an untrusted origin',async()=>{
 const r=await fetch(origins.clinic+'/mcp',{method:'POST',headers:{Origin:'https://demo.example'}})
 assert.ok(!r.ok)
})
for(const service of ['clinic','pharmacy']){
 test(service+' simulated browser windows + zero-fetch profile path + deny and approve',async()=>{
  const {connect}=await import('../test-dist/'+service+'/siwa.js')
  const {offer}=await import('../test-dist/passport/siwa.js')
  const originalFetch=globalThis.fetch
  const requests=[],log=[],sent=[]
  globalThis.location={origin:origins[service]}
  globalThis.fetch=(url,opts)=>{
   assert.equal(opts.credentials,'omit')
   assert.equal(opts.body,undefined)
   requests.push(url)
   return originalFetch(url,opts)
  }
  try{
   for(const approve of [false,true]){
    const handlers={},context={name:'caller'}
    let caller,child
    function frame(name,origin){
     return {name,origin,closed:false,
      close(){this.closed=true},
      addEventListener(type,cb){handlers[name]=cb},
      removeEventListener(){delete handlers[name]},
      postMessage(data,target){
       assert.equal(target,origin)
       const source=name==='caller'?child:caller
       if(data.type==='decision')sent.push(data)
       queueMicrotask(()=>{
         globalThis.window=this
         handlers[name]({source,origin:source.origin,data:structuredClone(data)})
       })
      }
     }
    }
    caller=frame(context.name,origins[service])
    child=frame('child',origins.passport)
    child.opener=caller
    globalThis.window=caller
    caller.open=link=>{
     const target=new URL(link)
     assert.equal(target.origin,origins.passport)
     const [,site,nonce]=target.hash.split('/')
     queueMicrotask(()=>{
      globalThis.window=child
      offer(site,nonce,(origin,respond)=>{
       assert.equal(origin,origins[service])
       respond(approve?{large_targets:true,diagnosis:'CANARY',text_scale:1.5,identity:'CANARY'}:null)
      })
     })
     return child
    }
    const result=await connect(service,t=>log.push(t))
    if(!approve){
     assert.equal(result,null)
     assert.equal(requests.length,0)
     assert.equal(sent[0].access_needs,undefined)
    }else{
     assert.deepEqual(result,{large_targets:true,text_scale:1.5})
     assert.deepEqual(sent[1].access_needs,result)
     assert.equal(requests.length,0)
     assert.deepEqual(log,['Received approved display fields'])
    }
   }
   assert.ok(!JSON.stringify([requests,sent,log]).includes('CANARY'))
   console.log(service,'simulated decision bodies',JSON.stringify(sent.map(({id,...d})=>d)))
   console.log('Profile fetch count',requests.length);console.log(log.join(' / '))
  }finally{globalThis.fetch=originalFetch;delete globalThis.location;delete globalThis.window}
 })
}
test('approved local phrase call returns only reviewed wording',async()=>{
 const r=await fetch(origins.clinic+'/mcp',{method:'POST',headers:{Origin:origins.clinic},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'explain',arguments:{term:'NIK'}}})})
 const data=await r.json()
 const answer=JSON.parse(data.result.content[0].text)
 assert.equal(checkedRewrite('NIK',answer.text),answer.text)

})

for(const site of names)test(site+' uses the pinned Engine, real OpenRouter route and a bounded loop',async()=>{
 const read=f=>JSON.parse(readFileSync('test-dist/'+site+'/'+f))
 const m=read('agent-manifest.json'), graph=read(m.networks[0].hocon)
 const {selectTopRouter}=await import('../test-dist/'+site+'/runtime/engine.js')
 const router=selectTopRouter(m,undefined,'example-test-key')
 assert.equal(router.mock,false)
 assert.equal(m.llm_router.mock,false)
 assert.equal(router.baseUrl,'https://openrouter.ai/api/v1')
 assert.equal(graph.llm_config.model_name,'openrouter/free')
 assert.equal(graph.max_steps,4)
 assert.deepEqual(m.actions.agentTools,['list_supported_settings'])
 assert.deepEqual(readFileSync('test-dist/'+site+'/runtime/engine.js'),readFileSync('vendor/agentic-web/skills/agentify-website/runtime/engine.js'))
})
test('constrained model adapter requires the site receipt and respects model output',async()=>{
 const {localChat}=await import('../test-dist/passport/agent.js')
 const tools=['website_list_supported_settings','layout','reader'].map(name=>({function:{name}}))
 const input={tools,messages:[]}
 assert.equal(localChat(input).toolCalls[0].function.name,'website_list_supported_settings')
 input.messages.push({role:'tool',name:tools[0].function.name,content:JSON.stringify({status:'succeeded',result:{supported:['plain_language','large_targets']}})})
 assert.equal(localChat(input,{setting:'plain_language'},'goal').toolCalls[0].function.name,'reader')
 assert.equal(localChat(input,{setting:'large_targets'},'goal').toolCalls[0].function.name,'layout')
 assert.throws(()=>localChat(input,{setting:'history'},'goal'))
})
test('untrusted model prose cannot become a display action',async()=>{
 const {readChoice}=await import('../src/recommender.js')
 for(const value of ['<img onerror="">','diagnosis','large_targets,plain_language','__proto__','toString','text_scale 9'])assert.throws(()=>readChoice(value))
 assert.equal(readChoice('text_scale'),'text_scale')
})
test('public site action reveals only names of supported settings',async()=>{
 const {registerActions}=await import('../src/public-actions.js')
 let action
 registerActions({register:def=>action=def})
 assert.equal(action.effect,'read')
 assert.deepEqual(action.execute(),{supported:Object.keys(initial)})
})

test('no provider selection means OpenRouter and a missing key stops before inference',async()=>{
 const {routeFor,recommend}=await import('../test-dist/passport/agent.js')
 assert.throws(()=>routeFor(),/setup required/)
 assert.throws(()=>routeFor('byok','demo'),/setup required/)
 await assert.rejects(recommend({index:0}),/setup required/)
 assert.throws(()=>routeFor('local','secret'))
 assert.throws(()=>routeFor('other'))
 assert.deepEqual(routeFor('local'),{router:'browser://siwa-local',model:'Xenova/flan-t5-small'})
})
test('bridge offers public setting names only, no profile or writable action',async()=>{
 const {registerActions}=await import('../test-dist/passport/bridge/bridge-actions.js')
 const list=[]
 registerActions({register:def=>list.push(def)})
 assert.equal(list.length,1)
 assert.equal(list[0].availability,'bridge')
 assert.equal(list[0].effect,'read')
 assert.equal(list[0].name,'list_supported_settings')
 assert.deepEqual(list[0].execute(),{supported:Object.keys(initial)})
})

test('provider summary never echoes raw events, text, identity or key material',async()=>{
 const {summarizeRun}=await import('../test-dist/passport/agent.js')
 const events=[
  {phase:'end',kind:'model_call',status:'ok',mock:false,verifiedReal:true,respModel:'PRIVATE'},
  {phase:'end',kind:'model_call',status:'error',httpStatus:401,responseText:'PRIVATE'},
  {phase:'end',kind:'model_call',status:'error',httpStatus:'PRIVATE'},
  {phase:'update',kind:'model_call',streamChunk:'PRIVATE'},
  {phase:'end',kind:'tool',tool:'website_list_supported_settings',status:'ok'},
  {phase:'end',kind:'agent',agent:'reader',status:'ok'},
  {phase:'end',kind:'agent',agent:'layout',status:'error'},
  {phase:'end',kind:'remote_call',status:'ok'}]
 assert.deepEqual(summarizeRun(events,false),{validSuggestion:false,modelCalls:3,modelRepliesWithId:1,streamTextEvents:1,catalogReads:1,specialistsCompleted:1,peerCallsCompleted:1,httpErrors:[401]})
})
test('invalid source revision is rejected before files are generated',async()=>{
 const {build}=await import('../build.js')
 const previous=process.env.SIWA_SOURCE_COMMIT
 try{
  process.env.SIWA_SOURCE_COMMIT='invalid'
  assert.throws(()=>build('test-dist',{}),/full source commit/)
 }finally{
  if(previous===undefined)delete process.env.SIWA_SOURCE_COMMIT
  else process.env.SIWA_SOURCE_COMMIT=previous
 }
})

for(const site of ['clinic','pharmacy']){
 const modules=async()=>import('../test-dist/'+site+'/permission.js')
 const graph=()=>jsonForSite(site)
 function jsonForSite(name){
  const spec=JSON.parse(readFileSync('test-dist/'+name+'/'+name+'.network.json'))
  return new AgentNetwork(spec,name)
 }
 test(site+' uses the published rule to pass only the approved subset',async()=>{
  const {privateInput,checkPolicy}=await modules()
  const raw=privateInput({text_scale:1.25,large_targets:true,diagnosis:'discard',health_notes:'discard',other:{secret:'discard'}})
  assert.equal(raw.health_notes,'SYNTHETIC_SIWA_7e493')
  assert.equal(JSON.stringify(raw).includes('discard'),false)
  assert.deepEqual(checkPolicy(graph(),site,raw),{access_needs:{text_scale:1.25,large_targets:true}})
  assert.throws(()=>privateInput({health_notes:'discard'}))
  assert.throws(()=>privateInput({large_targets:false}))
 })
 test(site+' fails closed if a rule is missing or expanded',async()=>{
  const {privateInput,checkPolicy}=await modules()
  for(const direction of ['to_downstream','from_downstream']){
   for(const bad of [[],null,true,['access_needs','health_notes'],{access_needs:true}]){
    const g=graph()
    g.getAgentSpec(g.findFrontMan()).allow[direction].sly_data=bad
    assert.throws(()=>checkPolicy(g,site,privateInput({plain_language:true})))
   }
  }
 })
}
test('peer evidence requires matching remote and acceptance events and never copies values',async()=>{
 const {observeBoundary}=await import('../test-dist/clinic/permission.js')
 const lines=[],observe=observeBoundary(line=>lines.push(line))
 const start={kind:'remote_call',phase:'start',id:'call',parent:'tool',network:'siwa_ai',peerOrigin:new URL(origins.passport).host,requestPayload:{sly_data:{access_needs:'<redacted>'}}}
 const returned={kind:'sly_data_accepted',phase:'note',parent:'tool',keys:['access_needs']}
 observe(returned)
 assert.equal(lines.length,0)
 observe(start)
 observe(returned)
 observe({...start,phase:'end',status:'ok'})
 observe({...returned,parent:'unrelated'})
 assert.equal(lines.length,1)
 observe(returned)
 assert.match(lines[1],/sly_data_accepted/)
 observe(returned)
 assert.equal(lines.length,2)
 observe({...start,id:'second'})
 observe(returned)
 assert.equal(lines.length,3)
 observe({...start,requestPayload:{sly_data:{access_needs:'DO_NOT_COPY',health_notes:'DO_NOT_COPY'}}})
 assert.match(lines.at(-1),/unexpected/)
 assert.doesNotMatch(lines.join(' '),/DO_NOT_COPY/)
})
