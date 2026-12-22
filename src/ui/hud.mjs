import {feedback} from '../data/feedback.mjs'
import {actor} from '../data/actors.mjs'
import {rows,byKey} from '../data/tables.mjs'
import {icon,blossom} from '../shared/icons.mjs'
import {round} from './paper.mjs'
import {locations,opening} from '../data/data.mjs'
import {scenes} from '../world/geography.mjs'
import {dateOf} from '../systems/life/life.mjs'
import {enabled,band,mealText} from '../systems/life/diet.mjs'
import {sound} from '../audio/sound.mjs'
const $=id=>document.getElementById(id)
const tiles=rows('hotkey').filter(t=>t.tile!==null).map(r=>[r.key,r.label,r.shortcut,r.tile])
const arrows=['→','↘','↓','↙','←','↖','↑','↗']
export const shortcuts=Object.fromEntries(rows('hotkey').filter(r=>r.shortcut).map(r=>[r.shortcut.toLowerCase(),r.key]))
export function obstacles(){
  return [...['date','tools','intent','location','packet','letters','dock'].map($),$('date').querySelector('.meters')].filter(n=>n?.offsetWidth).map(n=>n.getBoundingClientRect())
}
export function createHud(){
  let calendar='',hint='',lastGoal='',lastDirection=''
  $('dock').innerHTML=tiles.map(([id,name,k,i])=>`<button class="tile" data-do="${id}" title="${name}${k?' ('+k+')':''}" aria-label="${name}"><i class="prop" aria-hidden="true" style="background-position:${i%3*50}% ${Math.floor(i/3)*100}%"></i><span>${name}</span></button>`).join('')
  $('tools').innerHTML='<button class="cash" data-do="profile" title="'+actor('player').fullName+' · 随身钱袋">'+icon('coin')+'<b></b></button>'+round('map','村子地图与手记 ('+byKey('hotkey','map').shortcut+')')+round('settings','设置')
  $('date').innerHTML=`<button class="calendar" data-do="calendar" aria-label="日历与人生进度"><strong></strong><span><b></b><span></span></span></button>
    <button class="meters" data-do="meters">${['energy','smile'].map((i,index)=>`<span title="${index?'心情':'精力'}">${icon(i)}<b><em></em></b><small></small></span>`).join('')}
      <i class="satiety" hidden>${icon('food')}<strong></strong></i></button>`
  $('guide').innerHTML='<span class="needle"></span><span class="intentCopy"><strong></strong><small></small></span><b></b>'
  $('pin').innerHTML=icon('close')
  const currency=$('tools').querySelector('b'),cal=$('date').firstElementChild,meters=cal.nextElementSibling
  const appetite=meters.querySelector('.satiety')
  const guide=$('guide'),pin=$('pin'),caption=guide.querySelector('.intentCopy')
  function toggle(collapse){
    guide.hidden=collapse
    pin.innerHTML=icon(collapse?'pin':'close')
    pin.setAttribute('aria-expanded',String(!collapse))
    pin.title=collapse?'展开指引':'收起指引'
    pin.setAttribute('aria-label',pin.title)
    $('intent').classList.toggle('folded',collapse)
  }
  function update(s,run,ride,gmStatus='',venue=''){
    const state=enabled(s)?band(s):null
    const token=[s.day,s.zone,venue,Math.floor(s.minute),s.cash,s.night,s.energy,s.mood,state?.key,run,ride,s.readDay,gmStatus].join('/')
    if(token===calendar)return
    calendar=token
    const d=dateOf(s),weather=s.night?'moon':({晴:'sun',阴:'cloud',雪:'snow',雨:'rain'})[d.weather]
    const time=[Math.floor(s.minute/60),Math.floor(s.minute%60)].map(v=>String(v).padStart(2,'0')).join(':')
    cal.firstElementChild.textContent=d.season
    cal.lastElementChild.firstElementChild.textContent=`第${d.year}年 · ${d.season}${d.day}日`
    cal.lastElementChild.lastElementChild.innerHTML=icon(weather)+d.weather+'<time>'+time+'</time>'
    cal.title='回村第 '+s.day+' 天 · '+(s.phase==='free'?'查看日历':'剧情期间时钟暂停')
    appetite.hidden=!state
    meters.title=state?mealText('dietMeters'):'精力与心情'
    meters.setAttribute('aria-label',`精力 ${s.energy}，心情 ${s.mood}`+(state?'，'+state.label+'，'+mealText('restView'):''))
    if(state){
      meters.dataset.band=state.key
      appetite.lastElementChild.textContent=state.label
    }else delete meters.dataset.band
    for(const [index,value] of [s.energy,s.mood].entries()){
      const row=meters.children[index]
      row.querySelector('em').style.width=100*value/(index?opening.maxMood:opening.energy)+'%'
      row.lastElementChild.textContent=value
    }
    $('location').innerHTML=(gmStatus?'<button class="gm-tag" data-do="gm" title="GM 调试（F8）">'+gmStatus+'</button>':icon('pin'))+(venue||locations[s.zone])+(ride?' · 骑行':run&&s.zone!=='room'?' · 奔跑':'')
    currency.textContent=s.cash.toLocaleString('zh-CN')
    const letters=$('letters'),edition=d.fair+'-'+(s.readDay!==s.day)
    if(letters.dataset.edition!==edition){
      letters.dataset.edition=edition
      letters.innerHTML=`<button id="news" class="round" data-do="news" aria-label="柳溪村报${s.readDay!==s.day?'，未读':''}" title="柳溪村报">${icon('paper')}${s.readDay!==s.day?'<i></i>':''}</button><button class="round pastime" data-do="leisure" title="${byKey('hotkey','leisure').label} · 拍照与相册 (${byKey('hotkey','leisure').shortcut})">${icon('camera')}${byKey('hotkey','leisure').label}</button>${d.fair?'<button class="fair" data-do="fair" title="今日节庆 · 查看村报">'+icon('star')+d.fair+'</button>':''}`
    }
    const tip='<kbd>WASD</kbd> 移动　<kbd>Shift</kbd> '+(run?'切换步行':'切换跑步')+'　<kbd>E</kbd> 互动　<kbd>'+byKey('hotkey','map').shortcut+'</kbd> '+byKey('hotkey','map').label
    if(tip!==hint)$('pc').innerHTML=hint=tip
    sound.scene(d.season,d.weather,!!venue||s.zone==='room',s.night,s.zone)
  }
  function direct(s,p,goal,touch){
    if(!goal)return
    const label=goal.title+' / '+goal.detail
    if(label!==lastGoal){
      lastGoal=label
      caption.firstElementChild.textContent=goal.title
      caption.lastElementChild.textContent=goal.detail
      guide.title=label+' · 点击沿路前往'
    }
    const dest=goal.dest||scenes[s.zone].points.find(q=>q.id===goal.id)
    if(!dest)return
    const dx=dest.x-p.x,dy=dest.y-p.y,distance=Math.hypot(dx,dy),near=distance<=dest.r
    const dir=near?'✓':arrows[(Math.round(Math.atan2(dy,dx)*4/Math.PI)+8)%8]
    const steps=near?(touch?'互动':'按 E'):Math.ceil(distance/28)+' 步'
    if(dir+steps===lastDirection)return
    lastDirection=dir+steps
    guide.firstElementChild.textContent=dir
    guide.lastElementChild.textContent=steps
  }
  return {update,direct,toggle}
}

export function helpPage(){
  const commands=['map','bag','social','business','journal','leisure']
    .map(key=>byKey('hotkey',key)).filter(t=>t.shortcut).map(t=>[t.shortcut,t.label])
  return `<article class="folio keyhelp">${blossom}${round('close','收起')}<h2>${feedback('helpTitle')}</h2><p>${feedback('helpMove')}</p><div>${[['WASD','移动'],['Shift','切换奔跑'],['E','互动'],['B','骑车或下车'],['Q','田间换种'],...commands,['Esc','返回或设置']].map(([k,t])=>'<span><kbd>'+k+'</kbd>'+t+'</span>').join('')}</div><p>${feedback('helpRide')}</p></article>`
}
