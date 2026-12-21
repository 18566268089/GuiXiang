import {world} from './world-data.mjs'
import {meeting} from './week-memory.mjs'
import {goods} from './business-data.mjs'
import {date} from './engine.mjs'
import {people,personInfo,spokenStory,photoLocation,carriedGifts,careerUpdate} from './social.mjs'
import {echoes, newcomers, socialConfig as C} from './social-data.mjs'
import {act,me,say,choice,scene,printScene} from './dialogue-scenes.mjs'
import {shopEncounter} from './dialogue-shop.mjs'
import {newTopics} from './dialogue-neighbors.mjs'
import {households} from './travel-data.mjs'
import {letterLine} from './social-careers.mjs'

// 每一行依次为动作、招呼、主角自然接话、追问、两种答法。末句在再见面时接回。
// 不把熟人台词转给新住户，也不给继承人套上上一代的私事。
const village={
  qiao:[
    ['小桥用指尖挡了一下光。','别动，头发上有东西。','虫子？','是花瓣。取下来，还是留着？',
     ['留着。难得今天打扮了。','那我可得把它拍清楚。','花瓣拍出来像一顶小帽子。'],['（拿下来，放到镜头盖上）','这下轮到我打扮了。','镜头盖里那片花，我压进书里了。']],
    ['小桥把两张底片对着天光。','两张都有人闭眼。','这么巧？','我该挑哪张？',
     ['就挑笑得最厉害的。','那他们俩都得闭上眼了。','你选的那张，大家都抢着要。'],['两张都留。让他们猜。','成，一张挂左边，一张挂右边。','他们在橱窗前猜了整整半天。']]
  ],
  mu:[
    ['木生抬手敲敲旁边的木头。','听，少一个音。','你做的是凳子还是琴？','凳子。坐上去吱呀响，要不要给它修静了？',
     ['留着响。有人来我就知道。','那我把它搁门边，省只铃铛。','昨天猫往凳子上一蹦，我差点起来招呼客人。'],['（蹲下替他扶稳凳脚）','往左点。好，榫头回去了。','你帮忙按的那条腿，一点都不晃。']],
    ['他从袖口抖出一片薄刨花。','竹坡的竹刚晒好。','怪不得一路都是香的。','去老街的木工铺，你想先做什么？',
     ['编个结实点的篮子。','拿两根长竹，我教你试提手。','我在铺子里留了个没收口的篮子。'],['先看看你的刀怎么走。','别光看刀。先跟竹节打声招呼。','那截竹子断开的地方，纹路可清楚了。']]
  ],
  shu:[
    ['知书把两本薄书摞到一起。','学生拿字典来，想换两本薄的。','按斤换也够了。','那借书摊上该怎么算？',
     ['让他挑。字典给大家用。','行。我在扉页给他记一笔。','他借了两本连环画，又回来查生字了。'],['问问他，两本都打算给谁看？','对啊。说不定有一本要带回家。','猜对了，有一本是给他妹妹挑的。']],
    ['半截白粉笔从知书兜里掉了出来。','校门边的汽水铺早搬走了。','那墙呢？','还在。空白处画点什么好？',
     ['画一排高低不齐的身高线。','画高点。小孩蹿得快。','最高那条已经有人够得着了。'],['画跳房子的格子。','我得先试一趟。别把格子画大了。','学生说我单脚跳的样子像麻雀。']]
  ],
  yan:[
    ['周砚从口袋里掏出两根筷子，一长一短。','怪不得使不上劲。','筷子也排夜班？','你说它俩，该谁先下班？',
     ['短的吧。它够辛苦了。','好，我也跟它一块儿歇会儿。','那天歇了十分钟，汤都没凉。'],['（把长的往后挪一点）','齐了。现在能夹住面了。','后来我又照你的办法，吃完了一整碗。']],
    ['他轻轻打着拍子，拍到一半停了。','这折戏我只听过前半段。','后半段呢？','每次唱到这儿就有人喊我。你猜他们后来见着了吗？',
     ['见着了。好不容易等到散场。','那行，下次我从后半段开始听。','真让你猜着了。散场前总算见了一面。'],['先别猜，我陪你把这一句哼完。','好，你来拖长最后一个字。','后来一听到那个长音，我就想笑。']]
  ],
  tao:[
    ['陶姐伸手把两只杯子并到一起。','同一壶茶，喝着一样吗？','左边的好像甜点。','换一只手，还认得出来吗？',
     ['（闭上眼睛换杯子）','我可没换茶。左边那只是你小时候用的。','你小时候那只杯子，我换了个靠手的位置。'],['招了吧，您往里加了什么？','多加了一点儿耐心。等它凉。','今天的茶我替你晾了一会儿。']],
    ['她低头清点一串小钥匙。','前街客房，窗边能摆下一张小桌。','谁要用？','来写生的。要让他看见河，还是看见人？',
     ['看河吧，清静。','我去把窗上的藤拨开点。','那孩子第一张就画了条船。'],['看人。河里也有人的影子。','那就留半扇窗给街口。','画上好多人，都端着我的茶。']]
  ],
  he:[
    ['何伯慢慢把竹竿横过来。','看那圈波纹。','有鱼？','鱼在底下。漂上来这个，你猜是什么？',
     ['一只鞋？','红胶鞋！好家伙，你比我眼尖。','那只胶鞋，洗干净正好栽葱。'],['（挽起袖子，扶住竹竿）','轻点。原来是只小皮球。','昨天有个小孩来认球，还送了我一颗糖。']],
    ['何伯摊开手，把掌纹给你看。','这就是回水湾。','哪一条是去河埠的路？','你用手指头走走看。',
     ['（沿掌心的弯道慢慢划）','对。去那边钓，水缓。','今早那个回水湾，鱼把浮子都顶斜了。'],['我还是跟着水声走。','听清脆的那头。岸边有竹竿可借。','水一涨，岸边的竹竿就得往上挪。']]
  ],
  song:[
    ['老宋把一张菜谱翻来覆去。','我闺女写的，“时蔬少许”。','哪儿看不懂？','一垄算少许吗？',
     ['够。再叫全镇的人来。','那得先借口大锅。','我拿那口大锅开玩笑，闺女还真给找了一口。'],['（拿手比出一小把）','这点儿？还没我掉地上的多。','照你比的那一把炒，好家伙，正好一盘。']],
    ['他弯腰捏了撮泥，在掌心搓开。','从早市往田埂走，认路了？','瞧得见农舍。','要看庄稼，先看什么？',
     ['先看地。像你这样。','攥成团的是湿土。想种藕，先别忙着放水。','低田的泥还是湿的。嫩藕该醒了。'],['我先看看天。','也对。雨一来，水闸可得有人照应。','我出门先抬头看了眼，还是你想得周到。']]
  ],
  li:[
    ['白梨从车篮里抽出一朵歪了头的小花。','它一路都往左看。','左边有什么？','早市那边的太阳呀。给它起个名字？',
     ['叫它早起。','那我把早起放花摊最前头。','早起开得好，半条街都来找它。'],['（把车篮转个方向）','你看，它又拐回去了！','那小家伙又拐弯了。我索性挪到了檐下。']],
    ['她把七张小纸片折成一摞。','替人写“对不起”，写坏了七张。','毛笔不听话？','想再添一句。你说写什么好？',
     ['我在门口等你。','要是下雨，我再给他备把伞。','他们在门口说了好久，还一起把伞送回来了。'],['留白吧。剩下的当面说。','嗯，我给他留一支笔。','那支笔没用上，他自己开口了。']]
  ]
}

// 闲谈按本人见面次数轮换，四段之间隔开。故事段落另走个人进度。
const more={
  qiao:[
    ['她把相机举到眼前，又收了回去。','冲洗店要关了。我把浴室的窗糊了一半。','自己洗？','还差一半。糊报纸，还是挂黑布？',
     ['黑布，洗完还能拉开看月亮。','我就怕晾衣服的人一把掀开。','换了块黑布，月亮一出来我就想拉窗帘。'],['我有旧报纸。','留一张有镇上照片的，贴在最里头。','最后那张报纸上还有我拍的河埠呢。']],
    ['小桥搓搓指尖，露出一点铅笔灰。','有人要我把笑纹修了。','你修了吗？','我犹豫呢。你说要是自己，想留哪一道？',
     ['眼角的。笑起来像小扇子。','行。我把两张都洗出来，让人家自己挑。','那位客人最后也留了眼角的小扇子。'],['只要认得出来是我就成。','这句我得写在相馆门口。','新来的客人说，就喜欢认得出自己的照片。']]
  ],
  mu:[
    ['木生掌心里有一小截旧榫头。','我爹做的摇椅，终于拆开了。','里头藏着东西？','一截铅笔头。你说他拿它干什么？',
     ['等下次拆开了，正好画线。','像他。我也给下一回修椅子的人留一支。','新铅笔放进去了，削得尖尖的。'],['也许就是找不着了。','他没准还赖过我。','想起来了，我为那截铅笔挨过一次骂。']],
    ['木生抬起脚，越过一条看不见的门槛。','镇上门槛有一半是我学徒时磕坏的。','另一半呢？','另一半还没去过。你家那道高不高？',
     ['你来，先把脚抬高点。','我空手来。免得把工具也摔了。','我现在进门先看看脚下。'],['（比个小小的高度）','这点正合适，能挡住滚走的线轴。','这几天已经拦下三个线轴了。']]
  ],
  shu:[
    ['知书捏着一页作文，纸边全画着叶子。','“我长大想当一棵树。”','下面还写了什么？','足足两页，全是风。你想当哪种树？',
     ['院里那种。能看着人进进出出。','那我写一张树牌，闲人可以乘凉。','孩子说，你那棵树得长两把椅子。'],['能动的那种。','那得让树根长轮子。','作文本上真添了两个轮子。']],
    ['她拿手指敲敲搪瓷杯。','放学铃又坏了。','敲饭盆那招呢？','敲了。孩子们都往食堂跑。你来敲什么？',
     ['两根粉笔，轻轻碰。','最后一排听不见，前排会转身告诉他们。','一排传一排，比电铃还快。'],['（学一声布谷鸟叫）','再来一遍。我得记住。','你那声布谷，有三个孩子学会了。']]
  ],
  yan:[
    ['周砚把一把旧伞抖得干干净净。','这伞还了三回。主人每回又让我撑走。','那倒省得自己买。','可我想还他点什么。你说呢？',
     ['换一根结实的伞绳。','他老拿手绢系，确实不好用。','新绳系好了。这回伞总算留下了。'],['也借他样东西。','我想想。戏本子他倒是爱看。','他借了本戏词，看来我也得跑几趟了。']],
    ['他从衣兜里捡出一粒黄豆。','猜猜我今天在菜场被问了什么？','感冒了能不能吃豆腐？','哪家豆腐好吃。你买老的嫩的？',
     ['老的，煎到两面焦。','出锅别急着吃，容它凉会儿。','焦边我留到最后了。'],['嫩的，浇一点酱油。','那得趁它还热。','那碗豆腐又嫩又滑，勺子都使不上劲。']]
  ],
  tao:[
    ['陶姐拿手帕擦干桌上的一圈水印。','客人刚坐下，问我能待到几点。','您怎么说的？','我问他，末班车几点。你等过末班车吗？',
     ['等过。天黑得什么都看不见。','往后就看茶馆这盏灯。','昨晚还有人循着茶馆的灯来问路。'],['我常常是最后一个上车的。','那你一定晓得，听见有人喊等一等是什么滋味。','昨天司机听见喊声，又多停了一会儿。']],
    ['茶壶嘴旁贴着一小朵桂花。','这朵花，跟了我一路。','留在壶上挺好。','你闻着像什么？',
     ['像刚出炉的桂花酥。','你这一说，我也饿了。','有个小孩跟你一样，闻得直喊饿。'],['像刚下过雨的院子。','那得再听一会儿滴水声。','我在檐下摆了个小铁盆，响得正好。']]
  ],
  he:[
    ['何伯把一截竹竿在掌心里转了转。','它比你好些年岁。','一根竿能用这么久？','竿身换过七八回。你说，还算原来那根吗？',
     ['您还喊它老伙计，就算。','老伙计，听见没有？','老伙计今早又替我够着一只瓶子。'],['换下来的都去哪了？','截成小段，搭豆架了。','豆架开了两朵紫花。']],
    ['他把手掌弯成一叶小船。','水清的时候，一桨下去，天就裂开了。','天？','倒影。你小时候往水里瞧，最先找什么？',
     ['自己的脸。','那可得等水静。','小孩子照水，也都先找自己的脸。'],['云底下有没有鱼。','找得好，鱼也爱乘凉。','云一遮，鱼就浮上来了。']]
  ],
  song:[
    ['老宋打开一个小铁罐。','这个罐子，装种子，还是装糖？','我能摇一摇吗？','别摇碎了。猜吧。',
     ['糖。您说话的时候都在笑。','那你可猜错了。是要送给孩子种的豆子。','孩子们一人一粒豆，排了一长溜。'],['种子。您家装糖的罐子才没这么多。','还真是。这回留的是豌豆。','上回留的豌豆发芽了。']],
    ['他拿一把小秤掂了掂。','我让客人自己称菜，偏多收了两毛。','知道是谁吗？','不知道。搁哪儿好？',
     ['留给下一个没带零钱的人。','行，给它压在秤底下。','那两毛钱赶巧帮了个买葱的孩子。'],['买两根扎菜的红绳吧。','逢集就好认了。','今天摊子上那点红，远远就有人看见。']]
  ],
  li:[
    ['白梨拨了拨车铃。','刚补了胎，铃声倒比从前好听。','铃铛也修了？','师傅顺手给紧了紧。送他什么花好？',
     ['挑最热闹的那捧。','就放他打气筒旁边。','师傅说，人都以为他改行卖花了。'],['小小一枝，插车把上。','好。过石桥的时候会跟着铃铛一起晃。','那朵花跟他骑过两回石桥了。']],
    ['她用两只手比划了一个大圆。','巷口那口旧水缸，主人肯借了。','你想养什么？','睡莲。还空一小块水面，留给谁？',
     ['留给蜻蜓。','我去捡根小树枝给它落脚。','有只红蜻蜓，一早就占住了树枝。'],['留给月亮。','那还得替看月亮的人留块空地。','昨晚那弯月亮，把水缸照得透亮。']]
  ]
}
for(const [id,rows] of Object.entries(more))village[id].push(...rows)
for(const [id,rows] of Object.entries(newTopics)){
  const h=households['house_'+id]
  const p=people.find(p=>p.id===id)
  const friend=people.find(f=>f.id===p.friend)
  village[id]=[...rows,
    [h.line,'你也想来搭把手？','好啊，从哪里开始？','要不要试试，'+h.verb+'？',
      ['你扶着，我试一回。','正好，你这一下比我稳。','你昨天帮忙的事，今天总算有了眉目。'],
      ['我跟在后头学吧。','往这边站，看仔细了。','昨天那一步，记住了就能自己来。']],
    ['一张折起的纸片从口袋里滑了出来。','今天忽然想起一件事。','什么事？','要是空出半天，你想不想跟我去'+p.invite[1]+'？',
      ['先给我讲讲。','那回还有这么一出。'+p.invite[2],'上回讲的那件事，想起来还会笑。'],
      ['下次有空，记得来叫我。','好，我把它记在纸上。','我还留着那张写着约定的纸条。']],
    ['面前的信封上写着“'+friend.name+'收”。','我想给老朋友捎句话。','写得太长，信封装不下？','哪句话更像个开头？',
      ['“今天路过你家。”','那就再添一句，想起还欠你一杯茶。','昨天的开头写完，跟着又写了整整两页。'],
      ['“好久没一起吃饭了。”','成，就说我备好两双筷子。','信还没寄，我倒先把碗筷洗好了。']]
  ]
}

const directions={
  qiao:'去河埠吗？我在桥头收照片。',mu:'老街木工铺开着门，竹子在坡上。',shu:'广场的书摊刚铺开。',yan:'老街那口灶，隔老远都闻得到。',tao:'沿前街走。茶馆里边有间客房。',he:'河埠的水静下来了。',song:'早市后面就是田埂。',li:'早市的花车在这边！'
}
const ids=new Set(people.map(p=>p.id))
export const known=id=>ids.has(id)
export function greeting(s,id) {
  if(!known(id))return ''
  const r=s.social.byId[id],d=s.dialogue
  if(r.arrival)return r.days?'又见面了。':'我是新搬来的，改天坐坐。'
  const oldFriend=meeting(s,id)
  if(oldFriend)return oldFriend.hello
  if(id==='qiao'&&photoLocation(s)==='river')return d?.photo==='skip'?'门闩松了没？':'相片快干了！'
  if(id==='qiao'&&d?.print==='later'&&s.generation===1)return '替你收的那张，要拿走吗？'
  if(id==='he'&&s.bag.鲜鱼)return '收竿了？今天这条不小。'
  if(id==='li'&&s.bag.野花)return '手上的花怕晒，先挪到檐下。'
  if(id==='yan'&&s.bag.鱼汤)return '这股香味……是不是莲藕鱼汤？'
  if(r.last.talk===s.days)return '回见，'+s.name+'。'
  if(s.social.partner===id)return s.social.married?'回去路上，一起买点菜吧。':'慢点儿，我瞧见你了。'
  return directions[id]||'早呀，'+s.name+'。今天也在镇上？'
}

const newcomer=[
  ['新邻居的车篮里塞了半篮子菜。','路都没认全，大家已经把饭送齐了。','在这儿住得惯吗？','还差点儿。你想家时会去哪儿？',
   ['走到河边坐坐。','明早我也去，带上鱼竿。','河风里有股好闻的青草味。'],['找个人，说两句家乡话。','那你先教我一句柳溪话。','昨天学的那一句，今天有人听懂了。']],
  ['新邻居收好了摊边的小木牌。','这条街晚上会安静吗？','偶尔能听见车铃。','那睡前要不要关窗？',
   ['留条缝，能听见风。','行。看看今晚是哪边吹来的。','昨晚的风吹了一地花。'],['怕冷就关上吧。','嗯。留一点灯就好。','昨天睡了个好觉。']]
]
const meal=[
  ['周砚摸了摸口袋里的筷子。','上次门口那只饭盒，我把锅巴留到了最后。','没忘了拿筷子吧？','险些又折回去。要不要在盖上写个字？',
   ['写“筷”。','一看就知道缺了什么。','昨天看到那个字，我就想起来摸口袋。'],['（把两根手指并拢给他看）','行，往后你这么一比就懂。','出门前比划了半天，倒真没忘。']],
  ['周砚哼起窗边收音机里那段调子。','上回在你店里，终于坐着吃了顿饭。','后来听到哪儿了？','还差最后两句。你说，改天还能坐窗边吗？',
   ['空着就给你留。','不急，我能等着。','路过那扇窗时，我又把那两句唱了一遍。'],['先把饭吃完。','就知道你会这么说。','这回饭没凉，我吃得可快了。']]
]

function mealTopic(s,id,r) {
  const z=s.business?.shops?.food?.scene
  if(r.arrival||id!=='yan'||z?.yanGeneration!==s.generation||!z.yanVisits)return ''
  if(z.yanMeal==='box'&&z.box)return 'box'
  if(z.yanMeal==='table'&&z.radio)return 'table'
  return ''
}
function topic(s,id,n){
  if(n==='box')return meal[0]
  if(n==='table')return meal[1]
  const r=s.social.byId[id]
  const rows=r.arrival?newcomer:village[id]
  return rows[n%rows.length]
}

export function villageScene(s,d,id){
  const p=personInfo(s,id),r=s.social.byId[id],now=date(s)
  const line=t=>say(id,t)
  const old=d.talks[id],prior=old&&old.arrival===r.arrival&&old.generation===s.generation?old:null
  if(id==='qiao'&&!r.arrival&&s.generation===1&&d.photo&&
    (d.print==='later'&&!d.seen.postponed||!d.print&&!d.seen.dry&&!d.legacy)){
    return {...printScene(now,d,photoLocation(s)==='river'),photoTalk:true}
  }
  if(r.last.talk===s.days||s.minute+C.talk.time>world.bedtime){
    return scene(p.name,[line(s.minute+C.talk.time>world.bedtime?'时候不早了，有话明天慢慢说。':'明儿再接着聊。')])
  }
  const z=mealTopic(s,id,r)
  const size=(r.arrival?newcomer:village[id]).length
  const next=typeof prior?.subject==='number'?(prior.subject+1)%size:r.talkCount%size
  const subject=z&&prior?.subject!==z&&prior?.meal!==z?z:next
  const [motion,hello,reply,ask,...options]=topic(s,id,subject)
  const lines=[]
  const store=shopEncounter(s,d,id,now)
  const letter=letterLine(s,p)
  if(s.thread?.pending?.[id]&&!r.arrival&&s.generation===1)lines.push(line(s.thread.pending[id]))
  if(letter)lines.push(line(letter))
  if(r.turn)lines.push(act(careerUpdate(s,p)))
  if(s.social.partner===id&&s.social.homeLife?.reply)lines.push(line(s.social.homeLife.reply))
  if(prior&&prior.subject!=='shop')lines.push(line(topic(s,id,prior.subject)[prior.answer+4][2]))
  if(!r.arrival&&r.echo&&r.last.story!==s.days&&r.step>0)lines.push(line(echoes[id][r.step-1][r.choices.at(-1)]))
  if(store?.encounter||store?.again){
    return {...store,lines:[...lines,...store.lines],subject:'shop',meal:'',cost:C.talk.time}
  }
  if(store?.echo)lines.push(...store.echo)
  else if(!prior&&!r.arrival&&r.age>=C.retirement)lines.push(line(p.senior))
  else if(!prior&&!r.arrival&&['雨','雪'].includes(now.weather))lines.push(line(p.rain))
  if(s.social.partner===id)lines.push(line(s.social.married?'我正想问你，今晚回家一起吃吗？':'好巧，刚刚还想到你。'),me(s.social.married?'回去路上慢慢说吧。':'想我什么？'))
  else if(!prior&&id==='qiao'&&d.print==='keep'&&!r.arrival&&s.generation===1)lines.push(line('这次的相片先让你挑。我把剪刀收起来了。'))
  lines.push(act(motion),line(hello),me(reply),line(ask))
  return {...scene(p.name,lines,options.map(([answer,response])=>choice(answer,[line(response)]))),subject,meal:z||prior?.meal||'',cost:C.talk.time,shopEcho:!!store?.echo}
}

const favoriteReply={
  qiao:['寄出去以前，能让我先拍一张正反面吗？','等它再开一点，我试试逆着光拍。','上回拍山果拍了半天，最后全吃了。'],
  mu:['这一节够直，正适合给篮子做提手。','这刀口收得真干净。我要放在刨台边上。','刚好压住那张不听话的图纸。'],
  shu:['拿到操场去，又要有一群小尾巴追着跑。','掰一半给你。酥皮掉在手心里也得吃完。','我把这一面留给孩子们，写给明年的自己。'],
  yan:['我现在就喝。回头还你一只洗干净的碗。','值班饿了，正好能煮个荷包蛋。','脆的这一段留着凉拌，剩下的煨汤。'],
  tao:['你闻，这点回甘，得第二泡才出来。','先喝口茶再尝，香味能留到散场。','帮我把油纸摊开，咱俩一人一块。'],
  he:['这鱼眼睛真亮。趁新鲜，我回家就下锅。','好家伙，捞上来的瓶子总算有地方装了。','这头削一削，正好接上我的老竿。'],
  song:['这叶子还支棱着呢。你也跟着学会挑菜了。','凑上来闻一闻，山里的松木味儿。','我拿两片菜叶垫好，免得回去路上磕了。'],
  li:['把它插在花车最前头，让它先看见太阳。','平常都是我送人。收花原来是这个滋味。','这回送花过石桥，花头就不会挤在一块了。']
}

export function giftScene(s,id,itemName){
  if(!known(id))return null
  const p=personInfo(s,id),r=s.social.byId[id],gift=carriedGifts(s,id).filter(o=>Object.hasOwn(goods,o.label))
  const menu=lines=>({...scene('递份心意',lines),giftPicker:true})
  if(!itemName){
    if(r.last.gift===s.days)return menu([say(id,'心意我收下啦，今天别再掏口袋了。')])
    if(!gift.length)return menu([act('打开行囊，里头空空的。下次带上一份心意吧。')])
    if(s.minute+C.gift.time>world.bedtime)return menu([say(id,'天太晚了。东西先收好，咱们改日再聚。')])
    const a=menu([act('从行囊里挑一件给'+p.name+'。送出前还能换。')])
    a.choices=gift.map(o=>choice(o.label+' × '+s.bag[o.label],[]))
    a.items=gift
    return a
  }
  const offer=gift.find(o=>o.label===itemName)
  if(!offer||offer.disabled||s.minute+offer.time>world.bedtime)return null
  const like=p.likes.indexOf(itemName)
  const response=like!==-1&&!r.arrival?(favoriteReply[id]?.[like]||('你怎么知道我喜欢'+itemName+'？我得好好收着。')):'谢谢你。等我把手里的活儿忙完，带回家好好收着。'
  const cost='给'+p.name+'送出'+itemName+' × 1。用时 '+offer.time+' 分钟，消耗 '+(offer.energy||0)+' 点精力。今天只能送给这位街坊一次。'
  return {...scene('递份心意',[act(cost)],[
    choice('（把'+itemName+'递过去）',[act(p.name+'腾出双手接了过去。'),say(id,response)]),
    choice('换一件。',[])
  ]),gift:offer}
}

const storyPrompts={
  qiao:['扶我一下。这面墙上的小孩，你还认得几个？','找不着我吧？每次轮到拍照，我就得退到镜头后面去。','你帮我瞧瞧，站哪儿不挡人？'],
  mu:['这把琴在台子底下待得比我还久。','你说，这里该接一个什么音？','我先替你搬个凳子。要关上门听吗？'],
  shu:['这字我一眼就认出来了。想不想知道里面写了什么？','咱们那年画的河埠，怎么少了一角？','铁盒里还空了一点。你要留点什么？'],
  yan:['坏了。我还以为家里人都拿回去了。','突然空出大半天，我反倒有点不会过了。','今天不许忙。我带了两双筷子。'],
  tao:['再热闹，也得留一个位子给刚下车的人。','瞧，门口那孩子。挪个地方给他？','这块牌子，借你一笔。想写什么？'],
  he:['趁着还有一笔，帮我认一认。','来，替我拿住这叠纸。怕风一吹，又少两张。','就让它在这儿歇着吧。你说，怎么收拾好？'],
  song:['拿到亮处给我看看，认得出吗？','开花了。谁能认出来，咱就分他一棵苗。','今年得想个法子，别再忘了。'],
  li:['你给我看看。这到底算不算一张订单？','她走得急，连袋子也没拿。','卡片上空着一句话。你替我写吧。']
}

export function sideStory(s,id){
  const page=spokenStory(s,id)
  if(!page)return null
  const r=s.social.byId[id]
  const storySource=(r.arrival?newcomers.story:personInfo(s,id).story)[r.step]
  const lines=page.text.split('\n\n').filter(Boolean).map(act)
  const ask=!r.arrival&&personInfo(s,id).prompts[r.step]
  if(!r.arrival)lines.push(say(id,ask||storyPrompts[id][r.step]))
  const branches=page.items.map((o,i)=>choice('（'+o.label+'）',[ask?say(id,storySource[i+2][1]):act(storySource[i+2][1])]))
  return {...scene(page.title,lines,branches),cost:C.story.time,story:page}
}
