import {config} from './config.js'
import {fields,base,initial,select,active,scales,describe,terms,filterContext} from './policy.js'
import {connect,offer,register} from './siwa.js'
import {explain} from './glossary.js'
import {attachAssistant} from './assistant-ui.js'
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const main=$('main'),dialog=$('dialog'),key='siwa.passport.v1'
const [route,requester,nonce]=location.hash.slice(1).split('/')
const site=config.site
if(config.pages&&site==='passport'&&['clinic','pharmacy'].includes(route))location.replace(config.hosts[route]+'/')
const names={passport:'Siwa AI',clinic:'Taman Clinic',pharmacy:'Luma Pharmacy'}
const url=(s,page='')=>config.hosts[s]+'/#'+page
const icons={
 type:'M3 19 9 4l6 15M5 14h8M16 19l3-8 3 8m-5-3h4',
 touch:'M8 11V6a2 2 0 0 1 4 0v6l6 1a3 3 0 0 1 2 3l-1 5H9l-6-8q2-2 5 1v-3M4 8a6 6 0 0 1 12-2',
 text:'M4 5h16M4 10h10M4 15h8M4 20h6m4-3 2 2 5-6',
 layers:'m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
 motion:'M2 7h10a2.5 2.5 0 1 0-2-4M3 12h16a2.5 2.5 0 1 0-2-4M2 17h11a2.5 2.5 0 1 1-2 4',
 contrast:'M12 3a9 9 0 1 0 .01 0M12 3v18M15 5v14M18 7v10',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
 shield:'M12 2 3 6v6q0 6 9 10 9-4 9-10V6zM8 12l3 3 5-6',
 clinic:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
 pharmacy:'M5 11 12 4a5.65 5.65 0 1 1 8 8l-8 8a5.65 5.65 0 0 1-8-8zM8 8l8 8',
 check:'M4 12l5 5L20 6',calendar:'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18M8 15h2m4 0h2',
 globe:'M12 2a10 10 0 1 0 .01 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',
 close:'M5 5l14 14M5 19 19 5',eye:'M2 12Q12-3 22 12 12 27 2 12M12 9a3 3 0 1 0 .01 0',
 save:'M4 3h13l4 4v14H3V3zM7 3v7h9V3M8 21v-7h8v7',
 card:'M2 5h20v14H2zM6 10h3m-3 4h5m4-4h3m-3 4h3'
}
const i=k=>`<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${icons[k]}"/></svg>`
const badge=k=>`<span class="badge">${i(k)}</span>`
const logo=`<a class="brand" href="${url('passport')}"><img alt="" width="37" height="37" src="./mark.svg">Siwa AI</a>`
const privacy=`<h2>What stays private?</h2><p>Your passport is saved in this browser when you select Save. Siwa AI does not ask for a diagnosis, detect screen readers or infer a disability. It does not certify WCAG compliance.</p><p>Each demo requests permission separately. Only the display choices you check are shared. Those choices can still suggest personal needs. Undo restores the appearance but cannot recall a message already delivered.</p><p>Demo sites hold the settings in memory until reload. A local counter can offer help after repeated mistakes. It never leaves the page.</p>`
const previewNote=config.pages?'GitHub Pages preview - these three demos share an origin. Only use example settings.':''
let notifyTimer
function notify(msg){
 const toast=$('.toast');toast.hidden=false;toast.textContent=msg
 clearTimeout(notifyTimer);notifyTimer=setTimeout(()=>toast.hidden=true,4200)
}
function modal(title,html){
 dialog.innerHTML=`<div class="line"><h2 id="modalTitle">${title}</h2><button class="quiet" aria-label="Close" id="close">${i('close')}</button></div>${html}`
 $('#close').onclick=()=>dialog.close();dialog.showModal()
}
function read(){
 try{const raw=localStorage.getItem(key);return raw?{...base,...select(JSON.parse(raw))}:null}catch{return null}
}
function header(page){
 const nav=[['','Passport'],['sites','Demo sites'],['privacy','Privacy']]
 $('header').innerHTML=`<div class="wrap bar">${logo}<nav aria-label="Main">${nav.map(([slug,label])=>`<a href="${url('passport',slug)}" ${page===slug?'aria-current="page"':''}>${label}</a>`).join('')}</nav><span class="device">${i('lock')} On this device</span></div>`
}
function head(title,sub){return `<div class="intro"><h1>${title}</h1><p>${sub}</p></div>`}
function destinations(){
 return `<div class="destinations">${['clinic','pharmacy'].map(n=>`<a href="${url(n)}" class="destination ${n}">${badge(n)}<div><strong>${names[n]}</strong><small>${n==='clinic'?'Book a visit':'Schedule pickup'}</small></div></a>`).join('')}</div>`
}
function banner(){
 const lines=Array.from({length:27},(_,j)=>`<path d="M 0 ${180-j*2} C 110 ${250-j*4},210 ${-80+j*5},315 ${35+j*3} S 460 ${170-j*5},560 ${10-j*2}"/>`).join('')
 return `<div class="art"><svg viewBox="0 0 530 160" preserveAspectRatio="none" aria-hidden="true"><g stroke="white" stroke-width="1.05" fill="none" opacity=".42">${lines}</g></svg><div class="paperIcon">${i('globe')}</div><span>Siwa AI</span><b>Access Passport</b><small id="count"></small></div>`
}
function passport(){
 header('')
 let prefs=read()||{...initial}
 const toggles=Object.keys(fields).slice(1).map(k=>{
  const [label,help,icon]=fields[k]
  return `<label class="row" for="${k}">${badge(icon)}<span class="grow"><strong>${label}</strong><small id="d-${k}">${help}</small></span><input type="checkbox" role="switch" id="${k}" aria-label="${label}" aria-describedby="d-${k}"></label>`
 }).join('')
 main.innerHTML=head('Your access passport','Save your preferences once in this browser. Choose what to share with each site. No diagnosis or API key required.')+`<div class="grid"><section class="box settings"><div class="line"><h2>Preferences</h2><button id="reset" class="quiet">Reset</button></div>
 <div class="size"><div class="line">${badge('type')}<label for="scale" class="grow"><strong>Text size</strong></label><output for="scale" id="percent"></output></div><div class="range"><span aria-hidden="true">A</span><input id="scale" type="range" min="0" max="4" step="1"><b aria-hidden="true">A</b></div></div>
 ${toggles}<div class="savebar"><button id="save" class="primary">${i('save')} Save passport</button><span id="status"></span></div></section>
 <aside><section class="box sample">${banner()}<div class="sampleBody"><div class="line"><h2>Live preview</h2><span class="eyebrow">${i('clinic')} Clinic</span></div><div id="sample" class="adaptive"></div></div></section>
 <section class="try"><h2>Try your passport</h2>${destinations()}</section></aside></div>`
 let index=0,selected=0
 function draw(){
  const sample=$('#sample')
  register(sample,()=>{}).dispatch('apply',prefs)
  const step=prefs.step_by_step
  sample.innerHTML=`<h3>${prefs.plain_language?'Book a visit':'Schedule a consultation'}</h3>
  <p>${step?(index?'Step 2 of 2 · Review':'Step 1 of 2 · Time'):(prefs.plain_language?'Choose a time for Monday.':'Select an available slot for Monday.')}</p>
  ${index?`<p>Monday · ${['9:00 AM','10:30 AM','2:00 PM'][selected]}</p>`:`<div class="choices">${['9:00 AM','10:30 AM','2:00 PM'].map((v,j)=>`<button aria-pressed="${selected===j}" data-j="${j}">${v}</button>`).join('')}</div>`}
  ${step?`<button class="primary full" id="previewNext">${index?'Back':'Continue'}</button>`:''}`
  all('[data-j]').forEach(btn=>btn.onclick=()=>{selected=Number(btn.dataset.j);all('[data-j]').forEach(b=>b.setAttribute('aria-pressed',b===btn))})
  if($('#previewNext'))$('#previewNext').onclick=()=>{index=1-index;draw();$('#previewNext').focus()}
 }
 function sync(){
  $('#percent').textContent=describe('text_scale',prefs.text_scale)
  $('#scale').value=scales.indexOf(prefs.text_scale)
  $('#scale').setAttribute('aria-valuetext',$('#percent').textContent)
  all('[role=switch]').forEach(el=>el.checked=prefs[el.id])
  $('#count').textContent=active(prefs).length+' of 6 preferences active'
  $('#status').textContent=JSON.stringify(read())===JSON.stringify(prefs)?'Saved on this device':'Unsaved changes'
  index=0;draw()
 }
 attachAssistant($('aside'),patch=>{prefs={...prefs,...patch};sync();$('#sample').scrollIntoView({block:'nearest'})})
 $('#scale').oninput=e=>{prefs.text_scale=scales[e.target.value];sync()}
 all('[role=switch]').forEach(el=>el.onchange=()=>{prefs[el.id]=el.checked;sync()})
 $('#reset').onclick=()=>{prefs={...base};sync();notify('Defaults restored in the preview. Save to keep them.')}
 $('#save').onclick=async e=>{
  const button=e.currentTarget;button.disabled=true
  const snapshot={...prefs}
  try{
   const plan=select(snapshot)
   localStorage.setItem(key,JSON.stringify({...base,...plan}));sync()
   notify('Passport saved. Choose a demo site to try it.')
  }catch{notify('Could not save. Check browser storage.')}
  finally{button.disabled=false}
 }
 sync()
}
function other(page){
 header(page)
 if(page==='sites')main.innerHTML=head('Demo sites','Try a fictional task. Each site asks separately before receiving your preferences.')+`<div class="box content"><h2>${read()?'Your passport is ready':'Save your passport first'}</h2>${destinations()}<p>Choose “Use Siwa AI” on either site, review the request and select which changes to share. You can undo them at any time.</p><a href="${url('passport')}">Edit passport</a></div>`
 else {
  main.innerHTML=head('Privacy controls','You decide what each site receives.')+`<section class="box content">${privacy}<h2>Test the filter</h2><p>Run a synthetic example with two extra fields. This test stays on this page.</p><button id="test">Run privacy test</button><pre id="result" aria-live="polite" hidden></pre><hr><button id="delete">Delete saved passport</button></section>`
  $('#test').onclick=()=>{
   const fake={access_needs:{text_scale:1.5,large_targets:true,diagnosis:'fixture'},history:'fixture'}
   const out=filterContext(fake,['access_needs'])
   $('#result').hidden=false;$('#result').textContent='Synthetic input\n'+JSON.stringify(fake,null,2)+'\n\nAllowed output\n'+JSON.stringify(out,null,2)
  }
  $('#delete').onclick=()=>{
   modal('Delete passport?','<p>This removes your saved preferences from this browser.</p><button class="primary" id="confirm">Delete passport</button>')
   $('#confirm').onclick=()=>{try{localStorage.removeItem(key);dialog.close();notify('Saved passport deleted.')}catch{notify('Storage unavailable.')}}
  }
 }
}
function consent(){
 $('header').innerHTML=`<div class="wrap bar">${logo}</div>`
 main.innerHTML='<h1>Waiting for a verified request</h1><p>Close this window if you did not start a connection.</p>'
 offer(requester,nonce,(origin,send)=>{
  const prefs=read(),keys=active(prefs||{})
  main.innerHTML=`<section class="box content"><h1>${prefs?'Share preferences?':'No passport yet'}</h1><p><strong>${names[requester]}</strong><br>${origin}</p>
  <p>${prefs?'Select what this site can use until reload. Other settings stay here. A separate prompt asks before a peer network can use these choices.':'Save your passport in Siwa AI, then reconnect.'}</p>
  ${keys.map(k=>`<label class="permission"><input type="checkbox" value="${k}" checked>${fields[k][0]} · ${describe(k,prefs[k])}</label>`).join('')}
  ${prefs&&!keys.length?'<p>You have no active changes to share.</p>':''}
  <div class="actions"><button id="deny">Decline</button>${keys.length?'<button id="allow" class="primary">Share selected</button>':''}</div></section>`
  $('#deny').onclick=()=>send(null)
  if($('#allow')){
   const chosen=()=>all('.permission input:checked').map(b=>b.value)
   all('.permission input').forEach(b=>b.onchange=()=>$('#allow').disabled=!chosen().length)
   $('#allow').onclick=()=>send(select(prefs,chosen()))
  }
 })
}
if(route==='allow'&&site==='passport')consent()
else if(site==='passport'&&['sites','privacy'].includes(route))other(route)
else if(site==='passport')passport()
else partner()
if(previewNote)main.insertAdjacentHTML('beforeend',`<footer>${previewNote}</footer>`)
if(/^[a-f0-9]{40}$/.test(config.revision)){
 const footer=document.createElement('footer')
 const link=document.createElement('a')
 link.href='https://github.com/SiwaTrade/siwa-ai/tree/'+config.revision
 link.textContent='Source '+config.revision.slice(0,10)
 link.rel='noreferrer'
 footer.append('Siwa AI · ',link)
 main.after(footer)
}
$('.skip').onclick=e=>{e.preventDefault();main.focus()}
window.addEventListener('hashchange',()=>{if(location.hash!=='#main')location.reload()})
function partner(){
 const clinic=site==='clinic',otherSite=clinic?'pharmacy':'clinic'
 document.body.className=site
 document.title=names[site]+' · Siwa AI demo'
 $('header').innerHTML=`<div class="wrap bar"><a class="brand" href="${url(site)}">${badge(site)}${names[site]}</a><a href="${url('passport')}">Siwa AI passport</a></div>`
 main.innerHTML=head(clinic?'Book a visit':'Plan a pickup','Fictional demo · No personal details, real orders or appointments.')+`<div class="grid partner">
 <div><div id="hint" role="status"></div><section class="box content adaptive" id="task"></section></div>
 <aside><section class="box content"><div class="line">${logo}</div><p id="info" role="status">Choose which settings to share with ${names[site]}. Review what arrived in the Privacy inspector.</p>
 <button id="connect" class="primary full">Use Siwa AI</button><button class="full" id="undo" hidden>Undo changes</button>
 <button id="inspect" class="full">${i('shield')} Privacy inspector</button>
 <p class="note" id="summary" aria-live="polite">No preferences received.</p></section>
 <a class="destination ${otherSite}" href="${url(otherSite)}">${badge(otherSite)}<div><strong>Try ${names[otherSite]}</strong><small>Separate permission request</small></div></a>
 <section class="box content"><h2>Word help</h2><p>Explain an Indonesian form label.</p><div class="actions"><button id="nik">NIK</button><button id="faskes">Faskes</button></div><p id="meaning" aria-live="polite"></p></section></aside></div>`
 let settings=base,step=0,done=false,misses=0,offered=false,received=null,grant=null,pending=false
 const choices=[null,null],trace=[],privateLog=[]
 const task=$('#task'),events=s=>trace.push(s)
 const labels=clinic?['eligibility','consultation']:['location','collection']
 const options=[clinic?['New visitor','Returning visitor']:['Menteng','Senayan'],['9:00 AM','10:30 AM','2:00 PM']]
 const sdk=register(task,state=>{settings=state;step=0;render()})
 function render(focus=false){
  const split=settings.step_by_step
  const stage=done?'Demo complete':split?'Step '+(step+1)+' of 2':clinic?'Visit details':'Pickup details'
  const groups=labels.map((term,j)=>{
   if(split&&step!==j)return ''
   return `<fieldset><legend>${terms[term][settings.plain_language?1:0]}</legend><div class="choices">${options[j].map(text=>`<button data-group="${j}" aria-pressed="${choices[j]===text}">${text}</button>`).join('')}</div></fieldset>`
  }).join('')
  task.innerHTML=`<span class="eyebrow">${i('calendar')} Monday, 4 January 2027</span><h2 tabindex="-1" id="stage">${stage}</h2>
  ${done?`<p>${choices.join(' · ')}</p><p>This was a practice task. Nothing was submitted.</p><button id="again">Start over</button>`:`${groups}<p role="alert" id="error"></p><div class="actions">${split&&step?'<button id="back">Back</button>':''}<button class="primary" id="next">${split&&!step?'Continue':'Finish demo'}</button></div>`}`
  if(focus)$('#stage').focus()
  if(done){$('#again').onclick=()=>{choices.fill(null);step=0;done=false;render(true)};return}
  all('[data-group]').forEach(b=>b.onclick=()=>{
   choices[b.dataset.group]=b.textContent
   all('[data-group]').filter(o=>o.dataset.group===b.dataset.group).forEach(o=>o.setAttribute('aria-pressed',o===b))
   $('#error').textContent=''
  })
  if($('#back'))$('#back').onclick=()=>{step=0;render(true)}
  $('#next').onclick=()=>{
   const missing=split?(choices[step]? -1:step):choices.indexOf(null)
   if(missing>=0){
    $('#error').textContent='Please choose '+(missing?'a time.':clinic?'a visitor type.':'a pharmacy.')
    $('[data-group="'+missing+'"]').focus()
    if(++misses>=2&&!offered&&!split){
     offered=true
     $('#hint').innerHTML='<div class="box content"><strong>Try one step at a time?</strong><p>Two attempts were missing a selection. This change stays on this page.</p><div class="actions"><button id="simplify">Try it</button><button id="dismiss">No thanks</button></div></div>'
     $('#simplify').onclick=()=>{$('#hint').innerHTML='';sdk.dispatch('apply',{...settings,step_by_step:true});$('#undo').hidden=false;$('#stage').focus();events('User accepted local step mode')}
     $('#dismiss').onclick=()=>{$('#hint').innerHTML='';$('#stage').focus()}
    }
    return
   }
   if(split&&!step)step=1
   else done=true
   render(true)
  }
 }
 render()
 const showAssistant=attachAssistant($('aside'),patch=>{sdk.dispatch('apply',{...settings,...patch});$('#undo').hidden=false;events('User accepted model suggestion');$('#stage').focus()},
  ()=>grant,line=>{
   if(line.startsWith('Caller sly_data'))privateLog.splice(3)
   privateLog.push(line)
   if(dialog.open&&$('#proof'))$('#proof').textContent=privateLog.slice(-10).join('\n')
  })
 $('#connect').onclick=()=>{
  if(pending)return
  modal('Connect to Siwa AI?',`<p>Open <strong>${config.hosts.passport}</strong> to review display preferences for ${names[site]}.</p><p>Only the settings you approve will be sent. You can undo the display changes. Sharing does not start a model.</p><div class="actions"><button id="cancel">Cancel</button><button id="review" class="primary">Review settings</button></div>`)
  $('#cancel').onclick=()=>dialog.close()
  $('#review').onclick=async()=>{
   let checking=false
   dialog.close();pending=true;$('#connect').disabled=true
   if(grant)privateLog.push('New review started. Previous context disabled.')
   grant=null
   $('#info').textContent='Waiting for the passport window…'
   try{
    const plan=await connect(site,events)
    if(!plan){events('Declined · no settings shared');$('#info').textContent='Request declined. No changes made.';return}
    checking=true
    received=plan
    privateLog.length=0
    privateLog.push('Display choices received. Checking this site’s published policy.')
    const {prepareSharing}=await import('./permission.js')
    grant=await prepareSharing(plan)
    privateLog.splice(0,privateLog.length,'Local rule | '+site+' → access_needs allowed','Local rule | health_notes excluded (synthetic)','A separate permission controls each peer run.')
    sdk.dispatch('apply',grant);$('#hint').innerHTML='';$('#undo').hidden=false
    $('#info').textContent='Your selected preferences are active.'
    const count=Object.keys(plan).length
    $('#summary').textContent=count+(count===1?' preference':' preferences')+' received on the last approval.'
    $('#stage').focus()
   }catch(err){
    if(checking){
     grant=null
     privateLog.splice(0,privateLog.length,'Policy unavailable or unexpected. Nothing applied or passed to an agent.')
     $('#info').textContent='Could not verify the display policy. No new settings applied. Try again.'
    }else $('#info').textContent='Connection stopped. '+err.message
   }
   finally{pending=false;$('#connect').disabled=false;if(document.activeElement===document.body)$('#connect').focus()}
  }
 }
 $('#undo').onclick=()=>{
  if(grant)privateLog.push('Undo cleared the context for future agent runs.')
  grant=null
  sdk.dispatch('undo');events('Restored previous display')
  $('#undo').hidden=!active(settings).length
  $('#info').textContent='Previous display restored.';$('#connect').focus()
 }
 $('#inspect').onclick=()=>{
  modal('Privacy inspector',`<p>Last approved settings via postMessage</p><pre id="payload"></pre><p>Undo restores the display. This receipt stays until reload.</p><h3>Agent privacy · sly_data</h3><p>The site adds a synthetic health_notes field to check its rule. No health information is requested. The peer runs here only with your permission.</p><pre id="proof" aria-live="polite"></pre><button id="inspectAgent" hidden>Try the agent check</button><h3>Execution log</h3><pre id="trace"></pre><p>Origin · ${location.origin}</p>`)
  $('#payload').textContent=received?JSON.stringify({access_needs:received},null,2):'No settings received.'
  $('#proof').textContent=privateLog.slice(-10).join('\n')||'No approved context. No agent handoff to inspect.'
  $('#inspectAgent').hidden=!grant
  $('#inspectAgent').onclick=()=>{dialog.close();showAssistant()}
  $('#trace').textContent=trace.slice(-20).join('\n')||'No calls yet.'
 }
 for(const term of ['NIK','faskes'])$('#'+term.toLowerCase()).onclick=async()=>{
   $('#meaning').textContent='Checking wording…'
   const result=await explain(term)
   $('#meaning').textContent=terms[term][0]+' — '+result.text+' · '+result.source
 }
}
