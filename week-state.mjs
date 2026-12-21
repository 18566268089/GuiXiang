import {inOpening} from './homecoming.mjs'

// 试工只留下样品。街坊各自备好材料，物件是地图上的会面点，不进入背包或订单。
export const weekLength=7
const deliveryNights=2
export const weekReach=71 // 与 walk.mjs 室外物件的互动距离一致
const doorstep={area:'home',x:522,y:896,caption:'一封回信',label:'拆开回信'}
export const weekTrades={
 food:{
  name:'周砚',person:'yan',request:'给换班的两个人分一顿饭',
  tile:0,spot:{area:'street',x:454,y:593,caption:'双层饭盒',label:'打开饭盒'},
  where:'老街食堂门前，找双层饭盒。',
  title:'碰个头的工夫',
  scene:'饭盒里搁着两双筷子。周砚在电话那头压低了嗓门。',
  ask:'我和老钱约了三次吃饭。每次刚掀锅盖，楼上就喊人了。',
  question:'厨房留了锅菜饭，还有一壶热汤。换班就碰个头的工夫，能一人带点儿走吗？',
  ways:[
   {label:'趁热捏两个饭团，一人带一个。',
    work:'你用湿布拢住米饭，把脆锅巴夹在中间。纸包上一个画了太阳，一个画了月亮。',
    answer:'太阳归他。我这一班，得等月亮出来才能走。',
    action:'我给周砚和老钱捏了两个饭团。',
    enclosure:'印着太阳和月亮的两张包饭纸，洗净了，叠成一对小船。',
    letter:'昨晚我俩在楼梯拐角站着吃完了。老钱一口咬到锅巴，非要掰开看看我的有没有。',
    after:'有。那一锅最脆的地方，我对半分的。',
    reply:'两个人在楼梯拐角吃上了同一顿饭。'},
   {label:'把菜饭泡进热汤，分装两只杯子。',
    work:'你把青菜切得细细的，分进两只带盖的搪瓷杯，杯耳朝外。',
    answer:'这下腾得出手接电话了。缺口那只给我，老钱喝汤急。',
    action:'我给周砚分了两杯热汤泡饭。',
    enclosure:'信纸上印着一圆一缺两个茶色的杯口。',
    letter:'我刚喝一口，电话就来了。老钱从楼上打来的。他说先别挂，咱俩一块儿吃。',
    after:'在城里吃饭的时候，电话一响我就怕。要是有人这样打来就好了。',
    reply:'两个人隔着电话喝完了汤。'}
  ]
 },
 garden:{
  name:'宋守田',person:'song',request:'帮双胞胎认清各自的菜苗',
  tile:2,spot:{area:'farm',x:711,y:607,caption:'一篮菜苗',label:'蹲下看苗'},
  where:'农舍往右，水渠左边有一篮菜苗。',
  title:'哪棵是我的',
  scene:'篮沿系着两根一模一样的鞋带。你点开宋守田的语音，里头两个孩子抢着说话。',
  ask:'外孙女俩，一人挑了一棵。刚一转身，俩人都说左边那棵是她的。',
  question:'你帮我把苗栽下去呗。明天她俩来浇水，怎么才能记住啊？',
  ways:[
   {label:'一人开一条水沟，分两头浇。',
    work:'你把两棵苗分开栽下，沟口一个朝农舍，一个朝竹坡。细水刚好在田中央碰头。',
    answer:'我照着你这两条沟，给她们一人备一把小水壶。',
    action:'我在宋守田的菜畦开了两条水沟。',
    enclosure:'信里掉出一幅蜡笔画。菜叶才画两笔，水沟涂了三种蓝。',
    letter:'今天俩人蹲在地头，等两股水碰头才肯走。我问哪棵是谁的，她俩一齐说，都是咱俩的。',
    after:'小时候我也在那儿蹲过。大人喊到第三声，才舍得回来。',
    reply:'姐妹俩一起等到了两股水碰头。'},
   {label:'劈两块小竹片，给苗插上名牌。',
    work:'你在苗旁插好竹片，照着篮底的涂鸦，一块刻小鱼，一块刻小猫。',
    answer:'嘿，小鱼是姐姐，小猫是妹妹。这回可算认得了。',
    action:'我给宋守田的两棵菜苗刻了名牌。',
    enclosure:'信角多了两枚指头印，一枚画上鱼尾巴，一枚添了猫胡子。',
    letter:'一早过来，发现她俩又插了块牌子。上头画了顶草帽，底下埋着一粒豆子，给我的。',
    after:'要是她们问起我想画什么……就画老宅门口那棵树吧。',
    reply:'孩子们给外公也种了一粒豆子。'}
  ]
 },
 inn:{
  name:'陶春兰',person:'tao',request:'给回来找旧家的客人布置住处',
  tile:3,spot:{area:'tea',x:491,y:614,caption:'旧客牌',label:'翻看客牌'},
  where:'茶馆前街，左边岔路口立着旧客牌。',
  title:'往东挪半条街',
  scene:'客牌上夹着张老照片，窗下搁着一把藤椅。背面是陶春兰留的号码。',
  ask:'有位客人，回来找小时候住的院子。沿街走了两趟，连门牌都换了。',
  question:'他说要是能把客房往东挪半条街就好了。你看看照片，咱们能帮他布置点什么？',
  ways:[
   {label:'照着照片，把藤椅摆到东窗下。',
    work:'你照着窗格的影子摆正藤椅，扶手边添一张刚好放得下茶杯的矮几。',
    answer:'那我把茶也泡上。小时候他家窗下，总晾着新茶。',
    action:'我帮陶春兰把藤椅摆回照片里的窗边。',
    enclosure:'一张小孩画的房间图。窗下那把藤椅，比床还大。',
    letter:'清早去续水，他正坐在藤椅上，比画着教孙子怎么用窗格的影子认时辰。',
    after:'我小时候也有个钟。影子爬上桌沿，饭就该好了。',
    reply:'爷爷在东窗下教孙子看日影。'},
   {label:'把他家的旧门牌写在客牌背面。',
    work:'你照抄照片上的“柳树巷三号”，把客牌挂在房门边，让新旧两个号码都能翻到。',
    answer:'原来是三号！我小时候去他家借过酱油。',
    action:'我替陶春兰写下客人儿时的门牌号。',
    enclosure:'信封背面歪歪扭扭画了一条巷子，三号和五号之间连着一条虚线。',
    letter:'隔壁房的大姐看见那行字，问他还记不记得五号院的丫头。俩人聊到茶都凉了。',
    after:'啊，我记得这道矮墙。小时候抄近路上学，都是从这儿翻的。',
    reply:'客人凭旧门牌认出了儿时的邻居。'}
  ]
 },
 craft:{
  name:'许知书',person:'shu',request:'救一只摔断翅膀的风筝',
  tile:4,spot:{area:'street',x:874,y:676,caption:'旧布包',label:'解开布包'},
  where:'老街手作坊左下方，找扎好的布包。',
  title:'两封检讨',
  scene:'布包里是一只断了竹骨的燕子，夹着两张方格纸。许知书的语音只说了一半就笑了。',
  ask:'一个说自己跑太快，一个说自己撒了手。俩人背着对方，各写了一份检讨。',
  question:'我想让他们明天还有得玩。包里有短篾和线，你看这只燕子还能飞吗？',
  ways:[
   {label:'用短篾接好翅膀，再留两根牵线。',
    work:'你沿着旧骨搭上短篾，绕紧棉线。燕子肚皮下多了两只并排的线环。',
    answer:'好，让他俩商量着跑多快。检讨就先搁我这儿。',
    action:'我给许知书的风筝接上翅膀，留了两根线。',
    enclosure:'方格纸上的“检讨”划掉了，改成了“放风筝的办法”。',
    letter:'起先一左一右，谁也不肯让。后来一个喊“一二”，另一个喊“跑”。燕子刚飞过屋檐，俩人就抱成一团。',
    after:'我也想把那些写给自己的检讨，换个题目。',
    reply:'两个孩子喊着同一个拍子放飞了燕子。'},
   {label:'拆下好纸和短篾，做两只小纸鸟。',
    work:'你把两翼分别折起，细篾穿过折痕。提一提线，两只小鸟便点起了头。',
    answer:'一人一只。那我得先教他们画眼睛，别飞错家了。',
    action:'我帮许知书用旧风筝做了两只纸鸟。',
    enclosure:'信纸折成了鸟。展开翅膀，才发现鸟肚子底下还有字。',
    letter:'纸鸟飞到半路就换了主人。你猜他俩在翅膀底下写了什么？一个写“下回我慢点”，一个写“下回我抓紧”。',
    after:'这句话比检讨难写多了。还好他们都写了。',
    reply:'孩子们借纸鸟给对方递了悄悄话。'}
  ]
 },
 flower:{
  name:'林小桥',person:'qiao',request:'给补拍婚照的老两口扎花',
  tile:5,spot:{area:'market',x:764,y:548,caption:'一瓶小花',label:'挑两枝花'},
  where:'集市花摊往上走，路边摆着一瓶小花。',
  title:'中间那一大捧花',
  scene:'瓶口绕着一截缎带。林小桥发来一张试拍照，两张笑脸中间，花比人还高。',
  ask:'阿婆偷偷问我，拍婚照能不能挽着他。可一人捧住花束一头，谁也腾不出手。',
  question:'我把花先拆开了，放在摊子旁边。下回再拍，怎么戴好呢？',
  ways:[
   {label:'剪短花枝，扎一对小胸花。',
    work:'你把花头理到一边，剪去长枝。两朵胸花，一朵朝左，一朵朝右。',
    answer:'那我让他们站近点儿，就说两朵花得碰在一起。',
    action:'我给林小桥的客人扎了一对胸花。',
    enclosure:'小桥多洗了一张婚照。两朵小花之间，一点空隙都没留。',
    letter:'我还没说“靠近点儿”，阿婆就挽住了他。你看照片，左边那朵花挤歪了。她偏要洗这张。',
    after:'这张好。挤歪的那朵，正好碰到他的下巴。',
    reply:'阿婆挽住了老伴，挑了胸花挤歪的那张。'},
   {label:'用缎带编两个能戴上手的花手环。',
    work:'你把零碎的小花一朵朵穿进缎带，活结留在外侧，免得牵手时硌着。',
    answer:'正好，我试试只拍一张手。他们以前连结婚戒指都没买。',
    action:'我给林小桥的客人编了两个花手环。',
    enclosure:'一张两寸照片滑到掌心。缎带底下的两只手，手指紧紧扣着。',
    letter:'按快门前，阿公把手心翻过来，等她来牵。阿婆看完，问我能不能把这张印成钱包那么小。',
    after:'咦，那个活结还在。她把多出来的缎带，系到他手腕上了。',
    reply:'两只戴花的手，成了阿婆钱包里的婚照。'}
  ]
 }
}

export function validWeek(s){
 const w=s.week
 if(w===undefined)return true
 if(!w||typeof w!=='object'||Array.isArray(w)||typeof w.trade!=='string'||!Object.hasOwn(weekTrades,w.trade)||
  s.business?.trials?.[w.trade]!==true||!s.supper||!s.dialogue?.photo||typeof w.read!=='boolean')return false
 if(w.helpDay===-1)return w.choice===-1&&!w.read
 return Number.isSafeInteger(w.helpDay)&&w.helpDay>=0&&w.helpDay<=s.days&&[0,1].includes(w.choice)&&
  (!w.read||s.days>=w.helpDay+deliveryNights)
}
// 只在真正做完首份样品、写入 trials 之前触发。选了票背的玩家可以晚几天到店。
export function startWeek(s,trade){
 if(!inOpening(s)||s.week||(s.days>=weekLength&&!s.weekTicket)||Object.keys(s.business.trials||{}).length)return ''
 s.week={trade,helpDay:-1,choice:-1,read:false}
 const t=weekTrades[trade]
 return t.name+'托我'+t.request+'。'
}
export function weekInfo(s){
 const w=s.week
 if(!w)return null
 const {name,request,ways}=weekTrades[w.trade],branch=ways[w.choice]
 const left=branch?Math.max(0,w.helpDay+deliveryNights-s.days):0
 return {name,request,action:branch?.action||'',reply:w.read?branch.reply:'',left}
}
const active=s=>s.week&&!s.week.read&&s.mode==='life'&&s.generation===1&&!s.ended
export function weekMorning(s){
 if(!active(s)||s.week.helpDay<0||s.days!==s.week.helpDay+deliveryNights)return []
 return [weekTrades[s.week.trade].name+'捎来了回信，就在老宅门前的小路上。']
}
export function weekLeads(s){
 if(!active(s))return []
 const w=s.week,t=weekTrades[w.trade]
 if(w.helpDay===-1)return [{kind:'story',id:'week:help',area:t.spot.area,room:'',label:t.spot.label,
  why:t.name+'想请我搭把手',desc:t.where}]
 if(s.days<w.helpDay+deliveryNights)return []
 return [{kind:'story',id:'week:reply',area:doorstep.area,room:'',label:doorstep.label,
  why:t.name+'捎来了回信',desc:'老宅门前的小路上，有封写给我的信。'}]
}
export function weekMarkers(s,area,room=''){
 if(room||!active(s))return []
 const [lead]=weekLeads(s)
 if(!lead||lead.area!==area)return []
 const t=weekTrades[s.week.trade],help=lead.id==='week:help'
 const {x,y,caption,label}=help?t.spot:doorstep
 return [{type:'story',id:lead.id,x,y,caption,label,...(help?{tile:t.tile}:{})}]
}
