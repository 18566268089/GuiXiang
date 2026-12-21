import {routes,balance} from './business-data.mjs'
import {world} from './world-data.mjs'
import {inOpening} from './homecoming.mjs'
import {weekInfo,weekLeads,weekTrades} from './week-state.mjs'
import {ticketReady} from './week-ticket.mjs'
import {drawing,bindGoodsArt} from './satchel.mjs'

const samples={
 food:['提梁食盒','生火做饭','老街 · 食堂'],
 garden:['时蔬','引水灌田','农园 · 水渠'],
 inn:['竹笼灯','布置客房','茶馆 · 客床'],
 craft:['竹篮','量竹开料','老街 · 作坊'],
 flower:['花束','包一束花','早市 · 花摊']
}
const notes=[
 '翻到箱子底，才发现还带着那根工牌挂绳。',
 '车走远了，我的手还在口袋里摸那张票。',
 '放大了阿沅发来的照片。新台灯底下，桌沿的缺口还在。',
 '第一声蝉叫的时候，我才发觉自己没戴表。',
 '小时候看露天电影，白梨总拿两个小板凳去占座。',
 '晚风吹过窗台。我把明天要穿的衣裳搭在椅背上。',
 '原来白梨也有一班很想坐的车。'
]
const seatNotes={keep:'再替我留一天。',release:'这次，让排队的人先上吧。',later:'时间那一栏，先空着。'}
const afterTrial=s=>s.week?.trade||Object.keys(samples).find(id=>s.business.trials?.[id])
const destination=s=>{
 const shops=s.business.shops,first=afterTrial(s)
 return s.business.plan?.id||(shops[first]?first:Object.keys(shops).find(id=>!shops[id].scene?.retired)||Object.keys(shops)[0]||first)
}
const readyForBack=s=>s.week||s.supper?.seat||s.days>=2||afterTrial(s)||Object.keys(s.business.shops).length
const shopName=id=>routes[id]?.name
function nextShop(s,id){
 const shop=s.business.shops[id],route=routes[id]
 if(!shop){
  const cost=route.rates[0],{time,energy}=balance.newShop
  const note=s.money<cost?'还差 '+(cost-s.money)+' 元。':s.minute+time>world.bedtime?'今天来不及了，明早再来。':s.energy<energy?'先吃点东西或休息。':'钱和精力都够。'
  return '在'+route.name+'开张要 '+cost+' 元、'+time+' 分钟、'+energy+' 点精力。'+note
 }
 if(shop.scene?.retired)return route.name+'正歇业，想再开门时翻看账本。'
 if(shop.crop||shop.room)return route.name+'有活儿在手，去工位看看进度。'
 return shop.count?route.name+'已经接待过客人了，去看看今天谁在等。':'招牌已挂好了。回'+route.name+'，亲手接一单。'
}
export function weekHint(s){
 const info=weekInfo(s),id=destination(s),lead=weekLeads(s)[0]
 if(lead)return lead.id==='week:help'?info.name+'正等我搭把手。'+lead.label+'。':info.name+'捎了封信，去老宅门前拆开。'
 if(info?.left)return info.left===1?'明早去老宅门口，看看有没有'+info.name+'的信。':'过两晚再到老宅门口，看看'+info.name+'怎么说。'
 if(id)return nextShop(s,id)
 if(s.weekTicket?.pick)return shopName(s.weekTicket.pick)+'备好了材料。到工位选「免费试工」。'
 if(ticketReady(s))return '票背写着五个地址，挑一样想亲手做的。'
 if(s.weekTicket?.deferDay===s.days)return '票根收好了，想试工时随时可以打开。'
 if(s.days===1&&!s.supper.seat)return '回到老宅，读一读书桌上那张车票。'
 if(s.days===0){
  const meal=s.supper.meal
  if(meal==='waiting')return '老宅灶台边有菜。想自己待会儿，也能直接去饭桌边跟白梨说。'
  if(meal==='carry')return '菜拌好了，端到窗边给白梨。'
  if(meal==='wash')return '吃饱了。去床边的水池洗碗。'
  if(meal==='alone')return '白梨给我留了碗饭。明早再吃也行。'
  return s.town.chapters[0]===undefined?'旧手机在老宅书桌上。那条消息还在吗？':'明早回来看看，司机说要捎个口信。'
 }
 return '五家店都肯借材料，先去试一回。'
}
function punches(s){
 const shop=s.business.shops[destination(s)]
 const business=shop&&!s.week
 const done=business?[!!s.dialogue.photo,true,shop.count>0,shop.received>0]:
  [!!s.dialogue.photo,!!afterTrial(s),s.week?.helpDay>=0,!!s.week?.read]
 const captions=business?['安顿','开张','接单','进账']:['安顿','试工','帮忙','回信']
 return '<span class="weekPunch">'+captions.map((text,i)=>'<span class="'+(done[i]?'ink':'')+'" aria-label="'+text+(done[i]?'已完成':'未完成')+'"><i aria-hidden="true">'+(done[i]?'✓':'')+'</i>'+text+'</span>').join('')+'</span>'
}
export function weekNight(s){
 const dawn=s.days===0?world.opening.money:s.dawnMoney
 const diff=Number.isSafeInteger(dawn)?s.money-dawn:null
 const purse=diff===null?'带着 '+s.money+' 元回家':diff===0?'今天钱袋没变':'今天钱袋'+(diff>0?'多了 ':'少了 ')+Math.abs(diff)+' 元'
 const energy=s.energy<world.opening.energy?'，精力从 '+s.energy+' 恢复到 '+world.opening.energy:''
 return purse+'。睡到明早七点'+energy+'。'
}
export function weekStub(s,esc,night=false){
 if(!inOpening(s)||s.days>=notes.length&&(night||!s.week&&!s.weekTicket))return ''
 const canOpen=!night&&readyForBack(s)
 const tag=canOpen?'button':'section'
 const message=night?(s.days===0?({shared:'窗边晾着两双筷子。',alone:'桌上那只倒扣的碗，摸着还是温的。',kept:'一个人吃完了，灶间还留着灯。'})[s.supper.meal]:null)||notes[s.days]||weekHint(s):weekHint(s)
 const waiting=night&&weekInfo(s)?.left
 const stamp=s.days>=notes.length?'归乡<br>存根':'归乡<br>第 '+(s.days+1)+' 天'
 return '<'+tag+' class="weekStub" '+(canOpen?'type="button" data-cmd="week"':'')+'>'+
  '<span class="weekStamp">'+stamp+'</span><span class="weekText">'+punches(s)+
  '<span>'+esc(message)+'</span>'+(waiting?'<span>'+esc(weekHint(s))+'</span>':'')+
  (canOpen?'<b>'+(s.week?.read?'重读'+esc(weekInfo(s).name)+'的信':s.week?'翻看票根上的事':'翻到车票背面')+' ›</b>':'')+'</span></'+tag+'>'
}
export function ticketPage(s,{esc,icon}){
 if((!inOpening(s)&&!s.week?.read)||!readyForBack(s))return
 const id=afterTrial(s),info=weekInfo(s),lead=weekLeads(s)[0]
 const choose=!id&&!Object.keys(s.business.shops).length
 const dest=destination(s)
 const stamp=seatNotes[s.supper.seat]||'想好了再填发车时间。'
 const objects=Object.entries(samples).map(([k,[item,verb,place]])=>
  '<button type="button" data-week-trade="'+k+'" aria-label="'+place+' · '+verb+'"'+
  (k===s.weekTicket?.pick?' aria-current="true"':'')+'>'+drawing(item)+'<b>'+verb+'</b><small>'+place+'</small></button>').join('')
 const ticket='<div class="weekPaper"><div class="weekRoute"><span>回程联</span><strong>柳溪镇　⟶　城里</strong><span>发车　____</span></div>'+
  '<p class="weekInk">'+esc(stamp)+'</p>'+punches(s)+'</div>'
 const letter=s.week?.read&&weekTrades[s.week.trade].ways[s.week.choice]
 const text=letter?'<div class="weekLetter"><small>'+esc(letter.enclosure)+'</small><p>'+esc(letter.letter)+'</p><strong>—— '+esc(info.name)+'</strong></div>':''
 const body=choose?
  '<p class="weekInvite">挑一样想试的，我带你认路。</p><div class="weekSamples">'+objects+'</div>'+
  '<p class="weekFine">店里出材料。免费试工，不花时间，也不扣精力。</p>':
  text+'<div class="weekMemory">'+drawing(samples[dest][0])+'<div><b>'+esc(shopName(dest))+'</b>'+
  (info&&!letter?'<p>'+esc(info.action||info.request)+'</p>':'')+
  '<p>'+esc(weekHint(s))+'</p></div></div>'
 const follow=lead?'<button data-week-lead>'+icon('pin')+esc(lead.label)+'</button>':
  choose?'':'<button data-week-trade="'+dest+'">'+icon('pin')+'去'+esc(shopName(dest))+'</button>'
 return {title:choose?'票背的五个地址':info?info.name+'和我':'我的第一门手艺',kind:'weekFold',body:ticket+body+
  '<div class="weekEnd">'+follow+(choose&&ticketReady(s)?'<button data-week-later>今天先逛逛</button>':'<button data-cmd="close">收好票根</button>')+'</div>',
  mount:()=>bindGoodsArt(document.querySelector('.weekFold'))}
}
