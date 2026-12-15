import {goals} from './recommender.js'
import {fields} from './policy.js'
import {config} from './config.js'

export function attachAssistant(place,apply,current=()=>null,receipt=()=>{}){
 const box=document.createElement('details')
 box.className='box assistant'
 box.innerHTML=`<summary>Find a setting with Siwa AI</summary>
 <p>Optional. You can save and share preferences without a model. For a suggestion, choose one of six goals. Your saved passport and form choices stay out of model prompts. Running a partner network requires separate permission.</p>
 <button type="button" class="full" id="chooseLocal">No API key? Choose On this device</button>
 <label for="goal">What would help?</label>
 <select id="goal">${goals.map((g,i)=>`<option value="${i}">${g}</option>`).join('')}</select>
 <label for="provider">Choose a provider and model</label>
 <select id="provider"><option value="byok" selected>OpenRouter - openrouter/free (key required)</option><option value="local">On this device - FLAN-T5 (free)</option></select>
 <p id="localNote" hidden>Six-option classifier. The app sets the tool order. First use downloads FLAN-T5 and its software from Hugging Face and jsDelivr (about 100 MB). These services see your network address. Your browser combines model scores with matching words.</p>
 <div id="byok"><p>Default route <code>https://openrouter.ai/api/v1</code>. Choose On this device above to continue without a key. OpenRouter and a free model provider receive the selected goal, tool descriptions and public results. Keys go only to OpenRouter for this run. Availability varies.</p>
 <label for="apiKey">OpenRouter key</label><input type="password" id="apiKey" autocomplete="off" spellcheck="false" maxlength="250"></div>
 <button type="button" class="primary full" id="ask">Get suggestion</button>
 <p id="response" role="status"></p><button id="accept" class="full" hidden>Try suggestion</button>
 <details id="report" hidden><summary>OpenRouter run summary</summary><p>Only counts, status and build information are included. Copy just the summary for a review.</p><pre id="receipt"></pre></details>
 <details><summary>Agent activity</summary><pre id="activity"></pre></details>`
 if(config.site==='passport')place.append(box)
 else place.firstElementChild.after(box)
 const el=id=>box.querySelector('#'+id)
 const status=t=>{el('response').textContent=t}
 const note=t=>{el('activity').textContent+=t+'\n'}
 function clear(){
  el('accept').hidden=true
  el('apiKey').value=''
  el('activity').textContent=''
  el('receipt').textContent=''
  el('report').hidden=true
  status('')
 }
 el('provider').onchange=()=>{
  clear()
  el('byok').hidden=el('provider').value==='local'
  el('localNote').hidden=!el('byok').hidden
  el('chooseLocal').hidden=el('byok').hidden
 }
 el('chooseLocal').onclick=()=>{
  el('provider').value='local'
  el('provider').onchange()
  el('goal').focus()
  status('On this device selected. Select Get suggestion to start the download.')
 }
 el('goal').onchange=clear
 window.addEventListener('pagehide',clear)
 window.addEventListener('pageshow',()=>{el('provider').value='byok';el('provider').onchange()})
 function consent(info,keys=[]){
  return new Promise(resolve=>{
   const d=document.createElement('dialog')
   d.setAttribute('aria-labelledby','peerTitle')
   d.innerHTML=`<h2 id="peerTitle">Use the Siwa AI network?</h2><p></p><pre></pre><button autofocus>Decline</button> <button class="primary">Allow once</button>`
   d.querySelector('p').textContent='Load public agent files from '+config.hosts.passport+' and run this question here. '+(keys.length?
    'Allow its network to use these approved settings in this browser for this run only? '+keys.map(k=>fields[k][0]).join(', ')+'. Values stay outside the model prompt.':
    'No display settings are included.')
   d.querySelector('pre').textContent=info.requestText
   d.querySelector('button').onclick=()=>d.close('no')
   d.querySelector('.primary').onclick=()=>d.close('yes')
   d.onclose=()=>{resolve(d.returnValue==='yes');d.remove()}
   document.body.append(d)
   d.showModal()
  })
 }
 el('ask').onclick=async()=>{
  const grant=current()
  const provider=el('provider').value,cloud=provider==='byok',key=cloud?el('apiKey').value.trim():''
  clear()
  el('activity').textContent=''
  if(cloud&&!/^sk-or-[\w-]{12,250}$/.test(key)){
   note('OpenRouter | setup required | no model started')
   status('OpenRouter setup required. Enter a valid key or choose On this device above. No model started.')
   el('provider').focus();return
  }
  const controls=['ask','provider','goal','apiKey','chooseLocal'].map(el)
  controls.forEach(c=>c.disabled=true)
  status('Opening the reference runtime…')
  try{
   const {recommend}=await import('./agent.js')
   const report=counts=>{
    el('receipt').textContent=JSON.stringify({at:new Date().toISOString(),site:config.site,source:config.revision||'unversioned',route:'openrouter/free',...counts},null,2)
    el('report').hidden=false
   }
   const setting=await recommend({provider,report,grant,stillValid:()=>current()===grant,receipt:line=>{if(current()===grant)receipt(line)},index:Number(el('goal').value),key,note,progress:status,consent,signal:AbortSignal.timeout(360000)})
   if(current()!==grant)throw Error('Sharing changed. Try again.')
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
 return ()=>{
  box.open=true
  if(!el('chooseLocal').disabled)(el('chooseLocal').hidden?el('goal'):el('chooseLocal')).focus()
  else el('response').scrollIntoView({block:'center'})
 }
}
