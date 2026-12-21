// 新人生档的关系线。此模块不导入引擎，日历和地点脚本从同一份状态读取事实。
const trades={food:'巷口食堂',garden:'农园',inn:'民宿',craft:'手作坊',flower:'花铺'}
const props={
  watch:['market',595,643,'替白梨看摊','花摊围裙','白梨去柳湾试工了','亲自照看一阵，或请叶姨代看。'],
  meet:['station',675,607,'去车站接白梨','车窗边的花','白梨今天回柳溪','去站台，听她自己说这趟怎么样。'],
  shop:['dye',476,542,'打开七号的门','门边钥匙','七号有人等着开门','按约定领人进去，或者先替她守住那张桌子。'],
  supper:['tea',614,619,'去茶馆吃晚饭','靠窗的碗','有人给我留了晚饭','有空先过去，或在老街给对方回个信。'],
  reply:['street',825,544,'回电话商量换手','来电','我答应过，不能让人干等','另约时间或托人照应，手上的活仍由自己交付。'],
  use:['school',477,461,'到食堂帮忙','青边碗','放学后留在食堂的孩子们','看看旧碗用上了没有，今天还能搭把手。'],
  parcel:['post',656,671,'给后来人留个位置','小包裹','山上驿站收到一件回礼','到路牌旁取包裹，再给后来的人留一句话。']
}
const values={
 trial:['','cover','decline'],stall:['open','ye','closed','player'],met:['','carry','listen','missed'],
 key:['','li','shared'],desk:['','table','work'],dinner:['','promise','kept','covered','warned','missed'],
 table:['','same','call'],bowl:['','shelf','use'],names:['','wall','tray'],parcel:['','seat','map'],
 ticket:['','stay','round'],reply:['','voice','text'],contact:['','first','other'],
 hand:['','pass','sit'],work:['',...Object.keys(trades)],shopChoice:['','solo','together'],
 passed:['','门槛原片','身高照','七号的备用钥匙','空白票根','晾布的碎花边','青边碗的拓印','早市的录音带','旧站牌拓片','回乡路图','河埠照'],
}
const stamps=['morning','away','shift','due','served','appointment','mealDay','deliveryDay']
const empty=()=>({...Object.fromEntries(Object.entries(values).map(([k,list])=>[k,list[0]])),
 ...Object.fromEntries(stamps.map(k=>[k,-1])),calendar:{},guest:'',pending:{},shifts:0,servings:0})
const ensure=s=>s.thread??=empty()
export const newStory=s=>!!s.supper&&s.mode==='life'&&!s.dialogue?.legacy
const original=(s,id)=>!!s.social?.byId[id]&&!s.social.byId[id].arrival
const nat=x=>Number.isSafeInteger(x)&&x>=0
const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x)

export function validThread(s){
 const t=s?.thread
 if(t===undefined)return true
 if(!s.supper||!object(t)||!object(t.calendar)||!object(t.pending)||!nat(t.shifts)||!nat(t.servings))return false
 if(!Object.entries(values).every(([k,list])=>list.includes(t[k]))||!stamps.every(k=>Number.isSafeInteger(t[k])&&t[k]>=-1))return false
 if(typeof t.guest!=='string'||t.guest&&!Object.hasOwn(s.social?.byId||{},t.guest))return false
 if(!Object.entries(t.calendar).every(([i,v])=>/^(?:[0-9]|1[0-4])$/.test(i)&&[0,1].includes(v)))return false
 if(!Object.entries(t.pending).every(([id,v])=>Object.hasOwn(s.social?.byId||{},id)&&typeof v==='string'&&v.length<=180))return false
 if(t.appointment>s.days+1||t.deliveryDay>s.days||t.morning>s.days||t.away>s.days+1||t.due>s.days||t.served>s.days||t.shift>s.days||t.mealDay>s.days)return false
 return (!t.passed||t.hand==='pass')&&(!t.trial||t.away>=0)&&(!t.dinner||t.due>=0)
}
export function threadView(s){
 const t=s.thread||{}
 const liAway=newStory(s)&&t.away===s.days
 return {stall:liAway?t.stall:'open',liAway,key:t.key||'',dinner:t.dinner||'',bowl:t.bowl||'',passed:t.passed||''}
}
export function threadObjects(s,area){
 const place=typeof area==='string'?area:area?.id
 if(!s.thread)return []
 const v=threadView(s),t=s.thread
 return [v.liAway&&'watch',v.key&&'shop',v.bowl&&'use',t.dinner&&t.dinner!=='missed'&&'supper',t.deliveryDay>=0&&'parcel']
  .filter(k=>k&&props[k][0]===place).map(marker)
}
const marker=k=>({type:'story',id:'thread:'+k,x:props[k][1],y:props[k][2],label:props[k][3],caption:props[k][4]})
function available(s,returns=false){
 const t=s.thread
 if(!newStory(s)||!t||s.ended||s.generation!==1)return []
 const list=[]
 if(s.days===t.away&&t.trial==='cover'&&t.stall==='closed')list.push('watch')
 if(s.days===t.away+1&&t.away>=0&&!t.met)list.push('meet')
 if(s.days===t.due&&t.dinner==='promise')list.push('supper','reply')
 if(t.deliveryDay>=0&&!t.parcel)list.push('parcel')
 if(t.key&&s.stageIndex>=1&&t.shift!==s.days&&(!t.shifts||returns))list.push('shop')
 if(t.bowl&&s.stageIndex>=3&&t.served!==s.days&&(!t.servings||returns))list.push('use')
 return list
}
export function threadLeads(s){
 return available(s).map(k=>{
   const [area,,,label,,why,desc]=props[k]
   return {kind:'story',area,room:'',id:'thread:'+k,label,why,desc}
 })
}
export function threadMarkers(s,area,room=''){
 const place=typeof area==='string'?area:area?.id
 return room?[]:available(s,true).filter(k=>props[k][0]===place).map(marker)
}
export function relate(s,id,text,amount=0){
 if(!original(s,id))return
 const r=s.social.byId[id]
 r.bond=Math.min(100,Math.max(0,r.bond+amount))
 if(text)ensure(s).pending[id]=text
}
export function threadMorning(s){
 if(!newStory(s))return []
 const t=ensure(s)
 if(t.morning===s.days)return []
 t.morning=s.days
 const out=[]
 if(t.away===s.days){
   t.stall='closed'
   if(s.social.invite?.id==='li')s.social.invite=null
   out.push(t.trial==='cover'?'白梨登上了去柳湾的早班车。花摊的围裙挂在早市，等我去交接。':'白梨自己挂好歇业牌，坐上了去柳湾的早班车。她说，花也该歇一天。')
 }
 if(t.away>=0&&s.days===t.away+1){
   const line=t.stall==='player'?'你叠的围裙我找到了。下次你忙，我也来顶一回。':
    t.stall==='ye'?'叶姨把桶都洗了。还说是你请她来的。':
    t.trial==='decline'?'你说走不开，我就请花也歇一天。没耽误。':'我托隔壁贴了张纸条。下回顾不上，发个信给我就好。'
   out.push('白梨从柳湾回来了。她在车站等一会儿，发来口信：“'+line+'”')
   relate(s,'li',line)
 }
 if(t.away>=0&&s.days>t.away+1&&!t.met)t.met='missed'
 if(t.due>=0&&t.due<s.days&&t.dinner==='promise'){
   t.dinner='missed'
   out.push('茶馆把那副没用过的碗筷收了。桌上留着一句话，“下次有变，告诉我一声。”')
   relate(s,t.guest,'那晚我等到茶凉。下次来不了，提前说一声就行。')
 }
 if(t.due>=0&&t.due+1===s.days&&t.dinner!=='missed'){
   out.push(t.dinner==='warned'?'昨晚先说了改期，茶馆的位子及时让给了两位晚到的客人。':'茶馆送回一双筷子。昨天说好只吃一碗，结果又添了一碗。')
 }
 return out
}
export function threadPlace(s,id){
 const t=s.thread
 if(!t||!newStory(s))return ''
 if(t.away===s.days){
   if(id==='li')return 'away'
   if(id==='ye'&&t.stall==='ye'&&s.minute<1200)return 'market'
 }
 if(t.away>=0&&s.days===t.away+1&&!t.met&&id==='li')return 'station'
 if(t.dinner==='promise'&&t.due===s.days&&id===t.guest&&s.minute>=960)return 'tea'
 if(t.appointment===s.days&&id===t.guest&&s.social.invite?.id===id&&!s.social.invite.done&&(t.table==='call'||s.minute>=960))return 'tea'
 if(t.key&&s.stageIndex>=1&&s.minute>=660&&s.minute<960){
   if(t.key==='li'&&id==='li'||t.key==='shared'&&id===['li','jia','shu'][s.days%3])return 'dye'
 }
 if(t.bowl&&s.stageIndex>=3&&s.minute>=960&&s.minute<1140&&id===(t.bowl==='use'?'shu':'tang'))return 'school'
 return ''
}
export function dinnerGuest(s){
 const old=s.thread?.guest
 const id=old||s.social.partner||[...Object.values(s.social.byId)].filter(r=>r.days&&!r.arrival&&r.age<88)
   .sort((a,b)=>b.bond-a.bond)[0]?.id||'li'
 return original(s,id)?id:'li'
}
export function firstWork(s){
 const live=Object.keys(trades).filter(id=>s.arcs?.[id]).sort((a,b)=>s.arcs[a].day-s.arcs[b].day)
 return live[0]||Object.keys(trades).find(id=>s.business.shops[id]?.count)||''
}
export function firstLine(s){
 const f=firstWork(s),yan=s.business.shops.food?.scene
 if(yan?.yanGeneration===s.generation&&yan.yanVisits&&yan.box&&original(s,'yan'))return '我明天还得给人留饭。'
 if(yan?.yanGeneration===s.generation&&yan.yanVisits&&yan.radio&&original(s,'yan'))return '有人吃完了饭，还愿意坐着听一折戏。'
 if(f)return ({food:'明天我想再揭一回锅盖。',garden:'地里那一畦，我还想去看一眼。',inn:'有人住过的那间屋，我想把灯再擦亮点。',craft:'明天还想去看看那几截竹子。',flower:'明天还有几枝花会开。'})[f]
 if(s.thread?.met==='carry'||s.thread?.met==='listen')return '我还想陪白梨去看一趟铺子。'
 if(s.supper?.walk==='private')return '小桥还留着另一张相片。我想问问她藏好了没。'
 if(s.supper?.walk==='station')return '候车室那张相片，我还没看够。'
 if(s.supper?.walk==='bag')return '我和小桥还想再走一回河堤。'
 if(s.social.partner)return '我想和'+s.social.byId[s.social.partner].name+'再散一次步。'
 if(['shared','wash'].includes(s.supper?.meal))return '我想再和白梨吃顿饭。这次我来等她。'
 return '明天醒了再想。'
}
export function activeOrder(s){
 const all=Object.entries(s.business.shops).filter(([id,v])=>trades[id]&&!v.scene?.retired)
 const id=s.home.service?'food':all.find(([,v])=>v.trade?.bookings?.some(b=>b.day===s.days))?.[0]||
   s.business.plan?.id||all.find(([,v])=>v.served)?.[0]||all.find(([,v])=>v.room||v.crop)?.[0]||all[0]?.[0]||''
 const shop=s.business.shops[id],booking=shop?.trade?.bookings?.find(b=>b.day===s.days)
 return {id,shop,name:trades[id]||'码头',guest:booking?.guest,booked:!!booking,help:!!(shop&&(shop.level>=2||shop.auto)),holding:!!s.home.service}
}
export function mementos(s){
 const d=s.dialogue||{},t=s.thread||{},flags=s.town?.chapters||{}
 const items=[d.print==='keep'&&(d.photo==='tree'?'身高照':d.photo==='shoes'?'门槛原片':''),
   s.supper?.walk==='private'&&'河埠照',t.shopChoice&&t.key&&'七号的备用钥匙',
   t.bowl==='shelf'&&'青边碗的拓印',flags[34]===1&&'旧站牌拓片',
   s.supper?.seat==='later'&&'空白票根',d.cloth&&t.shopChoice&&'晾布的碎花边']
 return items.filter(Boolean)
}

// 只在完整读完日历回应后写入。选择不替玩家领取订单，也不消耗现场物件。
export function finishCalendar(s,index,i){
 if(!newStory(s)||![0,1].includes(i))return
 const t=ensure(s)
 if(Object.hasOwn(t.calendar,index))return
 t.calendar[index]=i
 switch(index){
  case 0:
   t.reply=i?'text':'voice'
   relate(s,'li',i?'我看到你写的那句“今天不赶车”了。到家就好。':'你那段语音停了好久。我没删。',1)
   break
  case 1:
   t.trial=i?'decline':'cover'
   t.away=s.days+1
   relate(s,'li',i?'我写那三个字的时候，纸上还滴着水。':'围裙口袋里有价签。谁都能来替我系一会儿。',1)
   break
  case 2:
   t.ticket=i?'round':'stay'
   relate(s,'du',i?'回程那半张票，记得夹在不易掉的地方。':'靠窗的座位我留给赶路的人了。你的地址我记住了。',1)
   break
  case 3:
   t.desk=i?'work':'table'
   relate(s,i?'mu':'shu',i?'七号那张旧桌修好了，放下一排工具正合适。':'七号窗边那张长桌借我摆几本书行吗？',1)
   break
  case 4:
   t.key=i?'shared':'li'
   relate(s,'li',i?'七号门口的借用簿我排过班了。我不在的时候，你也用得上。':'这回我自己拧开的门。晚上想不想也过来坐坐？',2)
   break
  case 5:
   t.shopChoice=i?'together':'solo'
   relate(s,i?'jia':'li',i?'开门那天，门口那两个孩子总想帮我们推门。':'门闩上留了根线，我知道你来过。',1)
   break
  case 6:
   t.guest=dinnerGuest(s);t.contact=i?'other':'first'
   relate(s,t.guest,i?'咱俩有事就打电话。宁可改天，也别白等。':'日历上那个圈我看见了。留一个晚上，吃顿热的。')
   break
  case 7:
   t.due=s.days;t.work=activeOrder(s).id;t.guest=dinnerGuest(s)
   t.dinner=i?'warned':'promise'
   if(i)relate(s,t.guest,'多亏你早说了，我把那副碗筷给另一位客人了。',1)
   break
  case 8:
   t.table=i?'call':'same';t.guest=dinnerGuest(s)
   t.appointment=s.days+1
   relate(s,t.guest,i?'临时有事就说一声。电话响一下，我也知道你还记得。':'那就老时间，窗边见。')
   break
  case 9:
   relate(s,'shu',i?'旧柜留给新班级，孩子们来认过一回名字了。':'校友们正把每个人用过的碗登记下来。',1)
   break
  case 10:
   t.bowl=i?'shelf':'use'
   relate(s,i?'tang':'shu',i?'我给孩子们做了新碗。最旧的那只留在展柜里了。':'青边碗每天都有人洗。洗的时候，大家都有话说。',2)
   break
  case 11:t.names=i?'tray':'wall';break
  case 12:
   relate(s,'lu',i?'背箱子的年轻人沿着巷子走了一圈，回来时箱子空了一半。':'路过老宅看到那把椅子了。有人坐下了。',1)
   break
  case 13:{
   const options=mementos(s)
   t.passed=options[i]||''
   t.hand=t.passed?'pass':'sit'
   break
  }
  case 14:
   if(i){t.hand='sit';t.passed=''}
   t.deliveryDay=s.days
   relate(s,'lu',i?'那天在门口坐着的年轻人，托我捎了一只小包裹。':'包裹已经送去山脊驿站了。他说留给下一个人。')
   break
 }
}

export function threadScene(s,id){
 if(!Object.hasOwn(props,id)||!available(s,true).includes(id)||s.walk?.area!==props[id][0]||s.walk?.room)return null
 const t=s.thread, order=activeOrder(s)
 const guest=t.guest||'li'
 const a=text=>['',text],p=text=>['@',text],li=text=>['li',text],u=text=>[guest,text]
 const line=(label,take,minutes,...reply)=>({label:label+(minutes?' · '+minutes+'分':''),take,minutes,reply})
 const offer=(lines,...options)=>{
   const choices=options.filter(o=>o&&s.minute+o.minutes<=1380)
   if(!choices.length)return {title:props[id][3],lines:[a('天晚了。把门口的字条再看一遍，明天再说。')],choices:[]}
   return {title:props[id][3],lines,choices}
 }
 switch(id){
 case 'watch':
  return offer([a('围裙上别着白梨的字条。'),li('蔫了的花放进水里，卖不掉也不要紧。等不及就请叶姨替我收。'),
    ...(order.holding?[p('手里还有一份没交的饭。交了再来吧。')]:order.booked?[p('还有'+order.guest+'的预订。要留点时间。')]:[])],
    !order.holding&&line('（系上围裙，替她守一阵）','player',60,a('你把水桶搬到背阴处。一个孩子捏着硬币，挑了最小的一枝。'),p('大一点那枝给你搭上。')),
    line('请叶姨帮忙照看。','ye',10,['ye','行，我把豆花锅挪过来。问价的人，先让他喝一碗。']))
 case 'meet':
  return offer([a('白梨抱着一只空花桶下车。'),li(t.stall==='player'?'你卖出去的那枝花，我在车上瞧见了。':t.stall==='ye'?'叶姨说今天想买花的人全喝上了豆花。':'我挂一天歇业牌，原来真没什么。'),
   li('柳湾问我留不留下。这回我想自己试着答。')],
   line('（接过花桶）我先陪你走一段。','carry',20,li('走后街。想去看看从前那间七号铺。')),
   line('我坐在这里听。','listen',15,li('去那儿学花，再回来开门。我想两头都试试。')))
 case 'shop':{
  const member=t.key==='li'?'li':['li','jia','shu'][s.days%3]
  const who=s.social.byId[member]?.name||'轮班的人'
  const onDuty=threadPlace(s,member)==='dye'
  return offer([a(t.key==='li'?'门上挂着白梨的名牌，公用钥匙在门框上。':'借用簿上今天轮到'+who+'。门口放着一把共用钥匙。'),
    a(t.desk==='work'?'刨子按大小收在桌下。':'窗边长桌留着一个空座。'),
    a(t.shifts?'上一页有你写的开门日期。':'簿子上第一行还空着。')],
    line(onDuty?'和'+who+'一起开门。':'自己开门收拾，替'+who+'省点力。','join',30,
     a(onDuty?'门板推开。'+who+'扶住门，你把桌子收拾干净。':'你把桌脚垫平，给'+who+'留下一张字条。'),
     a(t.shifts?'竹篮里的抹布还叠得整整齐齐。':'七号给每个新来帮忙的人留了一只竹篮。')),
    line('把门钥匙留在约好的地方。','leave',5,a('你在借用簿上签了个名字，画了一道指向钥匙的小箭头。')))
 }
 case 'supper':
 case 'reply':{
  const atTable=id==='supper',blocked=order.holding
  const planned=order.booked?order.name+'还有'+order.guest+'的预订。':order.holding?'桌上的饭菜还没有交出去。':order.id?'临走，'+order.name+'那头又有人叫你。':'码头的人来问，能不能替他们点一趟货。'
  const delay=Math.max(0,1080-s.minute)
  const lines=[a(planned),u('你到哪儿了？'),p('这句话，我好像听过很多次。')]
  if(blocked)lines.push(a('先回灶台交接手上这份饭，或现在就说今晚别等。'))
  const attend=!blocked&&line(delay?'把傍晚空出来，到六点同桌吃饭。':'坐下来，先吃饭。','kept',delay+40,a('你把手机翻了个面。这一顿，汤喝完还烫。'),u('下次换我早点来。'))
  const help=!blocked&&order.help&&line(delay?'请帮手照应柜台，六点去茶馆。':'请帮手照应柜台，去茶馆。','covered',delay+25,
    a('帮手把来客的名字记在柜边。没交的货仍然等着你，回来再做。'),u('筷子在这儿。你先坐。'))
  const call=line('今天走不开，别等我。','warned',5,u('好。那我把这两张凳子让给外面等着的人。'))
  return offer(lines,atTable?attend:help||attend,call)
 }
 case 'use':
  return offer([a(t.bowl==='shelf'?'玻璃柜里是旧碗，桌上摞着新烧的小碗。':'灶边那只青边碗刚刚洗过，水滴沿着旧“禾”字往下淌。'),
    a(t.names==='tray'?'孩子们把写了名字的小木牌搁在托盘里。':t.names==='wall'?'靠门的名册上有人认出了自己的爷爷。':'排在最后的孩子踮起脚尖。'),
    ['禾师傅',t.servings?'今天又来了。葱还是另搁一边？':'替我分一碗？过了饭点还有孩子。']],
    line('分一碗给晚到的孩子。','share',20,a('孩子自己端好，腾出一只手朝你挥了挥。')),
    line('洗完最后一摞，自己也吃一碗。','eat',30,['禾师傅','最后一份我没动。你来正好。']))
 case 'parcel':
  return offer([a('小包裹里是一枚刻着柳溪的木章。'),['背箱子的年轻人',t.passed?'您送的'+t.passed+'，我收好了。我也想留样东西。':'那天有人愿意听我说完，我就没那么急着走了。']],
    line('（给候车的长凳盖一枚章）','seat',15,a('印子在最靠窗的那一头，刚好留着一个位置。')),
    line('（盖在老宅的路线图上）','map',15,a('每个来问路的人，都能带走一张盖了小章的图。')))
 }
}

export function finishThread(s,id,i){
 const option=threadScene(s,id)?.choices[i]
 if(!option)return ''
 const t=s.thread,v=option.take
 s.minute+=option.minutes
 switch(id){
  case 'watch':t.stall=v;if(v==='ye')relate(s,'ye','你请我代看的那阵，买花的人把豆花都吃光了。',2);break
  case 'meet':t.met=v;relate(s,'li',v==='carry'?'那天你接走了花桶，我才发现一路攥得手都红了。':'谢谢你在车站听我把话说完。',3);break
  case 'shop':{
   t.shift=s.days;t.shifts++
   const member=t.key==='li'?'li':['li','jia','shu'][s.days%3]
   relate(s,member,v==='join'?'七号的开门簿上，有咱们两个人的名字。':'钥匙找着了，谢谢你画的那支小箭头。',v==='join'?2:1)
   if(v==='join'&&t.shifts===1)s.bag.竹篮=(s.bag.竹篮||0)+1
   break
  }
  case 'supper':case 'reply':
   t.dinner=v;if(v!=='warned')t.mealDay=s.days
   if(v!=='warned')s.energy=Math.min(100,s.energy+12)
   relate(s,t.guest,v==='warned'?'幸好你打电话过来。我没白等。':'饭后那一小段路，咱们走得真慢。',v==='warned'?1:3)
   break
  case 'use':
   t.served=s.days;t.servings++
   if(v==='eat')s.energy=Math.min(100,s.energy+20)
   else relate(s,'shu','有个小孩跟我说，晚到了也有人等他开饭。',2)
   break
  case 'parcel':t.parcel=v;relate(s,'lu',v==='seat'?'我在候车室认出了那枚小章。':'问路的孩子都想要盖章的那一张。',2);break
 }
 return props[id][3]+' · '+option.label+'　'+option.reply.at(-1)[1]+(v==='join'&&t.shifts===1?'　竹篮 +1':'')
}
