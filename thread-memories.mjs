import {activeOrder,firstLine,firstWork,relate} from './thread.mjs'

// 借街坊的下一次开口交代余波。消息指向这次真实选择，纸笺本身仍可独立补读。
const echoes=`
li|你家窗子透出来一小块亮。旧手机还好使吧？|门外那群小孩，学会举着树叶喊“批准起飞”了。
lu|我捎来的饮料瓶可别横着放。薄荷的白根很嫩。|你托我捎的口信收到了。那群人说喝水都有股薄荷味。
qin|差一块也得问清楚。我带新人对账，总跟他们说起这件事。|大娘讲给你听的那两毛钱，她真在账本里夹了好多年。
li|你补发的那条语音，我收着呢。下回说晚了就好，饭能留。|那天我说得太轻了。是我叫他们再给你热一遍。
du|托运的伞收到了吧？送伞那小伙子怕你收不到，问了两遍。|那句谢谢我替你捎到了。小伙子指了指手机，说收到了。
he|学钓鱼？你打个盹儿，漂就沉了。这事急不得。|画水黾的那张给我瞧瞧？我想学学怎么画水面。
song|你扎的那捆菜，卸车时没掉一片叶。|少的那捆幸好你点出来了。司机都着车了。
yan|那天路过老街，你在听人打电话。肯听这么久，挺难得。|你们约三点通话？我也学你，值班前先给家里拨一个。
tao|名片背后那两个字我记下了。往后不喊你小老师。|我还愁茶渍擦不掉，你拿它画了条路。
mu|门口那行日期我刷漆时会避开。|你说留白的那一截门框，手往上搭正合适。
jia|借一年够你看清铺子几点晒得着太阳了。|借用日程上，有没有人把染布的日子排在下雨天？
qin|赊账簿上的小数点，新人总算没再点歪。|七号借给你们讲账的那几张凳子，缺一条腿的给我留着。
tang|七字那一捺一出窑就翘起来。好认。|手印边上留了一道纹。那天你手心里有根线。
wan|那半棵的两丛芽我分开浇了，一边高一点。|半边月。旧水渠的木牌上也找到这个名字了。
lan|表盘我看了。擦得这么亮，别催孩子急着装回去。|我欠小师傅一颗糖。她把我车铃修响了。
xia|你朋友坐在空屋那会儿，我送去两瓶汽水，都喝空啦。|阿沅借宿那天托我买了两份早饭，特地挑的热乎的。
xi|那封信和两筐青梅一块走的。回信带了一点儿梅香。|你从镇口下车后，司机又回头看了看，说你走得稳当。
wei|讲台搬下来的好处啊，就是最后一排也坐得住。|第九把椅子我坐的。还好你肯等雨停。
du|去程回程颜色不一样。看清楚再塞口袋。|旧证摆在站里，走过去就能看见当年的你。
li|家门边那盏壁灯亮到很晚。隔着一条巷都看得见。|签续约的那支笔写秃了。铺子里又添好几个名字。
yun|你放的那段打单声，最后有一点鸟叫。电线杆上那只，我认得。|木桥上的脚步我听出来了。一头高，一头低。
fan|整车布的名签，一个人一张。终于不用猜是谁家的了。|半车试下来，才知道最底下那匹得包两层。
tong|沿着你走过的路进谷，真有一片叶子敲着铃铛。|把风铃当作收工钟，这主意我借走了。
chuan|替人守那一刻钟，小伙子灌了两大碗水。|新凳子一到，那小伙子先把背靠了上去。
song|横着放隔板，弯黄瓜也装得下。这下不用落在田头了。|月牙拌蒜，菜叶子要挤干点水，脆。
tao|那天你们一直聊到打烊。空茶壶我都添了三回。|阿沅给你看水底的照片时，我也凑过去看了两眼。
ning|那位爸爸赶去看女儿演出，鞋都跑掉一只。|合唱团里添了个低声部。我们唱高音的总算有个底了。
tang|温度簿两人签字。刚开始麻烦，现在少坏一炉。|碎瓷拼的小河里藏着条小鱼，下次找找。
bao|你留的那一分半，船上听着刚好够解完一趟缆。|广播里那句开饭了，我差点把修船锤当筷子拿起来。
cheng|你说九点前能来坐坐。我把最后一位客人排早了点。|那阵你早收工，我也试了一天。原来巷里真有鸟。
han|孩子画的近路，我跑了一遍。连我也没走过。|小家伙教会工友发照片了。我手机都快装不下啦。
qiao|老邻居说起那三只夹子，笑得连眼角都颤。|一听肩上落了花瓣，她就笑。你来给我当一回助手吧。
bao|那两张票我帮忙压平了，别让风刮走。|篮子底下垫了张报纸。空位留得刚好。
tong|木桩边的粉笔画添了鸭脚印。你小时候脚可真小。|白头顶的那只又领了一队来。这回得从头数。
yuan|旧站牌下多了行换乘字。我照着在桥口也写了一份。|拓片边上有块锈，跟老桥栏杆一个颜色。
wan|小月亮画得正好，我一眼就认出那块坡了。|叶背那层软毛，手心朝上摸才摸得到。
xia|阿远坐着跟你喝水，一杯茶放到凉也没添。|那箱书搬走后，门口空了一大截。下回来喝水。
jia|口袋上还有点旧线。玻璃珠别从针眼掉出去了。|小衣裳的袖子多裁了一寸。能再穿个春天。
mei|后排那支低声部我听见了。慢半拍，倒衬得前头好听。|年轻人换了个起调，我也想学一回。
mu|削下那截木头做脚踏，坐着系鞋带舒服吧？|扶手我多磨了两遍。你出门顺手试试。
lu|发车簿上那四道折痕，摊开得拿封信压一宿。|他说的那笼馒头，我认得地方。我替他去趟早市。
du|老门轴得先抬一下。开过一回，手就记住了。|茶杯排得真齐。我看着，就知道谁是赶早车的。
xun|最早的凭条纸都酥了。幸亏你抄了一份。|那份早饭赶上了。姑娘上车时，馒头还是热的。
shu|你在作文里画的星星，有孩子学着也给自己画了一颗。|前后两段作文印在一张纸上，小孩问我，中间这些年呢？
yun|换了铃舌，声低了一截。山谷里反倒听得清。|水声录下来了？那条细溪只有风停的时候才听得见。
qiao|这回小摄影师也在照片里了。帽子最歪的就是他。|五秒够你们跑进画面啦？下回我也把相机架起来。
tang|砖给他垫书架好。比放在墙上多一排书可看。|新灰浆上有两截手指印。你俩谁按的？
mei|星期日收音机里那句晚安，我总等它播完才关灯。|听众自己开口那一段，我听了两遍。
fen|两个人的名字挤在信封角上。我把邮戳挪开了一点。|画在信背的那条小路，我想印成明信片。
li|门边夹的那张票我看见了。下一个人不用怕赶不上啦。|空白簿我翻了一下。有人已经从第二页写起了。`
 .trim().split('\n').map(line=>line.split('|'))

const receipt=(s,id)=>s.town.chapters[id]
const ate=s=>['shared','wash'].includes(s.supper?.meal)
const work={food:'给人端一碗饭',garden:'把最后一畦菜浇透',inn:'守着门灯等人回来',craft:'把提篮的把手磨圆',flower:'决定留下哪一枝花'}

// 传入的原稿不变。某章的十页可以晚很多年再读，所有“那天”只认已经落笔的事实。
export function localPage(s,i,f){
 const t=s.thread||{},a=s.supper,d=s.dialogue,done=k=>receipt(s,k)!==undefined
 const job=firstWork(s),order=activeOrder(s),rows=f.choices.map(([label,p,line])=>({label,reply:[[p,line]]}))
 const start=[],end=[]
 const intro=text=>start.push(['',text])
 const say=(id,text)=>end.push([id,text])
 const me=text=>say('@',text)
 const tail=(n,key,text)=>rows[n].reply.push([key,text])
 const speaker=s.social.partner,child=s.social.children.at(-1)
 let line=f.line,opening=f.intro
 switch(i){
  case 0:
   if(ate(s))intro(s.days?'你想起回家的第一顿饭。那天窗边留着两只碗的水印。':'窗边还留着两只碗的水印。旧手机屏上闪了一下。')
   else if(!s.days)intro('你把手机从一摞旧车票里抽出来，充电线还连着插座。')
   say('阿沅',done(1)?'桌上那盆薄荷又长了。':'那盆薄荷还要吗？我在收拾你的桌子。')
   break
  case 1:
   if(t.reply)intro('阿沅之前拍给你的那张照片里，薄荷挡住了台灯的底座。')
   tail(0,'@','剪最靠窗那枝。它比我先到公司，根最结实。')
   tail(1,'@','替我写个随用随取。新来的人不好意思开口。')
   break
  case 2:
   if(job)me('如今有人来付钱，我倒敢当面数清了。')
   break
  case 3:
   if(s.stageIndex>0)opening='旧手机里有一段在城里收到的语音，只有八秒。背后碗筷响，问你到哪个站了。'
   say('','你把耳机又往里按了按。锅盖轻轻跳了两下。')
   say('li','先别收，我再给热一遍吧。')
   me(ate(s)?'原来是白梨。回家吃饭那天，她说热了三遍。':'是白梨的声音。她那时也在等我。')
   tail(0,'li','这回我听见了。收到，晚一点。')
   tail(1,'','指针走完第八格。河上刚好有一条小船靠岸。')
   break
  case 4:
   if(a.seat==='release')me('这次换我站在车站等东西，座儿已经让出去了。')
   break
  case 5:
   if(job)rows[0].reply[0][1]='做点事，也容我歇一歇。总不能一开口就是今天接了几单。'
   if(a.walk==='private')me('要不要先给他看我跟小桥留下的河埠照？')
   break
  case 6:
   if(s.arcs?.garden)say('','手指上的泥印，让你想起农园里通水的那天。')
   if(t.stall==='player')me('白梨摊上的花也容易散。是不是同一个结？')
   break
  case 7:
   if(done(1))say('阿沅',receipt(s,1)===0?'窗边剪过的那枝薄荷，断口分了两个岔。':'饮水机旁的薄荷，我今天也掐了一片。')
   tail(0,'@',ate(s)?'怕别人问我到哪儿了。怕再把一桌饭拖凉。':'怕人问接下来去哪。我那天只知道要先睡一觉。')
   break
  case 8:
   if(t.ticket==='stay')me('填常住地址只用了五个字。名片反倒写不下。')
   if(job)me('要添一句“'+work[job]+'”吗？')
   break
  case 9:
   if(t.ticket&&s.stageIndex===0)me(firstLine(s))
   if(a.walk==='station')say('','门框开着，远远能看见候车室里那幅河埠照。')
   break
  case 10:
   if(t.key)intro(t.key==='shared'?'借用簿已经挂起来了，房东婶拿来的是下一年的借条。':'白梨掌着门钥匙。借条上空着的，是下一年的使用安排。')
   if(t.desk==='work')say('房东婶','工作台下面能走水。这铺子总算没白留。')
   break
  case 11:
   if(t.away>=0)intro('招工栏隔壁是花圃。白梨头一回来试工，就在这条街上。')
   if(t.key==='li')tail(1,'li','提前跟我说个日子，我打开门等你们。')
   break
  case 12:
   if(t.key)me('砖比门牌经得住雨。要给七号留块记号吗？')
   break
  case 13:
   if(job==='garden')say('采茶嫂','你种过菜。要是浇水，得从剩下这边浇。')
   break
  case 14:
   if(job==='craft')me('我在手作坊里也怕弄坏客人的东西。')
   break
  case 15:
   if(done(7))intro(receipt(s,7)===0?'当年那通电话，阿沅说到老街的灯关了一半。':'过去到下午三点，阿沅的号码总会准时亮起来。')
   if(done(1))say('阿沅',receipt(s,1)===0?'我也想学你，剪一枝换个地方试试。':'那盆薄荷我没带走。交给饮水机旁下一个人了。')
   if(job==='inn')me('今晚想住店还是想一个人把门关上，你自己挑。')
   break
  case 16:if(t.ticket==='round')me('我也留着一张回来的票。');break
  case 17:if(t.desk)me(t.desk==='work'?'就当给白梨做一回示范。':'就当跟七号长桌边的人聊聊。');break
  case 18:if(a.walk==='station')intro('河埠照还在，角上添了枚新图钉。');break
  case 19:
   if(t.key)say('阿沅',t.key==='li'?'管门还是白梨吧？把租期定下来就好。':'你们三个轮着开门，我也能来凑一手吗？')
   if(t.shifts)me('开门簿上，我已经签过'+t.shifts+'回了。')
   break
  case 20:if(d.sound)me('我们录的那个早晨里，没有这个催人的声儿。');break
  case 21:
   if(order.booked)me('今天还有'+order.guest+'的预订。我先算算能空出多少时间。')
   else if(job)me('我也想给自己留出'+work[job]+'的工夫。')
   break
  case 22:
   if(t.dinner==='promise')me('今天有人在茶馆等我。我得给自己留出回信的时间。')
   if(speaker)say('',s.social.byId[speaker].name+'的号码放在最上面。')
   break
  case 23:
   if(t.stall==='player')me('我也替人看过摊。有人来接手，才敢坐下来。')
   if(order.help)me('我店里的帮手，有地方坐吗？')
   break
  case 24:if(job==='food')me('切进饭里，谁看得出来是弯的？');break
  case 25:
   if(t.dinner==='missed')intro('又是靠窗的那张桌子。那晚有人在这里等过你。')
   else if(t.mealDay>=0)intro('上回跟'+s.social.byId[t.guest].name+'吃饭，就在这扇窗旁。')
   rows[0].reply[0][1]=job?'我最喜欢'+work[job]+'。这么小的事，够我讲一下午。':firstLine(s)
   break
  case 26:if(child)me('我得先看看'+child.name+'哪天有空。');break
  case 27:if(done(12))me(receipt(s,12)===0?'当年烧过写七号的那块砖，也过了这道火。':'我以前在这儿按过一个手印。');break
  case 28:
   if(t.dinner==='missed')rows[1].reply[0][1]='有一回我连消息都没回。那个人一直在茶馆等。'
   else if(done(3))rows[1].reply[0][1]='那天的录音只有八秒。白梨在后面说，再给热一遍。'
   if(t.dinner==='warned')me('有一次我先说了走不开，原来这样也行。')
   break
  case 29:
   if(t.table)me(t.table==='same'?'那扇窗边，得空出一个晚上。':'我想留一栏，专门记要回的电话。')
   if(speaker)me('再问问'+s.social.byId[speaker].name+'的安排。')
   break
  case 30:if(t.bowl)say('校工','食堂还开着，课上完咱们就去吃饭。');break
  case 31:if(d.print==='keep')me('我还有回来的那天拍的照片。看见就想起那件外套。');break
  case 32:if(t.dinner==='missed')me('以前有人替我守过一张空椅子。');break
  case 33:if(child)me('不知道'+child.name+'以后说起这里，先想起什么。');break
  case 34:if(t.ticket)me('当年司机把我送回来的那一站，就叫柳溪镇口。');break
  case 35:
   if(!done(13))say('采茶人','老簿子上记着。那年风把它从中间劈开了。')
   break
  case 36:if(done(4)){line='你还用那把伞吗？';rows[0].reply[0][1]='伞骨坏了一根。坐下聊聊吧。'}break
  case 37:
   if(d.cloth)me('后来我又给自己挑过一回。挑的是'+(d.cloth==='yellow'?'黄布。':'蓝布。'))
   if(child)say('裁衣人','给'+child.name+'也留个口袋？')
   break
  case 38:
   if(done(26)&&receipt(s,26)===1)me('换气的地方我记得。那年合唱，也在这儿歇一口气。')
   break
  case 39:
   if(d.photo==='shoes')me('当初两只鞋就搁在这儿。')
   if(t.served===s.days)say('','鞋底还沾着刚从食堂带回来的几粒米。')
   break
  case 40:if(t.ticket)me(t.ticket==='stay'?'记得。我还跟司机说，以后就住柳溪。':'记得。司机说，回来的那一程也靠窗。');break
  case 41:if(t.key)me(t.key==='li'?'七号的管门钥匙我交给了白梨。':'当初七号开门也是轮班的。');break
  case 42:if(t.bowl==='use')me('跟学校那碗留给晚到的孩子的饭一样。');break
  case 43:
   me(job?'后来真的动手做了。第一件事是'+work[job]+'。':'那时的我没想到，回来可以先不做生意。')
   break
  case 44:if(done(22))me(receipt(s,22)===1?'我用过这道铃声提醒自己收工。':'我来过。那时一路往里走，走得连信号都没了。');break
  case 45:if(a.walk==='private'||a.walk==='station')me('小桥教过我，拍不到人，也能拍出是两个人来的。');break
  case 46:
   if(done(12))say('',receipt(s,12)===0?'那个七字还在，一捺翘起来。':'砖上的手印比现在小了一圈。')
   break
  case 47:
   if(!done(28)||receipt(s,28)===0)opening='听众寄来一封信，说深夜开车时最爱听窗外的雨。'
   break
  case 48:if(done(3))me('当年我坐在这儿听完那八秒。有人等我回去吃饭。');break
  case 49:
   if(t.deliveryDay>=0)intro(t.passed?'原来收着'+t.passed+'的地方空着。年轻人已经带它走了。':'你们在树下坐过一回。那个人如约留了一件回礼。')
   if(done(0))me(receipt(s,0)===0?'我想把那封辞职信里的实话，早点告诉自己。':'批准。那年我对着院子说过这两个字。')
   break
 }
 return {lines:[...start,['',opening],[f.person,line],...end],choices:rows}
}
export function rememberPage(s,i,choice){
 const [id,...responses]=echoes[i]
 relate(s,id,responses[choice],1)
}
