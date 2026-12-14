// A closed vocabulary. No arbitrary strings, identifiers or nested objects.
export const fields = {
  text_scale: ['Text size','Choose a comfortable reading size.','type'],
  large_targets: ['Larger buttons','Give taps and clicks more room.','touch'],
  plain_language: ['Plain language','Use familiar words for complex labels.','text'],
  step_by_step: ['One step at a time','Break longer forms into short steps.','layers'],
  reduced_motion: ['Reduce motion','Limit transitions and animation.','motion'],
  high_contrast: ['High contrast','Make text and borders stand out.','contrast']
}
export const base = Object.freeze({text_scale:1,large_targets:false,plain_language:false,step_by_step:false,reduced_motion:false,high_contrast:false})
export const initial = {...base,text_scale:1.25,large_targets:true,plain_language:true}
export const scales=[1,1.25,1.5,1.75,2]
export function select(data,keys=Object.keys(fields)){
 const out={}
 if(data && typeof data==='object' && !Array.isArray(data)){
   for(const k of Object.keys(fields)){
     if(!keys.includes(k)||!Object.hasOwn(data,k))continue
     if(k==='text_scale'?scales.includes(data[k]):typeof data[k]==='boolean')out[k]=data[k]
   }
 }
 return out
}
export function filterContext(sly,allow,fieldsAllowed){
 if(!allow.includes('access_needs'))return {}
 return {access_needs:select(sly?.access_needs,fieldsAllowed)}
}
export function validMessage(e,source,origin,nonce,type) {
 return !!source && e.source===source && e.origin===origin && /^[0-9a-f-]{36}$/.test(nonce) &&
   e.data?.id===nonce && e.data?.type===type
}
export function active(data){return Object.keys(select(data)).filter(k=>data[k]!==base[k])}
export function describe(k,v){return k==='text_scale'?Math.round(v*100)+'%':v?'On':'Off'}
export const terms={
 eligibility:['Verify eligibility','Check if you can book','See if you can book'],
 consultation:['Select a consultation slot','Pick a visit time','Choose a visit time'],
 collection:['Select a collection window','Pick a pickup time','Choose a pickup time'],
 location:['Designate a dispensing site','Choose a pharmacy','Pick a pharmacy'],
 NIK:['NIK','Indonesian identification number','Your Indonesian ID number'],
 faskes:['Faskes','Health care facility','A place to get health care']
}
export function checkedRewrite(term,candidate){
 const options=terms[term]
 if(!Array.isArray(options))throw Error('Unsupported phrase')
 return options.slice(1).includes(candidate)?candidate:options[1]
}
