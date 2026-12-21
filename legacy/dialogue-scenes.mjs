// 场景脚本只读存档。只有在最后一句结束时，才把现场选择和纪念写回。
// 台词里的 @ 是玩家，空栏是动作，街坊代号按存档中当前住户的名字显示。
export const say=(who,text)=>[who,text]
export const me=text=>say('@',text)
export const act=text=>say('',text)
export const choice=(label,reply,patch={},note='')=>({label,reply,patch,note})
export const scene=(title,lines,choices=[],patch={},note='')=>({title,lines,choices,patch,note})

const q=t=>say('qiao',t),li=t=>say('li',t),driver=t=>say('司机',t)
const keeper=t=>say('裁缝的女儿',t),kid=t=>say('写字的孩子',t)
const student=t=>say('采风的学生',t),he=t=>say('禾师傅',t),guest=t=>say('背箱子的年轻人',t)
export const recordings={
  market:'早市的叫卖',oar:'船桨入水',reed:'风过芦苇',cloth:'染坊里抖开长布的声音'
}
export const airs={
  market:'“豆花——”吆喝拉得老长。第二声没喊完，卖豆花的大姐自己先笑了。',
  oar:'木桨拍了一下水，提起来，又落下。正好赶上你脚下的步子。',
  reed:'风钻过芦苇，沙，沙沙。靠近水的那一片，响得更轻些。',
  cloth:'长布抖开，啪。有人在背后提醒，靠墙那头别拖地。'
}
const mapNote='我替问路的姑娘画了张图。后来，车站也给人备了地图。'
const stepNote='我帮她把箱子提过石阶。她后来叫街坊一起修平了那一级。'
const chalk='树梢才到肩头。白梨在树干上画了一道粉笔线。'
const photoEnd=[
  q('我去河埠桥头晾相纸。'),li('还有，你家右边那棵菜，再不摘就要开花了。')
]
const shoesNote='门槛边有双旧鞋。小桥说，两只都朝着家。'
const noNote='今天没拍。相机放下了，院门却开了。'
const printLine='那天其实有一只脚，还朝着车站。'

export function treeMemory(d) {
  if(d.photo==='tree')return [act(d.print==='later'?'照片还由小桥保管。树皮上，那道粉笔线早没了影。':d.photoDay?'你举起树下补拍的那张照片。树干又粗了一圈。':'你举起那张树下的照片。那时树梢只到肩头，如今早越过了屋顶。'),guest('以前这棵树有多高？')]
  if(d.photo==='shoes')return [act('那双旧鞋又浮上心头。眼前的年轻人，一只鞋尖也还朝着路口。'),guest('您当年回来，站了多久？')]
  if(d.photo==='skip'&&!d.legacy)return [act('门又卡住了。你学着白梨当年的样子，肩膀轻轻一顶。'),guest('原来得这样开。')]
  return [act('门外立着一只帆布箱，箱子的拉杆卡住了。'),guest('抱歉，挡着您了吧？')]
}

function homePhoto(key){
  if(key==='shoes')return scene('门槛里的箱子',[
    act('箱子推进了门里，你留在门外。'),me('别拍箱子。看着像我在城里混不下去了。'),
    act('小桥慢慢蹲下来。'),q('那就拍鞋。你看，两只都朝着家。'),act('咔嚓。'),...photoEnd
  ],[],{photo:'shoes'},shoesNote)
  if(key==='tree')return scene('一条粉笔线',[
    act('箱子靠着树。你拍了拍箱盖。'),me('都在这儿了。七年，也没添几个大件。'),
    act('小桥往后退了两步。白梨拿粉笔，在树干上轻轻一划。'),
    q('站直点。我看你俩谁长得快。'),act('咔嚓。小树的影子正好落在你肩上。'),...photoEnd
  ],[],{photo:'tree'},chalk)
  return scene('先放一放',[
    me('今天……先算了。'),act('小桥放下相机，跟上来扶住门。'),
    q('那你先睡个好觉。下次我先敲门。'),...photoEnd
  ],[],{photo:'skip'},noNote)
}

export function printScene(s,d,atRiver=true){
  const wet=['雨','雪'].includes(s.weather)
  const where=atRiver?(wet?'屋檐下':'桥头'):'身旁'
  if(d.print==='later')return scene('取相片',[
    act('小桥把相机包的搭扣拨开。'),q('你的那张，一直夹在这儿。')
  ],[choice('这回给我吧。',[q('拿好。白边那一圈，我没舍得剪。')],{print:'keep'},'我从小桥手里取回了留下的那张原片。'),
     choice('还放你那儿吧。',[act('她把搭扣重新按好。'),q('成。')])])
  if(d.print)return scene('晾衣夹',[
    q(d.print==='keep'?'这回先让你挑。我不动剪刀。':'那趟车又从桥边过了。'),
    act('她抬起晾衣绳，让你从底下钻过去。')
  ])
  if(d.photo==='shoes')return scene('相纸的背面',[
    act('小桥在'+where+'取出最后一张照片，拿袖口擦擦相纸边缘。'),
    q('你那张洗坏了。'),me('糊了？'),q('倒是清楚。你自己看。'),
    act('她把照片翻过来。门槛上，一只鞋尖朝着屋里，另一只还朝着车站。')
  ],[
    choice('给我吧。就这张。',[act('小桥捏着相纸一角，递给你。'),q('我刚还想替你裁掉那只脚。以后先让你挑。')],{print:'keep'},'相册里夹了张没裁过的原片。'+printLine),
    choice('那天我真差点又上车了。',[act('她松开手里的小木夹。'),q('我知道。司机都把前排空出来了。')],{print:'driver'},'那天我差点又上车了。司机还给我留了个座。'),
    choice('（把相片夹回去）',[act('你俩把剩下的相纸一张张收好。'),q('我替你留着。想拿的时候，来找我。')],{print:'later'},'小桥替我留着照片。下回找她取。')
  ])
  if(d.photo==='tree')return scene('多出来的一笔',[
    q('你看，小树后头有道白印子。'),me('底片蹭坏了？'),
    q('不是。白梨画在树上的线，照出来比人还清楚。')
  ],[
    choice('留着吧。过几年再比。',[q('好。光站直还不行，鞋底不许偷偷垫。')],{print:'keep'},'我收下了身高照，约好将来再比一回。'),
    choice('替我收着，别让它晒褪了色。',[act('她把照片装进了牛皮纸袋。'),q('等树长高了再来拿。')],{print:'later'},'身高照留在小桥的纸袋里。')
  ])
  return scene('等你开口',[
    ...(d.legacy?[q('要给自己留张照片吗？')]:[act('小桥屈起指头，在木头上轻敲两声。'),q('我说过，先敲门。拉杆能放下了吗？'),me('得一边拧一边按。')]),
    q('今天想拍，就回你家门口拍一张。')
  ],[
    choice('去门槛那儿。只拍鞋。',[act('你们回到院门口。她放低镜头。'),q('不用站好，自然些。'),act('咔嚓。两只鞋都进了画面。')],{photo:'shoes',print:'keep'},'后来我请小桥补拍了一张门槛边的旧鞋。'),
    choice('去小树下吧。',[act('你们走到树下，在树皮上比了道白线。'),q('抬头。好了。'),act('快门轻轻响过。')],{photo:'tree',print:'keep'},'后来在院里的树旁补了一张照片，树皮上留了道白线。'),
    choice('（替她拎起相机包）',[q('好，不拍了。陪我走走。')],{print:'pass'},'我没拍照，帮小桥拎了一会儿相机。')
  ])
}
export function wayfinder(d){
  if(d.route)return scene('旧站牌',d.route==='map'?
    [act('售票窗前多了一叠小地图。沿街的每一道弯，都是你画的。'),driver('拿张新的吧。人家又添了条近路。')]:
    [act('箱轮顺着修好的石阶滑下去，没磕一下。'),driver('那姑娘拉着邻居修的。走这儿，再也不用两个人抬了。')])
  return scene('路往哪儿走',[
    act('姑娘翻过手机，地图转了半圈。'),say('拖箱子的姑娘','老街，是往桥那边吗？'),
    me('你拿这么多东西，一个人行吗？'),say('拖箱子的姑娘','能到那扇木门就行。小时候我就住那儿。')
  ],[
    choice('我画给你。纸比手机听话。',[act('你在旧纸背面画了几道弯。她仔细折好，塞进手机壳。'),say('拖箱子的姑娘','能多画一张放在车站吗？')],{route:'map'},mapNote),
    choice('（替她提起箱子另一头）',[say('拖箱子的姑娘','一、二、起。就这一级台阶最碍事。'),act('她回头看了眼那块松动的石头。')],{route:'steps'},stepNote)
  ])
}

export function clothScene(d){
  if(d.cloth)return scene('袖口的针脚',[keeper(d.cloth==='yellow'?'你那匹黄布，这阵子晒得像朵小花了。':'你那截蓝袖子，还留着一寸呢。'),act('她沿着袖口捻了一遍，剪掉一根线头。')])
  return scene('多留一寸',[
    keeper('以前都听大人选。这次你挑，喜欢什么颜色？'),
    me('我在城里买衣服就看耐不耐脏。挤车蹭上了也不显。'),
    act('她把两匹布移到窗口，松开系布的白绳。'),keeper('今天不挤车。')
  ],[
    choice('这匹黄的。远远就能看见。',[act('风把黄布鼓得老高。'),keeper('回头晾出去，整条巷子都认得你家的衣裳。')],{cloth:'yellow'},'我给自己选了亮堂的黄布。'),
    choice('还是蓝的。袖口翻出一点花边。',[keeper('这儿多留一寸，照你小时候的样子。'),act('袖子卷起来，碎花边恰好露了头。')],{cloth:'blue'},'我选了蓝布，让碎花布从袖口露出来。')
  ])
}
export function recordingScene(d){
  if(d.sound)return scene('试音',[student('先听听咱们留下的这一段。'),act(airs[d.sound]),me('没剪掉后头那点儿？'),student('留着。那才像在这儿。')])
  const take=(key,label,answer)=>choice(label,[act(airs[key]),student(answer)],{sound:key},'广播里留了我录下的'+recordings[key]+'。')
  return scene('把早晨装进去',[
    student('我在外地的时候，早晨都是闹钟叫的。柳溪呢？'),
    act('她按下录音笔，把带着小红灯的那头交给你。')
  ],[
    take('market','去早市，等第一声叫卖。','这段搁在最开头，听饿了就该起床了。'),
    take('oar','等一等，船要解缆了。','船工说，一听就知道是哪条船。'),
    take('reed','把话筒伸进芦苇里。','先别动，风转了个弯。'),
    ...(d.cloth?[take('cloth','回染坊，录那匹长布抖开的响声。','能听出那头也站着一个人。')]:[])
  ])
}
export function deskScene(d){
  if(d.seat)return scene('放学以后',[act(d.seat==='table'?'灶边的矮桌上，多了两支削好的铅笔。':'青边碗翻了个面。今天有人在碗底画了架飞机。'),he('他们自己挑的座，谁也没给排。')])
  return scene('放学以后',[he('灶火反正还热着。放学没人接的孩子，能不能在这儿吃了再走？'),act('他把柜门推开，里面是一排青边碗。')],[
    choice('（把窗前的小方桌搬到灶边）',[he('就这么高。趴在上头写字刚好。')],{seat:'table'},'公共食堂的灶边有了一张写作业的小桌。'),
    choice('碗底空着，让他们自己画。',[he('那可得备点彩笔。我那时候只有铅笔。')],{seat:'names'},'公共食堂把碗底留给了放学的孩子。')
  ])
}
export function homecoming(d) {
  return scene('老宅门前',[
    ...treeMemory(d),me('当年我站这儿，想了半天怎么跟人说，我回来了。'),
    guest('我还没想好，回来能干什么。')
  ],[
    choice('坐会儿吧。椅子在这儿。',[act('你把椅子搬到阴凉处，坐在旁边的门槛上。'),guest('我走的那天，连早饭都没顾上吃。')],{welcome:'chair'},'我给门口的年轻人搬了把椅子，等他自己开口。'),
    choice('我送你到巷尾，慢慢走。',[guest('能不能绕点路？'),me('行。你看，巷口那棵树开花了。')],{welcome:'walk'},'我陪背箱子的年轻人绕了点路，一直走到巷尾。')
  ])
}

export const districtKeys={
  station:0,sign:0,bench:0,seam:1,drawer:1,dye:1,reeds:2,record:2,radio:2,
  bowl:3,cook:3,desk:3,letter:4,post:4,ridge:4,treeBack:4
}
export function districtScene(s,d,key,now){
  const first=!d.seen[key],fresh=s.generation===1
  switch(key){
    case 'opening':return scene('柳溪 · 终点站',[
      ...(s.supper?[act('班车熄了火。你醒过来，手指还在往上划，想关掉早晨六点的闹钟。'),me('……不用打卡了。'),act('昨天交回工牌时，你说了声“周一见”。坐了七年的那张椅子，今天该换人了。')]:[]),
      driver('明早七点那趟，照旧给你留个靠窗的？'),
      act('你低头把箱子的拉杆往下按。卡住了。'),
      me('我……先把东西放回去。'),driver('成。明天我再问你。')
    ],[],{opening:true},'车门没关。司机问，明早还给我留座吗？')
    case 'gate':return scene('老宅门前',[
      li(s.name+'？还真是你！'),act('白梨放下车篮里的花，用肩膀顶开院门。'),
      li('别硬拽，得往里推一下。'),me('七年了，这扇门还跟我较劲。'),
      q('站那儿别动。七年了，给你拍张回乡照？'),act('小桥放低半边相机，指了指门槛和小树。'),
      q('箱子也一起拍吗？')
    ],[],{gate:true})
    case 'tree':case 'shoes':case 'skip':{
      const card=homePhoto(key)
      if(s.supper?.meal==='waiting'){
        card.lines.splice(-2,2,...(key==='skip'?[]:[q('我去河埠桥头晾相纸。')]),
          act('白梨推开门，里头传来锅盖轻轻跳的声音。'),
          li(key==='skip'?'我焖了饭。案板上有菜，你来拌？':'饭焖得有点早。顺手往右边摘把菜，进屋来拌。'),
          me('你还约了谁？我这刚下车，什么也没带。'),
          li('你先进来。别让饭又凉了。'))
      }
      return card
    }
    case 'dry':
      if(!fresh||s.social.byId.qiao.arrival)return scene('老照片',[act('绳上夹着一排新冲的照片。湿漉漉的河面在相纸上轻轻摇晃。')])
      return printScene(now,d)
    case 'paper':
      if(d.he||s.stageIndex>0||!fresh)return scene('墙上的字帖',[act('风揭起半张旧字帖。一排排“禾”字，最后一笔越写越长。')])
      return scene('追一张纸',[
        act('一张练习纸打着旋落到你脚边。'),kid('哎，我的禾！'),me('哪个河？'),kid('不是水。就是……这一捺老跑。')
      ],[
        choice('（拾起纸，替他抚平折角）',[kid('这回它跑不了了。'),act('他把一只青边碗倒扣在纸角。碗底也刻着一个歪歪扭扭的“禾”。')],{he:'help'},'在广场替孩子捡回一页“禾”字。他拿青边碗压住了纸角。'),
        choice('你来追，我先让路。',[act('孩子扑上去，用两只手按住纸。'),kid('抓住你了！')],{he:'watch'},'广场的孩子自己追上了那页练习纸。')
      ])
    case 'station':
      if(d.print==='driver'&&!d.seen.driver&&fresh)return scene('前排空着的座',[
        driver('林家姑娘告诉你啦？'),me('您真给我留了一排？'),driver('就一个座儿。旁边那个，给你那只大箱子。'),
        act('他笑着往前排拍了拍。'),driver('空着也没事。你哪天想走，自己来买票。')
      ],[],{driver:true},'司机给我留过两张座，一张给人，一张给箱子。')
      if(s.supper&&(s.supper.seat||s.thread?.ticket))return scene('车门边',[
        driver(s.thread?.ticket==='round'?'回来的那一程，靠窗。':s.thread?.ticket==='stay'?'常住柳溪的，给外地客人指指路？':s.supper.seat==='release'?'白梨捎过话了。那个座儿给了一位抱孩子的妈妈。':s.supper.seat==='keep'?'白梨跟我说了。那天我没把座儿卖出去。':'那张空票别急着填。'),
        me('我在这儿站会儿，看车开出去。')
      ])
      return scene('车门边',[
        driver(first&&d.opening&&fresh?'明早，要我给你留座吗？':'来坐车，还是送人？'),
        me('先站一会儿。'),driver('别站风口。站牌背后那块儿暖和。')
      ])
    case 'sign':return d.route?wayfinder(d):scene('站牌背后',[
      act('班次表晒得发白。站牌背后有一排名字，用钥匙尖一笔笔划的。'),
      ...(d.opening&&fresh?[me('七年前，我写在哪儿来着？')]:[]),
      act('长凳那边传来箱轮磕着石阶的声音。')
    ])
    case 'bench':return wayfinder(d)
    case 'seam':
      if(s.thread?.key&&!s.village[1])return scene('七号门口',[
       keeper(s.thread.key==='li'?'管门的钥匙在白梨手里。十一点到四点，她常在。':'借用簿上排了三个人。一人一天，大家都能来。'),
       act(s.thread.desk==='work'?'旧工作台的洞口，垂下来几根白嫩的根须。':'长桌上敞着一本插画书，书签是片干树叶。')
      ])
      if(s.village[1])return scene('隔壁铺子',s.village[1].gift==='竹篮'?
        [keeper('把伞拿来，破的那一块给你补成朵花。'),act('修补台旁边靠着几只刚换过提手的竹篮。')]:
        [keeper('进来坐。今天画的是窗外那棵树。'),act('旧墨水瓶里插着几枝刚摘的野花。')])
      return scene('老门牌',[keeper('柳溪巷七号？以前是我家。'),me('您也住过七号？'),keeper('门牌换了。那架缝纫机的锁倒一点没换。去试试？')])
    case 'drawer':return scene('量衣簿',[
      act('抽屉半开着。一块碎花布夹在旧簿子的“春游”那页。'),
      keeper('听见没？脚踏板还吱呀响呢。'),
      me(fresh?'我小时候那件外套，就这么在这儿踩出来的？':'这上头记的是谁的尺寸？'),
      keeper('谁在这条巷子长大，谁就有一页。到染坊挑块布去。')
    ])
    case 'dye':return clothScene(d)
    case 'reeds':return scene('水岸上',[
      act('你屏住呼吸。细碎的响声从水边一路跑到了跟前。'),
      student('把这段留下来吗？')
    ],d.sound?[choice('先听听录过的。',[act(airs[d.sound])])]:[
      choice('录。等风再吹一遍。',[act(airs.reed),student('有了。回广播站就能放。')],{sound:'reed'},'我把芦苇里的风送去了广播站。'),
      choice('先不录，去码头找找。',[student('行。录音笔我拿着。')])
    ])
    case 'record':return recordingScene(d)
    case 'radio':return d.sound?scene('沿河广播',[
      say('广播员','这里是柳溪。今天请听一段镇上的早晨。'),act(airs[d.sound]),
      ...(first?[act('末尾有很轻的一声咳嗽。原来连你也录进去了。')]:[])
    ]):scene('试播之前',[say('广播员','还差一段开场。录音笔在对岸那个学生手里。'),act('话筒旁亮着一盏小小的红灯。')])
    case 'bowl':
      if(s.thread?.bowl)return scene('碗底的名字',[
        act(s.thread.bowl==='use'?'旧碗又洗干净了，歪歪的“禾”字倒映在水盆里。':'玻璃柜里的青边碗完好无损。边上还有一只照着它烧的新碗。'),
        he(s.thread.servings?'今儿想分饭还是洗碗？':'放学后有空来搭把手吗？有个孩子总来得晚。')
      ])
      return scene('碗底的名字',[
      act('公共食堂的旧柜里，一只青边碗沿着隔板滚过来。'),
      ...(d.he==='help'&&fresh?[me('这个“禾”……压住纸角的就是它。')]:[me('一个“禾”字。这是谁的碗？')]),
      act('灶边有人解开围裙，快步走来。')
    ])
    case 'cook':
      if(d.meal)return scene('公共食堂',[he(d.meal==='noodle'?'还是阳春面？今天的葱花，你自己加。':'还想吃我那道小炒？今天多了两样时蔬。'),act('锅盖掀起来，一阵热气涌到窗边。')])
      return mealScene(d,fresh)
    case 'desk':return deskScene(d)
    case 'letter':
      if(s.thread?.deliveryDay>=0)return scene('折好的信',[act('年轻人的旧信封夹在寄存簿里，正面朝上。'),me(s.thread.passed?'那天我把'+s.thread.passed+'交给了他。':'那天坐了一会儿，他脸上轻松多了。')])
      if(!first||d.signboard)return scene('旧信封',[act('“柳溪巷七号”。有人在旧地址旁描了个小小的信筒。'),me(d.signboard?'以后就不会寄丢了。':'老邮差也许认得这旧门牌。')])
      return scene('一封找不到门牌的信',[
      guest('请问，柳溪巷七号在哪儿？信封上的地址是旧的。'),me('以前换过门牌。上山问问老邮差吧。'),
      guest('还好遇见你。我刚才差点沿原路又下去了。')
    ],[],{},'山脊上遇到个背箱子的年轻人。他在找七号的旧地址。')
    case 'post':
      if(d.signboard)return scene('旧驿站',[say('老邮差',d.signboard==='chair'?'山下来信说，那把椅子已经有人坐过了。':'老宅的转寄地址我收好了。'),act('他从布包里取出一枚小小的邮戳。')])
      return scene('旧驿站',[
      say('老邮差','旧七号啊。给小孩做衣裳那家。'),guest('信是写给我自己的。可我那时候哪知道，以后住在哪儿？'),
      me('留个转寄的地方就成。')
    ],[
      choice('（留下老宅的地址）',[say('老邮差','行，到了我给你们送。')],{signboard:'address'},'山上的旧驿站，记下了老宅的转寄地址。'),
      choice('我家门前有把椅子。来等信吧。',[guest('行。我带点茶。')],{signboard:'chair'},'约好在老宅门口一起等信。')
    ])
    case 'ridge':return scene('下山的路',[act('路牌的箭头指向老宅后门。风吹得山脚的树一齐点头。'),me(d.signboard==='chair'?'得把那把椅子搬到树荫底下。':'顺这条小路，就能到家了。')])
    case 'treeBack':
      if(!fresh)return scene('老树',[act('树上有人刻过好几道线。有的高，有的矮，年头都很久了。')])
      if(d.welcome)return scene('树影里',[...treeMemory(d),me('再坐会儿吧，今天不赶路。')])
      return homecoming(d)
  }
}
export function mealScene(d,fresh=true) {
  return scene('今天我请',[
    he(d.he==='help'&&fresh?'那天纸一直跑，是你给我捡的。还记得那只碗吗？':'看碗底那个“禾”。我小时候练了一整页，就这个字写得最歪。'),
    me('如今这双手倒是稳。'),act('他把围裙带子扎紧，拿起了长柄勺。'),he('今天我请。想吃点什么？')
  ],[
    choice('来碗阳春面。葱花切细点。',[he('得嘞，葱花我来切。'),act('他把第一碗热腾腾的面推到你跟前。')],{meal:'noodle'},'在公共食堂，禾师傅给我煮了碗阳春面。'),
    choice('做道你最拿手的吧。',[act('油锅刺啦一声，一盘小炒已经端上桌。'),he('你先动筷子，我等你一句话。')],{meal:'special'},'在公共食堂，禾师傅请我吃了他的拿手小炒。')
  ])
}
