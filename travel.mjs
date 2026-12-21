import {date} from './engine.mjs'
import {world} from './world-data.mjs'
import {bondUp} from './social.mjs'
import {goods} from './business-data.mjs'
import {households,branches,travelRooms} from './travel-data.mjs'
import {study,tools} from './travel-rooms.mjs'

// 每地每天留一条记录。焙茶、育苗、入窑这类行动等过夜后再让玩家亲自来取。
const pending={
 nursery:{芽:['时蔬',2],藤:['南瓜',2]},
 pottery:{直口:['陶茶盏',1],荷叶:['荷叶碟',1]},
 greenhouse:{蔬果:['番茄',3],花草:['野花',3]}
}
const groups={...branches,...travelRooms}
const natural=n=>Number.isSafeInteger(n)&&n>=0
const dict=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
export function validTravel(s){
 const t=s.travel
 if(t===undefined)return true
 if(!dict(t)||!dict(t.records))return false
 for(const [k,v] of Object.entries(t.records)){
  if(!Object.hasOwn(groups,k)||!dict(v)||!natural(v.day)||v.day>s.days||!natural(v.count)||!v.count||
   v.count>v.day+1||typeof v.note!=='string'||v.note.length>90||!v.note)return false
  if(v.batch!==undefined&&(typeof v.batch!=='string'||!pending[k]||!Object.hasOwn(pending[k],v.batch)))return false
 }
 const box=t.box
 return box===undefined||!!(dict(box)&&typeof box.item==='string'&&Object.hasOwn(goods,box.item)&&
  typeof box.line==='string'&&box.line.length<=160&&natural(box.day)&&box.day<=s.days&&t.records.attic)
}
const get=(s,k)=>s.travel?.records[k]
const tideNames=['滩涂露出来了','潮水刚漫上台阶','竹筏在高处摇晃','大潮，海边拉起了警戒绳']
const help={
 reading:'门后贴着一份寻书启事。书找回来了，写启事的人却还在找当初借书的朋友。',
 boathouse:'船工每天都把最好的船留给清早来捞水草的人。船尾的芦花，是他们付的租金。',
 nursery:'温床一畦只能育一批苗。夜里棚里亮着一粒小灯，来年开春也看得到。',
 depot:'有人把来时的单程票夹在这里。回去的时候买了两张。',
 kitchenhall:'来借灶的人各留下一勺汤。灶王爷从来没吃过两次一样的饭。',
 pottery:'小器用直口，大盘沿压叶。坯子在窑里过一夜，次日回来取。',
 glaze:'烧成的器物会在釉下露出不同的颜色。隔壁窑房借你一块地方烧杯碟。',
 teaWorks:'炒青手记上写着，第一锅闻茶，第二锅看手，最后一锅借给过路人。',
 observatory:'这里把风和雨一起记，刮南风的日子常在页脚画个小小的帆。',
 sail:'晚班守塔人每次转动镜头，都会等对面屋子里的人闪一下手电。',
 dockyard:'墙上按年份刻着修过的船名。同一条船出现过五回，名字一回比一回长。',
 cinema:'上次停电，放映员举着手电把余下的情节全讲完了。影迷要求照此重放一遍。',
 press:'县报有一栏专门刊登没来得及说出口的话，篇幅总比预留的长。',
 theatre:'唱到告别时，戏班总留出两句的空档，让晚归的渔船也应一声。',
 bakery:'刚出炉的点心要冲海风晾一会儿。老板说，这样能省一点盐。'
}
function heading(day){
 const year=world.seasons.length*world.seasonDays
 return '第'+(Math.floor(day/year)+1)+'年'+world.seasons[Math.floor(day%year/world.seasonDays)]+(day%world.seasonDays+1)+'日'
}
function lastSeen(s,key,r){
 if(!r)return '还没留下字迹。'
 const reply=households[key]?.reply
 const after=r.day===s.days?'今天的事办好了。':reply?'屋主回信　'+reply:''
 return [heading(r.day)+' · '+r.note,'共来过 '+r.count+' 回。',after].filter(Boolean).join('\n')
}
function description(spec){
 const parts=[]
 if(spec.give)for(const [k,n] of Object.entries(spec.give))parts.push(k+' ×'+n)
 if(spec.mood)parts.push('心情 +'+spec.mood)
 if(spec.bond)parts.push('好感 +'+spec.bond)
 if(spec.desc)parts.push(spec.desc)
 return parts.join(' · ')
}
function take(s,name,n){s.bag[name]=(s.bag[name]||0)+n}
export function travelAction(s,o){
 const key=o.id
 if(!Object.hasOwn(groups,key))return {title:'路过',text:'这里的门还没开。',items:[]}
 const home=households[key],owner=home?s.social.byId[home.id]:null
 const r=get(s,key),now=date(s),day=s.days,river=s.town?.river??1
 const shelf=o.label===study
 const title=owner?owner.name+'家':branches[key]?.[2]||travelRooms[key]
 const here=home?.object||tools[key]||o.label
 const spec={title,sub:shelf?study:here,encounter:{kind:'visit',id:key,shelf},eyebrow:heading(day)+' · '+now.weather,
  text:'',items:[],refresh:()=>travelAction(s,o)}
 if(owner)spec.person=home.id
 const note=lastSeen(s,key,r)
 if(shelf){
  spec.text=(home?.line||help[key]||'')+'\n\n'+note+
   (r?.batch?'\n'+(day>r.day?'已可领取':'明日可取')+'，请到'+here+'。':!r?'\n去另一边的'+here+'看看。':'')
  return spec
 }
 if(r?.batch){
  const [item,n]=pending[key][r.batch]
  spec.text=note+'\n'+(key==='pottery'?'窑灰落在门槛上。':'泥土有了新鲜的香味。')
  spec.items.push({icon:'bag',label:'取回'+item,product:item,desc:item+' ×'+n,disabled:r.day===day?'明天再来取':'',run:()=>{
   if(!r.batch||s.days<=r.day)return '还没有到时候。'
   delete r.batch
   take(s,item,n)
   return '从'+title+'取回了'+item+' ×'+n+'。'
  }})
  return spec
 }
 if(r?.day===day){
  spec.text=note+(home?'\n明日来翻访客簿，看看屋主的回信。':'\n明天再来吧。')
  if(s.travel?.box&&key==='attic')spec.text+='\n箱子里留下了'+s.travel.box.item+'。'
  return spec
 }
 function offer(label,line,options={}){
  const {icon='leaf',time=25,energy=3,cost=0,needs,play,disabled,give,mood,bond,batch,after}=options
  const desc=description(options)
  spec.items.push({label,icon,time,energy,cost,needs,play,disabled,desc,product:give&&Object.keys(give)[0],run:()=>{
   if(s.days!==day||get(s,key)?.day===day||get(s,key)?.batch)return '事情已有变化，稍后再看看。'
   const t=s.travel??={records:{}}
   t.records[key]={day,count:(r?.count||0)+1,note:label,...(batch?{batch}:{})}
   for(const [name,n] of Object.entries(give||{}))take(s,name,n)
   const joy=Math.min(world.maxMood-s.mood,mood||0)
   s.mood+=joy
   const warmth=bond&&bondUp(s,home.id,bond)
   after?.(t)
   return [line,description({give,mood:joy,bond:warmth}),batch?'明日可取。':''].filter(Boolean).join(' ')
  }})
 }
 const sky=now.weather,season=now.season,wet=sky==='雨'||sky==='雪',evening=s.minute>=17*60
 const fruit=season==='春'?'野花':season==='夏'?'梅子':season==='秋'?'桂花':'山果'
 const leaf=season==='冬'?'松脂':season==='秋'?'菊花':'茶叶'
 if(home){
  spec.text=home.line+'\n\n'+(r?note:'帮个小忙，明天来看看对方的回信。')
  offer(home.verb,'把'+home.object+'收拾好，留给'+owner.name+'一张小字条。',{icon:'heart',needs:{[home.material]:1},bond:3})
  return spec
 }
 if(help[key])spec.text=help[key]
 switch(key){
 case 'alley':
  spec.text='两只搪瓷杯、一段棉线。把耳朵贴近一些，能听到另一头的动静。'
  offer('回一句家乡话','一墙之隔，有人拿碗沿敲出你小时候唱过的调子。',{icon:'chat',energy:0,mood:8})
  offer('给传话筒换线','对面递过来一张孩子们自己印的巷子地图。',{needs:{棉线:1},give:{明信片:1}})
  break
 case 'pond':
  spec.text=wet?'雨雪把浮漂压低了。水草底下有东西在撞桩。':'浮漂轻轻点头。塘东有鱼，塘西藏着藕。'
  offer('坐上栈桥钓鱼','鱼尾拍湿了一只鞋。',{play:'fish',icon:'fish',energy:6,time:40,give:{鲜鱼:wet?2:1}})
  offer('沿草梗摸藕','数到第三节，终于摸到一截白胖的藕。',{energy:5,give:{莲藕:1}})
  break
 case 'orchard':
  spec.text='果农在篮底留了张字条。按时令挑一把，给鸟儿留下树梢最高的那一把。'
  offer('收一捧'+fruit,'有人在新的一页画下你摘的'+fruit+'。',{give:{[fruit]:2},energy:5})
  offer('帮蜂箱遮雨','蜜蜂安静下来，蜂农送你一小包糖。',{give:{红糖:1},mood:3})
  break
 case 'willow':
  spec.text='河埠边的早市以物换物。过了午，摊主把布一裹，便去百家灶搭伙。'
  offer('换一方新豆腐','连木格子都印在了豆腐上。',{needs:{时蔬:1},give:{豆腐:1},disabled:s.minute>=720?'早市已散，午前再来':''})
  offer('帮人收摊','摊主抽出压布角的线团，放进你手心。',{give:{棉线:1},disabled:s.minute<720?'午后开始收摊':''})
  break
 case 'kiln':
  spec.text='灰白的石头适合磨釉，红色细土适合拉坯。往南走就是窑房。'
  offer('筛一篮细泥','风把泥粉吹了一身。',{give:{陶土:2},energy:6})
  offer('挑一块亮晶晶的石头','用水打湿，石头变成了淡青色。',{give:{河石:1},mood:4})
  break
 case 'terrace':
  spec.text=season==='冬'?'茶垄已经封园，向阳的松树挂着金色的小泪珠。':'山腰风里都是新叶的青气。脚下好几道田埂，沿着走就能到茶坊。'
  offer('沿埂收'+leaf,'趁露水还没散，把收来的东西包进粗布。',{give:{[leaf]:wet?1:2},energy:5})
  offer('疏通田埂的水沟','细水重新绕西坡流过去。管水人请你喝了口刚泡的茶。',{mood:7,give:{茶叶:1}})
  break
 case 'valley':
  spec.text='桥西的石缝里有人系了一串小铃铛。'+(wet?'每滴水都让铃铛轻轻点头。':'风从桥的方向来。')
  offer('循铃找石','石头相碰的时候，山壁那边也传来一声。',{give:{河石:2}})
  offer('在背阴处找山菇','落叶下面露出一顶油亮的伞。',{give:{山菇:wet?2:1},energy:4})
  break
 case 'coast':
  spec.text=tideNames[river]+'。潮落时可以摸虾，涨潮时留在岸边。'
  offer('沿滩涂摸虾','沙里留下两行深浅不一的脚印。',{icon:'fish',time:40,energy:6,give:{虾仁:1},disabled:river>1?'等退潮再下滩':''})
  offer('沿堤捡芦苇','苇秆在竹篓边缘摩擦，簌簌地响。',{give:{芦苇:2}})
  break
 case 'county':
  spec.text='一叠旧票根，印着县城影院开张那天的日期。'+(get(s,'cinema')?'最上面又多出一张你的票。':'沿街去影院看场电影，也能留下一张。')
  offer('拼一幅街景','把蓝色票根留作河，红色的做屋瓦。',{icon:'paper',give:{明信片:get(s,'cinema')?2:1}})
  offer('替卖票人分好场次','收票的人送你一沓画画用的纸。',{give:{竹纸:2}})
  break
 case 'island':
  spec.text='一行白鹭正在'+(evening?'往巢里飞。身影在夕阳下拖得很长。':'浅滩觅食。到了傍晚，又会沿着海风回家。')
  offer('画一张归鸟图','翅膀在画上留了白，仿佛下一刻又要飞出去。',{icon:'camera',mood:6,give:{明信片:1},disabled:!evening?'傍晚五点后白鹭归巢':''})
  offer('轻手轻脚数白鹭','把数到的数写在堤岸边，第二波浪就把它抹去了。',{mood:10,energy:0})
  break
 case 'reading':
  offer('读一段地方志',['第一座桥落成那天，镇上的人怕它孤单，轮流走了一夜。','旧校舍的第一课教孩子们写自己的乳名。','水塘曾经没有名字，直到有人丢了一只鞋。'][now.day-1]||help[key],{mood:8,energy:0,icon:'book'})
  offer('修补书页','补书剩下的边角纸，折成了一枚花窗书签。',{needs:{竹纸:1},give:{花窗书签:1},time:40})
  break
 case 'boathouse':
  offer('织一张虾笼','把笼子浸在岸边，没多久水面就冒起泡。',{needs:{竹材:1},give:{虾仁:1},time:35})
  offer('解开渔网的结','老船工把网结拆给你看，回赠一卷棉线。',{give:{棉线:1}})
  break
 case 'nursery':
  offer('分一畦菜芽','把两瓣小叶留在土面上。',{needs:{时蔬:1},batch:'芽',desc:'明日取时蔬 ×2'})
  offer('牵瓜藤上架','藤蔓在新架子上站稳了。',{needs:{竹材:1},batch:'藤',desc:'明日取南瓜 ×2'})
  break
 case 'depot':
  offer('给旅客画换乘图','把两条街和一座桥连起来，司机送了一张车站风景照。',{icon:'paper',give:{明信片:1}})
  offer('在候车室喝茶','响起一段熟悉的报站声。这一次，车来了也可以不走。',{icon:'tea',energy:0,mood:9})
  break
 case 'kitchenhall':
  offer('蒸一笼糯米糕','蒸笼盖一掀开，灶间全是白雾。',{icon:'food',play:'cook',needs:{糯米:1},give:{糯米糕:2},time:40})
  offer('熬一锅鱼汤','把第一勺舀给借灶的阿婆。',{icon:'food',play:'cook',needs:{鲜鱼:1},give:{鱼汤:1},mood:5})
  break
 case 'pottery':
  offer('拉一只直口杯','手一松，转盘上的小茶盏稳稳当当。',{needs:{陶土:2},batch:'直口',desc:'明日取陶茶盏',time:50,energy:6})
  offer('压一片荷叶纹','从盘沿揭下叶片，脉络全留在了盘底。',{needs:{陶土:1,野花:1},batch:'荷叶',desc:'明日取荷叶碟',time:50,energy:6})
  break
 case 'glaze':
  offer('在盏壁刻一串雨珠','把刻好的小盏翻过来，穿上细绳，雨铃就响了。',{needs:{陶茶盏:1},give:{雨铃:1},mood:5})
  offer('临摹一张釉色谱','纸面上的青色和当天的天空一模一样。',{give:{明信片:1}})
  break
 case 'teaWorks':
  offer('炒一锅茶','小火慢焙，师傅用茶换了你一盒茶点。',{icon:'tea',needs:{茶叶:1},play:'cook',give:{桂花酥:1},time:40})
  offer('摊晾新茶','竹匾边上匀出来一小包茶末。',{give:{茶叶:1}})
  break
 case 'observatory':
  offer('记录'+sky+'天的风向','你给测风仪系上新布条，观测员把多出来的料子塞给了你。',{give:{麻布:1}})
  offer('看山背后的星星','望远镜里，星星颤巍巍地亮。',{icon:'moon',mood:14,energy:0,disabled:!evening?'傍晚五点后再来':sky!=='晴'?'晴夜才看得清':''})
  break
 case 'sail':
  spec.text+='\n'+tideNames[river]+'。'
  offer('核对潮汐表','认清了四道潮线，守塔人递给你一枚磨旧的铜件。',{give:{旧铜件:1}})
  offer('点亮灯塔','灯光扫过海面。远远地，有人从岛上回了你一下。',{icon:'moon',mood:15,disabled:!evening?'傍晚五点后亮灯':''})
  break
 case 'dockyard':
  offer('按船骨做乌篷船模','最后一根篷骨架牢了，船工帮忙把船放进水盆。',{needs:{旧铜件:1,竹材:1},time:60,energy:8,give:{乌篷船模:1}})
  offer('替船板打磨毛边','船工分你一小块松脂。',{give:{松脂:1}})
  break
 case 'cinema':{
  const film=evening?'《夜航》':({春:'《回南天》',夏:'《蝉声》',秋:'《稻子熟了》',冬:'《落雪以前》'})[season]
  spec.text+='\n本场放映 '+film+'。每天傍晚五点换夜场。'
  offer('看'+film,evening?'黑暗里只有一盏船灯，走过整段片尾。':'镜头扫过巷口，原来你也在里面。',{icon:'camera',time:75,energy:0,cost:8,mood:16,desc:'县城旧票根可拼两张明信片'})
  break
 }
 case 'press':
  spec.text+='\n今日头条　'+(s.town?.bulletin||s.news.at(-1)||'柳溪镇的清晨')
  offer('排一版地方新闻','印刷机吐出了第一批纸张，油墨沾在了食指上。',{icon:'paper',give:{竹纸:2}})
  offer('把票根印成花窗书签','每个字都反着排，落到纸上就顺了。',{needs:{明信片:1},give:{花窗书签:1}})
  break
 case 'theatre':
  offer('跟一次鼓点','一阵密密的鼓声过去，台上的人正好收住水袖。',{mood:9})
  offer('在后台缝道具','给一只布老虎绣好眼睛。台上的大老虎下来领走了它的兄弟。',{needs:{麻布:1,棉线:1},time:45,give:{布老虎:1}})
  break
 case 'bakery':
  offer('烤一盘海风酥','酥皮上落着一点点金黄。',{icon:'food',play:'cook',needs:{面粉:1,桂花:1},give:{桂花酥:2},time:45})
  offer('帮忙筛麦粉','把筛子举到窗前，细粉像一场小雪。',{give:{面粉:1}})
  break
 case 'attic':{
  const box=s.travel?.box
  const line=(s.memories.at(-1)||s.journal[0]||'归乡的第一天。').slice(0,160)
  spec.text=box?'箱底留着一份'+box.item+'，压着一张'+heading(box.day)+'的旧纸条。\n'+box.line:'存一件东西，把今天的记忆同它一起收起来。过一夜便可取回。\n'+line
  if(box)offer('取回'+box.item,'箱子的铜搭扣咔哒一响。',{give:{[box.item]:1},after:t=>{delete t.box},energy:0,time:5})
  else for(const item of Object.keys(s.bag).filter(k=>Object.hasOwn(goods,k)))offer('留下'+item,'把'+item+'和手记一同留在了阁楼。',{icon:'bag',needs:{[item]:1},energy:0,time:5,after:t=>{t.box={day,item,line}}})
  if(!box&&!spec.items.length)spec.text+='\n行囊里还没有东西。'
  break
 }
 case 'studio':
  spec.text='窗格子的花纹恰好落在桌上。哪怕阴天，也能从木纹里拓出一朵小花。'
  offer('拓一幅窗花','墨干了，照着老宅窗格印的明信片也干了。',{icon:'paper',needs:{野花:1},give:{明信片:2}})
  offer('压一枚干花书签','书页合上，窗外的花香就留住了。',{needs:{野花:1,竹纸:1},give:{干花书签:1}})
  break
 case 'greenhouse':
  spec.text='玻璃窗上挂着细密的水汽。棚里的苗不分季节，关上门等一晚就能收了。'
  offer('播一盘番茄','湿土盖好，空盆收在温室门边。',{needs:{时蔬:1},batch:'蔬果',desc:'明日收番茄 ×3'})
  offer('插一盘花枝','细枝斜斜插好，叶尖缀着水珠。',{needs:{野花:1},batch:'花草',desc:'明日收野花 ×3'})
  break
 }
 if(r&&!home)spec.text+='\n\n上回 · '+heading(r.day)+'　'+r.note
 return spec
}
