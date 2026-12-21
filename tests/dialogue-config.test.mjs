import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {resolve,basename} from 'node:path'
import {build} from 'esbuild'
import {rows,get} from '../src/data/tables.mjs'
import {actorName} from '../src/data/actors.mjs'
import {dialogue} from '../src/systems/story/story.mjs'
import {activeLines,currentCue} from '../src/systems/story/conversations.mjs'
import {encodeProgress,restoreDialogue} from '../src/save/dialogue-save.mjs'
import {newGame,advance,currentLine} from '../src/core/state.mjs'
import {portraitStyle} from '../src/render/cast-portraits.mjs'
import {motion,castTiming} from '../src/data/animation.mjs'
import {frames} from '../src/render/cast-frames.mjs'

test('角色表的每一帧与图集对应，动作顺序、锚点和停留时间来自有序配置',()=>{
  for(const sheet of rows('castSheet')){
    assert.equal(frames[sheet.key].frames.length,sheet.columns*sheet.rows,sheet.key)
  }
  const indices=new Map()
  for(const pose of [...rows('castPose')].sort((a,b)=>a.order-b.order)){
    const actor=pose.actorId===null?'scene':get('actor',pose.actorId).key
    const key=actor+'/'+pose.key,index=indices.get(key)??0
    const sheet=get('castSheet',pose.sheetId).key
    const expected=[sheet,pose.frame,pose.anchor,pose.height]
    const limit=pose.seconds??pose.until
    if(limit!==null)expected.unshift(limit)
    assert.ok(frames[sheet].frames[pose.frame],key)
    const sequence=motion(pose.key,actor)
    assert.ok(Object.isFrozen(sequence)&&Object.isFrozen(sequence[index]))
    assert.deepEqual(sequence[index],expected,key)
    indices.set(key,index+1)
  }
})

test('选项按结果键写入两段独立回答，跨回答伪造的对白 ID 无法恢复',()=>{
  for(const key of ['teacher','request']){
    for(const answer of [0,1]){
      const s={...newGame(),talk:key}
      const index=dialogue[key](s).findIndex(row=>row[2])
      assert.ok(index>=0)
      s.line=index
      assert.equal(currentLine(s)[2].length,2)
      advance(s,2)
      assert.equal(s.line,index)
      advance(s,answer)
      assert.equal(s.line,index+1)
      if(key==='teacher')assert.equal(s.answer,answer)
      else assert.equal(s.trip.city,answer?'away':'truth')
      const raw=JSON.parse(encodeProgress(s))
      assert.equal(raw.dialogueId,activeLines(s)[s.line].id)
      const bad=structuredClone(raw)
      if(key==='teacher')bad.answer=1-answer
      else bad.trip.city=answer?'truth':'away'
      assert.equal(restoreDialogue(bad),false)
      assert.equal(restoreDialogue(raw),true)
      assert.deepEqual(raw,s)
    }
  }
})

test('三条接站路线、重访和番外分支保留各自的旧对白行号',()=>{
  const seen=new Set()
  for(const {key} of rows('dialogueSegment')){
    for(const day of [3,4,5])for(const flag of [false,true])for(const alt of [false,true]){
      const s={...newGame(),day,talk:key,met:alt,meetDay:2,answer:Number(alt),
        lastMeal:flag?day:0,minute:alt?1200:800,echo:flag,
        lastGift:['南瓜','萝卜','菜心'][day%3],walks:{seen:alt?[key]:[],rubber:flag}}
      Object.assign(s.trip,{stage:flag?'notice':'done',foot:flag?'ticket':'card',
        city:alt?'truth':'away',pickup:['chief','xu','self'][day%3],
        fried:alt,sale:flag?{goods:{菜心:1}}:null})
      const rendered=dialogue[key](s),active=activeLines(s)
      assert.ok(active.length>0,key)
      assert.equal(rendered.length,active.length)
      for(const [index,row] of active.entries()){
        assert.ok(!seen.has(row.id)||row===get('dialogueLine',row.id))
        seen.add(row.id)
        if(row.legacyLine!==null){
          const oldIndex=active.slice(0,index).filter(line=>line.legacyLine!==null).length
          assert.equal(row.legacyLine,oldIndex,key)
          const old={...s,line:oldIndex}
          if(key==='teacher'&&index<=active.findIndex(l=>l.text===null))old.answer=-1
          assert.ok(restoreDialogue(old),key)
          assert.equal(old.line,index,key)
        }
        assert.doesNotMatch(rendered[index][1],/\{\w+\}|undefined/)
        if(row.actorId!==null)assert.equal(rendered[index][0],get('actor',row.actorId).name)
      }
    }
  }
  assert.ok(seen.size>250)
})

// 只替换内存中的表，不改工作簿、生成物或玩家存档。
async function variant(){
  const plugin={name:'dialogue-edits',setup(builder){
    builder.onLoad({filter:/\.json$/},async({path})=>{
      const name=basename(path,'.json'),data=JSON.parse(await readFile(path,'utf8'))
      if(name==='manifest')data.tables.dialogueLine.rowCount++
      if(name==='actor')data.find(actor=>actor.key==='teacher').name='许老师'
      if(name==='farmRule')data[0].lessonCropId=1002
      if(name==='castTiming')data[0].nearRadius+=6
      if(name==='castPose'){
        for(const row of data)if(row.key==='work')row.seconds+=1
        data.reverse()
      }
      if(name==='dialogueLine'){
        const row=data.find(r=>r.cue==='reachBoat')
        data.push({...row,id:990001,text:'有人在池塘边。',step:1,cue:null,legacyLine:null})
        data.reverse()
      }
      if(name==='dialogueChoice')for(const option of data)option.position=3-option.position
      return {contents:JSON.stringify(data),loader:'json'}
    })
  }}
  const bundle=await build({stdin:{resolveDir:resolve(import.meta.dirname,'../src'),contents:`
    export {currentLine,advance} from './core/state.mjs'
    export {dialogue} from './systems/story/story.mjs'
    export {currentCue} from './systems/story/conversations.mjs'
    export {portraitStyle} from './render/cast-portraits.mjs'
    export {restoreDialogue} from './save/dialogue-save.mjs'
    export {motion,castTiming} from './data/animation.mjs'
  `},bundle:true,format:'esm',write:false,plugins:[plugin]})
  return import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
}

test('对白插句与次序变化后，新旧进度均映射到原节点，角色头像、动作和回答后果不变',async()=>{
  const next=await variant()
  assert.equal(next.castTiming.nearRadius,castTiming.nearRadius+6)
  for(const [index,[seconds,...pose]] of motion('work','teacher').entries()){
    assert.deepEqual(next.motion('work','teacher')[index],[seconds+1,...pose])
  }
  const s={...newGame(),talk:'teacher'}
  assert.equal(currentCue(s),'reachBoat')
  for(const saved of [structuredClone(s),JSON.parse(encodeProgress(s))]){
    assert.equal(next.restoreDialogue(saved),true)
    assert.equal(saved.line,1)
    assert.equal(next.currentCue(saved),'reachBoat')
    assert.equal(next.currentLine(saved)[1],currentLine(s)[1])
    next.advance(saved)
    assert.equal(next.currentLine(saved)[0],'许老师')
    assert.equal(next.portraitStyle('许老师'),portraitStyle(actorName('teacher')))
    saved.line=next.dialogue.teacher(saved).findIndex(row=>row[2])
    next.advance(saved,0)
    assert.equal(saved.answer,1)
  }
  assert.match(next.dialogue.taught(s)[0][1],/2 晚/)
})
