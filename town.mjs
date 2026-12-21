// 早晨只结算一次。行情读昨天的客流与出货，水位保留前日雨情。
export const projects = {
 levee:['河埠', 'river','加固木桥','涨水时也能从河埠去老街，鱼价恢复平稳。',5],
 canal:['田园','farm','清理水渠','晴久不再缺菜，农园多一批订户。',4],
 awning:['集市','market','搭连廊','雨天花摊和食堂留得住客，市集不再冷清。',6],
 pavilion:['林塘','pond','修观鸟亭','引来写生客，茶馆民宿常有旅人。',5],
 kilnFire:['窑场','kiln','重开公窑','手作坊接到新客，竹材有了合运的便车。',7],
}
export const additions={
 attic:['阁楼','老行李箱与旧日记',160,{竹材:2}],
 studio:['书房','拓印明信片或压制干花书签',260,{竹材:3}],
 greenhouse:['温室','不分寒暑的花苗和果蔬',320,{竹材:4,河石:2}]
}
const trades=['food','garden','craft','inn','flower']
const limit=(n,min,max)=>Math.max(min,Math.min(max,n))
const items=['鲜鱼','时蔬','野花','竹材','茶叶','山菇','山果','莲藕']
export function newTown(){
 return {day:-1,river:0,dry:0,prices:{},flow:{},bulletin:'',work:{},works:{},help:{},sold:{},chapters:{},flecks:[],album:[],pets:null,walks:0,finds:[],music:[],matches:0,history:[],choices:[]}
}
export function contribute(s,id,n=1){
 const t=s.town, project=projects[id]
 if(!project||t.works[id])return ''
 t.work[id]=Math.min((t.work[id]||0)+n,project[4])
 if(t.work[id]<project[4])return project[2]+'，进度 '+t.work[id]+' / '+project[4]+'。'
 t.works[id]=true
 return project[2]+'完工了。'+project[3]
}
export function townDay(s,d){
 const t=s.town??=newTown()
 if(t.day===s.days)return
 const first=t.day<0,rain=d.weather==='雨',fair=d.day===2
 t.day=s.days
 const w=t.works,news=[]
 t.dry=rain?0:Math.min(6,t.dry+1)
 t.river=limit(t.river+(rain?(d.season==='夏'?3:2):-1),0,3)
 const wave=t.river===3&&!w.levee, drought=t.dry>=4&&!w.canal
 const weather=rain&&!w.awning
 const prices=[wave?132:t.river===2?115:95,drought?128:w.canal?87:100,weather?118:d.season==='春'?83:100,
  w.kilnFire?84:100,d.season==='春'?85:100,rain?80:108,d.season==='秋'?75:100,d.season==='夏'?80:110]
 // 昨天的店铺消耗带动相关原料需求，高峰过后逐日回落。
 const demand={food:'鲜鱼',garden:'时蔬',flower:'野花',inn:'茶叶',craft:'竹材'}
 const pressure={}
 for(const id of trades){
  const count=s.business.shops[id]?.count||0
  if(!first&&count-(t.sold[id]||0)>=2)pressure[demand[id]]=9
  t.sold[id]=count
 }
 const flow=[Number(fair)+Number(d.season==='冬')-Number(weather||wave),Number(w.canal||false)-Number(drought),Number(w.kilnFire||false)+Number(fair),Number(rain)+Number(w.pavilion||false),Number(fair)+Number(d.season==='春')-Number(weather)]
 for(const [i,key] of items.entries())t.prices[key]=first?100:limit(prices[i]+(pressure[key]||0)+Math.abs(Math.trunc(s.seed)+i*3+s.days*5)%9-4,74,139)
 for(const [i,key] of trades.entries())t.flow[key]=first?0:limit(flow[i],-1,2)
 if(wave)news.push('河水漫过木桥，去老街请绕行老宅、集市和广场。')
 else if(rain)news.push(w.awning?'廊檐下挤满躲雨的客人。':'雨水赶散了花摊前的客人，客栈却忙了。')
 else if(drought)news.push('田里缺水，菜价上涨。去田园帮忙清渠能改善收成。')
 else if(fair&&!first)news.push('赶集的客人正在往老街走。')
 else news.push(['晨市照常开，今日从老宅去河埠的路很好走。','邮车带来了新鲜的花种。','渡头停了几条收菜的小船。','镇上的人正忙着晾晒山货。'][s.days%4])
 if(!first&&s.days%3===0){
  const todo=Object.keys(projects).filter(id=>!w[id]&&(id!=='kilnFire'||s.stageIndex>0||s.mode==='free'))
  const id=todo.sort((a,b)=>(t.work[b]||0)-(t.work[a]||0))[0]
  if(id)news.push('街坊来搭了把手。'+contribute(s,id))
 }
 if(Object.keys(pressure).length)news.push('昨日订单多，'+Object.keys(pressure).join('、')+'进货价走高。')
 t.bulletin=news.join('')
 t.history.unshift(t.bulletin);t.history.length=Math.min(8,t.history.length)
 if(t.pets)t.pets.visited=[]
 if(t.pets&&t.pets.fed<s.days-1)t.pets.bond=Math.max(0,t.pets.bond-1)
}
export function projectAction(s,id){
 const t=s.town,[where,,title,desc,count]=projects[id]
 return {label:title+' · '+(t.work[id]||0)+'/'+count,icon:'work',time:50,energy:9,desc:where+' · '+desc,
 get disabled(){return t.works[id]?'早已完工。':t.help[id]===s.days?'今天这段工已做好，明天再来。':''},
 run(){t.help[id]=s.days;s.mood=Math.min(100,s.mood+4);return contribute(s,id)}}
}
export function renovation(s,id){
 const [name,desc,cost,needs]=additions[id]
 return {label:'修起'+name,icon:'home',desc,time:80,energy:12,cost,needs,
 get disabled(){return s.town.works[id]?'已修缮。':''},
 run(){s.town.works[id]=true;return name+'的门能推开了。'+desc+'，都在门后。'}}
}
export function legacy(s){
 const t=s.town
 if(!t)return ''
 const count=Object.keys(t.chapters).length,build=Object.keys(t.works).filter(k=>projects[k]).length
 const dinners=Object.values(s.business.shops).reduce((n,v)=>n+v.count,0)
 const friends=Object.values(s.social.byId).filter(r=>r.bond>=45).length
 const endings=[
 [s.generation>1,'门上两代人的刻痕','你从门背看到一道铅笔印，比小时候自己的那道还高了一点。'],
 [count>=45&&t.chapters[49]===0,'开往柳溪的末班车','车窗起了雾。你用袖子擦出一小块，灯火沿河岸亮到站前。'],
 [count>=45&&t.chapters[49]===1,'留给明天的空页','桌边多了一把椅子。有人正在用那支漏墨的笔，写自己的第一行。'],
 [build>=4,'桥上有灯','后来镇上的人再也说不清，那座桥到底是谁修的。每个人都能指着一块木头说，这里我扶过。'],
 [t.finds.length>=16||t.flecks.length>=60,'小镇博物志','孩子拿着你画的地图追过来。你漏掉了一窝新孵的小鸟。'],
 [s.social.children.length||s.social.married,'多一副碗筷','有人从灶间喊你尝尝咸淡。这一回你放下笔，趁热去了。'],
 [dinners>=20,'招牌下的老位子','牌匾都换过了，老客还习惯在原来的窗下等你。'],
 [friends>=6,'一条街的家门','今晚回家的路有点长。一路上，有人给你塞了橘子，有人留你喝汤。'],
 [true,'寻常的好日子','刚来那年，你担心过上这样的生活会无话可说。如今手里这本日记，快装订不下了。']]
 const [,title,line]=endings.find(([yes])=>yes)
 return '尾声 · '+title+'\n'+line+'\n循迹 '+count+' 幕，收下 '+t.flecks.length+' 段镇上小事，图鉴 '+t.finds.length+' 种，老屋扩建 '+Object.keys(additions).filter(id=>t.works[id]).length+' 处。'
}
