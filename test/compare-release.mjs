// Compare bytes received over HTTPS to a clean build of the pinned checkout.
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const source=process.env.SIWA_SOURCE_COMMIT
assert.match(source||'',/^[a-f0-9]{40}$/)
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const report=['HTTPS release comparison | '+new Date().toISOString(),'Source '+source,'Excludes the hosting rule file _headers. Each listed SHA-256 covers response bytes after HTTP decompression.']
let failures=0
for(const site of ['passport','clinic','pharmacy']){
 const origin='https://siwa-efcs-'+site+'.pages.dev'
 const base=join(process.argv[2]||'release',site)
 const files=readdirSync(base,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()&&f.name!=='_headers').map(f=>join(f.parentPath,f.name).slice(base.length+1).replaceAll('\\','/')).sort()
 assert.ok(files.includes('runtime/engine.js')&&files.includes('index.html')&&files.includes('config.js'))
 assert.ok(readFileSync(join(base,'config.js'),'utf8').includes(source))
 let passed=0
 const rows=[]
 for(let i=0;i<files.length;i+=5){
  rows.push(...await Promise.all(files.slice(i,i+5).map(async file=>{
   const expected=sha(readFileSync(join(base,file)))
   const url=origin+'/'+(file==='index.html'?'':file)
   try{
    const r=await fetch(url,{signal:AbortSignal.timeout(20000)})
    assert.equal(new URL(r.url).origin,origin)
    const actual=sha(new Uint8Array(await r.arrayBuffer()))
    if(r.status===200&&actual===expected){
     passed++
     return 'MATCH '+actual+' '+url+(r.redirected?' -> '+r.url:'')
    }
    return 'MISMATCH '+r.status+' expected '+expected+' received '+actual+' '+url
   }catch(e){return 'FAIL '+url+' '+e.message}
  })))
 }
 failures+=files.length-passed
 report.push(origin+' '+passed+'/'+files.length,...rows)
}
report.push('Mismatches or failed fetches: '+failures)
console.log(report.join('\n'))
writeFileSync('release-hashes.txt',report.join('\n')+'\n')
assert.equal(failures,0)
