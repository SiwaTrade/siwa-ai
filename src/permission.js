import {Engine} from './runtime/engine.js'
import {allowedDownstreamSly,allowedFromDownstreamSly,filterSlyData} from './runtime/kernel.js'
import {select,active} from './policy.js'
import {config} from './config.js'

const field='access_needs'
const onlyAccess=keys=>Array.isArray(keys)&&keys.length===1&&keys[0]===field
const fail=()=>{throw Error('The private field policy could not be verified. No new settings applied.')}
export function privateInput(approved){
 // Never spread incoming data into the private context. The negative control
 // is generated here on the recipient, never in the passport or the prompt.
 const subset=select(approved,active(approved))
 if(!active(subset).length)fail()
 return {access_needs:subset,health_notes:'SYNTHETIC_SIWA_7e493'}
}
export function checkPolicy(network,site,input){
 if(!['clinic','pharmacy'].includes(site)||network.name!==site)fail()
 const front=network.getAgentSpec(network.findFrontMan())
 const down=allowedDownstreamSly(front)
 // Also reject wildcards and aliases, even if they happen to pass this sample.
 if(!onlyAccess(down)||!onlyAccess(allowedFromDownstreamSly(front)))fail()
 const filtered=filterSlyData(input,down)
 if(!onlyAccess(Object.keys(filtered))||filtered.access_needs!==input.access_needs)fail()
 return filtered
}
export async function prepareSharing(plan){
 // Local, model-free policy check. Compiling this site's network does not
 // invoke a peer. Only the output of the official filter drives the display.
 const engine=new Engine({originUrl:config.hosts[config.site]})
 const {network,validation}=await engine.loadTop()
 if(validation.errors.length)fail()
 const input=privateInput(plan)
 const filtered=checkPolicy(network,config.site,input)
 return Object.freeze(filtered.access_needs)
}

// Only render field names from matched, redacted upstream runtime events.
// A check on a local policy must never be presented as evidence of a peer call.
export function observeBoundary(publish){
 let peerSpan=null,toolSpan=null,returned=false,valid=false
 return e=>{
  if(e.phase==='start'&&e.kind==='remote_call'){
   returned=false
   peerSpan=e.id
   toolSpan=e.parent
   const data=e.requestPayload?.sly_data
   valid=!!peerSpan&&!!toolSpan&&e.network==='siwa_ai'&&e.peerOrigin===new URL(config.hosts.passport).host&&
    onlyAccess(Object.keys(data||{}))&&data.access_needs==='<redacted>'
   publish(valid?'remote_call | access_needs <redacted> | health_notes excluded (synthetic)':'remote_call | unexpected private fields')
  }else if(peerSpan&&e.id===peerSpan&&e.phase==='end'&&e.kind==='remote_call'){
   returned=e.status==='ok'
   if(!returned)publish('remote_call | peer did not complete')
  }else if(e.phase==='note'&&e.kind==='sly_data_accepted'&&valid&&returned&&e.parent===toolSpan){
   returned=false
   publish(onlyAccess(e.keys)?'sly_data_accepted | access_needs returned to the caller':'sly_data_accepted | unexpected private fields')
  }
 }
}
