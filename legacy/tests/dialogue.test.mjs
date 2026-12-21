import test from 'node:test'
import assert from 'node:assert/strict'
import {create,sleep,resolve,summary,date,spend} from '../engine.mjs'
import {dialogueState,startDialogue,activeDialogue,advanceDialogue,dialogueView,validDialogue,greeting,photoLocation,albumPhoto} from '../dialogue.mjs'
import {people, residents, socialPage, socialYears, inheritSocial} from '../social.mjs'
import {encode,decode} from '../storage.mjs'
import {shopCustomer} from '../shop-memory.mjs'
import {initJourney} from '../lanes.mjs'

function save(s) {
  assert.ok(validDialogue(s),JSON.stringify(s.dialogue.pending))
  const data={slots:[s,null,null,null,null],active:0,cleared:false,books:[],settings:{music:.3,effects:.5,reduced:false}}
  const copy=decode(encode(data)).slots[0]
  assert.deepEqual(dialogueView(s),dialogueView(copy))
  return copy
}
function speak(s,key,index=0) {
  assert.ok(startDialogue(s,key),key)
  let v=dialogueView(s), lines=[]
  for(let i=0;i<40&&!v.done;i++){
    lines.push(v.text)
    save(s)
    v=advanceDialogue(s,v.options.length?index:'next')
  }
  assert.ok(v.done)
  assert.equal(activeDialogue(s),'')
  return lines.join('/')
}
function fresh(branch='shoes'){
  const s=create('小满')
  dialogueState(s)
  speak(s,'opening');speak(s,'gate');speak(s,branch)
  return s
}

test('开场等待司机，快进不替玩家回答，读到一半仍能接下去，快门只落一次',()=>{
  let s=create('何禾')
  assert.ok(startDialogue(s,'opening'))
  assert.equal(dialogueView(s).speaker,'司机')
  assert.equal(dialogueView(s).auto,true)
  advanceDialogue(s,'auto')
  assert.equal(dialogueView(s).auto,false)
  assert.equal(startDialogue(s,'gate'),false)
  assert.ok(advanceDialogue(s,'fast').done)
  assert.equal(photoLocation(s),'home')
  assert.ok(residents(s,'home').includes('li'))
  speak(s,'gate')
  assert.match(speak(s,'shoes'),/混不下去/)
  assert.match(albumPhoto(s),/folded/)
  assert.equal(startDialogue(s,'tree'),false)
  assert.equal(photoLocation(s),'river')
  assert.ok(startDialogue(s,'dry'))
  const before=advanceDialogue(s,'fast')
  assert.equal(before.options.length,3)
  for(const action of ['next','fast',17,-1])assert.deepEqual(advanceDialogue(s,action),before)
  s=save(s)
  advanceDialogue(s,1)
  assert.equal(s.dialogue.print,'')
  s=save(s)
  assert.ok(advanceDialogue(s,'fast').done)
  assert.equal(s.dialogue.print,'driver')
  assert.doesNotMatch(albumPhoto(s),/folded/)
  assert.equal(advanceDialogue(s,'fast'),null)
  assert.match(speak(s,'station'),/大箱子/)
  assert.doesNotMatch(speak(s,'station'),/大箱子/)
})
test('先听店里的戏或询问未开播的广播员，都不会用掉第一回真正的录音',()=>{
  const s=fresh()
  s.walk={x:120,y:160,room:'street',area:'street',dir:'left',ride:false}
  initJourney(s,false)
  assert.match(speak(s,'radio'),/锣鼓/)
  assert.equal(s.dialogue.seen.radio,undefined)
  Object.assign(s.walk,{area:'ferry',room:''})
  s.stageIndex=2
  assert.match(speak(s,'radio'),/录音笔/)
  assert.equal(s.dialogue.seen.radio,undefined)
  speak(s,'reeds')
  assert.match(speak(s,'radio'),/咳嗽/)
  assert.equal(s.dialogue.seen.radio,true)
  assert.doesNotMatch(speak(s,'radio'),/咳嗽/)
})
test('晾绳可留底再取，拒绝不伪造照片，老档避开没经历过的院门',()=>{
  const s=fresh('tree')
  assert.match(albumPhoto(s),/量身高/)
  assert.match(speak(s,'dry',1),/粉笔|白印/)
  assert.equal(s.dialogue.print,'later')
  assert.doesNotMatch(albumPhoto(s),/<figure/)
  assert.match(albumPhoto(s,true),/量身高/)
  assert.match(speak(s,'npc:qiao',0),/夹在这儿/)
  assert.equal(s.dialogue.print,'keep')
  assert.match(albumPhoto(save(s)),/量身高/)
  const no=fresh('skip')
  assert.equal(albumPhoto(no),'')
  assert.match(speak(no,'dry',2),/敲门/)
  assert.equal(no.dialogue.photo,'skip')
  no.stageIndex=4
  assert.match(speak(no,'treeBack'),/白梨/)
  const b=create('阿萍')
  dialogueState(b,true)
  b.stageIndex=4
  assert.doesNotMatch(speak(b,'treeBack'),/白梨|照片|粉笔/)
  const c=fresh('skip')
  speak(c,'dry',1)
  assert.equal(c.dialogue.photo,'tree')
  assert.equal(c.dialogue.print,'keep')
})
test('普通招呼不收费，三十二人可接话、隔日续谈，旧回应不重复给好感',()=>{
  for(const {id} of people){
    const s=fresh(), r=s.social.byId[id]
    const before=structuredClone(s)
    assert.ok(greeting(s,id))
    assert.deepEqual(before,s)
    if(id==='qiao')speak(s,'dry')
    const minute=s.minute
    assert.ok(startDialogue(s,'npc:'+id))
    assert.equal(advanceDialogue(s,'social').next,'social')
    assert.equal(s.minute,minute)
    assert.ok(socialPage(s,id).items.find(o=>o.label==='送份心意'))
    const first=speak(s,'npc:'+id,1)
    assert.equal(s.minute,minute+20)
    assert.equal(r.days,1)
    assert.equal(r.bond,7)
    const last=first.split('/').at(-1)
    assert.notEqual(speak(s,'npc:'+id),last)
    assert.equal(s.minute,minute+20)
    sleep(s)
    const later=speak(s,'npc:'+id)
    assert.notEqual(later,first)
    assert.equal(r.bond,14)
    const ready='story:'+id
    assert.ok(startDialogue(s,ready))
    advanceDialogue(s,'fast');advanceDialogue(s,1)
    advanceDialogue(s,'fast')
    assert.deepEqual(r.choices,[1])
    assert.equal(startDialogue(s,ready),false)
  }
})
test('周砚会记得亲自吃过的饭，换代后的晚辈不继承旧主人语气',()=>{
  const s=fresh()
  s.business.shops.food={level:1,received:120,paid:210,count:1,served:0,auto:false,
    scene:{box:true,yanMeal:'box',yanGeneration:1,yanVisits:1}}
  startDialogue(s,'npc:yan')
  assert.match(advanceDialogue(s,'fast').history.flat().join(''),/锅巴/)
  advanceDialogue(s,0);advanceDialogue(s,'fast')
  inheritSocial(s);s.generation++
  assert.ok(startDialogue(s,'npc:yan'))
  assert.doesNotMatch(advanceDialogue(s,'fast').history.flat().join(''),/锅巴|盖上写/)
  advanceDialogue(s,'leave')
  s.mode='free';s.rules.death=true
  socialYears(s,80)
  assert.ok(s.social.byId.yan.arrival)
  startDialogue(s,'npc:yan')
  assert.doesNotMatch(advanceDialogue(s,'fast').history.flat().join(''),/锅巴|盖上写/)
})

test('门口与学校只认真的相遇，没帮过孩子不写成旧识，纸只捡一次',()=>{
  for(const branch of ['help','watch','absent']){
    const s=fresh()
    assert.equal(startDialogue(s,'cook'),false)
    if(branch!=='absent')speak(s,'paper',branch==='help'?0:1)
    s.stageIndex=3
    const talk=speak(s,'cook')
    assert.equal(talk.includes('是你给我捡的'),branch==='help')
    assert.doesNotMatch(speak(s,'cook'),/纸一直跑/)
  }
})
test('四类录音只播放选中的真实声音，未挑布不录布，街区决定不随重访覆盖',()=>{
  const modes=['market','oar','reed','cloth']
  for(const [i,key] of modes.entries()){
    const s=fresh()
    s.stageIndex=2
    startDialogue(s,'record')
    assert.equal(advanceDialogue(s,'fast').options.length,3)
    advanceDialogue(s,'leave')
    speak(s,'dye',1)
    const audio=speak(s,'record',i)
    assert.equal(s.dialogue.sound,key)
    const trace=speak(s,'radio').split('/')[1]
    assert.ok(audio.includes(trace))
    speak(s,'dye')
    speak(s,'record')
    assert.equal(s.dialogue.sound,key)
    assert.equal(s.dialogue.cloth,'blue')
  }
})
test('五章可以只走日历，或先到地区做决定，再从存档接回，不开店也可通关',()=>{
  for(const visit of [false,true]){
    let s=fresh(visit?'shoes':'skip')
    if(visit){speak(s,'paper');speak(s,'dry',2)}
    let pieces=0
    const regions=[['station','bench','sign'],['seam','drawer','dye'],['reeds','record','radio'],['bowl','cook','desk'],['letter','post','ridge','treeBack']]
    for(let day=0;day<60;day++){
      if(visit&&day%12===0)for(const key of regions[s.stageIndex])speak(s,key,key==='reeds'?1:key==='record'?3:['bench','post','desk'].includes(key)?1:0)
      sleep(s)
      while(s.event){
        if(s.event.kind==='story'){
          const v=s.stageIndex,n=s.event.part
          const lines=speak(s,'event',0)
          if(!visit&&v===3&&n===1)assert.doesNotMatch(lines,/是你给我捡的/)
          if(!visit&&v===4&&n===0)assert.doesNotMatch(lines,/照片/)
          pieces++
        }else resolve(s,0)
        s=save(s)
      }
    }
    assert.ok(s.ended)
    assert.equal(pieces,15)
    assert.equal(s.dialogue.route,visit?'steps':'map')
    assert.equal(s.dialogue.sound,visit?'cloth':'market')
    assert.equal(s.dialogue.seat,visit?'names':'table')
    assert.deepEqual(s.business.shops,{})
    assert.match(summary(s),/老宅/)
    if(visit)assert.doesNotMatch(summary(s),/第一声叫卖|写作业的小桌/)
  }
})
test('存档校验拒绝未知人物、伪造选项和越界进度',()=>{
  const s=fresh()
  assert.ok(startDialogue(s,'npc:li'))
  for(const bad of [{key:'npc:unknown'},{position:111},{position:-1},{option:22},{option:0,position:0}]){
    const badSave=structuredClone(s)
    Object.assign(badSave.dialogue.pending,bad)
    assert.equal(validDialogue(badSave),false)
  }
  assert.equal(validDialogue({}),true)
  assert.equal(validDialogue({dialogue:null}),false)
})

test('手递礼物前看见耗时与精力，换礼、取消、重读无重复扣款或偷送',()=>{
  let s=fresh()
  assert.equal(socialPage(s,'li').items.find(o=>o.label==='送份心意').speech,'gift:li')
  s.bag.花束=1
  const beforeMinute=s.minute, beforeEnergy=s.energy
  startDialogue(s,'npc:li')
  advanceDialogue(s,'next')
  const verse=dialogueView(s).text
  const bag=advanceDialogue(s,'gift')
  const pos=bag.options.findIndex(t=>t.startsWith('花束'))
  assert.ok(pos>=0)
  const offer=advanceDialogue(s,pos)
  assert.match(offer.text,/10 分钟.*0 点精力/)
  assert.equal(s.bag.花束,1)
  assert.equal(advanceDialogue(s,'fast').key,offer.key)
  assert.deepEqual(advanceDialogue(s,1).options,bag.options)
  advanceDialogue(s,'leave')
  assert.equal(s.bag.花束,1)
  assert.equal(s.minute,beforeMinute)
  startDialogue(s,'npc:li')
  assert.equal(dialogueView(s).text,verse)
  advanceDialogue(s,'gift')
  advanceDialogue(s,pos)
  s=save(s)
  advanceDialogue(s,0)
  assert.match(advanceDialogue(s,'next').text,/腾出双手/)
  s=save(s)
  assert.match(advanceDialogue(s,'next').text,/收花/)
  advanceDialogue(s,'next')
  const stats=s.social.byId.li
  assert.equal(stats.bond,9)
  assert.equal(s.bag.花束,undefined)
  assert.equal(s.minute,beforeMinute+10)
  assert.equal(s.energy,beforeEnergy)
  assert.match(speak(s,'gift:li'),/今天别再/)
  assert.equal(startDialogue(s,'gift:li:时蔬'),false)
  assert.equal(stats.bond,9)
})
test('街坊换地方后晾绳只留口信，照片保留到当面再取，推辞后还可以主动补拍',()=>{
  const s=fresh('shoes')
  s.days=1;s.minute=1040
  s.walk={x:0,y:0,room:'',area:'river',dir:'down',ride:false}
  assert.equal(photoLocation(s),'')
  assert.ok(startDialogue(s,'dry'))
  assert.match(advanceDialogue(s,'next').text,/来找我/)
  advanceDialogue(s,'fast')
  assert.equal(s.dialogue.seen.dry,undefined)
  delete s.walk
  assert.match(speak(s,'npc:qiao',2),/晾|相纸/)
  assert.equal(s.dialogue.print,'later')
  speak(s,'npc:qiao',1)
  startDialogue(s,'npc:qiao')
  assert.equal(dialogueView(s).photo,'取相片')
  advanceDialogue(s,'photo')
  advanceDialogue(s,'fast');advanceDialogue(s,0);advanceDialogue(s,'fast')
  assert.equal(s.dialogue.print,'keep')
  const b=fresh('skip')
  speak(b,'dry',2)
  startDialogue(b,'npc:qiao')
  assert.equal(dialogueView(b).photo,'补拍')
  advanceDialogue(b,'photo')
  advanceDialogue(b,'fast');advanceDialogue(b,0);advanceDialogue(b,'fast')
  assert.equal(b.dialogue.photo,'shoes')
})

function openShop(s,id,scene={}) {
  return s.business.shops[id]={level:1,received:100,paid:210,count:1,served:0,auto:false,scene}
}
function waitRain(s){
  const start=s.days
  do s.days++
  while(date(s).weather!=='雨'&&s.days<start+120)
  assert.equal(date(s).weather,'雨')
}
test('打断后保留原话，若当天经营已经换了话题则从新开场开始',()=>{
  const s=fresh()
  startDialogue(s,'npc:mu')
  const last=advanceDialogue(s,'fast')
  advanceDialogue(s,'leave')
  startDialogue(s,'npc:mu')
  assert.deepEqual(dialogueView(s),last)
  advanceDialogue(s,'leave')
  openShop(s,'food',{box:true})
  startDialogue(s,'npc:mu')
  assert.equal(dialogueView(s).history.length,1)
  assert.equal(dialogueView(s).title,'一块边角料')
})
test('小桥先接回乡照，开店照夹门板，随后跨章只补拍一次',()=>{
  const s=fresh()
  openShop(s,'food')
  assert.match(speak(s,'npc:qiao'),/鞋尖/)
  assert.equal(s.dialogue.shop,undefined)
  const t=s.minute
  assert.match(speak(s,'npc:qiao'),/椅子/)
  assert.equal(s.minute,t+20)
  assert.equal(s.dialogue.shop.qiao.choice,'chair')
  assert.doesNotMatch(speak(s,'npc:qiao'),/椅子/)
  s.days++
  assert.match(speak(s,'npc:qiao'),/那把椅子/)
  assert.equal(s.dialogue.shop.qiao.echo,true)
  s.days++;s.stageIndex++
  assert.match(speak(s,'npc:qiao',1),/倒数的灯/)
  assert.equal(s.dialogue.shop.qiao.again,true)
  s.days++
  assert.doesNotMatch(speak(s,'npc:qiao'),/再来一张/)
  assert.equal(s.dialogue.print,'keep')
})
test('木生摸过柜脚才留边角料，老宋做过菜饭才问锅巴，次日与新米饭赴约都兑现原回答',()=>{
  const s=fresh()
  const f=openShop(s,'food')
  assert.doesNotMatch(speak(s,'npc:mu'),/取餐柜/)
  assert.doesNotMatch(speak(s,'npc:song'),/锅巴/)
  f.scene.box=true;f.scene.recipes=[0]
  s.days++
  assert.match(speak(s,'npc:mu',1),/送饭/)
  assert.equal(s.dialogue.shop.mu.choice,'stop')
  assert.match(speak(s,'npc:song'),/竹篮/)
  assert.equal(s.dialogue.shop.song.choice,'basket')
  s.days++
  assert.match(speak(s,'npc:mu'),/门挡还稳/)
  assert.match(speak(s,'npc:song'),/新米摊/)
  s.social.invite={id:'song',day:s.days,done:false}
  const rice=socialPage(s,'song').items.find(x=>x.label.includes('新米饭'))
  assert.equal(spend(s,rice),'')
  assert.match(rice.run(),/夹在竹篮里/)
  s.days++
  assert.doesNotMatch(speak(s,'npc:song'),/新米摊/)
  s.dialogue.shop.mu.choice='chair'
  assert.equal(validDialogue(s),false)
})
test('何伯缺鱼才认回水湾，不发物品、不改备料，不向换代的人重复原话',()=>{
  const s=fresh()
  openShop(s,'food')
  s.business.plan={id:'food',index:1,needs:{鲜鱼:1,莲藕:1}}
  s.bag.鲜鱼=1
  assert.doesNotMatch(speak(s,'npc:he'),/回水湾/)
  delete s.bag.鲜鱼
  s.days++
  assert.match(speak(s,'npc:he'),/短芦苇/)
  assert.equal(s.dialogue.shop.he.choice,'reed')
  assert.equal(s.bag.鲜鱼,undefined)
  assert.equal(s.business.plan.needs.鲜鱼,1)
  s.days++
  assert.match(speak(s,'npc:he'),/浮漂往里挪/)
  inheritSocial(s);s.generation++;s.days++
  assert.doesNotMatch(speak(s,'npc:he'),/短芦苇/)
})
test('知书听过冰棍再提，白梨等到雨天才说桶声，错过雨天仍有机会',()=>{
  const s=fresh()
  openShop(s,'flower')
  assert.doesNotMatch(speak(s,'npc:shu'),/冰棍/)
  const r=s.social.byId.shu
  r.choices=[0];r.step=1
  s.days++
  assert.match(speak(s,'npc:shu',1),/还书箱/)
  assert.equal(s.dialogue.shop.shu.choice,'return')
  assert.match(speak(s,'npc:li',0),/汽水瓶/)
  assert.equal(s.dialogue.shop.li.choice,'bottle')
  do s.days++;while(date(s).weather==='雨')
  assert.doesNotMatch(speak(s,'npc:li'),/接雨的响声/)
  assert.equal(s.dialogue.shop.li.echo,false)
  waitRain(s)
  assert.match(speak(s,'npc:shu'),/还错了书/)
  assert.match(speak(s,'npc:li'),/接雨的响声/)
  assert.equal(s.dialogue.shop.shu.echo,true)
  assert.equal(s.dialogue.shop.li.echo,true)
})
test('陶姐只给添过茶杯的生客介绍房间。看房可接单，满房可指路，收入及原客不变',()=>{
  for(const booked of [false,true]){
    let s=fresh()
    const inn=openShop(s,'inn')
    if(booked)inn.room={cash:131,left:1,tea:true}
    const before=structuredClone(inn.room),money=s.money
    assert.doesNotMatch(speak(s,'npc:tao'),/添的那杯茶/)
    s.days++
    Object.assign(s.social.byId.tao,{choices:[0,1],step:2})
    assert.match(speak(s,'npc:tao'),booked?/满着/:/看看房/)
    s=save(s)
    assert.equal(s.dialogue.shop.tao.choice,booked?'map':'room')
    assert.deepEqual(s.business.shops.inn.room,before)
    assert.equal(!!s.business.shops.inn.scene.tour,!booked)
    if(!booked)assert.equal(shopCustomer(s,'inn',0).guest,'陶姐带来的旅人')
    assert.equal(s.money,money)
    s.days++
    assert.match(speak(s,'npc:tao'),/小地图/)
  }
})
