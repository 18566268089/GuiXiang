import {build} from 'esbuild'
import {basename,resolve} from 'node:path'
import {readFile} from 'node:fs/promises'
import test from 'node:test'
import assert from 'node:assert/strict'
import {rows} from '../src/data/tables.mjs'
import {feedback} from '../src/data/feedback.mjs'

test('每条操作反馈均有参数声明并能安全填入实际文本',async()=>{
  const contract=JSON.parse(await readFile(new URL('../config/schema/feedback.json',import.meta.url)))
  assert.deepEqual(rows('feedback').map(row=>row.key).sort(),Object.keys(contract).sort())
  for(const [key,slots] of Object.entries(contract)){
    const text=feedback(key,Object.fromEntries(slots.map(k=>[k,1])))
    assert.ok(text&&!/[{}]/.test(text),key)
  }
  assert.throws(()=>feedback('planted',{}),/crop/)
})

// 模拟策划调整开局、快捷键、回礼和一道多食材菜谱。整批替换只发生在内存中。
async function trial(){
  const fixture={name:'content-changes',setup(builder){
    builder.onLoad({filter:/[.]json$/},async({path})=>{
      const key=basename(path,'.json'),list=JSON.parse(await readFile(path,'utf8'))
      if(key==='manifest')list.tables.ingredient.rowCount++
      if(key==='opening')Object.assign(list[0],{cash:672,mood:45,seasonDays:5,fairDay:4})
      if(key==='clockRule')list[0].dayStart=440
      if(key==='hotkey')list.find(r=>r.key==='map').shortcut='Z'
      if(key==='rewardLine')list.find(r=>r.id===3105).amount=4
      if(key==='ingredient'){
        list.find(r=>r.recipeId===2).amount=2
        list.push({id:9,recipeId:2,itemId:2002,belongingId:null,amount:1})
      }
      if(key==='recipe')list.find(r=>r.id===2).label='萝卜炒{主料}'
      if(key==='feedback')list.find(r=>r.key==='ate').text='盛了一盘{dish}。'
      return {contents:JSON.stringify(list),loader:'json'}
    })
  }}
  const result=await build({stdin:{resolveDir:resolve(import.meta.dirname,'../src'),contents:`
    export * from './core/state.mjs'
    export {dateOf} from './systems/life/life.mjs'
    export {shortcuts,helpPage} from './ui/hud.mjs'
    export {available} from './systems/cooking/recipes.mjs'
  `},bundle:true,format:'esm',plugins:[fixture],write:false})
  return import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
}

test('配置改动传到开局、日历、键盘帮助和许老师的回礼，重复交谈不重复发放',async()=>{
  const {newGame,dateOf,act,shortcuts,helpPage}=await trial()
  const s=newGame()
  assert.deepEqual([s.cash,s.mood,s.minute],[672,45,440])
  assert.equal(dateOf({day:4}).fair,'纸鸢会')
  assert.equal(dateOf({day:6}).season,'夏')
  assert.equal(shortcuts.z,'map')
  assert.equal(shortcuts.m,undefined)
  assert.match(helpPage(),/<kbd>Z<[/]kbd>地图/)
  Object.assign(s,{day:4,zone:'center',phase:'free',talk:'',met:true,echo:true,giftDay:3,lastGift:'菜心'})
  act(s,'teacher')
  assert.equal(s.seeds.南瓜,4)
  assert.equal(s.replied,true)
  s.talk=''
  act(s,'teacher')
  assert.equal(s.seeds.南瓜,4)
})

test('多食材菜谱缺料不扣库存，齐全后按表扣料一次并显示配置的菜名和反馈',async()=>{
  const {newGame,available,useItem}=await trial()
  const s=newGame()
  Object.assign(s,{day:3,zone:'room',phase:'free',talk:''})
  s.produce.菜心=3
  assert.match(available(s,'菜心'),/萝卜/)
  assert.equal(useItem(s,'meal','菜心'),undefined)
  assert.equal(s.produce.菜心,3)
  s.produce.萝卜=2
  assert.equal(useItem(s,'meal','菜心'),'盛了一盘萝卜炒菜心。')
  assert.deepEqual([s.produce.菜心,s.produce.萝卜],[1,1])
  assert.equal(useItem(s,'meal','菜心'),undefined)
  assert.deepEqual([s.produce.菜心,s.produce.萝卜],[1,1])
})
