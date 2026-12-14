import {goals} from './recommender.js'
import {fields} from './policy.js'
import {config} from './config.js'

export function attachAssistant(place,apply){
 const box=document.createElement('details')
 box.className='box assistant'
 box.innerHTML=`<summary>Find a setting with Siwa AI</summary>
 <p>Choose one goal. Your passport and form selections stay out of the AI request.</p>
 <label for="goal">What would help?</label>
 <select id="goal">${goals.map((g,i)=>`<option value="${i}">${g}</option>`).join('')}</select>
 <label for="provider">Run the model</label>
 <select id="provider"><option value="local">On this device · free</option><option value="byok">OpenRouter · my API key</option></select>
 <p id="localNote">First use downloads FLAN-T5 and its software from Hugging Face and jsDelivr (about 100 MB). These services see your network address. Your browser combines model scores with matching words.</p>
 <div id="byok" hidden><p>OpenRouter and a free model provider receive the selected goal, tool descriptions and public results. Keys go only to OpenRouter for this run. Availability varies.</p>
 <label for="apiKey">OpenRouter key</label><input type="password" id="apiKey" autocomplete="off" spellcheck="false" maxlength="250"></div>
 <button type="button" class="primary full" id="ask">Get suggestion</button>
 <p id="response" role="status"></p><button id="accept" class="full" hidden>Try suggestion</button>
 <details><summary>Agent activity</summary><pre id="activity"></pre></details>`
 place.prepend(box)
 const el=id=>box.querySelector('#'+id)
 const status=t=>{el('response').textContent=t}
 const note=t=>{el('activity').textContent+=t+'\n'}
 function clear(){
  el('accept').hidden=true
  el('apiKey').value=''
  status('')
 }
 el('provider').onchange=()=>{
  clear()
  el('byok').hidden=el('provider').value==='local'
  el('localNote').hidden=!el('byok').hidden
 }
 el('goal').onchange=clear
 window.addEventListener('pagehide',clear)
 function consent(info){
  return new Promise(resolve=>{
   const d=document.createElement('dialog')
   d.setAttribute('aria-labelledby','peerTitle')
   d.innerHTML=`<h2 id="peerTitle">Use the Siwa AI network?</h2><p></p><pre></pre><button autofocus>Decline</button> <button class="primary">Allow once</button>`
   d.querySelector('p').textContent='Load public agent files from '+config.hosts.passport+' and run this question here. No passport is shared.'
   d.querySelector('pre').textContent=info.requestText
   d.querySelector('button').onclick=()=>d.close('no')
   d.querySelector('.primary').onclick=()=>d.close('yes')
   d.onclose=()=>{resolve(d.returnValue==='yes');d.remove()}
   document.body.append(d)
   d.showModal()
  })
 }
 el('ask').onclick=async()=>{
  const cloud=el('provider').value==='byok',key=cloud?el('apiKey').value.trim():''
  clear()
  if(cloud&&!key){status('Enter an OpenRouter key or choose the on-device model.');return}
  const controls=['ask','provider','goal','apiKey'].map(el)
  controls.forEach(c=>c.disabled=true)
  el('activity').textContent=''
  status('Opening the reference runtime…')
  try{
   const {recommend}=await import('./agent.js')
   const setting=await recommend({index:Number(el('goal').value),key,note,progress:status,consent,signal:AbortSignal.timeout(360000)})
   status(fields[setting][0]+'. '+fields[setting][1])
   el('accept').hidden=false
   el('accept').textContent=config.site==='passport'?'Preview this change':'Try this change'
   el('accept').onclick=()=>{
    apply({[setting]:setting==='text_scale'?1.5:true})
    el('accept').hidden=true
    status(config.site==='passport'?'Preview updated. Save to keep it.':'Applied here. Use Undo changes to restore the previous view.')
   }
  }catch(e){
   if(!cloud)note(String(e.message).slice(0,220))
   status('No suggestion available. No changes made. '+(cloud?'Check your key or try the on-device model.':'Check your connection or try OpenRouter.'))
  }finally{controls.forEach(c=>c.disabled=false)}
 }
}
