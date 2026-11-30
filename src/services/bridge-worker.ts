import {readBridgeFile} from './bridge-reader'
self.onmessage=async(event:MessageEvent<File>)=>{
  try{self.postMessage({ok:true,input:await readBridgeFile(event.data)})}
  catch(error){self.postMessage({ok:false,error:error instanceof Error&&['file-size','file-format','record-limit','field-limit','xlsx-limit'].includes(error.message)?error.message:'invalid-file'})}
}
