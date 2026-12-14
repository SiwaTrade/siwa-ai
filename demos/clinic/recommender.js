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
export function loadModel(note,signal){
 signal.throwIfAborted()
 return new Promise((resolve,reject)=>{
  const worker=new Worker(new URL('./model-worker.js',import.meta.url),{type:'module'})
  let fail=reject
  function close(){
   worker.terminate()
   signal.removeEventListener('abort',cancel)
  }
  function cancel(){close();fail(Error('Model load stopped.'))}
  signal.addEventListener('abort',cancel,{once:true})
  worker.onerror=()=>{close();fail(Error('Could not load the model worker.'))}
  worker.onmessage=({data})=>{
   if(data.progress){note(data.progress);return}
   if(!data.ready){close();reject(Error(data.error||'Model load failed.'));return}
   resolve({close,score(index){
    signal.throwIfAborted()
    return new Promise((done,rejectScore)=>{
     fail=rejectScore
     worker.onmessage=({data})=>{
      if(!Object.hasOwn(choices,data.setting)||data.scores?.length!==6||!data.scores.every(Number.isFinite)){
       rejectScore(Error(data.error||'Invalid model response.'));return
      }
      done(data)
     }
     worker.postMessage(index)
    })
   }})
  }
  worker.postMessage('load')
 })
}
export function readChoice(result){
 const key=String(result).trim().replace(/^[\x60"']|[\x60"'.]$/g,'')
 if(!Object.hasOwn(choices,key))throw Error('No valid recommendation. No settings changed.')
 return key
}
