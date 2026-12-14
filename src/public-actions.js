// Site-owned read only. No user preference, stored profile or form is read.
import {fields} from './policy.js'
export function registerActions(actions){
 actions.register({name:'list_supported_settings',description:'List supported display setting names only.',
  effect:'read',inputSchema:{type:'object',properties:{},additionalProperties:false},
  execute:()=>({supported:Object.keys(fields)})})
}
