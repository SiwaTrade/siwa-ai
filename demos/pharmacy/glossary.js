import {terms,checkedRewrite} from './policy.js'
import {config} from './config.js'
const fail=()=>{throw Error('Invalid glossary entry')}
export async function explain(term){
 if(!Object.hasOwn(terms,term))fail()
 const fallback={source:'Reviewed glossary',text:checkedRewrite(term)}
 if(!config.local)return fallback
 try{
  const signal=AbortSignal.timeout(10000)
  async function rpc(id,method,params){
   const r=await fetch('/mcp',{method:'POST',redirect:'error',credentials:'omit',signal,headers:{'Content-Type':'application/json','Accept':'application/json, text/event-stream'},body:JSON.stringify({jsonrpc:'2.0',id,method,params})})
   if(!r.ok)fail()
   if(id===undefined)return
   const msg=await r.json()
   if(msg.id!==id||!msg.result)fail()
   return msg.result
  }
  await rpc(1,'initialize',{protocolVersion:'2025-03-26',capabilities:{},clientInfo:{name:'Siwa AI',version:'0.1'}})
  await rpc(undefined,'notifications/initialized',{})
  const schema=(await rpc(2,'tools/list',{})).tools.find(t=>t.name==='explain')
  if(!schema?.inputSchema.properties.term.enum.includes(term))fail()
  const res=await rpc(3,'tools/call',{name:'explain',arguments:{term}})
  const reply=JSON.parse(res.content[0].text)
  return {text:checkedRewrite(term,reply.text),source:reply.source==='Local model · reviewed wording'?'Local model · reviewed wording':fallback.source}
 }catch{return fallback}
}
