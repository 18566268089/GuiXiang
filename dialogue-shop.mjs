import {say,act,me,choice,scene} from './dialogue-scenes.mjs'

// 只读已落地的经营与往事记录。选择在一次交谈结算后才生效。
const results={
  qiao:['chair','serve'],song:['basket','door'],he:['reed','alone'],mu:['foot','stop'],
  shu:['ice','return'],tao:['room','map'],li:['bottle','shelter']
}
export function validEncounters(book){
  if(book===undefined)return true
  if(!book||typeof book!=='object'||Array.isArray(book))return false
  return Object.entries(book).every(([id,o])=>Object.hasOwn(results,id)&&o&&results[id].includes(o.choice)&&
    Number.isInteger(o.stage)&&o.stage>=0&&o.stage<=4&&typeof o.echo==='boolean'&&typeof o.again==='boolean'&&
    (id==='qiao'||!o.again))
}

const oldPhoto=x=>x==='chair'?'窗边那把椅子':'端着盘子的你'
function revisit(s,id,o,now){
  const who=text=>say(id,text)
  if(id==='qiao'&&!o.again&&s.stageIndex>o.stage){
    return {...scene('门板上的白边',[
      act('小桥用拇指把门板上的旧相片抚平。'),who('看看。开张那年拍的，'+oldPhoto(o.choice)+'。'),
      me('门板的颜色都晒浅了。'),who('还在原处，再来一张？')
    ],[
      choice('我站过去，你看准了拍。',[who('这次别急，等我数到三。'),act('“二”刚出口，快门响了。两张照片并排夹在旧门板上。')],{},'小桥在店门前又拍了一张。两张照片，隔了好些年。'),
      choice('（把相机放稳，让小桥也站过来）',[who('等一下，倒数的灯亮了！'),act('小桥刚跑到你身边，快门就响了。旧门板上又多了一张。')],{},'我们在门板旁拍了第二张。这回小桥也在画面里。')
    ]),again:true}
  }
  if(o.echo)return null
  let echo
  switch(id){
    case 'qiao':
      echo=[who(o.choice==='chair'?'昨儿有人盯着门板上的照片看了半天，末了问我，那把椅子还空着吗？':'有人拿着门板上那张照片点菜，说要你手里端着的那一盘。')]
      break
    case 'song':
      echo=[who(o.choice==='basket'?'上回篮子里那片锅巴，没到家就叫我吃没了。':'上回放在门口那片锅巴，我一掰，酥得碎了一手。'),who('这回新米摊上添了口小锅，来尝尝我的。')]
      break
    case 'he':
      echo=[who(o.choice==='reed'?'我瞧过了。回水湾那根短芦苇还在，浮漂往里挪一点就成。':'这两天回水湾挺静。去不去都行，别老惦记着非钓上来一条。')]
      break
    case 'mu':
      echo=[act('木生笑着伸出一根手指。'),who(o.choice==='foot'?'我拿这根指头顶了顶你家柜子。稳了，一声没响。':'刚才那阵风，连门帘都吹翻了。门挡还稳稳当当。')]
      break
    case 'shu':
      if(now.weather!=='雨')return null
      echo=[act('地上有一串小雨靴印，直通'+(o.choice==='return'?'店边的还书箱。':'借书摊后头。')),who('蹲下瞧瞧。谁还错了书，把家里的菜谱送来了。'),me('翻到哪儿了？'),who('糖醋排骨。还贴了颗小红星。')]
      break
    case 'tao':
      echo=[who(o.choice==='room'?'上次看房的小伙子，在茶钱收据背面画了张图。':'上回你给指的路，他全画在茶钱收据背面了。'),who('今天又来一个，举着那张小地图，一步都没绕。')]
      break
    case 'li':
      if(now.weather!=='雨')return null
      echo=[act('滴答，咚。屋檐下的塑料桶和铁桶，接雨的响声各不相同。'),who('听见没有？来帮我理花枝的孩子们，一人带了个桶来。'),me(o.choice==='bottle'?'那只汽水瓶倒成了指挥。':'挑靠墙那头果然没错。瓶子一点没挪。')]
      break
  }
  return echo?{echo}:null
}

export function shopEncounter(s,d,id,now){
  const r=s.social.byId[id]
  if(s.generation!==1||r.arrival||!Object.hasOwn(results,id))return null
  const old=d.shop?.[id]
  if(old)return revisit(s,id,old,now)
  const {shops,plan}=s.business
  const food=shops.food,inn=shops.inn
  const open=x=>x&&!x.scene?.retired
  const who=t=>say(id,t)
  const row=(title,lines,...opts)=>({...scene(title,lines,opts),encounter:true})
  const pick=(shopChoice,label,reply,note)=>({...choice(label,reply,{},note),shopChoice})
  switch(id){
    case 'qiao':
      if(!open(food))return null
      return row('开张那年',[
        act('小桥用两只手比了个方框，隔着框端详你。'),who('开张了，总得拍一张吧。'),
        me('衣服上溅了油。'),who(d.print==='keep'?'照旧，你先挑。要怎么拍？':'那得看你想让谁入镜了。')
      ],pick('chair',food.count?'拍第一位客人坐过的椅子。':'拍给第一位客人留的椅子。',[
        act('你把窗边的椅子往外拉了半寸。'),who('就这样。像有人刚起身，要去添饭。'),act('相片夹在了旧门板上。')
      ],'开张那年，门板上夹了一张空椅子的照片。'),
      pick('serve','那就拍我端菜的样子。',[
        who('盘子放低一点……好！'),act('照片上，你笑得眯起了眼睛。那点油渍恰好给盘子挡住了。')
      ],'门板上夹着小桥拍的开张照，我端着盘子，笑得眼睛都眯了。'))
    case 'song':
      if(!open(food)||!food.scene?.recipes?.includes(0))return null
      return row('锅边的一圈',[
        act('老宋的竹篮里垫着一张荷叶。'),who('做菜饭，火关了以后，你急着揭锅吗？'),
        me('闷一会儿。锅边正好结了一圈。'),who('我就惦记着那一圈！')
      ],pick('basket','（把留的锅巴夹进竹篮）',[
        act('老宋把荷叶对折，锅巴脆生生地响了一声。'),who('听见没有？我们家新米也能结这么脆。')
      ],'我把一片菜饭锅巴夹进老宋的竹篮。'),
      pick('door','我要赶路，给您包好放门口。',[
        who('纸袋别扎口，闷软了就不香了。'),act('你把油纸折成小船，船头敞着。')
      ],'我把一片锅巴包在敞口的油纸里，给老宋留在店门口。'))
    case 'he':
      if(!open(food)||plan?.id!=='food'||plan.index!==1||s.bag.鲜鱼)return null
      return row('鱼往哪儿去',[
        who('汤里的藕切厚点，煮久了也不散。'),me('有藕了。鱼还没着落。'),
        act('何伯抖抖网兜，兜里晃着两只塑料瓶。'),who('我只捞这些。要不要跟我认认回水湾？')
      ],pick('reed','走，您指给我看。',[
        act('竹竿往水上一点，浮叶打了个转。'),who('瞧见没？浮漂落在这儿。'),act('何伯在岸边系了一根短芦苇。')
      ],'何伯领我认了回水湾，岸边系着一根短芦苇。'),
      pick('alone','这回我自己去钓。',[
        who('行。先别甩竿，看落叶在哪儿打转。'),act('他把网兜里的瓶子倒进岸上的麻袋。')
      ],'何伯教我看落叶打转。我想自己去试试。'))
    case 'mu':
      if(!open(food)||!food.scene?.box)return null
      return row('一块边角料',[
        who('咯噔，咯噔。'),me('你听见什么了？'),who('你家取餐柜。搁个饭盒，柜脚就说两句话。'),
        act('木生把一小块楔形的木头放进你手里。')
      ],pick('foot','（把薄的一头塞进柜脚）',[
        act('木生用手掌压了压柜角。'),who('再来一摞饭盒也不吱声了。')
      ],'木生的边角料垫稳了门口的取餐柜。'),
      pick('stop','我拿它给送饭的撑住门。',[
        who('那可得留个提手。'),act('他掏出细绳，穿过木头上的小孔。手里端着盘子，也能用脚勾开它。')
      ],'木生给小木楔系了根绳，刚好做门挡。'))
    case 'shu':
      if(r.choices[0]!==0||!Object.values(shops).some(open))return null
      return row('借书摊旁',[
        act('知书夹着两本书，故意挡在你面前。'),who('听说你开店了。我等的那根呢？'),
        me('冰棍？那篇作文里还说，店永远不关门呢。'),who('那我只讨一样好了。')
      ],pick('ice','（在借书摊旁掰开一根冰棍）',[who('大的那半归我。'),act('她吃得慢，一滴糖水顺着手指流下来。'),who('这笔旧账算清了。')],'和知书在借书摊旁分吃了小时候答应她的冰棍。'),
      pick('return','我家店边空着，给你放还书箱？',[who('那我讨这个。以后收摊了也能还。'),act('你们给木箱支起一小块遮雨的斜顶。')],'店边多了一只还书箱，带小屋顶的。'))
    case 'tao':{
      if(r.choices[1]!==1)return null
      const vacant=open(inn)&&!inn.room&&!inn.scene?.tour
      const map=pick('map','我画条去别家客栈的近路。',[
        act('你拿茶钱收据当纸，笔尖绕开那段高台阶。'),who('这条好。他箱子重，最怕上台阶。')
      ],'我在收据背面替陶姐的客人画了条去客栈的路。')
      return row('捧茶的生客',[
        who('还记得你添的那杯茶吗？问住处的小伙子又来了。'),
        act('旅人把背包卸到地上，捶了捶肩。'),
        me(vacant?'我那儿倒有间空房。':inn?.room?'我家满着呢，住客行李都在。':'得给他找个清静点的去处。'),
        who('他就怕生，谁能陪他走一段？')
      ],vacant?pick('room','领他来我家看看房。',[
        who('成。我陪他过去，等你回来再办入住。'),say('旅人','我就住一晚。明早赶头班车。')
      ],'陶姐带着喝茶的旅人去看房。客房还等我回去接待。'):
      pick('map','（带他走一趟，认认街口）',[who('好。我把路记在收据背面，免得他回来时走错。')],'我陪喝茶的旅人认路，陶姐把路线记在收据背面。'),map)
    }
    case 'li':
      if(!open(shops.flower)&&!Object.values(shops).some(shop=>shop.scene?.garland))return null
      return row('会唱歌的瓶子',[
        act('白梨从花车下头翻出一只绿汽水瓶。'),who('挑一枝耐雨的吧。那家屋檐总漏，得送它点不怕水的。'),
        me('这枝剪短点？'),who('好。让它在瓶口探个头就行。')
      ],pick('bottle','放到檐下，正好接雨水。',[act('你把小花扶正。白梨朝瓶口轻轻吹了口气。'),who('听，到时候就知道雨下得大不大了。')],'白梨和我给漏雨的屋檐送去一枝花，插在旧汽水瓶里。'),
      pick('shelter','靠墙放，风小点。',[who('那我拿细绳绑上。'),act('瓶子贴着墙，花枝正好从檐下探了出去。')],'漏雨的檐下，靠墙系着我和白梨送去的一瓶花。'))
  }
  return null
}

export function rememberEncounter(s,d,id,a,answer){
  if(answer.shopChoice){
    d.shop??={}
    d.shop[id]={choice:answer.shopChoice,stage:s.stageIndex,echo:false,again:false}
    if(id==='tao'&&answer.shopChoice==='room'){
      const inn=s.business.shops.inn
      if(inn&&!inn.room&&!inn.scene?.retired)(inn.scene??={}).tour=true
    }
  }else if(a.again){
    d.shop[id].echo=true
    d.shop[id].again=true
  }else if(a.shopEcho)d.shop[id].echo=true
}
