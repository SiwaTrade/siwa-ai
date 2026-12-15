// Extra checks for the scenario described in DEVPOST.md. No provider key.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {PNG} from 'pngjs'
const [passport,clinic,pharmacy]=process.argv.slice(2)
const browser=await chromium.launch({channel:'chrome',headless:true})
const context=await browser.newContext({deviceScaleFactor:1})
const requests=new Set()
context.on('request',r=>{if(r.method()!=='GET'||![passport,clinic,pharmacy].includes(new URL(r.url()).origin))requests.add(r.method()+' '+new URL(r.url()).origin)})
const page=await context.newPage()
const problems=[]
const luminance=rgb=>rgb.map(c=>c/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,n,i)=>s+n*[.2126,.7152,.0722][i],0)
function contrast(a,b){
 const [lo,hi]=[luminance(a),luminance(b)].sort((a,b)=>a-b)
 return (hi+.05)/(lo+.05)
}
async function solid(scope,tag){
 const pairs=await scope.evaluate(el=>[...el.querySelectorAll('h2,h3,p,pre,button')].filter(t=>t.getClientRects().length).map(t=>{
  let node=t
  while(node&&getComputedStyle(node).backgroundColor==='rgba(0, 0, 0, 0)')node=node.parentElement
  return [getComputedStyle(t).color,getComputedStyle(node).backgroundColor].map(s=>s.match(/\d+/g).map(Number).slice(0,3))
 }))
 assert.ok(pairs.length)
 const min=Math.min(...pairs.map(([a,b])=>contrast(a,b)))
 console.log(tag,'minimum CSS text contrast among '+pairs.length+' visible headings, paragraphs, buttons or preformatted blocks:',min.toFixed(2))
 if(min<4.5)problems.push(tag)
}
async function banner(width){
 await page.setViewportSize({width,height:860})
 const art=page.locator('.art')
 const before=PNG.sync.read(await art.screenshot())
 // A screenshot stylesheet is ignored by the deployed content policy.
 // Hide only the letters in the isolated measurement page, preserving layout.
 const lettering=art.locator(':scope > span, :scope > b, :scope > small')
 assert.equal(await lettering.count(),3)
 await lettering.evaluateAll(nodes=>nodes.forEach(n=>n.style.visibility='hidden'))
 assert.ok(await lettering.first().isHidden())
 const behind=PNG.sync.read(await art.screenshot())
 await lettering.evaluateAll(nodes=>nodes.forEach(n=>n.style.removeProperty('visibility')))
 const spans=await art.evaluate(el=>{
  const rect=el.getBoundingClientRect()
  return [...el.querySelectorAll(':scope>span,:scope>b,:scope>small')].map(t=>{
   const b=t.getBoundingClientRect()
   return {start:b.top-rect.top,end:b.bottom-rect.top,name:t.tagName}
  })
 })
 assert.equal(before.width,behind.width)
 for(const {start,end,name} of spans){
  let min=22,pixels=0
  for(let y=Math.ceil(start);y<Math.floor(end);y++)for(let x=0;x<before.width;x++){
   const i=(y*before.width+x)*4
   if(before.data[i]-behind.data[i]<45)continue
   const rgb=Array.from(behind.data.slice(i,i+3))
   min=Math.min(min,contrast([255,255,255],rgb))
   pixels++
  }
  assert.ok(pixels>0,'No foreground samples for '+name+' at '+width)
  console.log('Banner '+width+'px '+name+' minimum sampled white text contrast '+min.toFixed(2)+' from '+pixels+' ink pixels')
  if(min<(name==='B'?3:4.5))problems.push('banner '+width+' '+name)
 }
}
async function popup(){
 await page.click('#connect')
 await solid(page.locator('dialog[open]'),'Connection dialog')
 const pending=context.waitForEvent('page')
 await page.click('#review')
 const w=await pending
 await w.waitForSelector('#deny')
 return w
}
try{
 console.log('Chrome',browser.version(),'| browser measurements of selected elements at default zoom, DPR 1')
 await page.goto(passport+'/')
 await page.waitForSelector('#save')
 await page.evaluate(()=>document.fonts.ready)
 for(const width of [1280,640,375,320]){
  try{await banner(width)}catch(e){problems.push('Measurement failed at '+width+' '+e.message);console.log(e.message)}
 }
 await page.setViewportSize({width:1280,height:800})
 await page.click('#save')
 await page.getByText('Saved on this device',{exact:true}).waitFor()
 for(const site of [clinic,pharmacy]){
  await page.goto(site+'/')
  await page.waitForSelector('#connect')
  if(site===clinic){
   const closed=await popup()
   await closed.close()
   await page.getByText(/Window closed. No settings received/).waitFor()
   assert.equal(await page.isVisible('#undo'),false)
   assert.equal(await page.isEnabled('#connect'),true)
   console.log('PASS | closing permission window shares nothing and allows a retry')
  }
  const child=await popup()
  for(const f of ['text_scale','large_targets','plain_language'])await child.uncheck('input[value="'+f+'"]')
  assert.ok(await child.isDisabled('#allow'))
  for(const f of site===clinic?['text_scale','large_targets']:['plain_language'])await child.check('input[value="'+f+'"]')
  await child.click('#allow')
  await page.waitForSelector('#undo:visible')
  await page.click('#inspect')
  await solid(page.locator('dialog[open]'),'Inspector')
  const payload=JSON.parse(await page.innerText('#payload'))
  assert.deepEqual(payload,{access_needs:site===clinic?{text_scale:1.25,large_targets:true}:{plain_language:true}})
  console.log('PASS |',site,'empty selection disabled, approved',JSON.stringify(payload))
  await page.click('#close')
  if(site===pharmacy)assert.equal(await page.locator('legend').first().innerText(),'Choose a pharmacy')
  else assert.ok(await page.locator('#task[data-large_targets][data-scale="1.25"]').count())
  await page.reload()
  await page.waitForSelector('#connect')
  assert.equal(await page.isVisible('#undo'),false)
  await page.click('#inspect')
  assert.equal(await page.innerText('#payload'),'No settings received.')
  await page.click('#close')
  await page.click('#next')
  await page.click('#next')
  await page.waitForSelector('#simplify')
  assert.equal(await page.locator('fieldset').count(),2)
  await page.click('#simplify')
  assert.equal(await page.locator('fieldset').count(),1)
  for(const i of [0,1]){
   await page.locator('[data-group="'+i+'"]').first().click()
   await page.click('#next')
  }
  await page.getByText('This was a practice task. Nothing was submitted.').waitFor()
  console.log('PASS | reload clears receipt and changes, two missed choices prompt an offer, accepted step view finishes the practice task')
 }
 assert.deepEqual([...requests],[])
 console.log('PASS | only GET requests to the three demo origins were observed throughout this scenario')
 console.log('Selected contrast checks requiring attention',JSON.stringify(problems))
 console.log('These samples do not cover every style, image, interaction, viewport, zoom level or assistive technology.')
 assert.deepEqual(problems,[])
}finally{await browser.close()}
