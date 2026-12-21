// 从正常游戏操作生成第三天试玩档，再通过正式入口检查两份离线包。
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {saveKey,materials} from '../../src/data/data.mjs'
import {advance,act,doWork,newGame,sleep,restore} from '../../src/core/state.mjs'
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(x=>x&&existsSync(x))
const browser=await chromium.launch({headless:true,executablePath})
function sample(){
  const s=newGame()
  const finish=()=>{while(s.talk)advance(s,1)}
  const play=(...ids)=>ids.forEach(id=>{act(s,id);finish()})
  finish()
  play('go-home','chief','go-hill',...materials,'go-home','go-room')
  doWork(s,'repair');finish();doWork(s,'cook');finish()
  play('bed','go-home','go-farm','plot0','plot0','plot0','go-home','go-center','go-home','go-room')
  sleep(s)
  play('go-home','go-farm')
  assert.equal(s.plots[0].stage,'ripe')
  assert.deepEqual(restore(JSON.stringify(s)),s)
  return JSON.stringify(s)
}
const sampleFile='qa/回来的车·第三天清晨.json'
await mkdir('qa',{recursive:true})
await writeFile(sampleFile,sample())
async function run(touch){
  const width=touch?390:1366,height=touch?844:768
  const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,offline:true})
  const errors=[]
  p.setDefaultTimeout(12500)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('requestfailed',r=>errors.push(r.url().slice(0,88)))
  const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey)
  const hit=sel=>p.locator(sel)[touch?'tap':'click']()
  const press=()=>p.keyboard.press('e')
  const shoot=async kind=>{
    await p.waitForTimeout(340)
    await p.screenshot({path:'qa/village-trip-'+kind+'-'+width+'.jpg',quality:91})
  }
  const wait=(key,value)=>p.waitForFunction(([k,key,value])=>{
    const data=JSON.parse(localStorage.getItem(k))
    return (data?.[key]??data?.trip[key])===value
  },[saveKey,key,value])
  async function guide(key,value){
    await hit('#guide')
    await wait(key,value)
  }
  async function talk(name,choice=0){
    await wait('talk',name)
    await p.waitForSelector('#talk')
    for(let i=0;i<36;i++){
      const state=await read()
      if(state.talk!==name)return
      assert.ok(restore(JSON.stringify(state)),name+' '+state.line)
      if(await p.locator('.answers button').count()){
        await shoot('choice')
        await hit('.answers button:'+(choice?'last-child':'first-child'))
      }else{
        if(name==='lit'&&state.line===4)await shoot('window')
        if(touch)await p.touchscreen.tap(185,633)
        else await press()
      }
    }
    throw Error('对白未能结束 '+name)
  }
  const point=id=>hit('[data-point="'+id+'"]')
  async function object(kind,choice){
    const root='#trip-object[data-kind='+kind+']'
    await p.waitForSelector(root)
    await shoot(kind)
    for(let i=0;i<9;i++){
      if(!(await p.locator(root).count()))break
      if(!i&&choice)await hit(root+' [data-piece='+choice+']')
      else if(touch)await hit(root+' .trip-advance')
      else await press()
      await p.waitForTimeout(425)
    }
    assert.equal((await read()).trip.pending,'',kind)
  }
  async function resume(){
    await p.reload()
    await hit('[data-do=continue]')
  }
  try{
    await p.goto(pathToFileURL(resolve(touch?'dist/归乡·新版手机.html':'dist/归乡·新版.html')).href)
    await p.waitForSelector('[data-do=start]')
    await p.setInputFiles('#file',sampleFile)
    await wait('zone','farm')
    if(!touch)await p.keyboard.press('Shift')
    await guide('talk','first')
    await talk('first')
    await talk('kettle')
    await point('chief');await talk('chiefCall')
    await hit('[data-do=bag]');await hit('[data-pocket=food]');await hit('[data-good=菜心]')
    await hit('#satchel [data-do=pack-crate]');await hit('.crate [data-do=pack]');await hit('.crate .primary')
    await guide('zone','home')
    await guide('zone','center')
    await guide('talk','echo');await talk('echo')
    await guide('talk','rod');await talk('rod')
    await object('pole')
    await talk('wet')
    await guide('zone','home');await guide('zone','room')
    await hit('#guide');await hit('[data-do=yes]');await talk('notice')
    await wait('day',4)
    const before=await read()
    assert.equal(before.paid,4)
    await hit('[data-do=bag]');await hit('[data-pocket=craft]');await hit('[data-good=托运单]')
    await shoot('note');await hit('#satchel .packClose')
    await guide('zone','home');await guide('zone','station')
    await guide('talk','outward');await talk('outward')
    await wait('zone','town')
    await shoot('town')
    await hit('[data-do=map]');await shoot('map');await hit('.map .round')
    await guide('pending','cargo')
    await hit('.trip-close')
    await guide('pending','cargo')
    await object('cargo','cargo');await talk('parcel')
    await guide('talk','request');await talk('request',Number(touch))
    await wait('pending','slips')
    await resume()
    await object('slips');await talk('address')
    assert.equal((await read()).trip.city,touch?'away':'truth')
    assert.equal((await read()).answer,1)
    await guide('talk','kitchenVisit');await talk('kitchenVisit')
    await guide('pending','ledger');await shoot('ledger')
    await hit('[data-do=match]');await talk('ledger')
    await guide('talk','returning');await talk('returning')
    await object('phone',touch?'xu':'chief')
    await talk('call');await talk('reunion')
    await shoot('pickup')
    await guide('talk','walkHome');await talk('walkHome')
    await guide('zone','room');await guide('pending','unbox')
    await object('unbox');await talk('light')
    await object('fold',touch?'paper':'ticket');await talk('lit')
    await wait('stage','done')
    await shoot('room')
    const state=await read()
    assert.equal(state.day,4);assert.equal(state.zone,'room')
    assert.equal(state.trip.foot,touch?'paper':'ticket')
    assert.equal(state.trip.pickup,touch?'xu':'chief')
    assert.equal(state.cash,before.cash)
    if(!touch){
      const resume=structuredClone(state)
      sleep(resume)
      assert.equal(resume.day,5)
      assert.deepEqual(restore(JSON.stringify(resume)),resume)
      await writeFile('qa/柳溪镇·第五天清晨.json',JSON.stringify(resume))
    }
    await resume()
    await point('lamp');await shoot('lamp')
    await hit('[data-do=light][data-key=switch]')
    assert.equal((await read()).trip.light,false)
    if(!touch){
      await hit('[data-do=light][data-key=take]')
      await hit('.trip-light .round')
      await hit('[data-do=bag]');await hit('[data-pocket=craft]')
      assert.equal(await p.locator('[data-good=车票]').count(),1)
    }
    assert.deepEqual(errors,[])
    console.log(width,'离线首收、捞船、通知、行包房、票据、过秤簿、接站、拆箱、点灯和续玩通过')
  }catch(e){
    const state=await read()
    console.error(width,state?.day,state?.zone,state?.talk,state?.trip,errors,(await p.locator('body').innerText()).slice(0,250))
    await shoot('error')
    throw e
  }finally{await p.close()}
}
try{
 const results=await Promise.allSettled([run(false),run(true)])
 for(const r of results)if(r.status==='rejected')throw r.reason
}finally{await browser.close()}
