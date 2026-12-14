import { resolve,join } from 'node:path'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const directory=process.argv[2]||'vendor/agentic-web'
const checker=resolve(directory,'skills/agentify-website/scripts/check_partner.mjs')
console.log('Siwa AI | local interoperability check | '+new Date().toISOString())
console.log('Bundled tools from https://github.com/cognizant-ai-labs/agentic-web/commit/bbd9712293abd9cb47142a9da3a5a60f4d977c56')
console.log('Input: '+(process.argv[2]?'provided checkout':'bundled copy'))
console.log('Node',process.version,'check_partner.mjs SHA-256',createHash('sha256').update(readFileSync(checker)).digest('hex'))
const {PartnerCheck}=await import(pathToFileURL(checker))
const {AgentNetwork}=await import(pathToFileURL(resolve(checker,'../../runtime/kernel.js')))
const {Engine}=await import(pathToFileURL(resolve(checker,'../../runtime/engine.js')))
const {dispatchToolCall}=await import(pathToFileURL(resolve(checker,'../../runtime/runner.js')))
const {origins}=await import('./build.js')
const {servers}=await import('./server.js')
let failed=0,buildErrors=0
try{
 for(const site of ['passport','clinic','pharmacy']){
  const id=site==='passport'?'siwa_ai':site
  const dir=join('dist',site)
  const args=[resolve(checker,'../build_network.mjs'),join(dir,id+'.hocon'),'--manifest',join(dir,'agent-manifest.json'),'--check']
  console.log('\nbuild_network.mjs',...args.slice(1))
  const outcome=spawnSync(process.execPath,args,{encoding:'utf8'})
  console.log(outcome.stdout,outcome.stderr,'Exit code',outcome.status)
  if(outcome.status!==0)buildErrors++
 }
 for(const [target,from] of [['passport','clinic'],['passport','pharmacy'],['clinic','passport'],['pharmacy','passport']]){
  const network=target==='passport'?'siwa_ai':target
  const args=[origins[target]+'/'+network,'--origin',origins[from]]
  console.log('\ncheck_partner.mjs',...args)
  const rc=await PartnerCheck.main(args,globalThis.fetch,console.log)
  console.log('Exit code',rc)
  if(rc!==0)failed++
 }
 console.log('\nReference runner test | real dispatcher, synthetic peer session and consent callback')
 const read=file=>JSON.parse(readFileSync('dist/'+file))
 const net=new AgentNetwork(read('passport/siwa_ai.network.json'),'siwa_ai')
 for(const site of ['clinic','pharmacy']){
  const spec=read(site+'/'+site+'.network.json').tools[0]
  for(const mode of ['decline','no-permission','named']){
   const callerSpec=structuredClone(spec)
   if(mode==='no-permission')delete callerSpec.allow
   const events=[]
   const ctx={baseOrigin:origins[site],displayOrigin:origins[site],mock:true,
    trace:{note:(key,info)=>events.push([key,info])},
    slyData:{access_needs:{text_scale:1.5},diagnosis:'PRIVATE_TEST'},
    requestConsent:async()=>{events.push('asked');return mode==='decline'?'decline':'approve'},
    resolveRemote:async()=>{events.push('resolved');return {invoke:async req=>{
      assert.deepEqual(req.sly_data,mode==='named'?{access_needs:{text_scale:1.5}}:{})
      assert.equal(req.user_message.text,'Explain display options')
      events.push('invoked')
      const allowed=Engine.prototype.upstreamSlyData(net,{access_needs:{large_targets:true},history:'PRIVATE_TEST'})
      assert.deepEqual(allowed,{access_needs:{large_targets:true}})
      return {result:'Display options',slyData:{...allowed,extra:'PRIVATE_TEST'}}
    }}}}
   const response=await dispatchToolCall(ctx,{kind:'remote',url:origins.passport+'/siwa_ai',callerSpec},{request:'Explain display options'},null,[])
   assert.equal(events[0],'asked')
   assert.equal(events.includes('resolved'),mode!=='decline')
   assert.equal(events.includes('invoked'),mode!=='decline')
   assert.deepEqual(ctx.slyData.access_needs,mode==='named'?{large_targets:true}:{text_scale:1.5})
   assert.equal(ctx.slyData.extra,undefined)
   assert.ok(!JSON.stringify([events,response]).includes('PRIVATE_TEST'))
   console.log('PASS',site,mode,'| peer invoked:',events.includes('invoked'))
  }
 }
}finally{for(const server of servers)server.close()}
console.log('Local build checks passed:',3-buildErrors,'/ 3')
console.log('Local partner checks passed:',4-failed,'/ 4')
process.exitCode=failed||buildErrors?1:0
