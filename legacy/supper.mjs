import {registerDialogue} from './dialogue.mjs'
import {act,me,say,scene,choice} from './dialogue-scenes.mjs'
import {log,spend,advance} from './engine.mjs'
import {supperKeys,supperLeads} from './homecoming.mjs'

const li=t=>say('li',t),q=t=>say('qiao',t),driver=t=>say('司机',t)
const moments={
 talk:()=>scene('这顿饭给谁留的',[
  act('白梨伸出脚，从桌子底下勾出一把椅子。'),li('还是老地方。坐窗边，看得见门口。'),
  me('我要是今天一句话都不想说呢？'),li('那就听我嚼黄瓜？')
 ],[
  choice('好。你坐着，我来拌。',[li('往右走，案板上的刀我刚磨过。')]),
  choice('今天……想一个人。',[act('白梨起身，把一只空碗扣在菜上。'),li('好。锅里还有。碗搁着，明早我来拿。'),act('她替你带上门。门底下，漏进一小截黄光。')])
 ]),
 table:a=>scene('靠窗的椅子',[
  act(a.source==='garden'?'刚摘下来的菜还带着点生涩。白梨拣走了那片被虫咬过的叶子。':'白梨把靠窗的椅子勾出来，手指在桌沿抹了一遍。'),
  me('我坐这儿？我以为这副是给客人的。'),li('你上次说快到家了，我给你热了三遍。'),
  me('那天……我还在公司。'),li('嗯。第四遍我就自己吃了。'),act('两个人低头扒饭。窗外一辆车开过去，你下意识摸了摸口袋。'),li('今天赶不赶时间？')
 ],[
  choice('不赶。我来洗碗。',[li('那我擦桌子。水池还在老地方，床边上。'),act('你们的筷子碰在一起，都夹中了最后一片。')]),
  choice('其实，那天我不敢回你。',[me('总觉得再干一会儿，就真能下班了。'),li('下回就回我一个字，“晚”。我能看懂。'),me('……好。今天我洗碗。'),li('靠床那边的水池。可别把袖子弄湿了。')])
 ]),
 bowl:a=>scene('锅里还有',[
  act('一张皱巴巴的小票，反面是白梨的字。'),li('锅里还有。碗搁着，明早我来拿。'),
  act(a.source?'你认出了自己拌的那碟菜。':'桌上只摆了一副筷子。靠窗那把椅子，刚好拉开了半个人的距离。')
 ],[
  choice('揭开碗，慢慢吃。',[act('汤有些凉了。你把饭泡进去，一口一口吃完。'),me('原来我已经这么饿了。')]),
  choice('先留着吧。',[act('你把纸条压回原来的折痕里。')]),
  choice('原样装回篮子。',[act('你在纸条背面写了个谢字，放到门口。'),me('下次，换我来请。')])
 ]),
 ticket:a=>scene('一张空白票根',[
  act('两声短促的喇叭从远处传来。桌上的车票没打孔，时间那一栏空着。'),
  driver('昨晚跑车路过你家。'+(['shared','wash'].includes(a.meal)?'隔窗看见两个人在吃饭，就没敲门。':'想着你坐了一路车，没好意思敲门。')),
  driver('我已经发车了。还要不要留个位子？托白梨捎个话就行。'),
  me('在城里的时候，起床第一件事就是看，还有几分钟会迟到。'),
  act('票背上挤着几行小字。老街食堂、农园、茶馆、手作坊、花摊。'),
  driver('路上问了一圈，五家都能去搭把手。没替你答应啊，想去就自己找他们。')
 ],[
  choice('再替我留一天。',[me('我得知道想走的时候，车还在。'),act('你把纸折小，压在门外的花盆下。')]),
  choice('不用了，给排队的人吧。',[me('有人比我急。'),act('你在纸上画了个空座位，把它递出门。')]),
  choice('收进抽屉，先不回。',[act('木抽屉轻轻卡了一下。你没有再推。')])
 ]),
 walk:()=>scene('今天不拍人',[
  act('长椅边摆着个相机包。小桥用膝盖顶住一头，另一头的扣子又弹开了。'),
  q('能空出一只手么？'),me('别拍我啊。'),q('谁说要拍你了。帮我拎到回水湾，我想试试一件事。')
 ],[
  choice('给我，哪边走？',[q('左下，顺着水走。我得把两只手都空出来。')]),
  choice('我在这儿歇歇。',[q('行，包先搁这儿。我去看看水。')])
 ]),
 bank:()=>scene('一张没拍到我的照片',[
  act('你把包放下。小桥把两只手围成一个方框。'),q('你说，框到哪儿，才看得出来咱们是两个人来的？'),
  me('拍两双鞋？'),q('那太容易了。'),act('风把两个人的影子吹成一条。咔嚓。'),
  q('明早去你家递相片。到时候可别说不认识我。')
 ]),
 print:()=>scene('同行的人',[
  act('信封里有两张一模一样的相片。河面空空的，只有两圈没散开的涟漪。'),
  q('我往水里扔了个石子，你也扔了一个。背后记了那天的日子。'),
  q('车站说候车室还缺一张柳溪的照片。我想问问，另一张你打算给谁？')
 ],[
  choice('给候车室，等车的人看。',[q('好。我去挂。照片背后的两个名字，我就不往前头写啦。')]),
  choice('你一张，我一张。',[q('那我藏相机包的夹层。'),me('我搁书桌上。这样咱俩天天都能看见。')])
 ])
}
export function completeChore(s,kind){
 const a=s.supper
 if(!supperKeys(s).includes(kind)||s.walk.room!=='home'||s.minute+10>1380)return ''
 let line=''
 if(kind==='cook'){
  const use=s.bag['时蔬']>0
  if(spend(s,{needs:use?{'时蔬':1}:{}}))return ''
  a.source=use?(s.journey.harvested?'garden':'bag'):'li'
  a.meal='carry'
  line=({garden:'刚摘的菜拌好了',bag:'行囊里的时蔬用了一份',li:'白梨留的菜正好够一碟'})[a.source]+'。白梨把窗边的位置让给了我。'
 }else if(kind==='wash'){
  a.meal='shared'
  line='两只碗晾在了一起。白梨擦完桌子，把旧手机递给我。阿沅问，那盆薄荷还要吗？'
 }
 if(line){advance(s,10);log(s,line)}
 return line
}
registerDialogue('supper',{
 script(s,id){
  if(!supperLeads(s).some(g=>g.id==='supper:'+id&&s.walk.area===g.area&&s.walk.room===g.room))return
  return Object.hasOwn(moments,id)?moments[id](s.supper):null
 },
 finish(s,id,i){
  const a=s.supper
  let line=''
  if(id==='talk'&&i===1){
   a.meal='alone';a.alone=true;line='我想自己待会儿。白梨把一只碗扣在了菜上。'
  }else if(id==='table'){
   a.meal='wash';a.confided=i===1
   line=i===1?'我终于告诉白梨，那天我不敢回她。说好下次只写一个“晚”。':'白梨等到我了。这顿饭，没人看时间。'
   advance(s,20)
  }else if((id==='bowl'||id==='walk')&&i===1){
   // 留下实物和日记线索，今天不再自动指向它。
   a[id+'LaterDay']=s.days
   if(s.journey?.goal?.id==='supper:'+id)s.journey.goal=null
  }else if(id==='bowl'){
   a.meal=i===0?'kept':'returned'
   if(!i){s.energy=Math.min(100,s.energy+10);advance(s,10)}
   line=i===0?'我一个人吃完了白梨留的饭。精力恢复了些。':'篮子还了回去。下一顿，我请。'
  }else if(id==='ticket'){
   a.seat=['keep','release','later'][i]
   line=['托白梨捎话，再留一天座位。','我把座位让给了排队的人。','没回信。空白票根还在抽屉里。'][i]
  }else if(id==='walk'&&i===0){a.walk='carry';line='小桥空出了两只手，相机包归我拎了。'}
  else if(id==='bank'){
   a.walk='bag';a.walkDay=s.days
   line='陪小桥走到了回水湾。她说明早把相片送到家门口。'
   advance(s,10)
  }else if(id==='print'){
   a.walk=i===0?'station':'private'
   line=i===0?'候车室里挂上了两圈涟漪，只有我俩知道是谁。':'小桥收了一张，我的那张在书桌上。'
  }
  if(line)log(s,line)
 }
})
