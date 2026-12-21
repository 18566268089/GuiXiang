import {url} from './artwork.mjs'
import {drawing,bindGoodsArt} from './satchel.mjs'

// 灶台只展示传入的食材快照。选菜时更新便签，扣料和出锅交给外层处理。
export function renderField({layer,sp,s,esc,icon,unavailable,clk,tap}){
  const {items,title,sub}=sp
  const stats=[
    ['clock',clk(s.minute)],['energy',s.energy],['smile',s.mood],['coin',s.money.toLocaleString('zh-CN')]
  ].map(([key,value])=>'<span>'+icon(key)+esc(value)+'</span>').join('')

  function choice(item,index){
    const reason=unavailable(item)
    const label=esc([item.label,reason].filter(Boolean).join('，'))
    return `<button type="button" class="option fieldObject" data-option="${index}" data-inspect aria-pressed="false" aria-label="${label}">
      <span class="fieldStill"></span>
      <span class="fieldTag"><b>${esc(item.label)}${reason?'<em>!</em>':''}</b></span>
    </button>`
  }
  layer.innerHTML=`<article id="field" class="bench scene-cook ${items.length>3?'crowded':''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <header><i aria-hidden="true"></i><h2>${esc(title)}</h2>
      <button type="button" data-cmd="close" aria-label="离开" title="离开">${icon('close')}</button>
    </header>
    <div class="fieldStats">${stats}</div>
    <div id="sheet"><div class="fieldStage">
      <div class="fieldWindow" aria-hidden="true" style="--ratio:2"><div class="fieldView" data-art="activities" style="background-image:var(--field-activities);background-size:100% 200%;background-position:0% 100%"></div></div>
      <div class="fieldSubtitle"><span>${esc(sub)}</span></div>
      <div class="fieldDisplay${items.length===4?' four':''}">${items.map(choice).join('')}</div>
    </div></div>
    <footer aria-live="polite"></footer>
  </article>`
  const field=layer.firstElementChild,slip=field.querySelector('footer')
  field.style.setProperty('--field-activities','url("'+url('activities')+'")')
  bindGoodsArt(field)

  function pick(index){
    const item=items[index]
    for(const el of field.querySelectorAll('[data-inspect]'))el.setAttribute('aria-pressed',Number(el.dataset.option)===index)
    if(!item){
      slip.innerHTML='<div class="fieldHint">'+icon('leaf')+'<div><b>挑一道想做的，看看还缺哪样。</b></div></div>'
      return
    }
    const reason=unavailable(item)
    const parts=Object.entries(item.needs).map(([name,n])=>{
      const have=s.bag[name]||0
      return '<span'+(have<n?' class="short"':'')+'>'+drawing(name)+esc(name)+' '+have+'/'+n+'</span>'
    }).join('')
    slip.innerHTML=`<div class="fieldQuote"><strong>${esc(item.label)}</strong>
      <div class="fieldNeeds" aria-label="手边数量和所需数量">${parts}</div>
      <small>${esc(item.desc)}</small>${reason?'<b class="fieldReason">'+esc(reason)+'</b>':''}
    </div>
    <button type="button" data-execute="${index}" ${reason?'disabled':''}>${reason?'暂时不行':'下厨'}</button>`
  }
  pick(items.findIndex(item=>item.label===sp.held))
  field.onclick=e=>{
    const el=e.target.closest('[data-inspect]')
    if(!el)return
    e.stopPropagation()
    tap()
    pick(Number(el.dataset.option))
    if(e.detail===0)slip.querySelector('button:enabled')?.focus({preventScroll:true})
  }
  const focus=field.querySelector('[aria-pressed=true]')||field.querySelector('.fieldObject:enabled')||field.querySelector('[data-cmd=close]')
  focus.focus({preventScroll:true})
}
