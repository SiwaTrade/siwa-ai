import {spawnSync} from 'node:child_process'
import {writeFileSync} from 'node:fs'
for(const [file,args] of [['test-results.txt',['--test','--test-reporter=tap','test/policy.test.js']],['cognizant-results.txt',['check-cognizant.mjs']]]){
 const run=spawnSync(process.execPath,args,{encoding:'utf8',env:{...process.env,NO_COLOR:'1'}})
 if(run.error)throw run.error
 const text=run.stdout+run.stderr
 if(text.includes('\uFFFD'))throw Error('Broken UTF-8 detected')
 writeFileSync(file,text,'utf8')
 console.log(file,text.trim().split(/\r?\n/).slice(-8).join('\n'))
 if(run.status!==0)process.exitCode=1
}
