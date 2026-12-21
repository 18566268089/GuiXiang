import {date} from './engine.mjs'
import {catalog,lockFor,techniques} from './shop-catalog.mjs'
import {bays,score,summaryToday,menuOf,price,rules} from './shop-trade.mjs'
import {frameStyle,url} from './artwork.mjs'
import {bindGoodsArt,drawing} from './satchel.mjs'

export const volumes={food:'菜谱',garden:'农事簿',inn:'客簿',craft:'图样',flower:'花册'}
export const escape=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
export const button=(action,text,cls='',disabled=false)=>'<button class="'+cls+'" type="button" data-action="'+action+'"'+(disabled?' disabled':'')+'>'+escape(text)+'</button>'
export const note=(v,kind='')=>v?'<p class="'+kind+'">'+escape(v)+'</p>':''
export const materials=items=>Object.entries(items||{}).map(([name,q])=>name+' ×'+q).join('、')

// 离线包的图集是内嵌地址，整本共用一次，避免每个品目都复制一份。
export function bindBookArt(host){
  bindGoodsArt(host)
  for(const key of ['meals','furniture','benches','hobbies','tradeProps'])
    host.style.setProperty('--sh-'+key,'url("'+url(key)+'")')
}
function picture(key,index){
  const crop=frameStyle(key,index)
  return crop?'<i aria-hidden="true" class="bagDrawing" style="background-image:var(--sh-'+key+');'+crop+'"></i>':''
}
function specimen(id,row){
  const kept=Object.keys(row.give||{})[0]
  const main=id==='food'?picture('meals',row.tile):
    id==='inn'?(row.layout==='lamp'?drawing('竹笼灯'):picture('furniture',row.layout==='bed'?0:1)):
    row.bloom?picture('furniture',11):drawing(row.item||kept)
  const extra=id==='inn'?row.part:id==='food'||row.bloom?Object.keys(row.needs||{})[0]:''
  return '<span class="sh-sample">'+main+(extra?drawing(extra):'')+'</span>'
}
function specimenButton(action,art,title,active,stamp='',locked=false){
  return '<button type="button" data-action="'+action+'" aria-pressed="'+active+'" class="sh-card'+(locked?' sh-locked':'')+'">'+
    art+'<span>'+escape(title)+'</span>'+(stamp?'<small>'+escape(stamp)+'</small>':'')+'</button>'
}

function bids(s,id){
  const t=s.business.shops[id].trade
  if(!t?.bookings.length)return ''
  return '<div class="sh-bids">'+t.bookings.map(b=>{
    const today=b.day===s.days
    const row=catalog(id)[b.index]
    const line=b.guest+'要'+row.label+(b.custom?'（'+row.extra+'）':'')
    return '<button type="button" data-action="'+(today?'pick-':'cancel-')+b.index+'"><b>'+(today?'今日':'明日')+
      '</b><span>'+escape(line)+'</span><strong>'+(today?'接待':'撤订')+'</strong></button>'
  }).join('')+'</div>'
}
export function library(s,id,selected,notice,focus=selected,custom=false){
  const rows=catalog(id),shop=s.business.shops[id],menu=menuOf(id,shop)
  const count=rows.filter(row=>!lockFor(shop,row)).length
  const next=rows.find(row=>lockFor(shop,row))
  const bookings=shop?.trade?.bookings||[]
  const booked=bookings.filter(b=>b.day===s.days+1)
  const cards=rows.map(r=>{
    const locked=!!lockFor(shop,r)
    const stamp=locked?'待学':booked.some(b=>b.index===r.index)?'明日':shop&&menu.includes(r.index)?'招牌':''
    return specimenButton('inspect-'+r.index,specimen(id,r),r.label,r.index===focus,stamp,locked)
  }).join('')
  const stamp='已会 '+count+' / '+rows.length+(shop?'　口碑 '+score(shop)+' / 100':'')
  const spread='<section class="sh-register"><div class="sh-heading"><h3>'+volumes[id]+'</h3>'+note(stamp,'sh-stamp')+'</div>'+
    '<div class="sh-archive">'+(shop?bids(s,id):'')+'<div class="sh-cards">'+cards+'</div>'+
    note(next&&('下一项 · '+next.label+'　'+lockFor(shop,next)),'sh-cost')+'</div></section>'

  const row=rows[focus],reason=lockFor(shop,row),d=date(s)
  const hot=row.when?.includes(d.season)||row.when?.includes(d.weather)
  const made=shop?.trade?.counts[focus],reserved=booked.find(b=>b.index===focus)
  const flags=[techniques[row.task],row.when,hot?'应季':'',made?'已做 '+made+' 单':''].filter(Boolean)
  const what=[row.cost?'成本 '+row.cost+' 元':'',materials(row.needs),
    row.nights?(id==='inn'?'住 ':'生长 ')+row.nights+' 夜':'',row.family].filter(Boolean).join(' · ')
  const active=shop&&!shop.scene?.retired&&!reason
  const full=booked.length>=rules.maxAppointments
  const actions=active?button('pick-'+focus,selected===focus&&menu[0]===focus?'回到工位':'换上招牌','sh-primary')+
    (reserved?button('cancel-'+focus,'取消明日预订'):button('book-'+focus,full?'明日已订满':'订明日', '',full)):''
  const hint=!shop?'开张后，可以换招牌、接预订。':shop.scene?.retired?'歇业中，可到账本恢复营业。':
    '工位保留最近三款。预订加收 '+rules.reservationBonus+' 元，每天最多 '+rules.maxAppointments+' 份，错过不扣钱。'
  const detail='<div class="sh-reading" tabindex="0">'+note(notice,'sh-notice')+
    '<div class="sh-feature">'+specimen(id,row)+'<div><h3>'+escape(row.label)+'</h3>'+note(flags.join(' · '),'sh-stamp')+'</div></div>'+
    note(reason,'sh-reason')+note('基础 '+row.pay+(id==='inn'?' 元/晚':' 元')+' · '+row.time+' 分 · 精力 '+row.energy,'sh-highlight')+
    note(what)+note((row.guest&&row.guest!==row.label?row.guest+'　':'')+(row.brief||row.line||'交给街坊，另留一份收成。'),'sh-quote')+
    note(((reserved?reserved.custom:selected===focus&&custom)?'已定制 · ':'可定制 · ')+row.extra+'（'+row.part+'）','sh-cost')+
    note(hint,'sh-story')+'</div>'
  return spread+'<section class="sh-preview" aria-live="polite">'+detail+'<div class="sh-commands">'+actions+'</div></section>'
}

function toolPicture(id,option,retired){
  if(option.icon==='star'){
    const tool={food:['furniture',2],garden:['benches',6],inn:['furniture',1],craft:['benches',9],flower:['furniture',11]}
    return picture(...tool[id])
  }
  if(option.icon==='person')return drawing('蓝印围裙')
  if(option.icon==='work')return picture('hobbies',6)
  if(option.icon==='moon')return drawing('竹笼灯')
  if(option.cost)return id==='inn'?picture('furniture',0):drawing('seed')
  return retired?picture('tradeProps',3):picture('furniture',8)
}
export function toolbox(id,shop,items,focus,cost){
  if(!items.length)return note('先把做好的饭菜送到客人桌上。','sh-story')
  const tools=items.map(({option},i)=>specimenButton('tool-'+i,
    '<span class="sh-sample">'+toolPicture(id,option,shop.scene?.retired)+'</span>',
    option.label.split(' · ')[0],i===focus)).join('')
  const {option,blocked}=items[focus]
  return '<div class="sh-tools">'+tools+'</div><div class="sh-reading" tabindex="0">'+
    note(blocked,'sh-reason')+note(option.desc)+'</div>'+
    '<div class="sh-commands">'+button('manage-'+focus,[option.label,cost].filter(Boolean).join(' · '),'sh-primary',!!blocked)+'</div>'
}
export function daily(s,shop){
  const data=[summaryToday(s,shop),...(shop.trade?.reports||[])]
  return note('近日流水 · 口碑 '+score(shop),'sh-highlight')+
    data.map(r=>note([r.day===s.days?'今天':(s.days-r.day)+' 天前',r.managed?'店长值班':r.orders+' 单',
      '进 '+r.income+' 出 '+r.costs+' 元',r.booked?'预订 '+r.booked:'',r.extras?'定制 '+r.extras:'',
      r.change?'口碑 +'+r.change:''].filter(Boolean).join(' · '),'sh-cost')).join('')
}
export function unitBar(shop,id,slot){
  const all=bays(shop)
  if(all.length<2)return ''
  return '<div class="sh-units">'+all.map((u,i)=>{
    const title=u.room?(u.scene.client||'客人')+' '+u.room.left+' 夜':
      u.crop?u.crop.item+(u.crop.left?' '+u.crop.left+' 夜':'可收'):(u.scene.family?'上茬'+u.scene.family:u.scene.layout?'空房':'空闲')
    return button('slot-'+i,(i+1)+(id==='inn'?'号房':'号田')+' · '+title,slot===i?'sh-primary':'')
  }).join('')+'</div>'
}
export function customNote(s,q){
  if(q.mode!=='order'||q.repair||q.trial||q.appointment)return ''
  const r=q.row
  const tip=rules.customTip+price(s,r.part)
  return '<div class="sh-units">'+button('custom',(q.custom?'改回原样':r.extra+'　+'+tip+' 元'))+
    note(q.custom?'定制已计入报价':'另备'+r.part+'，多用 '+rules.extraTime+' 分钟','sh-cost')+'</div>'
}
