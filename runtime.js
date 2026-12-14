import {select,fields,filterContext,terms,checkedRewrite} from './policy.js'
import {config} from './config.js'
const fail=()=>{throw Error('Siwa AI could not verify the network. No changes applied.')}
export function validate(graph,entry,peer){
 const nodes=new Map()
 if(graph.metadata?.name!==entry.name||entry.front_man!==graph.metadata.front_man||!Array.isArray(graph.tools)||graph.tools.length>8)fail()
 for(const n of graph.tools){
  if(!/^[a-z_]{1,40}$/.test(n.name)||nodes.has(n.name)||!n.function?.description||typeof n.instructions!=='string'||!Array.isArray(n.tools)||n.tools.length>4||Object.keys(n).some(k=>!['name','function','instructions','tools','siwa_ai_role','allow'].includes(k)))fail()
  for(const rule of Object.values(n.allow||{}))if(!Array.isArray(rule.sly_data)||rule.sly_data.length!==1||rule.sly_data[0]!=='access_needs')fail()
  nodes.set(n.name,n)
 }
 const root=nodes.get(entry.front_man)
 if(root?.siwa_ai_role!==(entry.name==='siwa_ai'?'coordinate':'delegate'))fail()
 for(const n of nodes.values()){
  if(n.siwa_ai_role==='delegate'){if(!peer||n.tools.length!==1||n.tools[0]!==peer)fail()}
  else if(n.siwa_ai_role==='coordinate'){if(n.tools.length!==2||n.tools.some(t=>!nodes.has(t))||new Set(n.tools.map(t=>nodes.get(t).siwa_ai_role)).size!==2)fail()}
  else if(!['layout','reader'].includes(n.siwa_ai_role)||n.tools.length)fail()
 }
 if(!Array.isArray(graph.siwa_ai_policy?.upstream)||!Array.isArray(graph.siwa_ai_policy?.downstream))fail()
 return {root,nodes,policy:graph.siwa_ai_policy}
}
export async function run(site,settings,log=()=>{}){
 const passport=config.preview?location.origin:config.hosts.passport
 const peer=config.preview?(config.publicBase||'')+'siwa_ai':passport+'/siwa_ai'
 const deadline=AbortSignal.timeout(7000)
 let calls=0,requests=0
 async function get(origin,path){
  if(++requests>6||![location.origin,passport].includes(origin))fail()
  const response=await fetch(origin+(config.preview?new URL('./',location.href).pathname:'/')+path,{credentials:'omit',redirect:'error',signal:deadline,referrerPolicy:'no-referrer'})
  if(!response.ok)fail()
  const data=await response.text()
  if(data.length>50000)fail()
  return JSON.parse(data)
 }
 async function load(origin,name){
  const manifest=await get(origin,'agent-manifest.json')
  const matches=manifest.networks.filter(n=>n.name===name)
  if(matches.length!==1||matches[0].hocon!=='./'+name+'.network.json')fail()
  if(name!=='siwa_ai'){
    const links=await get(origin,'links.json')
    if(links.networks[name].siwa_ai!==peer||(!config.preview&&!manifest.allowed_peers.includes(passport)))fail()
  }
  const graph=validate(await get(origin,matches[0].hocon.slice(2)),matches[0],name==='siwa_ai'?null:peer)
  log('Validated '+name+'.network.json')
  return graph
 }
 async function invoke(g,node,sly,depth){
  deadline.throwIfAborted()
  if(depth>4||++calls>8)fail()
  log('Ran '+node.name)
  const data=select(sly.access_needs)
  if(node.siwa_ai_role==='delegate'){
   const next=await load(passport,'siwa_ai')
   const request=filterContext(sly,g.policy.downstream,next.policy.accepted)
   const response=await invoke(next,next.root,request,depth+1)
   return filterContext(response,g.policy.upstream,Object.keys(data))
  }
  if(node.siwa_ai_role==='coordinate'){
   const plan={}
   for(const id of node.tools)Object.assign(plan,(await invoke(g,g.nodes.get(id),sly,depth+1)).access_needs)
   return filterContext({access_needs:plan},g.policy.upstream,Object.keys(data))
  }
  return {access_needs:select(data,Object.keys(fields).filter(k=>(k==='plain_language')===(node.siwa_ai_role==='reader')))}
 }
 const graph=await load(location.origin,site==='passport'?'siwa_ai':site)
 const result=await invoke(graph,graph.root,{access_needs:select(settings)},0)
 if(!result.access_needs||JSON.stringify(select(result.access_needs))!==JSON.stringify(select(settings)))fail()
 return select(result.access_needs)
}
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
