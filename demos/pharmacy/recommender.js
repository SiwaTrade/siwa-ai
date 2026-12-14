export const goals=[
 'The buttons are too small to tap. I need bigger buttons.',
 'The words are confusing. I need simpler words.',
 'I get lost in long forms. Show one step at a time.',
 'Small print is hard to read. I need larger text.',
 'The animations distract me. I want less movement.',
 'The text looks faint. I need more contrast.'
]
export const choices={
 large_targets:'Bigger buttons for tapping',
 plain_language:'Simpler words',
 step_by_step:'One step at a time',
 text_scale:'Larger text for reading',
 reduced_motion:'Less movement and animation',
 high_contrast:'More contrast'
}
export function infer(index,note,signal){
 if(!Number.isInteger(index)||!goals[index])throw Error('Use a listed goal.')
 return new Promise((resolve,reject)=>{
  const worker=new Worker(new URL('./model-worker.js',import.meta.url),{type:'module'})
  const finish=(error,result)=>{
   worker.terminate()
   signal.removeEventListener('abort',cancel)
   if(error)reject(error)
   else resolve(result)
  }
  const cancel=()=>finish(Error('Stopped'))
  signal.addEventListener('abort',cancel,{once:true})
  worker.onerror=()=>finish(Error('Could not load the model worker.'))
  worker.onmessage=({data})=>{
   if(data.progress){note(data.progress);return}
   if(!Object.hasOwn(choices,data.setting)||data.scores?.length!==6||!data.scores.every(Number.isFinite)){
    finish(Error(data.error||'Model output unavailable.'));return
   }
   finish(null,data)
  }
  worker.postMessage(index)
 })
}
export function readChoice(result){
 const key=String(result).trim().replace(/^[\x60"']|[\x60"'.]$/g,'')
 if(!Object.hasOwn(choices,key))throw Error('No valid recommendation. No settings changed.')
 return key
}
