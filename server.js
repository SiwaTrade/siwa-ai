import http from 'node:http'
import {spawn} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import {build,origins,names} from './build.js'
import {terms,checkedRewrite} from './src/policy.js'
build()
const types={html:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',svg:'image/svg+xml',json:'application/json'}
async function rewrite(term){
 if(!Object.hasOwn(terms,term))throw Error()
 const phrases=terms[term]
 if(process.env.SIWA_MODEL){
  try{
   const r=await fetch('http://127.0.0.1:1234/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json'},redirect:'error',signal:AbortSignal.timeout(8000),body:JSON.stringify({model:process.env.SIWA_MODEL,temperature:0,max_tokens:48,messages:[{role:'user',content:'Rewrite this public UI label using exactly one of the suggested alternatives. Return only the chosen phrase. '+JSON.stringify(phrases)}]})})
   const v=(await r.json()).choices[0].message.content.trim()
   if(phrases.slice(1).includes(v))return {text:checkedRewrite(term,v),source:'Local model · reviewed wording'}
  }catch{}
 }
 return {text:phrases[1],source:'Reviewed glossary'}
}
async function serve(req,res,site){
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Content-Security-Policy',`default-src 'self'; script-src 'self' 'wasm-unsafe-eval' https://cdn.jsdelivr.net; worker-src 'self' blob:; frame-src 'self' ${origins.passport}; connect-src 'self' https://openrouter.ai https://cdn.jsdelivr.net https://huggingface.co https://*.huggingface.co https://*.hf.co ${origins.passport}; frame-ancestors 'none'; form-action 'none'; base-uri 'none'; object-src 'none'`)
 if(req.headers.host!==new URL(origins[site]).host){res.writeHead(403).end();return}
 if(req.method==='POST'&&req.url==='/mcp'&&req.headers.origin===origins[site]){
  let raw=''
  for await(const part of req){raw+=part;if(raw.length>2048)throw Error()}
  const {method,params,id,jsonrpc}=JSON.parse(raw)
  if(jsonrpc!=='2.0')throw Error()
  res.setHeader('Content-Type','application/json')
  let result
  if(method==='initialize')result={protocolVersion:'2025-03-26',capabilities:{tools:{}},serverInfo:{name:'siwa_ai-glossary',version:'0.1.0'}}
  else if(method==='notifications/initialized'){res.writeHead(202).end();return}
  else if(method==='tools/list')result={tools:[{name:'explain',description:'Explain one public label',inputSchema:{type:'object',properties:{term:{type:'string',enum:Object.keys(terms)}},required:['term'],additionalProperties:false}}]}
  else if(method==='tools/call'&&params.name==='explain'&&typeof params.arguments.term==='string'&&Object.keys(params.arguments).length===1){
    const answer=await rewrite(params.arguments.term)
    result={content:[{type:'text',text:JSON.stringify(answer)}]}
  }else throw Error()
  return res.end(JSON.stringify({jsonrpc,id,result}))
 }
 const file=req.url==='/'?'index.html':req.url.slice(1)
 if(req.method!=='GET'||! /^(?:(?:runtime(?:\/generated)?|bridge|\.well-known)\/)?[a-z0-9_-]+(?:[.-][a-z0-9_-]+)*\.(html|css|svg|js|mjs|json)$/i.test(file))throw Error()
 if(file==='bridge/action-bridge.html')res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors https: http://127.0.0.1:* http://localhost:*; object-src 'none'; base-uri 'none'; form-action 'none'")
 const data=await readFile(new URL((process.env.SIWA_TEST?'./test-dist/':'./dist/')+site+'/'+file,import.meta.url))
 if(file.endsWith('.json'))res.setHeader('Access-Control-Allow-Origin','*')
 res.setHeader('Content-Type',types[file.split('.').pop()]+'; charset=utf-8')
 res.end(data)
}
export const servers=[]
for(const site of names){
 const server=http.createServer((req,res)=>serve(req,res,site).catch(()=>res.writeHead(404).end()))
 server.on('error',err=>{console.error('Could not start '+site,err.code);process.exit(1)})
 await new Promise(ok=>server.listen(Number(new URL(origins[site]).port),'127.0.0.1',ok))
 servers.push(server)
 console.log(site,origins[site])
}
if(process.argv.includes('--open')&&process.platform==='win32')spawn('explorer.exe',[origins.passport],{windowsHide:true})
if(!process.env.SIWA_TEST)console.log('Leave this window open. Press Ctrl+C to stop Siwa AI.')
