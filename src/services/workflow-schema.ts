import {z} from 'zod'
const mime=z.enum(['image/jpeg','image/png','image/webp'])
const color=z.string().regex(/^#[0-9a-f]{6}$/i)
const positive=z.number().int().min(1).max(8192)
const image=z.strictObject({kind:z.literal('image'),mime,quality:z.number().min(.05).max(1),width:positive,height:positive,fit:z.enum(['contain','pad','crop']),background:color})
const target=z.strictObject({kind:z.literal('target'),mime,quality:z.number().min(.05).max(1),bytes:z.number().int().min(1).max(25_000_000),allowResize:z.boolean()})
const watermark=z.strictObject({kind:z.literal('watermark'),text:z.string().trim().min(1).max(200),color,opacity:z.number().min(0).max(1)})
const steps=z.discriminatedUnion('kind',[image,target,watermark,z.strictObject({kind:z.literal('clean')}),z.strictObject({kind:z.literal('verify-clean')}),z.strictObject({kind:z.literal('pdf-clean')}),z.strictObject({kind:z.literal('pdf-create')}),z.strictObject({kind:z.literal('text'),language:z.enum(['tur','eng','tur+eng']),ocrScans:z.boolean()}),z.strictObject({kind:z.literal('tidy-text'),join:z.boolean()})])
export type WorkflowStep=z.infer<typeof steps>
export const workflowSchema=z.strictObject({version:z.literal(1),id:z.string().min(1).max(80),name:z.string().trim().min(1).max(100),description:z.string().max(300),category:z.enum(['web','commerce','privacy','application','text','custom']),createdAt:z.number().int().nonnegative(),updatedAt:z.number().int().nonnegative(),type:z.enum(['system','user']),favorite:z.boolean(),input:z.enum(['image','pdf','document']),steps:z.array(steps).min(1).max(8),naming:z.strictObject({base:z.string().max(100),prefix:z.string().max(100),suffix:z.string().max(100),numbered:z.boolean()}),failure:z.literal('stop-file')})
export type Workflow=z.infer<typeof workflowSchema>
export type Kind='image'|'pdf'|'document'|'text'
export function outputKind(w:Workflow):Kind{
 let kind:Kind=w.input
 for(const step of w.steps){
 if(step.kind==='text'){if(kind!=='image'&&kind!=='pdf'&&kind!=='document')throw Error('incompatible-step');kind='text'}
 else if(step.kind==='tidy-text'){if(kind!=='text')throw Error('incompatible-step')}
 else if(step.kind==='pdf-clean'){if(kind!=='pdf')throw Error('incompatible-step')}
 else if(step.kind==='pdf-create'){if(kind!=='image')throw Error('incompatible-step');kind='pdf'}
 else if(kind!=='image')throw Error('incompatible-step')
 }
 if(w.steps.some(s=>s.kind==='clean'||s.kind==='verify-clean')&&kind!=='image')throw Error('privacy-output')
 return kind
}
export function validateWorkflow(value:unknown){const w=workflowSchema.parse(value);outputKind(w);return w}
const envelope=z.strictObject({format:z.literal('claudevizit-workflows'),version:z.literal(1),templates:z.array(workflowSchema).min(1).max(100)})
export function importWorkflows(text:string){if(new TextEncoder().encode(text).length>512*1024)throw Error('template-size');const parsed=envelope.parse(JSON.parse(text));if(new Set(parsed.templates.map(w=>w.id)).size!==parsed.templates.length)throw Error('duplicate-template');return parsed.templates.map(w=>{validateWorkflow(w);return {...w,type:'user' as const}})}
export function exportWorkflows(items:Workflow[]){return JSON.stringify({format:'claudevizit-workflows',version:1,templates:items.map(validateWorkflow)},null,2)}
const imageStep=(mime:'image/jpeg'|'image/png'|'image/webp',width:number,height:number,fit:'contain'|'pad'|'crop'='contain'):WorkflowStep=>({kind:'image',mime,quality:.8,width,height,fit,background:'#ffffff'})
const preset=(id:string,name:string,category:Workflow['category'],input:Workflow['input'],steps:WorkflowStep[],base=''):Workflow=>({version:1,id,name,description:({web:'Resize and encode web images; verify scoped metadata cleanup.',commerce:'Proportional product images with padding and consistent names.',privacy:'Verified fresh PNG without supported private metadata.',application:'Measured JPEG target; add single-file A4 PDF if needed.',text:'Image OCR and PDF text layer; optional scanned-page OCR.',custom:'',}[category]),category,createdAt:0,updatedAt:0,type:'system',favorite:false,input,steps,naming:{base,prefix:'',suffix:'',numbered:!!base},failure:'stop-file'})
export const workflowPresets:Workflow[]=[
 preset('web','Website images','web','image',[{kind:'clean'},imageStep('image/webp',1600,1600),{kind:'verify-clean'}],'web'),
 preset('commerce','Product images','commerce','image',[imageStep('image/jpeg',1200,1200,'pad')],'product'),
 preset('privacy','Private photo sharing','privacy','image',[{kind:'clean'},{kind:'verify-clean'}]),
 preset('application','Application documents','application','image',[{kind:'target',mime:'image/jpeg',quality:.8,bytes:500000,allowResize:true}],'document'),
 preset('text','Document text','text','document',[{kind:'text',language:'tur+eng',ocrScans:false},{kind:'tidy-text',join:false}]),
 preset('pdf-privacy','PDF metadata','privacy','pdf',[{kind:'pdf-clean'}])
]
export const userCopy=(w:Workflow):Workflow=>({...structuredClone(w),id:crypto.randomUUID(),type:'user',createdAt:Date.now(),updatedAt:Date.now()})
