// GM 面板仅编辑临时副本。应用时重新走正式读档校验，取消不会提交任何命令。
import {rows as tableRows} from '../data/tables.mjs'
import {band,fullness,mealText} from '../systems/life/diet.mjs'
import {icon} from '../shared/icons.mjs'
import {saveKey,locations,crops,pace} from '../data/data.mjs'
import {clock,restore} from '../core/state.mjs'
import {encodeProgress} from '../save/dialogue-save.mjs'
import {bus,showTime} from '../systems/travel/trip.mjs'
import {inTown} from '../systems/travel/town-walk.mjs'
import {chapters,chapter} from './gm-chapters.mjs'
import {careerStart,workroomStart} from './career-start.mjs'
const episodes=[...chapters,...tableRows('careerStart').map(row=>({...row,id:row.key,career:true}))]
import {cashMax,gmAction} from './gm-actions.mjs'

export const gmKey=saveKey+'.gm'
const tabs={chapters:'剧情',career:'手艺',warp:'传送',time:'时间',items:'资源'}
const village=['station','home','room','hill','farm','center']
const town=['town','street','wharf','school']
const button=(op,label,key='',extra='')=>`<button type="button" data-gm="${op}" data-key="${key}" ${extra}>${label}</button>`
const describe=s=>'第 '+s.day+' 天 · '+locations[s.zone]+' · '+clock(s)
const marks=on=>'aria-pressed="'+Boolean(on)+'"'
const grid=(buttons,four=false)=>'<div class="gm-grid'+(four?' gm-four':'')+'">'+buttons+'</div>'
const stamp=(name,text)=>icon(name)+'<span>'+text+'</span>'
const group=(title,body)=>'<h3>'+title+'</h3>'+body

function page(tab,s,frozen,picked){
  if(tab==='chapters'||tab==='career'){
    const direct=tab==='career'?grid(['cook','craft'].map(key=>button('studio',key==='cook'?'直达饭铺':'直达工坊',key,marks(picked==='studio-'+key))).join('')):''
    return direct+'<p>可沿用当前进度，或选一个起点重置调试副本。</p><div class="gm-episodes">'+
      episodes.filter(c=>!!c.career===(tab==='career')).map(({id,label,detail})=>button('chapter','<b>'+label+'</b><small>'+detail+'</small>',id,marks(picked===id))).join('')+'</div>'
  }
  if(tab==='warp'){
    const area=zones=>grid(zones.map(z=>button('warp',locations[z],z,marks(z===s.zone))).join(''),zones.length===4)
    return group('柳溪村',area(village))+group('柳溪镇',area(town))+
      (s.trip.stage==='done'?'<p>传送保留当前日期与物品，镇内最晚停在末班车时间。</p>':
        '<p>传送遵循剧情解锁进度。要看全镇，可先切换到第五天。</p>'+button('chapter','从第五天重游柳溪镇','town'))
  }
  if(tab==='time'){
    const end=inTown(s.zone)?bus.lastBack:pace.dayEnd
    return group('自然时钟',button('freeze',stamp('clock',frozen?'时钟已暂停 · 点击恢复':'暂停时间流逝'),'',marks(frozen)))+
      '<p>暂停后仍可移动、互动和睡觉，乘车等事件依然计时。</p>'+
      group('调整时刻 · '+showTime(pace.dayStart)+' – '+showTime(end),
        '<div class="gm-edit"><input id="gm-time" aria-label="游戏时刻" type="time" value="'+showTime(s.minute)+'" min="'+showTime(pace.dayStart)+'" max="'+showTime(end)+'">'+button('time','设定时刻')+'</div>')+
      grid([pace.dayStart,bus.lastOut,bus.warn,end].map(m=>button('time',showTime(m),m)).join(''),true)+
      group('结算',button('tomorrow',stamp('moon','回屋睡到明天')))
  }
  const rows=Object.keys(crops).map(n=>n+' '+s.produce[n]+' / '+s.seeds[n]).join('　')
  return group('存款 · '+s.cash+' 元','<div class="gm-edit"><input id="gm-cash" type="number" min="0" max="'+cashMax+'" step="1" inputmode="numeric" aria-label="存款金额" value="'+s.cash+'">'+button('cash','设定存款')+'</div>')+
    group('行囊 · 收成 / 种子','<p>'+rows+'</p>'+grid(button('stock','补充收成','produce')+button('stock','补充种子','seeds')+button('stock','竹材 × '+s.bamboo+'　＋','bamboo')))+
    group('田地与劳作',grid(button('water','全部浇水')+button('ripe','作物成熟')+button('materials','备齐修屋材料')+button('recover',mealText('gmRecover')),true))+
    group(mealText('gmHunger',{value:fullness(s),state:band(s).label}),
      grid(tableRows('satietyBand').map(row=>button('appetite',row.label,row.key)).join('')+button('exhaust',mealText('gmTired'))))+
    '<p>当前精力 '+s.energy+'，心情 '+s.mood+'。浇水和成熟只对已经种下的地生效。</p>'
}

export function createGM({apply,leave}){
  const dialog=document.createElement('dialog')
  dialog.className='gm-panel'
  dialog.setAttribute('aria-label','GM 调试手册')
  document.body.append(dialog)
  let draft,original,active,frozen,oldFreeze,previous,tab,picked
  const find=selector=>dialog.querySelector(selector)
  function paint(message='',focus=null){
    const scroll=find('.gm-body')?.scrollTop||0
    dialog.innerHTML=`<header><div><h2>GM 调试手册</h2><small>${describe(draft)}${frozen?' · 已停表':''}</small></div>
      ${button('cancel',icon('close'),'','aria-label="取消并关闭"')}</header>
      <nav aria-label="调试分类">${Object.entries(tabs).map(([k,title])=>button('tab',title,k,marks(k===tab))).join('')}</nav>
      <div class="gm-body">${page(tab,draft,frozen,picked)}</div>
      <div class="gm-hint" role="status"></div>
      <footer>${active?button('exit','退出 GM'):previous?button('resume','续上次 GM'):'<small>独立存档</small>'}
        ${button('reset','撤销修改')}${button('apply',active?'应用修改':'进入 GM')}</footer>`
    find('.gm-hint').textContent=message||'GM 单独存档。关闭手册会放弃未应用的修改。'
    if(focus){
      const next=[...dialog.querySelectorAll('[data-gm]')].find(b=>b.dataset.gm===focus.gm&&b.dataset.key===focus.key)
      next?.focus({preventScroll:true})
      if(focus.gm!=='tab')find('.gm-body').scrollTop=scroll
    }
  }
  function open(s,enabled,stop,last){
    original=s;active=enabled;oldFreeze=stop;previous=last
    draft=s;frozen=stop;tab=active?'warp':'chapters';picked=''
    paint()
    dialog.showModal()
    find('[data-gm=tab][aria-pressed=true]').focus({preventScroll:true})
  }
  function run(data){
    const {gm:op,key}=data
    if(op==='cancel')return dialog.close()
    if(op==='exit'){dialog.close();leave();return}
    // 手机输入完成后可能直接切页或应用，把尚未点“设定”的数值也带上。
    const input=find('input')
    if(input&&(input.validity.badInput||input.value!==input.defaultValue)&&
       !['cash','time','reset','resume','chapter'].includes(op)){
      const cash=input.id==='gm-cash'
      const result=gmAction(draft,cash?'cash':'time',input.valueAsNumber/(cash?1:60000))
      if(!result.state){find('.gm-hint').textContent=result.message;return}
      draft=result.state
      input.defaultValue=input.value
    }
    if(op==='apply'){
      const next=restore(encodeProgress(draft))
      if(!next)return paint('当前进度无法载入，请撤销修改或重选剧情。')
      dialog.close();apply(next,frozen);return
    }
    if(op==='tab'){tab=key;return paint('',data)}
    if(op==='resume'){
      draft=previous;picked='';frozen=false
      return paint('已选上次 GM 进度，点「进入 GM」继续。',data)
    }
    if(op==='reset'){
      draft=original;frozen=oldFreeze;picked=''
      return paint('已还原到打开手册时的进度。',data)
    }
    if(op==='studio'){
      draft=workroomStart(key==='craft');picked='studio-'+key
      return paint('已到铺门口。进入 GM 后点身旁的铺子，开始试玩。',data)
    }
    if(op==='chapter'){
      const item=episodes.find(c=>c.id===key)
      draft=item.career?careerStart(key):chapter(key);picked=key
      return paint('已选「'+item.label+'」。可继续调整，或点右下角开始。',data)
    }
    if(op==='freeze'){
      frozen=!frozen
      return paint(frozen?'应用后暂停自然计时。':'应用后恢复自然计时。',data)
    }
    let value=key
    if(op==='cash')value=find('#gm-cash').valueAsNumber
    if(op==='time')value=key?Number(key):find('#gm-time').valueAsNumber/60000
    const {state,message}=gmAction(draft,op,value)
    if(!state){find('.gm-hint').textContent=message;return}
    draft=state
    if(op==='warp'||op==='tomorrow')picked=''
    paint(message,data)
  }
  dialog.onclick=e=>{
    e.stopPropagation()
    const b=e.target.closest('button[data-gm]')
    if(b)run(b.dataset)
  }
  dialog.onkeydown=e=>{
    e.stopPropagation()
    if(e.key==='F8'){e.preventDefault();if(!e.repeat)dialog.close()}
    if(e.key==='Enter'&&e.target.tagName==='INPUT'){
      e.preventDefault()
      run({gm:e.target.id==='gm-cash'?'cash':'time',key:''})
    }
  }
  return {open,get opened(){return dialog.open}}
}
