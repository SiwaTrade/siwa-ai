import {registerActions as local} from '../public-actions.js'
export function registerActions(actions){local({register:def=>{if(def.name==='list_supported_settings'&&def.effect==='read')actions.register({...def,availability:'bridge',callerOrigins:['*']})}})}
