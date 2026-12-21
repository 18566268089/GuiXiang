import {farmRule,lessonCrop} from '../data/catalog.mjs'
import {tripGuide} from './trip-pages.mjs'
import {townAtlas} from './town-map.mjs'
import {inTown} from '../systems/travel/town-walk.mjs'
import {canDepart} from '../systems/travel/trip.mjs'
import {icon,blossom} from '../shared/icons.mjs'
import {portraitStyle} from '../render/cast-portraits.mjs'
import {drawing} from '../shared/satchel.mjs'
import {currentLine,full,quote,ready,nextJob,block,clock} from '../core/state.mjs'
import {locations,crops,materials} from '../data/data.mjs'
export const round=(action,label,glyph=action)=>`<button class="round" data-do="${action}" title="${label}" aria-label="${label}">${icon(glyph)}</button>`
const act=(key,text,style='primary')=>`<button data-do="${key}" class="${style}">${text}</button>`
const button=(key,text,id,klass='')=>`<button class="${klass}" data-do="${key}" data-key="${id}">${text}</button>`
const wood=s=>s.picked.filter(n=>n.startsWith('wood')).length
export function goal(s){
  const {zone:z,phase}=s
  const to=(zone,id,title,detail)=>{
    const next=z===zone?id:'go-'+(z==='home'?zone:'home')
    return {id:next,title,detail,zone}
  }
  const trip=tripGuide(s,to)
  if(trip)return trip
  switch(phase){
    case 'door':return to('home','chief',z==='home'?'走到老屋门前':'沿小路回老屋',z==='home'?'门前站着个熟悉的身影':'点路牌，或走近后互动')
    case 'gather':return ready(s)?to('home','go-room','回老屋修窗','木板和藤条都齐了'):to('hill',materials.find(n=>!s.picked.includes(n)),'去后山找材料','木板 '+wood(s)+'/3　藤条 '+Number(s.picked.includes('vine'))+'/1')
    case 'dinner':return to('room','stove','到灶台做晚饭','用包里的白饭和鸡蛋')
    case 'sleep':return to('room','bed','上床睡觉','门窗都关好了')
    case 'morning':return to('room','go-home','开门看看','门口好像有人')
    case 'lesson':return to('farm','plot0',z==='farm'?nextJob(s.plots[0])+' · 第一垄菜':'跟村长去田垄',z==='farm'?({wild:'走到左上角那垄荒地',dug:'把'+crops[lessonCrop].seedName+'撒进土里',growing:'浇透刚播种的土地'})[s.plots[0].stage]:'从老屋往下走')
  }
  if(!s.met)return to('center','teacher','去村中心逛逛','老屋右边　·　自由行动')
  const harvest=s.plots.findIndex(p=>p.stage==='ripe'),dry=s.plots.findIndex(p=>p.stage==='growing'&&!p.wet)
  if(harvest>=0)return to('farm','plot'+harvest,'去田里收'+s.plots[harvest].crop,farmRule.seedReturn?'收获时会自动留种':'收获后可以装筐')
  if(dry>=0)return to('farm','plot'+dry,'给'+s.plots[dry].crop+'浇水','浇过水，睡一晚才会长')
  if(!s.echo&&s.day>s.meetDay)return to('center','teacher','去池塘边赴约','纸船漂过去了吗？')
  if(s.giftDay&&s.giftDay<s.day&&!s.replied)return to('center','teacher','去看望许知书','她好像有东西要给我')
  if(full(s.produce)&&!full(s.crate)&&s.giftDay!==s.day&&z!=='room'&&z!=='center')return to('farm','crate','收成可以装筐了','也能回家下厨，或送给许老师')
  if(s.plots.every(p=>p.stage==='wild'||p.stage==='dug')&&!full(s.crate)&&!s.night)return to('farm','plot0','种点什么好呢','点种子袋换种　·　自由行动')
  return to('room','bed','回家歇一晚',full(s.crate)?'明早收菜钱　·　也能继续逛逛':'睡醒再去田边看看')
}
export function dialogueHTML(s,touch){
  const [who,words,answers]=currentLine(s),face=portraitStyle(who)
  const speaker=who?`<span class="speaker">${who}</span>`:''
  const picture=face?`<div class="portrait" style="${face}"></div>`:''
  const choices=answers?`<div class="answers">${answers.map((a,i)=>button('answer',a,i)).join('')}</div>`:''
  return `<div class="dialogue">${picture}<div class="speech ${!who?'narrator':''}">${speaker}<p>${words.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')}</p>${choices||'<small>'+(touch?'轻触继续':'点击或按空格继续')+'　▾</small>'}</div></div>`
}
const notes=s=>!s.day?'':s.phase==='door'?'怕在路上碰见熟人，我特意坐了最早那班车。':s.phase==='gather'?'我说回来放几天假。村长没多问，只帮我扶住了窗。':s.day===1?'窗子安静了，屋里终于有了点家的样子。':s.phase!=='free'?'一大早，门口就有了脚步声。':s.echo?'总算告诉了一个人，我想留在这里。':s.met?'今天跟人约好了明天见。上一次是什么时候呢？':'老屋下面的地，真叫我种出一垄菜来了。'
function atlas(s,selected){
  if(inTown(s.zone))return townAtlas(s,selected)
  const bus=canDepart(s)?button('route',icon('pin')+'去车站乘车进镇','town','secondary'):''
  const places={hill:[50,14,'tree'],home:[50,50,'home'],farm:[50,86,'leaf'],station:[15,50,'paper'],center:[85,50,'flower']}
  const current=s.zone==='room'?'home':s.zone
  const pins=Object.entries(places).map(([n,[x,y,ic]])=>`<button class="mapPin ${n===current?'here':''}" data-do="route" data-key="${n}" style="left:${x}%;top:${y}%">${icon(n!==current&&block(s,n)?'lock':ic)}${locations[n]}</button>`).join('')
  return `<h2>柳溪村　<small>第 ${s.day} 天 · ${clock(s)}</small></h2><div class="mapView">${pins}</div>${bus}<p class="memo">${notes(s)}</p><footer>${act('guide',icon('pin')+goal(s).title)}${act('save',icon('save')+' 导出存档','secondary')}</footer>`
}
function goods(s,mode){
  const prices=Object.keys(crops)
  const objects=(type,stock)=>prices.filter(n=>stock[n]).map(n=>{
    const detail=type==='pack'?crops[n].price+' 元一份':type==='unpack'?'取出一份':'递给她'
    return button(type,drawing(crops[n].art)+'<b>'+n+' ×'+stock[n]+'</b><small>'+detail+'</small>',n,'goods')
  }).join('')
  if(mode==='crate')return `<h2>田边的竹筐</h2><p>点收成装筐，点筐里的菜可以拿回。明早结账。</p><div class="goodsRow">${objects('pack',s.produce)||'行囊里还没有收成'}</div><div class="crateRow goodsRow">${objects('unpack',s.crate)||'空筐'}</div><footer>预计收入　<b>${quote(s.crate)} 元</b>${act('close','放好竹筐')}</footer>`
  return '<h2>带给许知书的菜</h2><div class="goodsRow">'+objects('gift',s.produce)+'</div>'+act('chat','先和她说说话','secondary')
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
