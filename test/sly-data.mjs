import assert from 'node:assert/strict'

// These probes only run in a fresh test context with a synthetic passport.
// Observe what Engine actually handed to each network, before checking the UI.
// Always forward the original arguments and return the original context.
async function observe(page){
 await page.evaluate(async()=>{
  const {Engine}=await import(new URL('/runtime/engine.js',location.origin).href)
  const original=Engine.prototype._makeCtx
  window.boundaryTest=[]
  Engine.prototype._makeCtx=function(...args){
   const ctx=original.apply(this,args)
   const data=ctx.slyData||{}
   window.boundaryTest.push({
    site:ctx.network.name,keys:Object.keys(data).sort(),
    subset:data.access_needs??null,synthetic:data.health_notes==='SYNTHETIC_SIWA_7e493'
   })
   return ctx
  }
 })
}
const observed=page=>page.evaluate(()=>window.boundaryTest)
async function approve(page,subset){
 await page.click('#connect')
 const opened=page.waitForEvent('popup')
 await page.click('#review')
 const window=await opened
 await window.waitForSelector('#allow')
 for(const key of ['text_scale','large_targets','plain_language']){
  if(!Object.hasOwn(subset,key))await window.uncheck('input[value="'+key+'"]')
 }
 await window.click('#allow')
 await page.waitForSelector('#undo:visible')
 await page.click('#inspect')
 const proof=await page.innerText('#proof')
 assert.deepEqual(JSON.parse(await page.innerText('#payload')),{access_needs:subset})
 assert.match(proof,/Local rule .*access_needs allowed/)
 assert.match(proof,/Local rule .*health_notes excluded/)
 assert.doesNotMatch(proof,/remote_call|sly_data_accepted/)
 assert.deepEqual(await observed(page),[])
 await page.click('#inspectAgent')
 await page.waitForSelector('#provider:visible')
}
export async function prepareAgent(page,site){
 const clinic=new URL(site).hostname.includes('clinic')||['8411','18411'].includes(new URL(site).port)
 const subset=clinic?{text_scale:1.25,large_targets:true}:{plain_language:true}
 await observe(page)
 await approve(page,subset)
 return {site:clinic?'clinic':'pharmacy',subset}
}
export async function checkPeer(page,expected,record,mode){
 const trace=await observed(page)
 assert.deepEqual(trace.slice(-2),[
  {site:expected.site,keys:['access_needs','health_notes'],subset:expected.subset,synthetic:true},
  {site:'siwa_ai',keys:['access_needs'],subset:expected.subset,synthetic:false}
 ])
 await page.click('#inspect')
 const proof=await page.innerText('#proof')
 const activity=await page.textContent('#activity')
 for(const text of [proof,activity]){
  assert.match(text,/remote_call .*access_needs <redacted> .*health_notes excluded/)
  assert.match(text,/sly_data_accepted .*access_needs returned/)
  assert.doesNotMatch(text,/SYNTHETIC_SIWA_7e493|sk-or-/)
 }
 assert.doesNotMatch(proof,/1\.25|plain_language|large_targets/)
 record('PASS | '+mode+' | '+expected.site+' -> siwa_ai | observed Engine contexts (synthetic preferences only) '+JSON.stringify(trace.slice(-2)))
 record('Inspector (field names only)\n'+proof)
 await page.click('#close')
}

// Intercept only the model endpoint. Both sites, their manifests, the action
// bridge, the runner and the actual popup are the real deployment under test.
export async function permissionTest({page,context,clinic,pharmacy,api,synthetic,record}){
 let calls=0,privateText=false
 await context.route(api,async route=>{
  const req=route.request()
  const {messages,tools,model,stream}=req.postDataJSON()
  if(/SYNTHETIC_SIWA_7e493|health_notes|access_needs|sly_data|1\.25/.test(req.postData())||req.postData().includes(synthetic))privateText=true
  assert.equal(model,'openrouter/free')
  assert.equal(stream,true)
  const names=(tools||[]).map(t=>t.function.name)
  const used=messages.filter(m=>m.role==='tool').map(m=>m.name)
  const next=['website_list_supported_settings','siwa_ai','layout'].find(t=>names.includes(t)&&!used.includes(t))
  const args=next==='website_list_supported_settings'?{}:{request:'I need bigger buttons.'}
  const delta=next?{tool_calls:[{index:0,type:'function',id:'call_'+(++calls),function:{name:next,arguments:JSON.stringify(args)}}]}:{content:'large_targets'}
  if(!next)calls++
  const frame={model:'synthetic-protocol-fixture',choices:[{index:0,delta,finish_reason:next?'tool_calls':'stop'}]}
  await route.fulfill({status:200,contentType:'text/event-stream',body:'data: '+JSON.stringify(frame)+'\n\ndata: [DONE]\n\n'})
 })
 try{
  for(const site of [clinic,pharmacy]){
   await page.goto(site+'/')
   const expected=await prepareAgent(page,site)
   async function ask(allow,withContext=true){
    await page.fill('#apiKey',synthetic)
    await page.click('#ask')
    await page.waitForSelector('#peerTitle',{timeout:25000})
    const consent=await page.innerText('dialog[open]')
    if(!withContext)assert.match(consent,/No display settings are included/)
    else if(site===clinic){
     assert.match(consent,/Text size, Larger buttons/)
     assert.doesNotMatch(consent,/Plain language/)
    }else{
     assert.match(consent,/Plain language/)
     assert.doesNotMatch(consent,/Text size|Larger buttons/)
    }
    await page.getByRole('button',{name:allow?'Allow once':'Decline',exact:true}).click()
    await page.waitForSelector('#ask:enabled')
    assert.equal(await page.inputValue('#apiKey'),'')
   }
   await ask(false)
   assert.equal((await observed(page)).length,1)
   assert.equal(await page.isVisible('#accept'),false)
   await page.click('#inspect')
   const declined=await page.innerText('#proof')
   assert.match(declined,/Peer permission declined/)
   assert.doesNotMatch(declined,/remote_call|sly_data_accepted/)
   await page.click('#close')
   record('PASS | '+site+' | declined agent permission, caller only, no peer context')
   await ask(true)
   assert.equal(await page.isVisible('#accept'),true)
   await checkPeer(page,expected,record,'intercepted model')
   await page.click('#undo')
   await ask(true,false)
   assert.deepEqual((await observed(page)).slice(-2).map(c=>c.keys),[[],[]])
   record('PASS | '+site+' | after Undo, both subsequent context key lists are empty')
  }
  assert.ok(calls>0)
  assert.equal(privateText,false)
  record('PASS | '+calls+' intercepted synthetic streaming request bodies checked. No private envelope names, marker, 1.25 scale or key in model bodies. No real API call.')
 }finally{await context.unroute(api)}
}
