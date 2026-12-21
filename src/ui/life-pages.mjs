import {cropCatalog,pumpkin} from '../data/catalog.mjs'
import {inTown} from '../systems/travel/town-walk.mjs'
import {icon,blossom} from '../shared/icons.mjs'
import {portraitStyle} from '../render/cast-portraits.mjs'
import {drawing} from '../shared/satchel.mjs'
import {clock,full,quote} from '../core/state.mjs'
import {locations,crops,initialCash} from '../data/data.mjs'

const titles={calendar:'柳溪岁时',profile:'小满的手账',social:'街坊邻里',business:'我的产业',journal:'柳溪日记',news:'柳溪村报'}
const dateLine=d=>`第${d.year}年 · ${d.season}${d.day}日　${d.weather}`
const text=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const link=(action,label,glyph,key='')=>`<button data-do="${action}" data-key="${key}">${icon(glyph)}${label}</button>`
const links=(...buttons)=>`<div class="lp-links">${buttons.join('')}</div>`
const free=s=>s.phase==='free'
const farming=s=>s.phase==='lesson'||free(s)
const newlyHome=s=>s.phase==='door'||s.phase==='arrival'
const stage=s=>newlyHome(s)?'回村路上':s.day===1?s.night?'老屋第一晚':'修缮老屋':!free(s)?'学着种地':inTown(s.zone)?'镇上走走':['start','done'].includes(s.trip.stage)?'村里生活':'回来的车'

function calendar(s,d){
  const strip=d.seasons.map((name,k)=>{
    const days=Array.from({length:d.seasonDays},(_,i)=>{
      const today=name===d.season&&i+1===d.day
      return `<i${today?' aria-current="date"':''}>${i+1}</i>`
    }).join('')
    return `<div><strong>${name}</strong>${days}<small>${d.titles[k]}</small></div>`
  }).join('')
  const rhythm=s.phase==='gather'||newlyHome(s)?'慢慢走，修好老屋才会入夜。':
    s.day===1?'屋里亮了灯，睡醒就是明天。':free(s)?'去床边睡一觉，日历才会翻页。':'学完种地，钟才开始走。'
  return `<p class="lp-caption">回村第 ${s.day} 天　·　${stage(s)}</p>
    <div class="lp-calendar">${strip}</div>
    <p>每季 ${d.seasonDays} 天，第 ${d.fairDay} 天过节。${rhythm}</p>
    ${links(link('news',d.fair||'今日村报',d.fair?'star':'paper'),link('profile','我的账本','coin'))}`
}
function profile(s){
  const expected=quote(s.crate)
  return `<div class="lp-wallet">${drawing('青布钱袋')}<div>随身存款<strong>${s.cash.toLocaleString('zh-CN')} 元</strong></div></div>
    <dl class="lp-lines">
      <div><dt>回村时带的钱</dt><dd>${initialCash} 元</dd></div>
      ${farming(s)?`<div><dt>累计卖菜所得</dt><dd>${s.cash-initialCash} 元</dd></div>
      <div><dt>今早到账</dt><dd>${s.paid} 元</dd></div>
      <div><dt>竹筐待收款</dt><dd>${expected} 元</dd></div>`:''}
    </dl>
    <p class="lp-caption">${farming(s)?`收获 ${s.harvests} 垄　·　`:''}拍照 ${s.photos} 张　·　回村 ${s.day} 天</p>
    <div class="lp-condition">
      <b>${icon('energy')}精力 ${s.energy}　${icon('smile')}心情 ${s.mood}</b>
      <p>吃饭和睡觉能补充精力。即使累了或心情低落，也能照常行动。</p>
    </div>
    ${links(link('business','我的产业','work'),link('social','街坊邻里','heart'))}`
}
function social(s){
  if(newlyHome(s))return `<div class="lp-alone">${drawing('明信片')}
    <p>回村的事，我没告诉任何人。<br>还是先去老屋看看吧。</p></div>
    ${links(link('guide','回老屋','home'))}`
  function neighbor(name,place,words){
    const path=!place?'':s.zone===place?link('close','就在附近','pin'):link('route','去'+locations[place],'pin',place)
    return `<section><i class="lp-face" style="${portraitStyle(name)}"></i><b>${name}</b>
      <p>${words}</p>${path}</section>`
  }
  const elder=farming(s)?'白天在田边转悠。'+(free(s)?'教我种下了第一垄菜。':'送了种子和竹材。'):'在老屋门口认出了我。他帮我扶着窗，没问放几天假。'
  const teacher=s.giftDay===s.day?`今天送去一份${s.lastGift}，她收下了。`:
    !s.echo?s.meetDay===s.day?'住在池塘边。约好明天再去看纸船。':'池塘边的纸船，漂过岸了吗？':
    s.giftDay&&!s.replied?'她好像有东西想捎给我。':s.replied?'收下了她回赠的'+cropCatalog[pumpkin].seedName+'。':'就住在池塘边。下次给她带点自家菜。'
  return `<div class="lp-neighbors">
    ${neighbor('村长',farming(s)?'farm':'',s.trip.chiefPhone?'留了电话。说好有事就给他打。':s.trip.kettle?'他在地头，过去跟他留个电话吧。':elder)}
    ${s.met?neighbor('许知书','center',s.trip.xuPhone?'留了电话。她家的推车往左偏。':s.echo&&(!s.giftDay||s.replied)?'窗台上夹着纸船，去晾衣竿前搭把手。':teacher):''}
    ${['box','met','back','home','done'].includes(s.trip.stage)?neighbor('陈川','town',s.trip.city==='away'?'以前坐我后排。他还以为我只是回来小住。':s.trip.city==='truth'?'在车站对面开面馆。我告诉他，我搬回村了。':'老同学，约我去镇客运站对面的面馆。'):''}
    </div>${!s.met&&free(s)?links(link('route','去村中心逛逛','pin','center')):''}`
}
function plotNote(p){
  if(p.stage==='wild')return '杂草还在，先用锄头翻土。'
  if(p.stage==='dug')return '土已经翻好，选一包种子就能播种。'
  if(p.stage==='ripe')return p.crop+'熟了，收菜时会自动留下一份种子。'
  return `${p.wet?'今天浇过了':'今天还没浇水'}，${p.crop}还要长 ${crops[p.crop].nights-p.age} 晚。${p.stake?'竹架已搭好。':''}`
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
    <p><b>第 ${active+1} 垄　</b>${farming(s)?plotNote(s.plots[active]):'草都长高了。等安顿下来再来看看。'}</p>
    ${free(s)?`<p class="lp-whisper">随身有菜 ${full(s.produce)} 份，竹筐装了 ${full(s.crate)} 份，待收 ${quote(s.crate)} 元。</p>`:''}
    ${links(travel,link('profile','查看账本','coin'))}`
}
// 早期回村存档还没有逐条手记，仅按已发生的阶段展示一行近况。
function currentNote(s){
  if(newlyHome(s))return '我把那张车票夹进了日记。'
  if(s.phase==='gather')return '村长让我去后山捡几块木板，先把窗户补好。'
  if(s.day===1)return '窗子终于不漏风了。'
  if(s.phase==='morning')return '门槛上多了一道影子。出去看看吧。'
  if(s.phase==='lesson')return '接过村长的种子，得学着打理自家的地了。'
  if(s.paid)return '今早收到了卖菜钱。'
  if(s.giftDay===s.day)return '送了许老师一份自己种的菜。'
  if(s.echo)return '许老师说，那只纸船漂到了对岸。'
  if(s.met)return '和许知书在池边折了一只纸船。'
  return '屋下的田已经开了第一垄。'
}
function journal(s,g,selected){
  const logs=s.entries, index=Number(selected)
  const i=selected!==''&&logs[index]?index:logs.length-1
  const line=logs[i]||{day:s.day,text:currentNote(s)}
  const arrow=(to,alt,glyph)=>`<button data-do="detail" data-key="${to}" aria-label="${alt}" ${logs[to]?'':'disabled'}>${icon(glyph)}</button>`
  return `<div class="lp-entry"><div class="lp-turn">${arrow(i-1,'上一篇','back')}
    <b>第 ${line.day} 天${logs.length?'　·　'+(i+1)+' / '+logs.length:''}</b>${arrow(i+1,'下一篇','arrow')}</div>
    <p>${text(line.text)}</p></div>
    <button class="lp-motive" data-do="guide">${icon('pin')}<span><strong>${g.title}</strong><small>${g.detail}</small></span>${icon('arrow')}</button>
    ${links(link('map',inTown(s.zone)?'镇上地图':'村子地图','map'),link('help','玩法帮助','info'))}`
}
function news(s,d){
  const field=Object.entries(crops).map(([n,c])=>`<div>${drawing(c.art)}<b>${n}</b><small>${c.price} 元一份</small></div>`).join('')
  const tips=['风从池面上过，岸边的树影一晃一晃。','日头照到屋檐下，几只燕子在衔泥。','沿着田埂走，小心别踩坏新长的苗。']
  const text=newlyHome(s)?'车站外的花开了。风一吹，花瓣从站台一路飘进村里。':
    s.day===1?'后山有几块拆下来的木板。谁家要修窗，尽管拿去用。':
    s.met&&!s.echo?'池塘边多了一只纸船。风往哪边吹，它就往哪边去。':tips[s.day%tips.length]
  return `<div class="lp-scene">${d.fair?`<strong>${icon('star')}今日 · ${d.fair}</strong>`:''}</div>
    <p>${text}</p>
    ${farming(s)?`<h3>田边收菜价</h3><div class="lp-prices">${field}</div>
    <p class="lp-whisper">装进地头竹筐，明早结账。</p>`:''}
    ${links(link('calendar','翻日历','sun'),link('leisure','拍一张照','camera'))}`
}

export function lifePage(s,mode,selected,{date,goal}){
  const draw={calendar:()=>calendar(s,date),profile:()=>profile(s),social:()=>social(s),
    business:()=>business(s,selected),journal:()=>journal(s,goal,selected),news:()=>news(s,date)}
  const meters=[['clock','时间',clock(s)],['energy','精力',s.energy],['smile','心情',s.mood],['coin','存款',s.cash]]
  return `<article class="folio lp-page ${mode}" aria-label="${titles[mode]}">
    <header><strong class="lp-seal">归<br>乡</strong><div><small>${dateLine(date)}</small><h2>${titles[mode]}</h2></div>${blossom}
    <button class="round" data-do="close" aria-label="收起">${icon('close')}</button></header>
    <section class="lp-body">${draw[mode]()}</section>
    <div class="lp-stats">${meters.map(([ic,n,v])=>`<span title="${n}" aria-label="${n}${v}">${icon(ic)}${v}</span>`).join('')}</div>
  </article>`
}
