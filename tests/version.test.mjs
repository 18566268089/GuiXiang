import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,writeFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {readVersion,checkVersion,nextNumber} from '../tools/version.mjs'

const lock=version=>({version,packages:{'':{version}}})
const entry=(version,text='补充回村路上的对话')=>
  '## '+version+' · 回村篇\n\n**2026-12-21 记录 · 待验收**\n\n### 本次更新\n\n- '+text+'\n\n### 存档与验收\n\n- 旧档续读\n'

test('实际游戏版本、锁文件和迭代记录相符',()=>{
  assert.ok(readVersion().version)
})

test('每段允许多位数，候选版本单独记，构建编号取所有记录的最大值',()=>{
  const version='0.12.103-rc.10'
  const notes=entry(version)+'| Build 12 | 内部试玩 |\n'+entry('0.12.9')+'| Build 5 | 交付 |\n'
  assert.deepEqual(checkVersion(version,lock(version),notes.replaceAll('\n','\r\n')),{version,recorded:12})
  assert.throws(()=>checkVersion(version,lock(version),notes+'| Build 5 | 重复 |\n'),/不重复/)
})

test('缺失版本号、空内容、占位文字、重复记录和不一致的清单都不能通过',()=>{
  const v='0.1.10',notes=entry(v),check=text=>checkVersion(v,lock(v),text)
  assert.throws(()=>check(entry('0.1.1')+'上次计划 '+v),/版本条目/)
  assert.throws(()=>check(notes+notes),/版本条目/)
  assert.throws(()=>check(notes.replace('2026-12-21','')),/日期和状态/)
  assert.throws(()=>check(entry(v,'')+entry('0.1.9')),/具体变化/)
  assert.throws(()=>check(entry(v,'待补充')),/具体变化/)
  assert.throws(()=>checkVersion(v,{...lock(v),version:'0.1.9'},notes),/package-lock/)
  assert.throws(()=>checkVersion(v,{...lock('0.1.9'),version:v},notes),/package-lock/)
  assert.throws(()=>checkVersion('0.01.2',lock('0.01.2'),entry('0.01.2')),/三段整数/)
})

test('本地重打包递增，清理产物后从已登记编号续编，损坏记录不能静默归零',async t=>{
  const folder=await mkdtemp(join(tmpdir(),'guixiang-build-'))
  t.after(()=>rm(folder,{recursive:true,force:true}))
  const file=join(folder,'build.json')
  assert.equal(nextNumber(0,file),1)
  assert.equal(nextNumber(12,file),13)
  await writeFile(file,JSON.stringify({build:15}))
  assert.equal(nextNumber(12,file),16)
  assert.equal(nextNumber(18,file),19)
  await writeFile(file,JSON.stringify({build:'15'}))
  assert.throws(()=>nextNumber(12,file),/构建编号无效/)
})
