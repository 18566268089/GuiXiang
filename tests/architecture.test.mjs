import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {build} from 'esbuild'
import {webFile,webPath} from '../tools/web-files.mjs'
import {get,rows,related,contentVersion} from '../src/data/tables.mjs'
import {createSlots} from '../src/platform/web-save.mjs'
import {newGame,restore} from '../src/core/state.mjs'

async function graph(entry){
  const result=await build({entryPoints:[entry],bundle:true,write:false,metafile:true,target:'es2021',format:'iife'})
  return Object.keys(result.metafile.inputs)
}
test('新版入口完全独立，核心逻辑和数据层可在没有画面及浏览器的环境中运行',async()=>{
  const main=await graph('src/main.mjs')
  for(const path of main){
    assert.match(path,/^(src|config\/generated)\//)
    assert.ok(await webFile('/'+path),path)
  }
  for(const path of await graph('src/core/commands.mjs')){
    assert.match(path,/^(src\/(core|data|systems|save|world)|config\/generated)\//)
    assert.notEqual(path,'src/world/world.mjs')
  }
  for(const path of await graph('src/data/data.mjs'))assert.match(path,/^(src\/data|config\/generated)\//)
})

test('两个开发入口各自提供所需资源，不暴露源码表、备份或测试文件',async()=>{
  for(const legacy of [false,true]){
    const index=await webFile('/',legacy)
    const html=index.body.toString('utf8')
    const links=Array.from(html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g),m=>m[1])
    assert.ok(links.length)
    for(const link of [...links,'main.mjs']){
      const file=await webFile((legacy?'/':'/src/')+link,legacy)
      assert.ok(file?.body.length,link)
    }
    for(const path of ['/config/excel/物品配置.xlsx','/config/schema/tables.json','/src/../legacy/main.mjs','/backups/data.zip','/tests/browser/control-check.mjs','/qa/save.json'])
      assert.equal(webPath(path,legacy),undefined)
    assert.ok(await webFile('/art/cover.webp',legacy))
  }
  assert.equal(webPath('/legacy/main.mjs'),undefined)
  assert.equal(webPath('/src/main.mjs',true),undefined)
})

test('配置按主键和关联键只读查询。错表、错键和漏记录明确报错',async()=>{
  const manifest=JSON.parse(await readFile('config/generated/manifest.json','utf8'))
  assert.equal(contentVersion,manifest.contentVersion)
  for(const [name,meta] of Object.entries(manifest.tables)){
    const list=rows(name)
    assert.ok(Object.isFrozen(list))
    assert.equal(list.length,meta.rowCount)
    for(const record of list){
      assert.ok(Object.isFrozen(record))
      assert.equal(get(name,record.id),record)
    }
  }
  assert.ok(Object.isFrozen(related('rewardLine','rewardId',3001)))
  assert.throws(()=>get('item',-1),/item\/-1/)
  assert.throws(()=>rows('typo'),/typo/)
  assert.throws(()=>related('rewardLine','typo',3001),/typo/)
})

test('浏览器存档适配器隔离 GM，损坏导入和存储禁用时保留当前会话',async()=>{
  const values=new Map()
  const storage=()=>({getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value)})
  const slots=createSlots('user','gm',restore,storage)
  const game=newGame(),gm={...game,cash:game.cash+10}
  assert.equal(slots.hasSave,false)
  assert.equal(slots.write(game),true)
  assert.equal(slots.write(gm,true),true)
  const reload=createSlots('user','gm',restore,storage)
  reload.load()
  assert.equal(reload.read().cash,game.cash)
  assert.equal(reload.read(true).cash,gm.cash)
  assert.equal(await reload.importFile(new Blob(['broken'])),null)
  assert.equal(await reload.importFile(new Blob(['x'.repeat(200001)])),null)
  const blocked=createSlots('user','gm',restore,()=>{throw Error('disabled')})
  blocked.load()
  assert.equal(blocked.write(game),false)
  assert.deepEqual(blocked.read(),reload.read())
})
