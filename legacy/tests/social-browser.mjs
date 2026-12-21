// 用独立的临时浏览器档，在实际发布页还原晚间拜访与一家人的早晨。
// 只在加载场景前注入经 encode 校验的起始档。交谈、花费、选择、读档全走游戏 UI。
import {chromium} from 'playwright-core'
import {existsSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {create} from '../engine.mjs'
import {socialConfig} from '../social-data.mjs'
import {read,encode} from '../storage.mjs'
import {dialogueState} from '../dialogue.mjs'
import {initJourney} from '../lanes.mjs'
import {crowd} from '../walk.mjs'
import {current,finishTalk} from '../tools/first-walk.mjs'

const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
const browser=await chromium.launch({headless:true,executablePath})
const url=process.env.TEST_URL||pathToFileURL(resolve('dist/归乡.html')).href
const page=await browser.newPage({viewport:{width:1366,height:768}})
page.setDefaultTimeout(7600)
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
page.on('console',m=>{if(m.type()==='error')console.error(m.text())})
const opt=text=>page.locator('.option:visible').filter({hasText:text}).first().click()
const cmd=id=>page.locator('[data-cmd="'+id+'"]:visible').first().click()
async function openRoom(room){
  const state=create('小砚','free')
  dialogueState(state,true).auto=false
  state.walk={room,x:402,y:360,dir:'up',ride:false}
  state.minute=room==='home'?420:1200
  initJourney(state,false)
  const a=state.social
  if(room==='home'){
    Object.assign(a,{partner:'lan',married:true,dates:4,since:0,wed:0,
      children:[{name:'小禾',age:6,day:0,parent:'lan'}]})
    a.byId.lan.bond=90
  }
  const npc=crowd(state).find(p=>p.id==='lan')
  assert.equal(npc.room,room)
  state.walk.x=npc.x;state.walk.y=npc.y+18
  const packet=read()
  packet.slots[0]=state
  await page.goto(url)
  await page.evaluate(raw=>localStorage.setItem('liuxi-v1',raw),encode(packet))
  await page.reload()
  await cmd('continue')
  await page.locator('#hot').filter({hasText:'沈岚'}).waitFor()
  await page.keyboard.press('e')
  await page.locator('.storyCard').waitFor()
  assert.equal((await current(page)).dialogue.pending.key,'npc:lan')
}
try{
  await openRoom('house_lan')
  await finishTalk(page,2)
  const visit=await current(page)
  assert.equal(visit.social.byId.lan.days,1)
  assert.equal(visit.minute,1220)
  await openRoom('home')
  await page.locator('[data-tale=social]').click()
  await opt('一起过日子')
  await finishTalk(page,2)
  assert.equal((await current(page)).social.homeLife.ritual,'walk')
  await cmd('social')
  await opt('家人和旧时光')
  await opt('陪陪小禾')
  await page.keyboard.press('f')
  await page.keyboard.press('1')
  await page.reload()
  await cmd('continue')
  await finishTalk(page)
  const restored=await current(page)
  assert.equal(restored.social.children[0].choices[2],0)
  assert.equal(restored.minute,420+2*socialConfig.family.time)
  assert.equal(restored.social.byId.lan.days,1)
  assert.deepEqual(errors,[])
  console.log('沈岚家夜访、婚后老宅相伴、孩子画画中读档、单次结算通过')
}finally{await browser.close()}
