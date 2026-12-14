import {base,select,validMessage} from './policy.js'
import {config} from './config.js'
import {filterContext} from './policy.js'
export function register(root,onChange){
 const actions=new Map()
 let current={...base},history=[]
 const properties=Object.fromEntries(Object.keys(base).map(k=>[k,k==='text_scale'?{type:'number',enum:[1,1.25,1.5,1.75,2]}:{type:'boolean'}]))
 function add(name,purpose,props,handler){
  actions.set(name,{name,purpose,effect:'reversible',schema:{type:'object',properties:props,additionalProperties:false},handler})
 }
 function paint(state){
  current=state
  root.dataset.scale=String(state.text_scale)
  for(const k of Object.keys(base).slice(1))root.toggleAttribute('data-'+k,state[k])
  onChange({...state})
 }
 add('apply','Adjust the current presentation',properties,data=>{history.push(current);history=history.slice(-5);paint({...base,...data})})
 add('undo','Restore the previous presentation',{},()=>paint(history.pop()||{...base}))
 return {catalog:[...actions.values()].map(({handler,...entry})=>entry),
  dispatch(name,args={}){
    const action=actions.get(name)
    if(!action||!args||typeof args!=='object'||Array.isArray(args)||Object.keys(args).some(k=>!Object.hasOwn(action.schema.properties,k)||!Object.hasOwn(select(args),k)))throw Error('Invalid display action')
    action.handler(select(args))
  }}
}
// Call from a direct user gesture after the site displays the destination and purpose.
export function connect(site,log=()=>{}){
 const origin=new URL(config.hosts.passport).origin
 if(!['clinic','pharmacy'].includes(site)||location.origin!==new URL(config.hosts[site]).origin)throw Error('Site not registered')
 const id=crypto.randomUUID()
 const home=config.hosts.passport+'/'
 const child=window.open(home+'#allow/'+site+'/'+id,'_blank','popup,width=540,height=760')
 if(!child)throw Error('Allow pop-ups for this site and try again.')
 return new Promise((resolve,reject)=>{
  function end(){
   clearInterval(timer);clearTimeout(expire);window.removeEventListener('message',receive)
   if(!child.closed)child.close()
  }
  const timer=setInterval(()=>{if(child.closed){end();reject(Error('Window closed. No settings received.'))}},500)
  const expire=setTimeout(()=>{end();reject(Error('Request expired. Try again.'))},120000)
  function receive(e){
   if(validMessage(e,child,origin,id,'ready')){
    child.postMessage({type:'request',id},origin);return
   }
   if(!validMessage(e,child,origin,id,'decision'))return
   end()
   if(!e.data.approved){resolve(null);return}
   const allowed=select(e.data.access_needs)
   log('Received approved display fields')
   resolve(filterContext({access_needs:allowed},['access_needs']).access_needs)
  }
  window.addEventListener('message',receive)
 })
}
export function offer(site,id,render){
 const origin=['clinic','pharmacy'].includes(site)?new URL(config.hosts[site]).origin:null
 if(!window.opener||!['clinic','pharmacy'].includes(site)||!origin)return
 const sender=window.opener
 function request(e){
  if(!validMessage(e,sender,origin,id,'request'))return
  window.removeEventListener('message',request)
  let sent=false
  render(origin,settings=>{
    if(sent)return
    sent=true
    sender.postMessage(settings?{type:'decision',id,approved:true,access_needs:select(settings)}:{type:'decision',id,approved:false},origin)
  })
 }
 window.addEventListener('message',request)
 sender.postMessage({type:'ready',id},origin)
}
