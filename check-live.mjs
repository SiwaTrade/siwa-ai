import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
const urls=process.argv.slice(2)
const preview=urls.length===1
if(preview)urls.push(urls[0]+'/demos/clinic',urls[0]+'/demos/pharmacy')
if(urls.length!==3||urls.some(x=>!x.startsWith('https://')||x.endsWith('/'))||new Set(urls.map(x=>new URL(x).origin)).size!==(preview?1:3))throw Error('Provide the Pages URL or three independent HTTPS origins')
const checker=resolve(process.env.SIWA_CHECKER||'vendor/agentic-web/skills/agentify-website/scripts/check_partner.mjs')
const hash=createHash('sha256').update(readFileSync(checker)).digest('hex')
const bundled=createHash('sha256').update(readFileSync('vendor/agentic-web/skills/agentify-website/scripts/check_partner.mjs')).digest('hex')
if(hash!==bundled)throw Error('Checker differs from pinned dependency')
const out=[]
function log(...values){out.push(values.join(' '));console.log(...values)}
log('Siwa AI | HTTPS |',new Date().toISOString(),process.version)
log('Scope:',preview?'GitHub Pages, shared hosting origin. CORS header probe only, synthetic external Origin https://example.org':'three distinct HTTPS origins')
log('Cognizant bbd9712293abd9cb47142a9da3a5a60f4d977c56 | SHA-256',hash)
if(process.env.GITHUB_RUN_ID)log('Run https://github.com/'+process.env.GITHUB_REPOSITORY+'/actions/runs/'+process.env.GITHUB_RUN_ID)
let passed=0
for(const [i,site] of ['siwa_ai','clinic','pharmacy'].entries()){
 const args=[urls[i]+'/'+site,'--origin',preview?'https://example.org':new URL(urls[i===0?1:0]).origin]
 log('\nnode check_partner.mjs',...args)
 const run=spawnSync(process.execPath,[checker,...args],{encoding:'utf8',timeout:45000})
 log(run.stdout,run.stderr,'Exit code',run.status,run.error?.message||'')
 try{
  const manifest=await (await fetch(urls[i]+'/agent-manifest.json',{signal:AbortSignal.timeout(12000)})).json()
  log('First network:',manifest.networks[0].name,'mock:',manifest.llm_router.mock,'router:',manifest.llm_router.base_url)
  if(run.status===0&&manifest.llm_router.mock===false&&manifest.networks[0].name===site)passed++
 }catch(e){log('Manifest check failed',e.message)}
}
log('Checks plus non-mock manifests:',passed,'/ 3')
const text=out.join('\n')+'\n'
if(text.includes('\uFFFD'))throw Error('Broken encoding')
writeFileSync(preview?'pages-results.txt':'live-results.txt',text,'utf8')
if(passed!==3)process.exitCode=1
