import {actor} from '../data/actors.mjs'
import {farmRule} from '../data/catalog.mjs'
import {seedText,loanCrop} from '../systems/farming/seed-shop.mjs'
import {note,newsTip,neighbors} from '../data/goals.mjs'
import {phrase} from '../data/travel.mjs'
import {inTown} from '../systems/travel/town-walk.mjs'
import {icon,blossom} from '../shared/icons.mjs'
import {portraitStyle} from '../render/cast-portraits.mjs'
import {drawing} from '../shared/satchel.mjs'
import {clock,full,quote} from '../core/state.mjs'
import {locations,crops,initialCash,opening} from '../data/data.mjs'
import {enabled,band,fullness,restReason,mealText,dietRule} from '../systems/life/diet.mjs'

import {ct} from '../data/career.mjs'
const titles={calendar:'柳溪岁时',profile:actor('player').fullName+'的手账',social:'街坊邻里',business:'我的产业',journal:'柳溪日记',news:'柳溪村报'}
const dateLine=d=>`第${d.year}年 · ${d.season}${d.day}日　${d.weather}`
const text=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const link=(action,label,glyph,key='')=>`<button data-do="${action}" data-key="${key}">${icon(glyph)}${label}</button>`
const links=(...buttons)=>`<div class="lp-links">${buttons.join('')}</div>`
const free=s=>s.phase==='free'
const farming=s=>s.phase==='lesson'||free(s)
const newlyHome=s=>s.phase==='door'||s.phase==='arrival'
const stage=s=>note('stage',newlyHome(s)?'road':s.day===1?s.night?'first':'gather':!free(s)?'learn':inTown(s.zone)?'town':['start','done'].includes(s.trip.stage)?'village':'trip')

function calendar(s,d){
  const strip=d.seasons.map((name,k)=>{
    const days=Array.from({length:d.seasonDays},(_,i)=>{
      const today=name===d.season&&i+1===d.day
      return `<i${today?' aria-current="date"':''}>${i+1}</i>`
    }).join('')
    return `<div><strong>${name}</strong>${days}<small>${d.titles[k]}</small></div>`
  }).join('')
  const rhythm=note('rhythm',s.phase==='gather'||newlyHome(s)?'road':s.day===1?'first':free(s)?'free':'learn')
  return `<p class="lp-caption">回村第 ${s.day} 天　·　${stage(s)}</p>
    <div class="lp-calendar">${strip}</div>
    <p>每季 ${d.seasonDays} 天，第 ${d.fairDay} 天过节。${rhythm}</p>
    ${links(link('news',d.fair||'今日村报',d.fair?'star':'paper'),link('profile','我的账本','coin'))}`
}
function profile(s){
  const expected=quote(s.crate)
  const c=s.career,v=c.shop
  const ledger=[['ledgerCraft',c.craftSales],['ledgerCraftCost',c.craftCost],['ledgerShop',v.receipts],['ledgerFood',v.purchases],['ledgerLease',v.capital]]
    .filter(([,n])=>n).map(([key,n])=>`<div><dt>${ct(key)}</dt><dd>${ct('shopCash',{cash:n})}</dd></div>`).join('')
  return `<div class="lp-wallet">${drawing('青布钱袋')}<div>随身存款<strong>${s.cash.toLocaleString('zh-CN')} 元</strong></div></div>
    <dl class="lp-lines">
      <div><dt>回村时带的钱</dt><dd>${initialCash} 元</dd></div>
      ${farming(s)?`<div><dt>累计卖菜所得</dt><dd>${s.sales} 元</dd></div>
      ${enabled(s)?`<div><dt>${text(mealText('foodSpending'))}</dt><dd>${s.spent} 元</dd></div>`:''}
      ${enabled(s)?`<div><dt>${text(seedText('seedSpending'))}</dt><dd>${s.seedShop.spent} 元</dd></div>`:''}
      ${ledger}
      ${Object.entries(c.studios||{}).filter(([,v])=>v.spent).map(([k,v])=>`<div><dt>${k==='cook'?'饭铺':'工坊'}扩建和招工</dt><dd>${v.spent} 元</dd></div>`).join('')}
      ${s.seedShop.debt?`<div><dt>${text(seedText('seedDebt',{seed:crops[loanCrop(s)].seedName}))}</dt><dd>${text(seedText('seedDebtQty',{count:s.seedShop.debt}))}</dd></div>`:''}
      <div><dt>今早到账</dt><dd>${s.paid} 元</dd></div>
      <div><dt>竹筐待收款</dt><dd>${expected} 元</dd></div>`:''}
    </dl>
    <p class="lp-caption">${farming(s)?`收获 ${s.harvests} 垄　·　`:''}拍照 ${s.photos} 张　·　回村 ${s.day} 天</p>
    ${enabled(s)?`<button class="lp-motive" data-do="meters">${icon('food')}<span>
      <strong>${text(mealText('restView'))}</strong>
      <small>${text(mealText('satietyLabel'))} ${fullness(s)} · ${text(band(s).label)}</small></span>${icon('arrow')}</button>`:`<div class="lp-condition">
      <b>${icon('energy')}精力 ${s.energy}　${icon('smile')}心情 ${s.mood}</b>
      <p>${note('profile','condition')}</p>
    </div>`}
    ${links(link('business','我的产业','work'),link('social','街坊邻里','heart'))}`
}
function condition(s){
  const status=band(s),reason=restReason(s)
  const gain=Math.min(dietRule.restEnergy,opening.energy-s.energy)
  const preview=mealText('restPreview',{minutes:dietRule.restMinutes,energy:gain})
  const hint=inTown(s.zone)&&s.trip.stage==='done'?'townMeals':'villageMeals'
  return `<div class="lp-person">
      <i class="lp-face" style="${portraitStyle(actor('player').name)}"></i>
      <div><b>${text(actor('player').fullName)}</b>
        <span>${icon('energy')}精力 <strong>${s.energy}</strong></span>
        <span>${icon('smile')}心情 <strong>${s.mood}</strong></span>
      </div>
    </div>
    <div class="lp-condition" data-band="${status.key}">
      <b>${icon('food')}${text(mealText('satietyLabel'))} ${fullness(s)}<strong>${text(status.label)}</strong></b>
      <p>${text(status.desc)}</p>
    </div>
    <button class="lp-motive lp-rest" data-do="rest" ${reason?'disabled':''}>${icon('tea')}<span>
      <strong>${text(mealText('restSeat'))}</strong><small>${text(reason||preview)}</small></span>${icon('clock')}</button>
    <p class="lp-whisper">${text(mealText(hint))}</p>
    ${links(link('bag',text(mealText('takeFood')),'food'),link('profile',text(mealText('ledgerView')),'coin'))}`
}
function social(s){
  if(newlyHome(s))return `<div class="lp-alone">${drawing('明信片')}
    <p>${note('profile','alone')}<br>${note('profile','home')}</p></div>
    ${links(link('guide','回老屋','home'))}`
  const t=s.trip
  const chen=['box','met','back','home','done'].includes(t.stage)
  const gates={
    chiefPhone:t.chiefPhone,kettle:t.kettle,free:free(s),teaching:farming(s),metChief:true,
    xuPhone:s.met&&t.xuPhone,rod:s.met&&s.echo&&(!s.giftDay||s.replied),
    sent:s.met&&s.giftDay===s.day,meetToday:s.met&&!s.echo&&s.meetDay===s.day,
    echo:s.met&&!s.echo,pending:s.met&&s.giftDay&&!s.replied,replied:s.met&&s.replied,metTeacher:s.met,
    away:chen&&t.city==='away',truth:chen&&t.city==='truth',metChen:chen
  }
  const seen=new Set(),profiles=[]
  for(const row of neighbors){
    if(seen.has(row.actorId)||!gates[row.gate])continue
    seen.add(row.actorId)
    const {name,zone}=row
    const path=!zone?'':s.zone===zone?link('close','就在附近','pin'):link('route','去'+locations[zone],'pin',zone)
    profiles.push(`<section><i class="lp-face" style="${portraitStyle(name)}"></i><b>${text(name)}</b>
      <p>${text(phrase(row.text,{gift:s.lastGift}))}</p>${path}</section>`)
  }
  return `<div class="lp-neighbors">${profiles.join('')}</div>${!s.met&&free(s)?links(link('route','去村中心逛逛','pin','center')):''}`
}
function plotNote(p){
  const {seedReturn}=farmRule
  if(p.stage==='wild'||p.stage==='dug')return note('farm',p.stage)
  if(p.stage==='ripe')return note('farm',seedReturn?'ripe':'ripeNoSeed',{crop:p.crop,seeds:seedReturn===1?'一':seedReturn})
  return note('farm','growing',{crop:p.crop,water:note('farm',p.wet?'wet':'dry'),nights:crops[p.crop].nights-p.age})+(p.stake?note('farm','stake'):'')
}

function business(s,selected){
  const field=Number(selected)
  const active=selected!==''&&s.plots[field]?field:Math.max(0,s.plots.findIndex(p=>p.stage!=='wild'))
  const beds=s.plots.map((p,i)=>{
    const label=p.stage==='wild'?'荒地':p.stage==='dug'?'待播种':p.crop
    const marker=p.stage==='ripe'?'star':p.stage==='growing'?p.wet?'check':'rain':''
    return `<button data-do="detail" data-key="${i}" aria-pressed="${active===i}" aria-label="第${i+1}垄 · ${label}">
      ${p.crop?drawing(crops[p.crop].art):icon(p.stage==='wild'?'leaf':'sun')}${label}${marker?icon(marker):''}</button>`
  }).join('')
  const travel=!farming(s)?link('journal','翻看日记','book'):
    !free(s)?link('guide','跟村长学种地','leaf'):
    s.zone==='farm'?link('close','回到田边','leaf'):link('route','去田垄','pin','farm')
  return `<p class="lp-caption">老屋下面的田　·　${farming(s)?'收获过 '+s.harvests+' 垄':'还荒着'}</p>
    <div class="lp-beds">${beds}</div>
    <p><b>第 ${active+1} 垄　</b>${farming(s)?plotNote(s.plots[active]):note('farm','locked')}</p>
    ${free(s)?`<p class="lp-whisper">随身有菜 ${full(s.produce)} 份，竹筐装了 ${full(s.crate)} 份，待收 ${quote(s.crate)} 元。</p>`:''}
    ${links(link('careers',ct('noteLink'),'book'),travel,link('profile','查看账本','coin'))}`
}
// 早期回村存档还没有逐条手记，仅按已发生的阶段展示一行近况。
function currentNote(s){
  const key=newlyHome(s)?'road':s.phase==='gather'?'gather':s.day===1?'first':
    s.phase==='morning'?'morning':s.phase==='lesson'?'lesson':s.paid?'paid':
    s.giftDay===s.day?'sent':s.echo?'echo':s.met?'met':'farm'
  return note('journal',key)
}
function journal(s,g,selected){
  const logs=s.entries, index=Number(selected)
  const i=selected!==''&&logs[index]?index:logs.length-1
  const line=logs[i]||{day:s.day,text:currentNote(s)}
  const arrow=(to,alt,glyph)=>`<button data-do="detail" data-key="${to}" aria-label="${alt}" ${logs[to]?'':'disabled'}>${icon(glyph)}</button>`
  return `<div class="lp-entry"><div class="lp-turn">${arrow(i-1,'上一篇','back')}
    <b>第 ${line.day} 天${logs.length?'　·　'+(i+1)+' / '+logs.length:''}</b>${arrow(i+1,'下一篇','arrow')}</div>
    <p>${text(line.text)}</p></div>
    <button class="lp-motive" data-do="guide">${icon('pin')}<span><strong>${text(g.title)}</strong><small>${text(g.detail)}</small></span>${icon('arrow')}</button>
    ${links(link('careers',ct('noteLabel'),'work'),link('map',inTown(s.zone)?'镇上地图':'村子地图','map'),link('help','玩法帮助','info'))}`
}
function news(s,d){
  const field=Object.entries(crops).map(([n,c])=>`<div>${drawing(c.art)}<b>${n}</b><small>${c.price} 元一份</small></div>`).join('')
  const key=newlyHome(s)?'road':s.day===1?'first':s.met&&!s.echo?'boat':null
  const report=key?note('report',key):newsTip(s.day)
  return `<div class="lp-scene">${d.fair?`<strong>${icon('star')}今日 · ${d.fair}</strong>`:''}</div>
    <p>${text(report)}</p>
    ${farming(s)?`<h3>田边收菜价</h3><div class="lp-prices">${field}</div>
    <p class="lp-whisper">${note('farm','sale')}</p>`:''}
    ${links(link('calendar','翻日历','sun'),link('leisure','拍一张照','camera'))}`
}

export function lifePage(s,mode,selected,{date,goal}){
  if(mode==='profile'&&selected==='condition'&&enabled(s))mode='condition'
  const title=mode==='condition'?text(mealText('dayCondition')):titles[mode]
  const draw={calendar:()=>calendar(s,date),profile:()=>profile(s),condition:()=>condition(s),social:()=>social(s),
    business:()=>business(s,selected),journal:()=>journal(s,goal,selected),news:()=>news(s,date)}
  const details=mode==='condition'?[['pin','',locations[s.zone]]]:[['energy','精力',s.energy],['smile','心情',s.mood]]
  const meters=[['clock','时间',clock(s)],...details,['coin','存款',s.cash]]
  return `<article class="folio lp-page ${mode}" aria-label="${title}">
    <header><strong class="lp-seal">归<br>乡</strong><div><small>${dateLine(date)}</small><h2>${title}</h2></div>${blossom}
    <button class="round" data-do="close" aria-label="收起">${icon('close')}</button></header>
    <section class="lp-body">${draw[mode]()}</section>
    <div class="lp-stats">${meters.map(([ic,n,v])=>`<span title="${n}" aria-label="${n}${v}">${icon(ic)}${v}</span>`).join('')}</div>
  </article>`
}
