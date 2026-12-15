// Keyboard-only workflow and automated accessibility checks in a fresh Chrome profile.
import {chromium} from 'playwright-core'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url)
const [passport,...partners]=process.argv.slice(2)
assert.equal(partners.length,2)
const browser=await chromium.launch({channel:'chrome',headless:true})
const context=await browser.newContext({reducedMotion:'reduce'})
await context.addInitScript({path:require.resolve('axe-core/axe.min.js')})
let issues=0
async function audit(page,label){
 const result=await page.evaluate(async()=>{
  const {violations,incomplete}=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})
  return {axe:window.axe.version,violations:violations.map(v=>[v.id,v.nodes.map(n=>n.target)]),review:incomplete.map(v=>v.id)}
 })
 console.log('axe',label,JSON.stringify(result))
 issues+=result.violations.length
}
async function reach(page,selector){
 await page.locator(selector).waitFor({state:'visible'})
 for(let i=0;i<45;i++){
  if(await page.locator(selector).evaluate(el=>document.activeElement===el))return
  await page.keyboard.press('Tab')
 }
 throw Error('Could not reach '+selector+' by pressing Tab')
}
async function enter(page,selector){
 await reach(page,selector)
 await page.keyboard.press('Enter')
}
async function layout(page){
 await page.setViewportSize({width:320,height:760})
 const width=await page.evaluate(()=>document.documentElement.scrollWidth)
 console.log('Reflow at 320 CSS px | measured width',width)
 if(width>320)issues++
 await page.setViewportSize({width:1280,height:800})
}
try{
 console.log('Chrome',browser.version(),'| source',process.env.SIWA_SOURCE_COMMIT)
 const page=await context.newPage()
 await page.goto(passport+'/')
 await page.waitForSelector('#save')
 await layout(page)
 await audit(page,'passport')
 await enter(page,'.skip')
 await page.waitForSelector('main:focus')
 await reach(page,'#large_targets')
 await page.keyboard.press('Space')
 assert.equal(await page.isChecked('#large_targets'),false)
 await page.keyboard.press('Space')
 await enter(page,'#save')
 await page.getByText('Saved on this device',{exact:true}).waitFor()
 console.log('PASS | keyboard skip link, toggle off/on, save')
 for(const url of partners){
  await page.goto(url+'/')
  await page.waitForSelector('#connect')
  await layout(page)
  await audit(page,url)
  await enter(page,'#connect')
  await page.waitForSelector('dialog[open]')
  await page.keyboard.press('Escape')
  await page.waitForSelector('#connect:focus')
  for(const decision of ['deny','allow']){
   await enter(page,'#connect')
   await page.waitForSelector('dialog[open]')
   if(decision==='deny')await audit(page,'connect')
   await reach(page,'#review')
   const popup=context.waitForEvent('page')
   await page.keyboard.press('Enter')
   const child=await popup
   await child.waitForSelector('#deny')
   if(decision==='allow'){
    await audit(child,'consent')
    await reach(child,'input[value="plain_language"]')
    await child.keyboard.press('Space')
   }
   await enter(child,'#'+decision)
   if(decision==='deny'){
    await page.getByText('Request declined. No changes made.').waitFor()
   }else{
    await page.waitForSelector('#undo:visible')
    await audit(page,'adapted '+url)
    await enter(page,'#inspect')
    await page.waitForSelector('#payload')
    assert.deepEqual(JSON.parse(await page.innerText('#payload')),{access_needs:{text_scale:1.25,large_targets:true}})
    await audit(page,'inspector')
    await page.keyboard.press('Escape')
    await page.waitForSelector('#inspect:focus')
    await page.keyboard.press('Shift+Tab')
    assert.ok(await page.locator('#undo:focus').count())
    await page.keyboard.press('Enter')
    await page.waitForSelector('#connect:focus')
    console.log('PASS | keyboard dialog, Escape, denial, selective consent, inspector, undo and focus return | '+url)
   }
  }
 }
 console.log('Automated findings and reflow failures:',issues)
 console.log('Automated scope only. Incomplete rules require human review. No screen reader or WCAG certification.')
 assert.equal(issues,0)
}finally{await browser.close()}
