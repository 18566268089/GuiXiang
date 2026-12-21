import {newStock} from './business-stock.mjs'
// 经营和活动的试调值。以搬货一趟为收入基准，1 份生鲜不能靠转手赚差价。
// 每条记录的现金、时长、精力都是一次行动的总量，日结只处理挂起的委托。
export const balance = {
  cap: 100, skillSteps:[0, 3, 8, 16, 30], skillPay:5, skillHarvest:2,
  shortage:0.8, produce:0.65, marketTime:5, demandDay:2,
  busyBonus:24, seasonalBonus:28, rushFee:12, rushTime:20,
  bloomBonus:24, wateredYield:1, jumpWork:2, jumpOther:1,
  levels: [
    {title:'亲自打理', speed:1, pay:0, quota:1, action:'添置', icon:'star', time:45, note:'节省工时，提升每单收入'},
    {title:'设备齐全', speed:0.82, pay:12, quota:2, action:'雇一位帮手', icon:'person', time:45, note:'帮手分担时间和体力，工钱从营业款中扣除'},
    {title:'搭伙经营', speed:0.55, pay:16, quota:3, action:'聘店长托管', icon:'work', time:60, note:'空闲日交给店长结账，随时能暂停或亲自接单'},
    {title:'店长坐镇', speed:0.5, pay:20},
  ],
  skills:['厨艺','农事','待客','手艺','钓鱼','采集'],
  timeStep:5, topUp: {time:30, energy:5}, water:{time:25, energy:4}, welcome:{time:20, energy:2, bonus:45},
  newShop:{time:60, energy:8},
}

// 工位的调试值均为游戏分钟。沿用原始行价和工钱，客流由 shop-trade 计算。
export const workshop = {
  minutes: { broth:35, simmer:15, drain:20, wet:15, desk:25, move:15, cut:20, prune:15,
    sameDoor:10, yard:15, favor:30, ferry:25, apprentice:15, sign:10 },
  ferry: 16*60, trial: { time:0, energy:0 },
  customer: [
    ['邻里','隔壁的裁衣师傅','来探亲的两口子','清早摆摊的阿姨'],
    ['裁缝巷','染坊的学徒','来挑布的客商','小画室的学生'],
    ['对岸码头','等船的采风人','跑夜班的司机','刚靠岸的船工'],
    ['校后巷','放学的孩子','返乡探亲的一家人','公共食堂的小厨师'],
    ['山脊邮路','回乡开店的青年','来找旧址的老主顾','驿站的年轻帮工'],
  ],
  layout:['lamp','window','bed'],
  desk:['靠门的灯','临窗画桌','床边矮桌'],
  doors:{market:'集市花摊',street:'老街店门',tea:'茶馆檐下'},
  departure:['趁热送到船上','随收购车过河','留给赶船的客人','赶在离岸前装货','给渡口送花'],
  feedback:{
    food:['一撮锅巴都没剩。','汤盅捧在手里，指尖暖了。','热面一挑，窗上就起了雾。'],
    garden:['青菜立在一排浅沟里。','藕芽在水面点出一串细圈。','湿木屑里埋着一床菌种。'],
    inn:['行李靠在门边，夜里留一盏灯。','画夹撑在窗边，远处的桥刚好入画。','矮桌推到床边，孩子摊开了连环画。'],
    craft:['两只竹篮套在一起，菜叶不怕挤了。','风筝迎着风，燕尾忽地一抬。','指尖顺着木纹摸到了那座小桥。'],
    flower:['花头朝外，纸筒里还夹着一张手写小卡。','路过的人在花影里歇了歇脚。']
  }
}

// 每个物品的用途独立于派送与出售。阵列依次为图标、采购、用途、时间、恢复、心情、叙事。
const stock = {
  时蔬: ['leaf',14,'凉拌时蔬',10,7,2,'抖落露水，切了满满一碟。'],
  鲜鱼: ['fish',35,'清蒸鲜鱼',25,20,4,'鱼肉一抿就化了，盘底的汤正好拌饭。'],
  莲藕: ['leaf',20,'煨一锅藕',20,14,3,'出锅时，瓷碗上落了一层白雾。'],
  山菇: ['tree',27,'小火煎菇',15,16,4,'松木的香气还留在伞盖上。'],
  茶叶: ['tea',22,'泡一杯茶',15,9,8,'第二泡，舌尖才尝到回甘。'],
  竹材: ['tree',23,'削一支竹笛',35,0,12,'吹了好几遍，终于凑出童年听过的调子。'],
  野花: ['flower',14,'插几枝花',10,0,8,'找个旧汽水瓶做花瓶，哪里都像家了。'],
  山果: ['leaf',17,'吃一把山果',5,10,4,'最熟的那颗，甜得让人眯起了眼。'],
  鸡蛋: ['food',10,'摊鸡蛋',10,9,1,'边缘焦脆，蛋黄还在微微颤动。'],
  面粉: ['bag',13,'烙张面饼',20,12,2,'一张饼趁热揭成了两层。'],
  糯米糕: ['food',26,'吃块糯米糕',5,19,4,'油纸打开，糕底还垫着清香的箬叶。'],
  鱼汤: ['food',56,'喝碗鱼汤',5,36,6,'汤很白，最后一口是姜丝的暖。'],
  花束: ['flower',42,'装点餐桌',15,0,20,'窗缝的风拂过，花瓣落在了对面的碗里。'],
  竹篮: ['bag',55,'带篮子采野菜',35,0,4,'篮子装得满满的，回来时把它留给了邻居。',{时蔬:3}],
  桂花酥: ['food',38,'吃一枚桂花酥',5,20,9,'掰开薄酥，桂花香一下散开。'],
  明信片: ['camera',15,'写信给未来的自己',20,0,12,'写下眼前的柳溪，悄悄存进了旧信封。'],
  木雕: ['tree',68,'留作家里的摆件',15,0,22,'木头上的细纹像一张故乡的地图。'],
  青梅酒: ['tea',50,'封一坛陈酿',20,0,15,'把今年的梅子香藏进青釉罐，留待故友重逢。'],
  河石: ['star',10,'打水漂',10,0,6,'水面接连冒出几朵白花，又平静了。'],
  风筝: ['sun',44,'放飞纸鸢',35,0,18,'断线前它越飞越远，最后成了山那头的一点红。'],
}
export const goods = Object.fromEntries(Object.entries(stock).map(([name,[icon,price,label,time,restore,mood,line,give]])=>
  [name,{icon,price,label,time,restore,mood,line,give}]))
Object.assign(goods,newStock)
export const seasonal = {春:'茶叶',夏:'莲藕',秋:'山果',冬:'山菇'}
export const menus = {
  cook: {title:'灶台上的烟火', sub:'自己下厨，也能给朋友捎一份', rows:[
    {label:'煮一锅鱼汤',time:35,energy:4,needs:{鲜鱼:1,莲藕:1},give:{鱼汤:2},skill:'厨艺',line:'两碗盛得一般满，给自己留一碗。'},
    {label:'压一盒桂花酥',time:35,energy:4,needs:{面粉:1,鸡蛋:1,野花:1},give:{桂花酥:2},skill:'厨艺',line:'花只用来装点纸盒，馅里是糖桂花。'},
    {label:'炒一碗家常面',time:20,needs:{时蔬:1,面粉:1},restore:32,mood:5,skill:'厨艺',line:'油泼在葱花上，小时候的味道又回来了。'},
    {label:'调一壶青梅酒',time:25,needs:{山果:2},cost:12,give:{青梅酒:1},skill:'厨艺',line:'将熟梅捣碎兑进老酒，盖上小红布。'},
  ]},
  fish: {title:'河里有鱼',sub:'岸边有竹竿，借来就能钓',rows:[
    {label:'浅滩守一竿',time:55,energy:7,give:{鲜鱼:1},skill:'钓鱼',mood:5,bonus:{when:'雨',item:'鲜鱼'},line:'浮子点了两下头，草鱼翻了个身。'},
    {label:'桥洞打窝',time:85,energy:12,needs:{面粉:1},give:{鲜鱼:2},skill:'钓鱼',bonus:{when:'阴',item:'鲜鱼'},line:'小鱼追着面团游，篓子沉了不少。'},
    {label:'放一篓，顺便挖藕',time:100,energy:14,give:{莲藕:2,鲜鱼:1},skill:'钓鱼',bonus:{when:'夏',item:'莲藕'},line:'收篓时踩进泥里，挖出几节白生生的藕。'},
  ]},
  craft: {title:'老街的木工桌',sub:'材料可以去后山找，也能在集市买',rows:[
    {label:'编一只竹篮',time:50,energy:7,needs:{竹材:2},give:{竹篮:1},skill:'手艺',line:'把最后一根篾条扣紧，篮子能提起来了。'},
    {label:'糊一只风筝',time:35,energy:4,needs:{竹材:1,明信片:1},give:{风筝:1},skill:'手艺',line:'明信片剪成燕尾，轻轻一拉就颤起来。'},
    {label:'扎一捧野花',time:20,energy:3,needs:{野花:2},give:{花束:1},skill:'手艺',line:'两色花枝编在一起，顺手系了根草绳。'},
  ]},
}
export const outdoor = {
  home:[
    {label:'去后院摘菜',icon:'leaf',time:25,energy:4,give:{时蔬:2},skill:'农事',limit:1,bonus:{when:'雨',item:'时蔬'},line:'小葱又长高了，这把菜正好够开火。'},
    {label:'在家做饭',icon:'food',menu:'cook'},
    {label:'竹椅上打个盹',icon:'bed',time:50,restore:25,mood:6,limit:2,line:'藤编的纹路压在脸上，醒来时猫还在脚边。'},
  ],
  farm:[
    {label:'帮邻居收菜',time:90,energy:14,money:72,give:{时蔬:2},icon:'work',skill:'农事',line:'称好最后一筐菜，婶婶还往你手里塞了一把。'},
    {label:'沿田埂采野花',time:35,energy:5,give:{野花:2},icon:'flower',skill:'农事',bonus:{when:'春',item:'野花'},line:'路过的孩子指给你看藏在草丛里的小花。'},
    {label:'去鸡棚捡蛋',time:20,energy:4,give:{鸡蛋:2},icon:'food',skill:'农事',limit:1,line:'摸到一枚还带热气的鸡蛋。'},
  ],
  market:[
    {label:'买菜和日用品',icon:'shop',menu:'store',desc:'采买原料，也有现成点心和礼物'},
    {label:'到码头搬货',time:120,energy:18,money:100,skill:'手艺',icon:'work',line:'一车货码得齐齐整整，老板爽快地付了工钱。'},
    {label:'吃碗馄饨',time:20,cost:18,restore:18,mood:3,icon:'food',line:'摊主认得你的口味，照旧多撒了虾皮。'},
  ],
  street:[
    {label:'借用木工桌',icon:'work',menu:'craft'},
    {label:'替老店看铺',icon:'shop',time:90,energy:10,money:70,skill:'待客',line:'送走最后一位客人，老掌柜拎着饭盒回来了。'},
    {label:'拍一张老街',icon:'camera',time:30,cost:4,give:{明信片:1},mood:6,limit:1,line:'瓦檐、路牌、晒衣绳，老街被印在了纸上。'},
  ],
  square:[
    {label:'帮戏班子搭台',icon:'music',time:80,energy:13,money:68,skill:'手艺',limit:1,line:'台板铺好，胡琴声已经从后台传出来了。'},
    {label:'听一段乡音',icon:'music',time:40,mood:12,restore:9,limit:1,line:'听到熟悉的调子，旁边的老人也跟着哼起来。'},
    {label:'放纸鸢',icon:'sun',time:45,needs:{风筝:1},mood:24,give:{明信片:1},line:'孩子们接过线轴，快照师傅塞给你一张照片。'},
  ],
  woods:[
    {label:'捡竹材',icon:'tree',time:50,energy:9,give:{竹材:2},skill:'采集',bonus:{when:'晴',item:'竹材'},line:'挑了几段笔直的落竹，敲起来声音清亮。'},
    {label:'摘山果和山菇',icon:'leaf',time:55,energy:10,give:{山果:1,山菇:1},skill:'采集',bonus:{when:'雨',item:'山菇'},line:'跟着熟悉山路的采菇人，收获了满手山货。'},
    {label:'上坡采茶',icon:'tea',time:40,energy:7,give:{茶叶:2},skill:'采集',bonus:{when:'春',item:'茶叶'},line:'背阴坡叶芽还嫩，手心沾满了清苦的香。'},
  ],
  river:[
    {label:'去钓鱼',icon:'fish',menu:'fish'},
    {label:'沿河捡石头',icon:'star',time:25,energy:3,mood:5,give:{河石:2},skill:'采集',line:'鹅卵石在浅水里泛着柔光，攥在手里凉悠悠的。'},
    {label:'桥边看水',icon:'cloud',time:40,mood:10,restore:12,limit:2,line:'水里的白云碎了又合，你坐着看了好久。'},
  ],
  tea:[
    {label:'给茶客续水',icon:'work',time:90,energy:12,money:72,give:{茶叶:1},skill:'待客',line:'记住了几位常客的座位，掌柜送你一包茶。'},
    {label:'围炉喝茶',icon:'tea',time:40,cost:25,restore:26,mood:10,line:'窗外竹叶沙沙作响，茶壶在炉子上沸了。'},
    {label:'和茶客下棋',icon:'chat',time:55,mood:11,skill:'待客',limit:1,line:'一招险棋救活了整条大龙，老人笑着约你再下。'},
  ],
}

// rates = 开张、设备、雇员、托管签约，daily 为店长值班一晚的到手款。
export const routes = {
  food:{
    name:'巷口小食堂',icon:'food',place:'street',skill:'厨艺',rates:[240,150,220,390],daily:84,tool:'铁锅和双灶',
    intro:'两桌轮流接待，自己备料或让菜贩送来。雨雪天热汤最受欢迎。',
    rows:[
      {label:'家常菜饭',needs:{时蔬:1},time:120,energy:18,pay:145,when:'晴',line:'老街的邻居围坐一桌，连锅巴都分得干干净净。'},
      {label:'莲藕鱼汤',needs:{鲜鱼:1,莲藕:1},time:135,energy:20,pay:208,when:'雨雪',line:'食客端着热汤，舍不得放下碗。'},
      {label:'山菇鸡蛋面',needs:{山菇:1,鸡蛋:1},time:105,energy:16,pay:166,when:'秋冬',line:'一勺菌油浇上，隔壁铺子的伙计闻香来排队。'},
    ],
  },
  garden:{
    name:'溪畔农园',icon:'leaf',place:'farm',skill:'农事',rates:[180,120,195,330],daily:75,tool:'滴灌管线',
    intro:'起初一块地，轮作可增产。播种后隔夜长成。收获就能结清货款，另有一篮自留，晚收也不坏。',
    rows:[
      {label:'播种时蔬',item:'时蔬',cost:18,nights:1,time:50,energy:9,pay:150,when:'春夏'},
      {label:'栽下莲藕',item:'莲藕',cost:30,nights:2,time:60,energy:12,pay:275,when:'夏秋'},
      {label:'铺好山菇菌床',item:'山菇',cost:36,nights:2,time:55,energy:12,pay:286,when:'秋冬雨'},
    ],
  },
  inn:{
    name:'栖柳民宿',icon:'home',place:'tea',skill:'待客',rates:[360,180,280,450],daily:108,tool:'隔音木窗',
    intro:'起初一间房，增建后可同时接待多批客人。每晚房费到账，还能奉茶添一笔茶钱。',
    rows:[
      {label:'接待过路客',cost:20,nights:1,time:90,energy:13,pay:135,when:'雨雪',line:'旅人把背包放下，拉开了临河的窗。'},
      {label:'接待写生小队',cost:38,nights:2,time:140,energy:22,pay:121,when:'春秋',line:'画夹靠着墙排成一列，窗台摆满了颜料罐。'},
      {label:'接待避暑家庭',cost:48,nights:3,time:150,energy:22,pay:104,when:'夏',line:'孩子们抢着睡阁楼，爷爷坐进了摇椅。'},
    ],
  },
  craft:{
    name:'山竹手作坊',icon:'work',place:'woods',skill:'手艺',rates:[210,140,210,370],daily:82,tool:'老榆木刨台',
    intro:'接一份外地订单，交货后多留一件成品。可以赠人，也可以在行囊里出售。',
    rows:[
      {label:'编竹篮',needs:{竹材:2},give:{竹篮:1},time:110,energy:15,pay:149,when:'秋',line:'集市上的货摊都换上了你的竹篮。'},
      {label:'糊燕子风筝',needs:{竹材:1,明信片:1},give:{风筝:1},time:100,energy:13,pay:135,when:'春晴',line:'试飞时一群孩子追着风筝跑出了巷子。'},
      {label:'雕山水小景',needs:{河石:1,竹材:2},give:{木雕:1},time:150,energy:20,pay:208,when:'冬',line:'客人夸你刻的那座桥，和真的一模一样。'},
    ],
  },
  flower:{
    name:'春信花铺',icon:'flower',place:'market',skill:'手艺',rates:[195,115,190,365],daily:72,tool:'保鲜花柜',
    intro:'花束可以留一捧，布置花廊可让今天随后接单的其他店多赚一笔。',
    rows:[
      {label:'包扎花束',needs:{野花:2},give:{花束:1},time:75,energy:12,pay:118,when:'春',line:'姑娘把花抱在怀里，走一步闻一下。'},
      {label:'布置沿街花廊',needs:{野花:2,竹材:1},bloom:true,time:110,energy:15,pay:153,when:'夏晴',line:'花藤攀上门框，逛街的人也多了。'},
    ],
  },
}
