import {catalog,COLS,ROWS,walls,floors,opening} from '../../data/fitout.mjs'
import {validLayout} from './fitout-layout.mjs'

const types=Object.keys(catalog)
const oldCols=20,oldRows=11
export const layoutVersion=2
function counts(items){
  const totals={}
  for(const {type} of items)totals[type]=(totals[type]??0)+1
  return totals
}
const initial=counts(opening())
const owned=(bought,type)=>(initial[type]??0)+(bought?.[type]??0)
const finish=(index,choices)=>Number.isInteger(index)&&index>=0&&index<choices.length
export function validDraft(draft,cols=COLS,rows=ROWS){
  return finish(draft?.wall,walls)&&finish(draft?.floor,floors)&&validLayout(draft.items,cols,rows)
}

// 存档只记实际添置过的数量和历史支出。收纳数始终用持有数减已摆放数得到，
// 这样换摆件、撤销和载入旧档都不会凭空多出一件，也不按新价格重算旧账。
export function validFitout(value,capital){
  const old=value?.grid===undefined
  if(!old&&value.grid!==layoutVersion)return false
  const cols=old?oldCols:COLS,rows=old?oldRows:ROWS
  if(!validDraft(value,cols,rows))return false
  const {bought,spent,items}=value
  if(!bought||typeof bought!=='object'||Array.isArray(bought)||
    !Number.isSafeInteger(spent)||spent<0||spent>=capital)return false
  let total=0
  for(const [type,n] of Object.entries(bought)){
    if(!Object.hasOwn(catalog,type)||!Number.isInteger(n)||n<1||n>cols*rows)return false
    total+=n
  }
  if(!!total!==!!spent||total>spent)return false
  return Object.entries(counts(items)).every(([type,n])=>n<=owned(bought,type))
}

// 在旧边界、旧门口和产权都通过校验后移动整间店。两侧等宽拓展，后墙位置不变。
export function expandFitout(shop){
  const saved=shop.fitout
  if(!saved||saved.grid!==undefined)return
  const offset=(COLS-oldCols)/2
  shop.fitout={...saved,grid:layoutVersion,items:saved.items.map(o=>({...o,x:o.x+offset}))}
}

export function fitout(s,own=true){
  const saved=own&&s.career.shop.fitout
  if(!saved){
    const items=opening()
    if(!own)items.push({id:items.length+1,type:'soup',x:14,y:0,v:0,rot:0})
    return {items,wall:1,floor:1,stored:{}}
  }
  const {items,wall,floor}=saved
  const {stored}=additions(s.career.shop,items)
  return {items:items.map(o=>({...o})),wall,floor,stored}
}

export function additions(shop,items){
  const used=counts(items),stored={},buy={}
  let cost=0
  for(const type of types){
    const extra=(used[type]??0)-owned(shop.fitout?.bought,type)
    if(extra>0){
      buy[type]=extra
      cost+=catalog[type].price*extra
    }else if(extra<0)stored[type]=-extra
  }
  return {buy,stored,cost}
}
