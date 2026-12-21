import {catalog} from './shop-catalog.mjs'

// This board only stores intent. A recipe still has to pass the final inventory check.
export const prepX=[125,350,586]
export const prepY=(p,i)=>p.items.length===1?177:p.items.length===2?[114,237][i]:54+246*i/(p.items.length-1)
export function newPrep(s,q){
  const plan=s.business.plan
  const resume=!q.trial&&plan?.id==='food'&&plan.index===q.index&&!!plan.custom===!!q.custom&&plan.packed
  const items=Object.keys(q.needs||catalog('food')[q.index].needs)
  return {
    items,packed:resume?[...plan.packed]:[],staged:!!(resume&&plan.staged),
    hold:'',hint:'',target:0,x:0,y:0,started:0,selected:0
  }
}
export function savePrep(s,q,p){
  if(q.trial||!s.business.shops.food)return
  s.business.plan={id:'food',index:q.index,custom:!!q.custom,needs:{...q.needs},packed:[...p.packed],staged:p.staged}
}
export function undoPrep(p){
  if(p.staged)p.staged=false
  else p.packed.pop()
  p.hold=p.hint=''
  p.target=0
  p.selected=Math.max(0,p.items.findIndex(k=>!p.packed.includes(k)))
}
const full=p=>p.packed.length===p.items.length
const next=p=>full(p)?'菜篮':p.items[p.selected]
export function prepHelp(p){
  if(p.staged)return '食材已经摆到灶边，可以开火了'
  if(p.hint)return p.hint
  if(p.hold)return '把'+p.hold+'放到'+(p.hold==='菜篮'?'右边的灶台':'中间的菜篮')
  if(full(p))return '拖着整只菜篮，放到右边的灶台'
  return '把左边的'+next(p)+'拖到中间的菜篮'
}
export function handlePrep(p,phase,x,y){
  if(phase==='cancel'){p.hold=p.hint='';return false}
  if(p.staged)return false
  if(phase==='start'){
    p.hold=p.hint=''
    if(x<236){
      const i=p.items.reduce((best,_,n)=>Math.abs(prepY(p,n)-y)<Math.abs(prepY(p,best)-y)?n:best,0)
      if(p.packed.includes(p.items[i]))p.hint='这份已经在篮里了。'
      else {p.selected=i;p.hold=p.items[i]}
    }else if(x<468){
      if(full(p))p.hold='菜篮'
      else p.hint='还差'+next(p)+'。先把它装进篮子。'
    }else p.hint=full(p)?'从中间拿起菜篮。':'从左边取食材。'
  }
  if(!p.hold)return false
  p.x=x;p.y=y
  if(phase!=='end')return false
  const basket=p.hold==='菜篮'
  const inZone=(basket?x>=468&&x<=740:x>=230&&x<468)&&y>=30&&y<=341
  if(inZone){
    if(basket)p.staged=true
    else p.packed.push(p.hold)
    p.selected=Math.max(0,p.items.findIndex(k=>!p.packed.includes(k)))
    p.target=full(p)?1:0
    p.hint=''
  }else p.hint=basket?'篮子放回来了，往右边的灶台拖。':'没放稳，从左边拿起来再往篮里放。'
  p.hold=''
  return inZone
}
export function prepKey(p,key){
  if(p.staged)return false
  p.hint=''
  if(['ArrowUp','ArrowDown','w','s'].includes(key)&&!p.hold&&!full(p)){
    const dir=['ArrowUp','w'].includes(key)?-1:1
    do p.selected=(p.selected+dir+p.items.length)%p.items.length
    while(p.packed.includes(p.items[p.selected]))
  }
  if(!p.hold)p.target=full(p)?1:0
  if(p.hold&&['ArrowLeft','ArrowRight','a','d'].includes(key)){
    p.target=Math.max(0,Math.min(2,p.target+(['ArrowLeft','a'].includes(key)?-1:1)))
    p.x=prepX[p.target];p.y=168
  }
  if(['e','Enter',' '].includes(key)){
    if(p.hold)return handlePrep(p,'end',prepX[p.target],169)
    handlePrep(p,'start',prepX[p.target],prepY(p,p.selected))
  }
  return false
}
