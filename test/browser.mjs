// Optional, separate from the unit suite. Uses a clean Chromium context and a real
// network connection. No account, model key or API token required.
import {chromium,firefox,webkit} from 'playwright-core'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {prepareAgent,checkPeer,permissionTest} from './sly-data.mjs'
const urls=process.argv.slice(2)
const family=process.env.SIWA_BROWSER||'chrome'
const engine={chrome:chromium,firefox,webkit}[family]
assert.ok(engine)
const version=process.env.SIWA_SOURCE_COMMIT

let servers=[]
if(!urls.length){
 const local=await import('../server.js')
 servers=local.servers
 const {origins}=await import('../build.js')
 urls.push(...Object.values(origins))
}
const [passport,clinic,pharmacy]=urls
const log=[]
function record(t){log.push(t);console.log(t)}
let browser
try{
 assert.equal(urls.length,3)
 record('Browser test '+new Date().toISOString()+' | '+urls.join(' | '))
 const distinct=new Set(urls.map(u=>new URL(u).origin)).size
 record('Distinct origins: '+distinct)
 assert.equal(distinct,3,'This test requires three independent browser origins.')
 browser=await engine.launch(family==='chrome'?{channel:'chrome',headless:true}:{headless:true})
 record('Engine '+family+' '+browser.version()+' | '+process.platform)
 if(version)record('Source '+version)
 const context=await browser.newContext()
 const page=await context.newPage()
 const posts=[]
 context.on('request',req=>{if(req.method()==='POST')posts.push(new URL(req.url()).origin)})
 page.on('pageerror',e=>record('Browser error: '+e.message.slice(0,140)))
 page.on('requestfailed',req=>record('Failed request: '+new URL(req.url()).hostname+' '+req.failure()?.errorText))
 async function openSite(site){
  await page.goto(site+'/')
  await page.waitForSelector('main h1')
  if(version){
   const link=page.locator('body > footer a')
   await link.waitFor({state:'visible'})
   assert.equal(await link.getAttribute('href'),'https://github.com/SiwaTrade/siwa-ai/tree/'+version)
   assert.equal(await link.innerText(),'Source '+version.slice(0,10))
  }
 }
 await openSite(passport)
 await page.click('#save')
 await page.getByText('Saved on this device',{exact:true}).waitFor()
 const stored=()=>page.evaluate(()=>localStorage.getItem('siwa.passport.v1')!==null)
 assert.equal(await stored(),true)
 record('PASS | passport is stored on the passport origin')
 for(const site of [clinic,pharmacy]){
  await openSite(site)
  assert.equal(await stored(),false)
  record('PASS | no saved passport in storage at '+site)
  // Observe the real decision envelope in a fresh browser with synthetic settings.
  // Never write its one-time request ID to disk.
  await page.evaluate(origin=>{
   window.testDecisions=[]
   window.addEventListener('message',e=>{
    if(e.origin===origin&&e.data?.type==='decision'){
     const {id,...decision}=e.data
     window.testDecisions.push(decision)
    }
   })
  },new URL(passport).origin)
  for(const approve of [false,true]){
   await page.click('#connect')
   const popup=context.waitForEvent('page')
   await page.click('#review')
   const child=await popup
   await child.waitForSelector('#deny')
   assert.equal(new URL(child.url()).origin,new URL(passport).origin)
   if(approve){
    await child.uncheck('input[value="plain_language"]')
    await child.click('#allow')
    await page.waitForSelector('#undo:visible')
    await page.click('#inspect')
    const body=JSON.parse(await page.locator('#payload').innerText())
    assert.deepEqual(body,{access_needs:{text_scale:1.25,large_targets:true}})
    assert.deepEqual(await page.evaluate(()=>window.testDecisions),[
     {type:'decision',approved:false},
     {type:'decision',approved:true,...body}
    ])
    assert.equal(await stored(),false)
    record('PASS | decision received from passport matches inspector exactly, unchecked field omitted')
    record('Approved subset '+site+' '+JSON.stringify(body))
    await page.click('#close')
    await page.click('#undo')
    await page.waitForSelector('#undo',{state:'hidden'})
    record('Undo passed')
   }else{
    await child.click('#deny')
    await page.getByText('Request declined. No changes made.').waitFor()
    assert.deepEqual(await page.evaluate(()=>window.testDecisions),[{type:'decision',approved:false}])
    assert.equal(await page.isVisible('#undo'),false)
    record('Declined without display fields '+site)
   }
  }
 }
 assert.deepEqual(posts,[])
 record('Profile and consent path POST requests: 0')
 await openSite(passport)
 await page.click('.assistant > summary')
 assert.equal(await page.inputValue('#provider'),'byok')
 const traffic=[]
 const observe=req=>traffic.push(new URL(req.url()).origin)
 context.on('request',observe)
 await page.click('#ask')
 assert.match(await page.locator('#response').innerText(),/OpenRouter setup required/)
 assert.deepEqual(traffic,[])
 assert.equal(await page.isVisible('#accept'),false)
 record('PASS | missing default key blocked before requests, no local fallback')
 await page.click('#chooseLocal')
 assert.equal(await page.inputValue('#provider'),'local')
 assert.equal(await page.isVisible('#apiKey'),false)
 assert.equal(await page.isVisible('#localNote'),true)
 assert.deepEqual(traffic,[])
 record('PASS | explicit on-device button switches provider without inference or downloads')
 await page.selectOption('#provider','byok')
 context.off('request',observe)
 if(family==='chrome'){
 // No real key. Intercept a deliberately rejected request before it leaves Chrome.
 const synthetic='sk-or-'+crypto.randomUUID()
 const api='https://openrouter.ai/api/v1/chat/completions'
 let calls=0
 await context.route(api,async route=>{
  const req=route.request()
  if(req.method()==='POST'){
   const payload=req.postDataJSON()
   assert.equal(payload.model,'openrouter/free')
   assert.equal(payload.stream,true)
   assert.equal(req.headers().authorization,'Bearer '+synthetic)
   assert(!req.postData().includes(synthetic))
   calls++
  }
  await route.fulfill({status:401,contentType:'application/json',body:'{}'})
 })
 await page.fill('#apiKey',synthetic)
 await page.click('#ask')
 await page.waitForSelector('#ask:enabled')
 assert.equal(calls,1)
 const failedSummary=JSON.parse(await page.locator('#receipt').textContent())
 assert.equal(failedSummary.validSuggestion,false)
 assert.deepEqual(failedSummary.httpErrors,[401])
 assert.ok(!JSON.stringify(failedSummary).includes(synthetic))
 record('PASS | sanitized failure summary, simulated HTTP 401')
 assert.equal(await page.inputValue('#apiKey'),'')
 assert.equal(await page.isVisible('#accept'),false)
 const activity=await page.locator('#activity').textContent()
 assert.doesNotMatch(activity,/FLAN-T5|browser:\/\/|sk-or-/)
 assert.match(activity,/https:\/\/openrouter.ai/)
 assert.equal(await page.evaluate(key=>[localStorage,sessionStorage].some(store=>Object.values(store).some(v=>v.includes(key))),synthetic),false)
 record('PASS | synthetic BYOK request intercepted with HTTP 401, no local fallback, no key in visible trace or web storage. Not a live provider call.')
 await context.unroute(api)
 // A deterministic provider protocol fixture. This does not verify OpenRouter.
 let simulated=0
 await context.route(api,async route=>{
  const req=route.request()
  assert.equal(req.method(),'POST')
  const {messages,tools,model,stream}=req.postDataJSON()
  assert.ok(stream&&model==='openrouter/free')
  const available=(tools||[]).map(t=>t.function.name)
  const used=messages.filter(m=>m.role==='tool').map(m=>m.name)
  const next=available.includes('layout')?['website_list_supported_settings','layout'].find(t=>available.includes(t)&&!used.includes(t)):null
  simulated++
  const delta=next?{tool_calls:[{index:0,type:'function',id:'call_'+simulated,function:{name:next,arguments:JSON.stringify(next==='layout'?{request:'I need bigger buttons.'}:{})}}]}:{content:'large_targets'}
  const frame={model:'synthetic-protocol-fixture',choices:[{index:0,delta,finish_reason:next?'tool_calls':'stop'}]}
  await route.fulfill({status:200,contentType:'text/event-stream',body:'data: '+JSON.stringify(frame)+'\n\ndata: [DONE]\n\n'})
 })
 await page.fill('#apiKey',synthetic)
 await page.click('#ask')
 await page.waitForSelector('#ask:enabled')
 const success=JSON.parse(await page.locator('#receipt').textContent())
 record('Synthetic HTTP 200 only | '+JSON.stringify(success))
 assert.ok(!JSON.stringify(success).includes(synthetic))
 assert.ok(success.validSuggestion&&success.catalogReads===1&&success.specialistsCompleted===1&&success.streamTextEvents>0)
 assert.equal(simulated,4)
 assert.equal(await page.inputValue('#apiKey'),'')
 assert.equal(await page.isVisible('#accept'),true)
 await context.unroute(api)
 record('PASS | synthetic streaming and tool delegation only. No real OpenRouter service or key used.')
 await permissionTest({page,context,clinic,pharmacy,api,synthetic,record})
 const expected=['large_targets','plain_language','step_by_step','text_scale','reduced_motion','high_contrast']
 const outcomes=[]
 for(const [site,index] of [[passport,0],[clinic,1],[pharmacy,2],[passport,3],[passport,4],[passport,5]]){
  await page.goto(site+'/')
  const approved=site===passport?null:await prepareAgent(page,site)
  if(!approved)await page.click('.assistant > summary')
  await page.selectOption('#provider','local')
  await page.selectOption('#goal',String(index))
  await page.click('#ask')
  if(site!==passport){
   await page.locator('dialog[open] .primary').or(page.locator('#ask:enabled')).first().waitFor({timeout:190000})
   assert.equal(await page.locator('dialog[open] .primary').count(),1,'Peer consent required')
   record('PASS | peer permission displayed on '+site)
   await page.click('dialog[open] .primary')
  }
  await page.waitForSelector('#ask:enabled',{timeout:190000})
  const activity=await page.locator('#activity').textContent()
  record(site+'\n'+activity+await page.locator('#response').textContent())
  assert.ok(activity.includes('Selected router | browser://siwa-local | Xenova/flan-t5-small'))
  assert.match(activity,/FLAN-T5 .*decoder scores/)
  assert.match(activity,/website_list_supported_settings/)
  if(site!==passport){
   assert.equal(activity.match(/Tool .*website_list_supported_settings/g)?.length,2)
   record('PASS | both caller and peer executed public metadata reads')
   await checkPeer(page,approved,record,'real FLAN-T5 on device')
  }
  assert.match(activity,/Agent .*access_guide/)
  assert.match(activity,/Agent .* (reader|layout)/)
  assert.equal(await page.isVisible('#accept'),true)
  outcomes.push(activity.match(/Suggested .* ([a-z_]+)/)?.[1])
  await page.click('#accept')
 }
 record('Expected '+expected.join(', '))
 record('Observed '+outcomes.join(', '))
 assert.deepEqual(outcomes,expected)
 record('PASS | actual on-device model, read tool, delegation and visitor acceptance')
 }
 record('PASS | '+family+' consent, storage, partial approval and undo')
}finally{
 await browser?.close()
 servers.forEach(s=>s.close())
 writeFileSync(family==='chrome'?'browser-results.txt':family+'-results.txt',log.join('\n')+'\n','utf8')
}
