import test from 'node:test'
import assert from 'node:assert/strict'
import {create} from '../engine.mjs'
import {advanceDialogue,dialogueState,startDialogue,dialogueView,registerDialogue} from '../dialogue.mjs'
import {people,personInfo,socialYears,inheritSocial,socialNight,residentPlace,validSocialLife} from '../social.mjs'
import {socialConfig} from '../social-data.mjs'
import {encode,decode,read} from '../storage.mjs'
import {initJourney} from '../lanes.mjs'

const save=s=>{
  const data=read()
  data.slots[0]=s
  return decode(encode(data)).slots[0]
}
function fresh(){
  const s=create('小葵','free')
  initJourney(s,false)
  dialogueState(s,true)
  return s
}
function run(s,key,i=0){
  assert.ok(startDialogue(s,key),key)
  const menu=advanceDialogue(s,'fast')
  if(menu.done)return null
  assert.ok(menu.options[i])
  advanceDialogue(s,i)
  const end=advanceDialogue(s,'fast')
  assert.ok(end.done,key)
  return menu
}
test('原八人档补齐新增人物，旧选择保留。缺户、含非法家事不能以迁移绕过校验',()=>{
  const s=fresh()
  for(const p of people.slice(8))delete s.social.byId[p.id]
  delete s.social.version
  s.social.byId.shu.step=1
  s.social.byId.shu.choices=[0]
  const raw=read()
  raw.slots[0]=s
  const restored=decode(JSON.stringify(raw)).slots[0]
  assert.equal(restored.social.version,2)
  assert.equal(Object.keys(restored.social.byId).length,32)
  assert.deepEqual(restored.social.byId.shu.choices,[0])
  assert.equal(restored.social.byId.lan.bond,0)
  restored.social.homeLife={day:0,visits:2,reply:'',ritual:'bad'}
  assert.equal(validSocialLife(restored),false)
  delete restored.social.homeLife
  delete restored.social.byId.lan
  assert.throws(()=>save(restored))
  delete s.social.byId.mu
  assert.throws(()=>decode(JSON.stringify(raw)))
})
test('192 段个人故事都能选两个分支，384 个结果及时回应、留档，朋友捎来后续',()=>{
  const endings=new Set(),openings=new Set()
  for(const p of people){
    assert.equal(p.story.length,6)
    const jobs=[]
    for(const path of [0,1]){
      const s=fresh(),r=s.social.byId[p.id],other=s.social.byId[p.friend]
      assert.ok(other)
      r.days=10;r.bond=80
      for(const [i,story] of p.story.entries()){
        s.days++;s.stageIndex=Math.min(4,Math.max(0,i-1))
        s.minute=500
        assert.ok(startDialogue(s,'story:'+p.id))
        const v=advanceDialogue(s,'fast')
        assert.equal(v.options.length,2)
        assert.notEqual(v.options[0],v.options[1])
        assert.ok(v.history.every(line=>line[1]&&!String(line[1]).includes('undefined')))
        openings.add(story[1])
        const reply=advanceDialogue(s,path)
        assert.ok(reply.text.length)
        const last=advanceDialogue(s)
        assert.equal(last.text,story[path+2][1])
        endings.add(last.text)
        advanceDialogue(s)
        assert.equal(r.step,i+1)
        assert.equal(startDialogue(s,'story:'+p.id),false)
        if(i===2||i===5)assert.equal(other.letter,i+1)
      }
      assert.equal(other.bond,4)
      const saved=save(s)
      const response=run(saved,'npc:'+p.friend)
      assert.ok(response.history.flat().join('').includes(p.name))
      assert.equal(saved.social.byId[p.friend].letter,undefined)
      jobs.push(personInfo(saved,p.id).role)
    }
    assert.notEqual(jobs[0],jobs[1])
  }
  assert.equal(openings.size,192)
  assert.equal(endings.size,384)
})
test('翻章读取亲手做出的职业选择，续聊后不重复播报，未完成的往事不代为选择',()=>{
  const s=fresh(),lan=s.social.byId.lan,xi=s.social.byId.xi
  Object.assign(lan,{step:6,choices:[0,0,1,0,0,1],bond:82})
  Object.assign(xi,{step:2,choices:[0,1],bond:20})
  const news=socialYears(s,5).join('')
  assert.match(news,/流动修车人/)
  assert.equal(xi.step,2)
  assert.match(run(s,'npc:lan').history.flat().join(''),/流动修车人/)
  assert.equal(lan.turn,undefined)
  s.days++
  assert.doesNotMatch(run(s,'npc:lan').history.flat().join(''),/流动修车人/)
})
test('清晨已婚回家，夜间回住处，白天大潮绕开水边，节庆四批错峰',()=>{
  const s=fresh()
  s.social.partner='lan';s.social.married=true
  assert.equal(residentPlace(s,'lan'),'room:home')
  s.minute=1240
  assert.equal(residentPlace(s,'mu'),'house_mu')
  s.minute=710;s.town={river:3}
  assert.equal(residentPlace(s,'bao'),'tea')
  s.days=1
  const all=new Set()
  for(const h of [16,17,18,19]){
    s.minute=h*60
    const batch=people.filter(p=>residentPlace(s,p.id)==='square')
    assert.equal(batch.length,8)
    batch.forEach(p=>all.add(p.id))
  }
  assert.equal(all.size,32)
})
test('约会、婚后相伴、五个年龄段的亲子共同记忆、换代清理',()=>{
  let s=fresh()
  Object.assign(s.social,{partner:'tang',since:0,married:false})
  run(s,'family:date:tang',1)
  assert.equal(s.social.dates,1)
  assert.equal(startDialogue(s,'family:home:tang'),false)
  Object.assign(s.social,{married:true,wed:0,children:[{name:'小舟',age:0,parent:'tang',day:0}]})
  run(s,'family:home:tang',0)
  assert.equal(s.social.homeLife.ritual,'tea')
  s.days++
  assert.match(socialNight(s).join(''),/杯子/)
  for(const [i,age] of [0,2,6,12,18].entries()){
    s.days++;s.minute=600
    s.social.children[0].age=age
    run(s,'family:child:0',i%2)
    assert.equal(s.minute,600+socialConfig.family.time)
    assert.equal(startDialogue(s,'family:child:0'),false)
    s=save(s)
  }
  assert.deepEqual(s.social.children[0].choices,[0,1,0,1,0])
  assert.equal(inheritSocial(s),'小舟')
  assert.equal(s.social.homeLife,undefined)
})
test('外部探索对白可打断、不替人接话，读档后选项与无选项场景都只结算一次',()=>{
  const s=fresh()
  registerDialogue('orchardtest',{
    script:(s,id)=>({title:'试演',lines:[['xi','有空吗？']],choices:id==='end'?[]:[{label:'好啊',reply:[['xi','走吧。']]}]}),
    finish:(s,id,i)=>s.journal.push(id+'#'+i)
  })
  const n=s.journal.length
  startDialogue(s,'orchardtest:ask')
  advanceDialogue(s,'leave')
  assert.equal(s.journal.length,n)
  startDialogue(s,'orchardtest:ask')
  advanceDialogue(s,0)
  const restored=save(s)
  assert.equal(dialogueView(restored).chosen,true)
  advanceDialogue(restored,'fast')
  advanceDialogue(restored,'fast')
  assert.equal(restored.journal.length,n+1)
  assert.equal(restored.journal.at(-1),'ask#0')
  run(restored,'orchardtest:end')
  assert.equal(restored.journal.at(-1),'end#-1')
})
