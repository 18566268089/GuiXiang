import {pumpkin} from '../data/catalog.mjs'
import {townGuide,inTown} from '../systems/travel/town-walk.mjs'
import {icon} from '../shared/icons.mjs'
import {bus,showTime,canDepart,needNotice,promised,canScoop} from '../systems/travel/trip.mjs'

export function tripGuide(s,to){
  const t=s.trip
  if(inTown(s.zone)&&t.stage==='done')return townGuide(s)
  if(s.zone==='town'){
    if(t.stage==='out')return to('town','parcel','到行包房取件','找画着歪灯泡的箱子')
    if(t.stage==='box')return to('town','noodles',t.city?'帮陈川看看车票':'去对面的小面馆','箱子裂了，找陈川帮忙')
    if(s.minute<bus.warn&&t.stage==='met'){
      if(!t.visit)return to('town','noodles','再和陈川说两句','也可以先逛菜市或坐车')
      if(t.sale&&!t.readSale)return to('town','market','在菜市对对小票','我的菜卖到哪儿了？')
    }
    return to('town','go-station','去客运站坐车','回柳溪村 · 末班 '+showTime(bus.lastBack))
  }
  if(t.stage==='back')return to('room','lamp','把箱子带回老屋','先往家走，再进屋')
  if(t.stage==='home')return to('room','lamp',t.opened?'把灯垫稳':s.night?'拆开最后一箱':'等到晚上拆箱','窗边的桌子 · 老屋')
  if(promised(s))return to('center','teacher',s.night?'去喝'+pumpkin+'粥':'傍晚一起喝粥','和许老师约好了')
  if(t.stage==='notice'){
    if(!canDepart(s)||s.minute>bus.lastOut)return to('room','bed','明早去车站','托运单已收好，先休息')
    if(s.zone==='center'&&s.giftDay>0&&s.giftDay<s.day&&!s.replied)return
    return to('station','go-town','坐班车去镇上','村西车站 · '+showTime(bus.lastOut)+' 前')
  }
  if(t.stage==='done'){
    if(s.walks.rubber&&s.zone==='room')return to('room','lamp','给灯换个脚','用老街带回来的橡胶皮')
    if(!s.walks.seen.length&&s.minute<=bus.lastOut&&['home','room','station'].includes(s.zone))
      return to('station','go-town','去镇上逛逛','东门老街 · 给台灯找块橡胶皮')
  }
  if(needNotice(s)){
    if(s.zone==='room'||s.night||t.legacy)return to('room','bed','回屋看看消息','睡前留意手机')
    if(s.zone==='center'&&canScoop(s)&&s.giftDay!==s.day)return to('center','rod','帮忙捞纸船','窗前那根晾衣竿')
    if(s.met&&(s.echo||s.meetDay===s.day))return to('room','bed','回屋看看消息','也可先装筐、赠礼或做饭')
  }
  if(s.zone==='center'&&canScoop(s)&&!Object.values(s.produce).some(Boolean))return to('center','rod','帮忙捞纸船','窗前那根晾衣竿')
}

export const saleLine=s=>Object.entries(s.trip.sale.goods).filter(([,n])=>n).map(([crop,n])=>crop+' ×'+n).join('、')
export function ledgerHTML(s){
  const sale=s.trip.sale
  return `<article class="trip-ledger" aria-label="菜市过秤簿">
    <header>柳溪镇 · 菜市</header>
    <div class="trip-book"><div><h2>过秤簿</h2><small>第 ${sale.day} 天　清早</small>
    <p>柳溪村　老屋</p><p>${saleLine(s)}</p><p>合计　${s.trip.saleAmount} 元</p><em>已付</em></div>
    <div><h2>收菜小票</h2><small>第 ${sale.day} 天</small><p>柳溪村　老屋</p><p>${saleLine(s)}</p><strong>${s.trip.saleAmount} 元</strong></div></div>
    <footer><button class="secondary" data-do="close">先合上</button><button class="primary" data-do="match">这行是我家的</button></footer>
  </article>`
}
export function lightHTML(s){
  const {light,foot}=s.trip
  return `<article class="trip-light ${light?'on':''}" aria-label="窗边的台灯">
    <button class="round" data-do="close" aria-label="放下">${icon('close')}</button>
    <button data-do="light" data-key="switch" class="drawlamp" aria-label="开关灯">
      <canvas width="800" height="480" aria-hidden="true"></canvas>
      <span>${light?'按一下，关灯':'按一下，开灯'}</span></button>
    ${s.walks.rubber?'<button data-do="light" class="primary" data-key="rubber">垫上橡胶皮</button>':
      foot==='rubber'?'<p>按了按底座，灯不晃了。</p>':foot==='paper'?'<p>包灯的硬纸片刚好垫住了灯脚。</p>':`<button data-do="light" class="secondary" data-key="${foot?'take':'pad'}">${foot?'取回灯脚下的车票':'把车票折好垫回去'}</button>`}
  </article>`
}
