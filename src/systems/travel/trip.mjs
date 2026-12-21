import {pumpkin} from '../../data/catalog.mjs'
// 《回来的车》独立于种地教学的进度。读写原存档，所有分支都以玩家实际完成的动作推进。
import {pace} from '../../data/data.mjs'
import {record,reflect} from '../life/life.mjs'

export const bus={lastOut:15*60+30,lastBack:18*60+10,ride:35,warn:17*60+30}
export const showTime=m=>[Math.floor(m/60),Math.floor(m%60)].map(v=>String(v).padStart(2,'0')).join(':')
export const tripDefaults=()=>({
  stage:'start',noticeDay:0,legacy:false,doze:false,kettle:false,chiefPhone:false,xuPhone:false,
  city:'',pickup:'',foot:'',light:false,fried:false,sale:null,visit:false,readSale:false,
  opened:false,pending:'',porridgeDay:0,doorstep:false
})
export const canScoop=s=>s.echo&&!s.trip.xuPhone&&!(s.giftDay&&s.giftDay<s.day&&!s.replied)
export const promised=s=>s.giftDay===s.day&&s.lastGift===pumpkin&&s.trip.porridgeDay!==s.day
export const needNotice=s=>s.phase==='free'&&s.trip.stage==='start'&&s.harvests>0
export const canDepart=s=>['notice','done'].includes(s.trip.stage)&&s.day>s.trip.noticeDay
export function tripBlock(s,to){
  const t=s.trip
  if(to==='town'){
    if(s.day===1)return '先修缮房屋吧。'
    if(s.phase!=='free')return '先跟村长学完种地吧。'
    if(t.stage==='start'){
      if(s.harvests)return '先回老屋，看看晚上有没有取件消息。'
      return s.plots.some(p=>p.stage==='ripe')?'先收了地里那茬菜，回屋看看取件消息。':'箱子还没到。明早先去地里看看吧。'
    }
    if(['back','home'].includes(t.stage))return '把箱子带回屋，今晚先把灯安好吧。'
    if(s.day===t.noticeDay)return '托运单收好了。明早再来坐车吧。'
    if(s.minute>bus.lastOut)return '进镇的末班车已开，明天 '+showTime(bus.lastOut)+' 前再来吧。'
  }
  if(s.zone==='town'&&to==='station'){
    if(t.stage==='out')return '先去行包房，别把箱子落在镇上了。'
    if(t.stage==='box')return '箱子还没封好，先去对面的面馆找陈川。'
  }
  return ''
}
function say(s,id){s.talk=id;s.line=0}
function hold(s,id){
  s.trip.pending=id
  return {open:'trip',key:id}
}
function time(s,m){
  s.minute=m
  s.night=m>=pace.dusk
}
export function evening(s,bedtime=false){
  if(s.talk||s.zone!=='room'||s.trip.pending||!needNotice(s)||!(bedtime||s.night||s.trip.legacy))return false
  s.trip.doze=bedtime
  if(bedtime&&!s.night)time(s,pace.dusk)
  say(s,'notice')
  return true
}
export function reenter(s,from){
  const t=s.trip
  if(t.stage==='back'&&!t.doorstep&&from==='station'&&s.zone==='home')say(s,'walkHome')
  if(s.zone!=='room')return
  if(t.stage==='back'){
    t.stage='home'
    record(s,'箱子搁在窗边的桌子旁。今晚把它拆了吧。')
  }
  evening(s)
}
export function tripMove(s,to,enter){
  if(to!=='town'&&s.zone!=='town')return
  const why=tripBlock(s,to)
  if(why)return {message:why}
  const t=s.trip
  if(t.stage==='done'){
    time(s,Math.min(s.minute+bus.ride,pace.dayEnd))
    enter(s,to)
    return {sound:'step'}
  }
  say(s,to==='town'?'outward':'returning')
  return {}
}
export function tripAction(s,id){
  const t=s.trip
  switch(id){
    case 'chief':
      if(s.phase!=='free'||!s.harvests||t.chiefPhone)return
      say(s,t.kettle?'chiefCall':'kettle')
      break
    case 'teacher':
      if(!promised(s))return
      if(!s.night)return {open:'invite'}
      say(s,'porridge')
      break
    case 'rod':
      if(!canScoop(s))return
      say(s,'rod')
      break
    case 'parcel':
      if(t.stage==='out')return hold(s,'cargo')
      return {message:t.stage==='box'?'陈川在车站对面的面馆等我。':'柜台上没有我的行李了。'}
    case 'noodles':
      if(t.stage==='out')return {message:'面香飘到街上。围裙上沾着白面的那个人，正往行包房走。'}
      if(t.stage==='box'){
        if(t.city)return hold(s,'slips')
        say(s,'request')
      }else say(s,t.visit?'chenChat':'kitchenVisit')
      break
    case 'market':
      if(t.sale)return hold(s,'ledger')
      say(s,'bazaar')
      break
    case 'lamp':
      if(t.stage==='home'){
        return hold(s,t.opened?'fold':'unbox')
      }
      if(t.stage==='done')return {open:'light'}
      return
    case 'bed':
      if(t.stage!=='home')return
      return {message:'窗边还有最后一只箱子。先把台灯安好吧。'}
    default:return
  }
  return {}
}

export function meetAtDusk(s){
  if(!promised(s)||s.talk||s.trip.pending||s.zone!=='center')return false
  if(!s.night)time(s,pace.dusk)
  say(s,'porridge')
  return true
}

// 实物面板的提交点。关闭、刷新、重复点击不越过下一段对白。
export function finishObject(s,kind,value){
  const t=s.trip
  if(s.talk||!kind||t.pending!==kind)return false
  const follow={pole:'wet',cargo:'parcel',slips:'address',phone:'call',unbox:'light',fold:'lit',ledger:'ledger'}
  if(!Object.hasOwn(follow,kind))return false
  if(kind==='phone'){
    if(!['self','chief','xu'].includes(value)||value==='chief'&&!t.chiefPhone||value==='xu'&&!t.xuPhone)return false
    t.pickup=value
  }
  if(kind==='unbox'){
    t.opened=true
    if(!s.night)time(s,pace.dusk)
  }
  if(kind==='fold'){
    if(!['paper','ticket'].includes(value))return false
    t.foot=value
    t.light=true
  }
  t.pending=''
  say(s,follow[kind])
  return true
}
export function adjustLamp(s,action){
  const t=s.trip
  if(s.zone!=='room'||t.stage!=='done'||s.talk)return
  if(action==='switch'){
    t.light=!t.light
    return t.light?'咔嗒。灯亮了。':'咔嗒。关好了。'
  }
  if(action==='rubber'&&s.walks.rubber){
    const ticket=t.foot==='ticket'
    s.walks.rubber=false
    t.foot='rubber'
    record(s,'把五金铺给的橡胶皮剪成小方块，粘在灯底下。'+(ticket?'摊开车票，上头多了个浅浅的圆印。':'按了好几次，灯都没晃。'))
    return ticket?'灯垫稳了。车票也收回了行囊。':'灯稳稳当当的了。'
  }
  if(action==='take'&&t.foot==='ticket'){
    t.foot=''
    return '车票夹回日记。灯脚又有点晃了。'
  }
  if(action==='pad'&&!t.foot){
    t.foot='ticket'
    return '沿着旧折痕垫好。桌上静了。'
  }
}
export function afterTripLine(s,name,enter,sleep){
  const t=s.trip
  switch(name){
    case 'first':
      if(!t.kettle)say(s,'kettle')
      break
    case 'kettle':
      t.kettle=true
      record(s,'村长以为我还会回城。他提着漏水的壶，一路小跑。')
      return '去田边找村长，能留个电话。'
    case 'chiefCall':
      t.chiefPhone=true
      record(s,'留了村长的号码。他说不认识的来电，他一概当成卖化肥的。')
      return '记下了村长的电话'
    case 'rod':return hold(s,'pole')
    case 'wet':
      t.xuPhone=true
      record(s,'跟许知书捞起一只泡软的纸船。她给我留了电话。')
      return '记下了许知书的电话'
    case 'porridge':
      t.porridgeDay=s.day
      if(s.lastMeal!==s.day){
        s.lastMeal=s.day
        reflect(s,'meal','和许知书一起喝了'+pumpkin+'粥。')
      }else record(s,'吃过饭了，也陪许知书坐了一会儿。')
      break
    case 'notice':{
      t.stage='notice';t.noticeDay=s.day;t.legacy=false
      record(s,'镇客运站有我一箱行李。明早往西去车站，先问回村的末班车。')
      if(t.doze){t.doze=false;return sleep(s)}
      return '托运单夹进了行囊。明早可以进镇。'
    }
    case 'outward':
      t.stage='out'
      time(s,s.minute+bus.ride)
      enter(s,'town')
      record(s,'去取最后一箱行李。回村末班车 '+showTime(bus.lastBack)+'，在镇客运站坐。')
      return '到了镇上。行包房就在客运站旁。'
    case 'parcel':
      t.stage='box'
      record(s,'箱底坏了，遇到了老同学陈川。他在车站对面开面馆。')
      break
    case 'request':return hold(s,'slips')
    case 'address':
      t.stage='met'
      record(s,t.city==='truth'?'我告诉川子，我回来住了。他没接着往下问。':'我只说那天不在。川子还以为我过几天就回城。')
      return '可以逛逛菜市，也可以去客运站坐回村的车。'
    case 'kitchenVisit':t.visit=true;break
    case 'ledger':
      if(!t.readSale)record(s,'过秤簿里有一行写着老屋。我的菜比我先到了镇上。')
      t.readSale=true
      break
    case 'returning':return hold(s,'phone')
    case 'call':
      time(s,Math.min(bus.lastBack,s.minute)+bus.ride)
      t.stage='back'
      enter(s,'station')
      say(s,'reunion')
      break
    case 'walkHome':
      t.doorstep=true
      record(s,({chief:'村长带了小车来接我。',xu:'许知书家的小车一路往左偏。',self:'我自己把箱子搬回了老屋。'})[t.pickup])
      break
    case 'light':return hold(s,'fold')
    case 'lit':
      t.stage='done'
      record(s,'去镇上把最后一箱东西取回来了。原来川子也有办不明白的事。明天得给灯找块橡胶皮。')
      return '《回来的车》 · 灯亮了。往后可以自由往返村镇。'
  }
}
