import {seal,unseal} from './vault-crypto'
import {decodePayload,encodePayload,validatePayload} from './vault-format'
type Request={action:'seal';payload:unknown;password:string}|{action:'open';file:File;password:string}
self.onmessage=async(event:MessageEvent<Request>)=>{
 const input=event.data
 const progress=(stage:string)=>self.postMessage({stage})
 try{
  if(input.action==='seal'){const plain=encodePayload(input.payload);try{validatePayload(input.payload);const blob=await seal(plain,input.password,progress);self.postMessage({ok:true,blob,originalSize:plain.length})}finally{plain.fill(0)}}
  else{const plain=await unseal(input.file,input.password,progress);try{self.postMessage({ok:true,decoded:decodePayload(plain)})}finally{plain.fill(0)}}
 }catch(error){self.postMessage({ok:false,error:error instanceof Error&&['size','format','authentication','password'].includes(error.message)?error.message:'format'})}
}
