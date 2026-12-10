// Geometry contract from DuayenPDF Study 2036cef (normalized page coordinates).
export type Region={page:number;x:number;y:number;w:number;h:number;number?:number;test?:string;shared?:true;choiceCount?:4|5}
export type Letter='A'|'B'|'C'|'D'|'E'
export type QuestionDraft={id:string;regions:Region[];sourceNumber:number;section:string;sourceTest?:string;choiceCount:4|5;answer:Letter|'';reviewed:boolean}
