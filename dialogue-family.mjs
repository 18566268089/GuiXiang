import {socialPage,householdPage,personInfo} from './social.mjs'
import {spend,log} from './engine.mjs'
import {world} from './world-data.mjs'
import {socialConfig as C} from './social-data.mjs'
import {scene,choice,act,say,me} from './dialogue-scenes.mjs'

const growing=[
  [0,'摇篮边','小手攥着你的手指。窗外有人在唱歌。','跟着轻轻哼。','小手松开了，又顺着节拍一张一合。','（用指尖在手心画一朵花）','小小的掌心忽然扣住了最后一瓣。'],
  [2,'小小的远行','门槛旁放着两只套反了的小鞋。','带我去你喜欢的地方。','小脚在院子里走了三圈，停在一窝蚂蚁旁。','今天试试自己穿鞋？','两只鞋换了又换，终于一前一后踩上石板。'],
  [6,'书包里的画','作业本的夹层里，有张只画了一半的全家福。','（递过去一支绿色的笔）','我想把院子里的树也画上。它也跟我们一起长大呀。','还有谁想画进去？','你。画画的时候你老坐在我旁边，我得转过头才能看见。'],
  [12,'单车钥匙','孩子在窗边小声练习，想说放学能不能自己回家。','我在巷口等，远远看着。','好。你站在路灯下面，不许跟着跑。','咱俩先一起骑一趟。','我带你走，过了桥有一家特别好闻的面包铺。'],
  [18,'远方的信','信封上有两个地址。一个是老宅，另一个没见过。','想出门就去，回来有你的碗筷。','那我试一试。第一件事是把回家的车次记下来。','在这里慢慢想也可以。','我想在镇上找份活。就算住得近，也给你寄信。']
]
const echoes=[
  ['听到熟悉的旋律，孩子的手指又跟着动了动。','孩子把手摊开，等你把花画完。'],
  ['孩子领你去看搬家的蚂蚁。','门口的鞋尖排得齐齐的。'],
  ['画上的小树又添了一圈绿。','画里的你坐在孩子旁边。'],
  ['那盏灯下还留着一圈车辙。','面包铺的香味一路追过了桥。'],
  ['一张抄着车次的纸夹在信里。','信封上盖着柳溪镇自己的邮戳。']
]
const evenings=[
  ['桌上有两只杯子。','今天最想把哪一小段再过一遍？','就现在，坐下来喝口茶。','我再烧一壶。这一杯咱们慢点喝。','吃完饭，一起绕到桥头。','我去换鞋。还想牵着你走一段。'],
  ['两双鞋一前一后地挨着。','明早起床，咱们先做什么？','给你留一杯温的。','那我买两个包子，一个肉的，一个菜的。','陪我走到早市吧。','成。拐去河边看一眼，再去买菜。'],
  ['厨房里只剩碗筷碰在一起的声音。','今天有点累，你陪我一会儿？','（擦干碗，烧一壶水）','水开之前，谁也别提明天的活。','出去走走，什么都不干。','那我把钥匙挂门上。今晚就到这里。']
]
const dates=[
  ['两只手挨得很近。','下回见面，能不能别只碰巧路过？','我来等你下工。','说定了。我会记得早点收拾。','那就提前来敲我家的门。','我练练敲门，别到时听着像送货的。'],
  ['路边的两道影子时长时短。','我想留件东西，记住今天。','（从口袋里挑出一片小树叶）','那我把它夹进最常翻的那一页。','记住我们走回来的脚步声吧。','你的快半拍。我试试跟上。'],
  ['有人把两根筷子递过来。','如果哪天我们都忙，怎么才算见了一面？','早饭一起吃。','再早都行。我先把对面那张凳子留住。','很晚的话，我送你回去。','送到巷口就好。后半段换我送你。']
]
export function familyScene(s,key){
  const a=s.social,[,kind,id,...rest]=key.split(':')
  if(rest.length||!id||!['child','date','home'].includes(kind))return null
  if(kind!=='child'&&a.partner!==id)return null
  const list=kind==='child'?householdPage(s):socialPage(s,id)
  const item=list.items.find(o=>o.speech===key)
  if(!item||item.disabled||s.minute+item.time>world.bedtime||s.energy<(item.energy||0))return null
  const card=(title,lines,choices,step)=>({...scene(title,lines,choices),family:{kind,id,item,step},cost:item.time,energy:item.energy||0})
  if(kind==='child'){
    const c=a.children[+id]
    const step=growing.findLastIndex(r=>c.age>=r[0])
    const [,title,opening,label,text,second,other]=growing[step]
    const past=c.choices?.findLastIndex((n,i)=>i<=step&&n>=0)??-1
    const reply=msg=>step<2?act(msg):say(c.name,msg)
    return card(title,[...(past<0?[]:[act(echoes[past][c.choices[past]])]),act(c.name+' · '+Math.floor(c.age)+' 岁。'+opening)],
      [choice(label,[reply(text)]),choice(second,[reply(other)])],step)
  }
  const home=kind==='home'
  const [opening,ask,label,text,second,other]=(home?evenings:dates)[(home?a.homeLife?.visits||0:a.dates)%3]
  const lines=[]
  if(!home&&!a.dates&&!a.byId[id].arrival)lines.push(act(personInfo(s,id).date))
  if(home&&a.children.length)lines.push(say(id,a.children.at(-1).name+'今天也有自己的打算。咱俩呢？'))
  lines.push(act(opening),say(id,ask))
  return card(home?'一盏灯，两个人':'一起约会',lines,[choice(label,[say(id,text)]),choice(second,[say(id,other)])])
}
export function finishFamily(s,card,i){
  const {id,kind,item,step}=card.family
  if(!card.choices[i]||spend(s,item))return
  const result=item.run()
  if(!result)return
  const a=s.social,option=card.choices[i]
  if(kind==='child'){
    const child=a.children[+id]
    child.choices??=Array(5).fill(-1)
    child.choices[step]=i
  }else{
    const h=a.homeLife??={ritual:'',day:s.days,visits:0,reply:''}
    if(kind==='home'){h.ritual=i?'walk':'tea';h.visits++}
    h.day=s.days
    h.reply=kind==='home'?(i?'鞋子替你拿出来了。咱们还是走老路？':'我给你留了半壶茶。还温着。'):
      '约会那天你说“'+option.label.replace(/[（\)）]/g,'')+'”我还记得。'
  }
  const who=kind==='child'?a.children[+id].name:a.byId[id].name
  const line=who+' · '+card.title+'　'+option.label+'　'+option.reply[0][1]
  a.history.unshift(line)
  a.history.length=Math.min(a.history.length,C.keepsakes)
  log(s,line)
}
