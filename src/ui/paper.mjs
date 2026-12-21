import {band,fairTable,foodInfo,lunchChoices,mealText} from '../systems/life/diet.mjs'
import {goal} from '../systems/travel/guides.mjs'
import {note,villagePins} from '../data/goals.mjs'
import {actorName} from '../data/actors.mjs'
import {townAtlas} from './town-map.mjs'
import {inTown} from '../systems/travel/town-walk.mjs'
import {canDepart} from '../systems/travel/trip.mjs'
import {icon,blossom} from '../shared/icons.mjs'
import {portraitStyle} from '../render/cast-portraits.mjs'
import {drawing} from '../shared/satchel.mjs'
import {currentLine,quote,block,clock} from '../core/state.mjs'
import {locations,crops} from '../data/data.mjs'
export {goal}
const plain=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
export const round=(action,label,glyph=action)=>`<button class="round" data-do="${action}" title="${label}" aria-label="${label}">${icon(glyph)}</button>`
const act=(key,text,style='primary')=>`<button data-do="${key}" class="${style}">${text}</button>`
const button=(key,text,id,klass='')=>`<button class="${klass}" data-do="${key}" data-key="${id}">${text}</button>`
export function dialogueHTML(s,touch){
  const [who,words,answers]=currentLine(s),face=portraitStyle(who)
  const speaker=who?`<span class="speaker">${plain(who)}</span>`:''
  const picture=face?`<div class="portrait" style="${face}"></div>`:''
  const choices=answers?`<div class="answers">${answers.map((a,i)=>button('answer',plain(a),i)).join('')}</div>`:''
  return `<div class="dialogue">${picture}<div class="speech ${!who?'narrator':''}">${speaker}<p>${plain(words)}</p>${choices||'<small>'+(touch?'轻触继续':'点击或按空格继续')+'　▾</small>'}</div></div>`
}
const notes=s=>!s.day?'':note('map',s.phase==='door'?'road':s.phase==='gather'?'gather':s.day===1?'first':s.phase!=='free'?'learn':s.echo?'echo':s.met?'met':'farm')
function atlas(s,selected){
  if(inTown(s.zone))return townAtlas(s,selected)
  const bus=canDepart(s)?button('route',icon('pin')+'去车站乘车进镇','town','secondary'):''
  const current=s.zone==='room'?'home':s.zone
  const pins=villagePins.map(({zone:n,x,y,icon:ic})=>`<button class="mapPin ${n===current?'here':''}" data-do="route" data-key="${n}" style="left:${x}%;top:${y}%">${icon(n!==current&&block(s,n)?'lock':ic)}${locations[n]}</button>`).join('')
  return `<h2>柳溪村　<small>第 ${s.day} 天 · ${clock(s)}</small></h2><div class="mapView">${pins}</div>${bus}<p class="memo">${plain(notes(s))}</p><footer>${act('guide',icon('pin')+plain(goal(s).title))}${act('save',icon('save')+' 导出存档','secondary')}</footer>`
}
function goods(s,mode){
  const prices=Object.keys(crops)
  const objects=(type,stock)=>prices.filter(n=>stock[n]).map(n=>{
    const detail=type==='pack'?crops[n].price+' 元一份':type==='unpack'?'取出一份':'递给她'
    return button(type,drawing(crops[n].art)+'<b>'+n+' ×'+stock[n]+'</b><small>'+detail+'</small>',n,'goods')
  }).join('')
  if(mode==='crate')return `<h2>田边的竹筐</h2><p>点收成装筐，点筐里的菜可以拿回。明早结账。</p><div class="goodsRow">${objects('pack',s.produce)||'行囊里还没有收成'}</div><div class="crateRow goodsRow">${objects('unpack',s.crate)||'空筐'}</div><footer>预计收入　<b>${quote(s.crate)} 元</b>${act('close','放好竹筐')}</footer>`
  if(mode==='feast'){
    const dish=foodInfo('feast')
    const gains=band(s).key==='full'?mealText('socialFull'):mealText('fairGains',dish)
    return '<h2>'+plain(mealText('villageTable',{festival:fairTable(s)}))+'</h2><p>'+plain(mealText('villageLine'))+
      '</p><div class="goodsRow">'+button('join-fair',drawing(dish.art)+'<b>'+plain(dish.name)+'</b><small>'+
      plain(mealText('joinTable'))+'</small>','','goods')+'</div><p>'+plain(gains)+'</p>'+act('fair-chat',plain(mealText('leaveTable')),'secondary')
  }
  const veg=s.giftDay===s.day?'':objects('gift',s.produce)
  const meals=lunchChoices(s).map(key=>{
    const item=foodInfo(key)
    return button('share-box',drawing(item.art)+'<b>'+plain(item.name)+'</b><small>'+plain(mealText('shareBox'))+'</small>',key,'goods')
  }).join('')
  return '<h2>带给'+plain(actorName('teacher'))+'的菜</h2>'+
    [veg,meals].filter(Boolean).map(row=>'<div class="goodsRow">'+row+'</div>').join('')+act('chat','先和她说说话','secondary')
}
export function panel(s,mode,selected){
  let body
  if(mode==='map')body=atlas(s,selected)
  else if(mode==='restart'||mode==='import'||mode==='sleep'){
    const dry=mode==='sleep'&&s.plots.some(p=>p.stage==='growing'&&!p.wet)
    const [title,desc,verb]=mode==='restart'?['重新回村？','重新开始会替换本次进度，可以先留一份存档。','重新开始']:mode==='import'?['换一本手记？','读入后会替换现在的进度，可以先导出当前存档。','读入存档']:['今夜就歇下吧',dry?'还有菜没浇水，今晚它们不会长大。':'明早醒来，再去看看地里有什么变化。','睡到明早']
    body=`<h2>${title}</h2><p>${desc}</p><footer>${act(mode==='sleep'?'close':'save',mode==='sleep'?'再等等':'先导出存档','secondary')}${act('yes',verb)}</footer>`
  }else body=goods(s,mode)
  const townClass=mode==='map'&&inTown(s.zone)?' town-sheet':''
  return `<article class="folio ${mode}${townClass}">${blossom}${round('close','收起')}${body}</article>`
}
