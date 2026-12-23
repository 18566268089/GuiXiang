import {ingredient,dishByKey,orderById,cutName} from '../../data/free-cook.mjs'

// 案板和交付共用这套槽位。米饭、面粉占主材位，不能当作配菜补进去。
export function slot(dish,id){
  if(ingredient[id]?.kind==='spice')return 2
  return id===dish.main1||id===dish.main2||id==='rice'||id==='flour'||id==='noodles'?0:1
}

export function canMake(dish,stock){
  return stock[dish.main1]>0&&stock[dish.main2]>0
}

const preferences={veg:'蔬菜',shrimp:'水产',chili:'辣味',ham:'肉类',soy:'酱油',salt:'咸味',sugar:'甜味'}
const fail=(title,reason)=>({ok:false,title,reason,grade:'不满意'})
const wrong=reason=>fail('奇怪的料理',reason)

// 只接受实际的盘中食材、切法和锅具。账本与试菜复用同一个结果，界面不能直接传入档次。
export function evaluateMeal(ticketId,{items,kind,burnt,reason}={}){
  const order=orderById[ticketId],dish=dishByKey[order?.dish]
  if(!dish||!Array.isArray(items))return wrong('找不到这份点单。')
  if(burnt)return fail('失败品',reason||'加热太久，食材焦了。留意火候，及时出锅。')
  const tray=new Map(),counts=[0,0,0]
  for(const it of items){
    if(!it||typeof it.id!=='string'||!Object.hasOwn(ingredient,it.id)||tray.has(it.id)||
       (it.cut&&!Object.hasOwn(cutName,it.cut))||++counts[slot(dish,it.id)]>2)
      return wrong('每种食材只能放一份，主材、配菜和调料各限两种。')
    tray.set(it.id,it.cut)
  }
  const missing=[dish.main1,dish.main2].filter(k=>!tray.has(k))
  if(missing.length)return wrong('这份'+dish.label+'缺了'+missing.map(k=>ingredient[k].label).join('、')+'。')
  if(kind!==dish.method)return wrong(dish.label+'要用'+dish.tool+'来做。')
  if(dish.cut&&tray.get(dish.cutFood)!==dish.cut)
    return wrong(dish.label+'需要把'+ingredient[dish.cutFood].label+cutName[dish.cut]+'。')
  const hasKind=k=>items.some(it=>ingredient[it.id].kind===k)
  if(!dish.sweet&&hasKind('fruit'))return wrong('这道菜忌加水果。')
  if(dish.sweet&&tray.has('chili'))return fail('难吃的料理',dish.label+'不适合加辣椒。')
  if(!dish.sweet&&!dish.allowSugar&&tray.has('sugar'))return fail('难吃的料理','这道菜忌放糖，尝起来太甜了。')
  function hit(key){
    if(key==='veg')return items.some(it=>slot(dish,it.id)===1&&ingredient[it.id].kind==='veg')
    if(!order.regular&&key==='ham')return hasKind('meat')
    if(!order.regular&&key==='shrimp')return hasKind('seafood')
    return tray.has(key)
  }
  const wants=[order.want1,order.want2].filter(Boolean),hits=wants.filter(hit).length
  const grade=!hits?'满意':hits===wants.length?'完美':'非常满意'
  const label=k=>preferences[k]||ingredient[k].label
  const note=order.regular?'熟客的喜好藏在饭后评价里。':
    wants.map(k=>(hit(k)?'✓ ':'没加')+label(k)).join('　')||'这单没有额外的口味要求。'
  let comment=dish.taste
  if(hits<wants.length){
    const clue=wants.find(k=>!hit(k))
    comment=order.regular?'下次我还想加点'+(ingredient[clue]?.label||label(clue))+'。':
      hits?'这一口挺香，还差那么一点儿。':'做得挺好，下回再照我的口味试试。'
  }
  return {ok:true,title:dish.label,reason:comment,grade,note}
}
