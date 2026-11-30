import {dateOffset,localInstant,type Follow} from './networking-contract'
const esc=(s:string)=>s.replaceAll('\\','\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/[;,]/g,'\\$&')
const utc=(d:Date)=>d.toISOString().replace(/[-:]|\.\d{3}/g,'')
const dateOnly=(s:string)=>s.replaceAll('-','')
function fold(line:string){let out='',count=0;for(const c of line){const n=new TextEncoder().encode(c).length;if(count+n>75){out+='\r\n ';count=1}out+=c;count+=n}return out}
export function calendarContent(f:Follow,name:string,now=new Date()){
  const start=f.time?localInstant(f.date,f.time):undefined
  const allDay=new Date(f.date+'T12:00:00')
  const dates=start?['DTSTART:'+utc(start),'DTEND:'+utc(new Date(start.getTime()+30*60000))]:['DTSTART;VALUE=DATE:'+dateOnly(f.date),'DTEND;VALUE=DATE:'+dateOnly(dateOffset(1,allDay))]
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Claudevizit//Follow-up//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+esc(f.id)+'@claudevizit.local','DTSTAMP:'+utc(now),...dates,'SUMMARY:'+esc(f.title+(name?' — '+name:'')),'DESCRIPTION:'+esc(f.note),'END:VEVENT','END:VCALENDAR',''].map(fold).join('\r\n')
}
export function calendarFile(f:Follow,name:string){return new File([calendarContent(f,name)],'claudevizit-follow-up-'+f.date+'.ics',{type:'text/calendar;charset=utf-8'})}
