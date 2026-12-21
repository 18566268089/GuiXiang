// 每页只收当天亲手做过、看得到影响的事。镇报和原始流水另留在原处。
export function validBook(s){
 if(s.dawnMoney!==undefined&&(!Number.isSafeInteger(s.dawnMoney)||s.dawnMoney<0))return false
 const a=s.daybook
 return a===undefined||Array.isArray(a)&&a.length<=80&&a.every(r=>r&&typeof r==='object'&&
  Number.isInteger(r.day)&&r.day>=0&&r.day<=s.days&&['key','line','next'].every(k=>typeof r[k]==='string'&&r[k].length<=320))
}
export function record(s,key,line,next=''){
 if(!s||!line)return
 const a=s.daybook??=[]
 const row={day:s.days,key,line:String(line).trim().slice(0,320),next:String(next||'').trim().slice(0,320)}
 const idx=a.findIndex(r=>r.day===s.days&&r.key===key)
 if(idx>=0)a.splice(idx,1)
 a.unshift(row)
 if(a.length>80)a.length=80
 return row
}
export const today=s=>(s.daybook||[]).filter(a=>a.day===s.days)
export const lastLine=s=>s.journal[0]?.split('　').slice(1).join('　')||''
export function inTheMorning(s,lines){
 if(lines.length)record(s,'morning',lines.join(' '))
}
export function nightNote(s){
 const a=s.supper
 const notes=[]
 if(s.home.service)notes.push('手上的这份饭还没有交给客人。')
 if(a&&s.days===0){
  if(['waiting','carry'].includes(a.meal))notes.push('白梨会把饭扣好，留到明早。')
  if(a.meal==='wash')notes.push('不去水池的话，白梨会帮我收碗。')
  notes.push('司机明天发车，托人给我留了话。')
 }
 if(a?.walk==='bag'&&a.walkDay===s.days)notes.push('小桥说，明早把照片送到我家。')
 const t=s.thread
 if(t?.trial==='cover'&&t.away===s.days+1)notes.push('白梨明早去试工，我说了替她顾摊。')
 if(t?.trial==='decline'&&t.away===s.days+1)notes.push('我跟白梨说，明天抽不开身。她把歇业牌找了出来，说也让花歇一天。')
 if(t?.away===s.days&&t.stall==='closed'&&t.trial==='cover')notes.push('我还没去看摊。白梨明早坐车回来。')
 if(t?.dinner==='promise'&&t.due===s.days)notes.push('有人等我吃饭。来不及也可以先到老街回电话。')
 return notes
}
