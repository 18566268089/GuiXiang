import {households,branches} from './travel-data.mjs'
import {scripts} from './social-arcs.mjs'

// 新街坊的门牌、姓名、头一件喜欢的东西与宅访共用，头像顺序以这里为准。
// ID、职业、年龄、四段作息、雨天、喜物、私心、邀约、当面、错过、回访。
const roster=`
lan|修车师傅|27|market willow station street|street|竹材 木雕|工作服口袋装着一套小扳手，想做一辆外婆也能骑的车。|试骑双人车|后座把铃按得山响，前座笑得险些忘了拐弯。|双人车被几个学生轮流借走了。|后座添了块软垫，沈岚在上头绣了一只车铃。
chuan|厨师|28|market willow tea street|tea|莲藕 时蔬|在城里给宴席雕过整座龙宫，回镇后只肯做家常饭。|替新菜取名|一碟焖豆角起了五个名字，你们边划掉边偷吃。|菜牌上今天只写着“进来看看”。|陆川把你们的五个菜名轮流写上菜牌。
xi|养蜂人|25|orchard woods terrace farm|market|山果 花束|能听出蜂群的脾气，想把周边开花的日子都编进历书。|给蜂箱涂颜色|你在箱角涂了一朵梅，第一只归巢的蜂落在花心。|果林里立起了几只天蓝的新蜂箱。|周溪说你画的小梅花真能招蜂。
wei|放映员|26|county square alley tea|tea|桂花酥 河石|背着一只比自己年纪还大的放映箱，总把灯留到字幕放完。|试放无声片|你拍桌子配马蹄声，他拿着锅盖配打雷。|旧幕布被风吹成了鼓着的帆。|昨天的马蹄声被孩子学成了拍手游戏。
tang|陶艺师|24|river kiln kiln market|street|茶叶 木雕|头发里常沾着一点泥，记得镇上每个左撇子习惯怎么握杯子。|捏一只茶宠|它一出炉，谁也拿不准究竟是只猫还是只狮子。|窑门前晒着一排咧嘴笑的小兽。|你捏的茶宠有了名字，叫狮子猫。
lu|邮递员|30|station willow post alley|street|糯米糕 风筝|邮包里装着一小瓶浆糊，想帮所有退信再找一次家。|给旧邮票泡水|邮票一张张浮起来，露出纸背的细铅笔字。|邮包里晾着一串带齿孔的纸片。|昨天晾好的邮票拼成了一整条邮路。
du|班车司机|52|station market station willow|station|鸡蛋 竹篮|跑了三十年山路，看谁背着什么包，就知道他要在哪一站下。|去洗一回班车|一桶水泼过去，你们各湿了一只鞋。|一辆闪亮的班车穿过巷口。|杜师傅戴着你们找到的那副旧墨镜，精神极了。
ye|豆花摊主|45|market market orchard tea|market|鸡蛋 茶叶|叫卖头一声总要清嗓子，怕外出的人听不出是她。|尝咸甜两碗豆花|你尝完说想续碗，她把两把勺都放下了。|小锅里剩的一勺豆花送给赶早班的人了。|新牌子写着“犹豫不决可各来半碗”。
jia|染匠|43|dye kiln river street|street|茶叶 竹材|一双蓝指甲，行李箱里珍藏着外婆拆下来的旧被面。|拆线看花|你们一人拉一头，蓝布中间开出半轮白月亮。|院里蓝布一晾，院墙也跟着凉快起来。|那轮白月亮被江霞缝成了枕套。
fan|布商|39|street dye willow market|street|桂花酥 山菇|能凭手感认出大半个县的布料，偏偏买不到父亲那件旧衫。|拿软尺裁窗帘|尺子多绕了一圈，正好多出做流苏的布。|布行门缝里钻出一缕新流苏。|帘子装好后，你们留下的布头都送去给人练针线了。
ning|护士|34|county market alley tea|tea|鱼汤 花束|值夜班时把白大褂搭在椅背上，给睡不着的孩子讲影子戏。|剪两只纸兔子|你在纸上补了根胡萝卜，兔子总算肯回家了。|值班室的玻璃上有两只尖耳朵。|孩子给你剪的胡萝卜画上了一大把叶子。
yuan|桥梁工程师|46|river valley ferry station|tea|竹材 茶叶|画了许多能过车的大桥，最近却总蹲在小石桥边数脚步。|看一早桥上的人|你数到第十七个人，才发现卖饼的已经来回三趟。|早市散了，桥边留着满满一页划痕。|袁山请你们数过的摊贩一起看改桥的图。
xia|旅馆老板|53|tea terrace willow tea|tea|糯米糕 竹篮|攒了整整一抽屉异地房卡，却没在外面住过一夜。|替客房叠被角|你学着她的手势，把一床薄被叠成了浪花。|客房里铺上了新洗的白床单。|住客舍不得弄乱那圈浪花，睡在另一头。
bao|修船工|32|river coast ferry pond|street|鲜鱼 青梅酒|手心全是茧，修好船后一定要坐在岸边看它走远。|摇一回空船|船头转了半圈，你们发现忘了解绳。|岸边系绳的木桩刚刚换过。|鲍永给那根差点忘解的绳子缠了红布。
fen|印刷匠|49|street county alley square|street|木雕 桂花酥|拿筷子都像在夹铅字，想给镇上每一个小名也刻个字。|排一张小报|你把一个笑字放倒了，她舍不得校正。|新印的小报在门口散着墨香。|小读者写信说，那个躺着笑的字最好看。
cheng|理发师|41|alley county market street|market|茶叶 鸡蛋|推剪一响就能把人哄睡，想给不方便下楼的人上门理发。|替小顾客挑围布|你选了有小汽车的那块，他一声没哭。|剪完头的小孩抱着一幅新围布舍不得走。|孩子在你选的围布背面画了条马路。
wan|管水员|56|farm terrace orchard farm|tea|莲藕 竹篮|腰间一串铜钥匙，从前总半夜去听田里有没有水。|认一回田埂|走到最窄的一截，她教你侧身让开青蛙。|田埂上一行胶鞋印绕开了蛙卵。|你们让过的那只青蛙今晚又开始唱了。
tong|护林员|45|woods pond valley woods|market|山菇 风筝|记得每一声鸟啼，却从没见过给自己每天报时的鸟。|听一段清晨鸟鸣|你伸出五根手指头，他又替你添了一根。|林里的第一声啼叫被记到小本子上。|童山说，昨天漏数的那声其实是他的口哨。
mei|戏曲老师|63|square island school tea|tea|花束 糯米糕|箱底那件戏服补了七回。如今最想学一出没有自己角色的戏。|学一步圆场|你才走到第二圈，梅老师就把锣鼓敲快了。|广场石板上留着一圈细脚印。|梅老师夸你赶上了那阵急锣。
yun|电工|38|alley valley county square|street|木雕 面粉|总带着一支短到耳朵都夹不住的铅笔，爱数夜里亮着的窗。|替纸灯描花|你画上远山，他在山腰点了一颗星。|巷子尽头多了一盏画着山的灯。|那颗星旁边被孩子添上了月亮。
shi|鞋匠|33|street coast alley market|street|竹篮 木雕|鞋铺只有半间，门边一排小脚印从婴儿一直排到成年。|给鞋带配颜色|你一只穿黄一只穿绿，她笑着拍了拍手。|鞋铺门边挂出两股不同颜色的鞋带。|昨天那双黄绿鞋带成了最先卖完的一色。
xun|面包师|35|market island willow street|market|鸡蛋 山果|天没亮就起来揉面，老发面盆边沿刻着三道线。|看面团发起来|你们俩盯着盆打了个盹，醒来面团已爬到盆沿。|面包的香味从早市第一摊传到了最后一摊。|昨天的面团烤出了一只极大的圆面包。
qin|会计|51|market county farm street|street|青梅酒 桂花酥|算账时爱在纸边画鱼，一条鱼就表示一家店的账平了。|给旧算盘上蜡|你拨了一串珠子，她拿茶杯跟着打拍子。|账房的算盘声听上去清脆了不少。|昨天拨出的那串数正好是本月的车票钱。
han|体育老师|28|island school square pond|tea|风筝 糯米糕|口袋装着一把哨子，希望连最慢的那个孩子也能喜欢体育课。|在地上画赛道|你们画出一条弯成猫尾巴的跑道。|操场上多了一条粉笔画的弯道。|昨天那条弯道成了最受欢迎的新项目。`

const couple={
  lan:['沈岚把一把备用车钥匙扣进你手里。“以后想跟谁骑车，我决定了。”','你们骑车去追晚霞，回来才发现车筐里卧着一只睡着的猫。'],
  chuan:['陆川解下围裙。“想问很久了。明天的早饭，我能做两份吗？”','他买了一样从没见过的青菜。你们花了一晚上，才商量好怎么做。'],
  xi:['周溪轻轻拉住你的衣袖。“我还以为是我先说呢。”','你们坐在果树下看风吹花粉。她在你的袖子上捉住了一小片春天。'],
  wei:['高纬关掉投影。“等散了场我还想和你在一起。每天都想。”','两个人躲在幕布后面看倒着的字幕，猜错一行就唱一句歌。'],
  tang:['唐果笑着举起一双沾满泥浆的手。“我可以洗完手再牵你吗？”','她用沾满泥的手指点了点你的鼻尖，镜子里有两只花猫。'],
  lu:['季路从邮袋里抽出一封写好你名字的信。“终于能亲手送到了。”','你们写两张没有地址的明信片，面对面投进彼此口袋里。']
}
const friends='qiao fen mu mei shu shi yan ning tao qin he bao song wan li xi lan du chuan ye wei yun tang jia lu xia fan cheng yuan han tong xun'.split(' ')
export const friendOf=Object.fromEntries(friends.map((id,i)=>[id,friends[i^1]]))
export function addNeighbors(people,echoes){
  for(const row of roster.trim().split('\n')){
    const [id,role,age,way,indoors,likes,desc,title,met,missed,after]=row.split('|')
    const h=households['house_'+id],name=h.name.slice(0,-1)
    const [love,date]=couple[id]||[]
    people.push({id,name,role,age:+age,romance:!!love,desc,likes:[h.material,...likes.split(' ')],
      route:way.split(' '),indoors,visit:h.verb,together:h.line,lines:[h.line,desc,met,after],
      rain:'等雨停了再走吧。'+h.line,senior:desc,invite:[title,title,met,missed,after],love,date,story:[]})
  }
  for(const p of people){
    const id=p.id
    p.friend=friendOf[id]
    p.prompts=Array(p.story.length).fill('')
    const stages=scripts[id]?.trim().split('\n')||[]
    echoes[id]??=[]
    for(const row of stages){
      const [title,action,ask,left,a,right,b]=row.split('|')
      p.story.push([title,action,[left,a],[right,b]])
      p.prompts.push(ask)
      echoes[id].push([a,b])
    }
  }
}

export const roadStage={station:0,dye:1,ferry:2,school:3,post:4,...Object.fromEntries(Object.entries(branches).map(([id,a])=>[id,a[1]]))}
