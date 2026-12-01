export type ContactField='name'|'tel'|'email'|'address'|'icon'
export type PhoneContact={name?:string[];tel?:string[];email?:string[];address?:{addressLine?:string[];city?:string;country?:string;postalCode?:string;region?:string}[];icon?:Blob[]}
export type ContactPicker={getProperties():Promise<string[]>;select(fields:ContactField[],options:{multiple:boolean}):Promise<PhoneContact[]>}
type BrowserNavigator=Navigator&{contacts?:ContactPicker;standalone?:boolean}
export function picker(n:BrowserNavigator=navigator,secure=globalThis.isSecureContext,topLevel=window.top===window.self){return secure&&topLevel&&typeof n.contacts?.select==='function'&&typeof n.contacts?.getProperties==='function'?n.contacts:undefined}
export async function pickerFields(api:ContactPicker){const fields=await api.getProperties();return (['name','tel','email','address'] as const).filter(f=>fields.includes(f))}
export function platformCapabilities(n:BrowserNavigator=navigator){
 const secure=globalThis.isSecureContext,standalone=window.matchMedia('(display-mode: standalone)').matches||n.standalone===true
 let fileShare=false,textShare=false
 try{fileShare=!!n.share&&!!n.canShare?.({files:[new File(['x'],'test.vcf',{type:'text/vcard'})]});textShare=!!n.share&&(!n.canShare||n.canShare({text:'test'}))}catch{/* permission policy */}
 return {secure,standalone,contactPicker:!!picker(n),fileShare,textShare,clipboard:secure&&typeof n.clipboard?.readText==='function',serviceWorker:!!n.serviceWorker?.controller,shareTarget:standalone&&!!n.serviceWorker?.controller?'unverified':'installation',fileHandling:'manual'} as const
}
