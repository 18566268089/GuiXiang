// 对指定存档做回访截图，检查真实场景里人物、家具、物件与 HUD 的遮挡。
// node legacy/tests/supper-scenes.mjs  默认读本地开发源，设置 TEST_URL 可复查打包结果。
import {chromium} from 'playwright-core'
import fs from 'node:fs'
import {build} from 'esbuild'
import {create} from '../engine.mjs'
import {read,encode,decode} from '../storage.mjs'
import {nearSite} from '../lanes.mjs'
import {dialogueState} from '../dialogue.mjs'
import {start} from '../terrain.mjs'
import assert from 'node:assert/strict'
import {threadMorning} from '../thread.mjs'
import {firstSupper} from '../homecoming.mjs'
const url=process.env.TEST_URL||'http://localhost:45679/index.html'
const script=process.env.TEST_URL?'':(await build({entryPoints:['legacy/main.mjs'],bundle:true,write:false,format:'iife'})).outputFiles[0].text
const exe=process.env.CHROME_PATH||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium','/usr/bin/google-chrome'].find(x=>fs.existsSync(x))
const b=await chromium.launch({headless:true,executablePath:exe})
try {
 for(const [width,height] of [[1250,750],[360,812]]){
  const mobile=width<=700
  const page=await b.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile})
  const errors=[]
  page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error')console.log(m.text())})
  if(!process.env.TEST_URL)await page.route('**/*',route=>{
   const rel=new URL(route.request().url()).pathname.slice(1)
   const file=rel.startsWith('art/')?'assets/atlas/'+rel.slice(4):'legacy/'+rel
   if(rel==='main.mjs')return route.fulfill({body:script,contentType:'application/javascript'})
   if(rel==='index.html'||/^(?:[a-z-]+\.css|art\/[a-zA-Z0-9]+\.webp)$/.test(rel)&&fs.existsSync(file))return route.fulfill({path:file})
   return route.abort()
  })
  page.setDefaultTimeout(5000)
  const click=async query=>mobile?page.locator(query).tap():page.locator(query).click()
  const snap=async k=>{await page.waitForTimeout(240);await page.screenshot({path:'qa/supper-world-'+k+'-'+width+'.jpg',quality:90})}
  await page.goto(url)
  const rows=[
   ['waiting','home','home',355,423],
   ['carry','home','home',480,291],
   ['wash','home','home',330,360],
   ['alone','home','home',355,423],
   ['shared','home','home',400,427],
   ['print','home','',540,804],
   ...mobile?[]:[
    ['return','home','',543,804],['homeDesk','home','home',347,385],['river','river','',550,597],
    ['station','station','',961,512],['market','market','',505,582],['street','street','',616,585],
    ['farm','farm','',926,597],['tea','tea','',748,621],['roomTea','tea','tea',400,347],
    ['dye','dye','',559,595],['school','school','',538,494],['post','post','',700,754]
   ]
  ]
  for(const [scene,area,room,x,y] of rows){
   const s=create('小雨','life',{},17)
   dialogueState(s,false)
   Object.assign(s.dialogue,{opening:true,gate:true,photo:'tree',photoDay:0})
   const meal=['waiting','carry','wash','alone','shared'].includes(scene)?scene:'returned'
   const walk=({print:'bag',station:'station',homeDesk:'private'})[scene]||''
   const seat=scene==='homeDesk'?'later':scene==='return'?'keep':''
   s.supper={...firstSupper(),meal,seat,walk,walkDay:walk?0:-1}
   s.place=nearSite(area)
   s.stageIndex=({dye:1,tea:2,school:3,post:4})[scene]||0
   s.days=s.stageIndex*12+(meal==='returned'||meal==='alone'?1:0)
   s.walk={...start(),area,x,y,room}
   s.journey={visited:[...new Set(['station','home',area])],paused:false,moved:true,harvested:true,goal:null}
   threadMorning(s)
   if(['street','farm','tea','roomTea','station'].includes(scene)){
    s.arcs={}
    for(const id of ['garden','inn','food','craft','flower']){
     s.business.shops[id]={level:0,received:0,paid:0,served:0,count:1,auto:false}
     s.arcs[id]={phase:'letter',day:0,index:0,first:0,dates:[[0,510]]}
    }
    s.business.shops.food.scene={yanVisits:1,box:true}
    s.business.shops.inn.room={left:1,cash:0,tea:false}
   }
   if(scene==='market'||scene==='station')Object.assign(s.thread,{trial:'cover',away:scene==='market'?1:0,stall:'closed'})
   if(scene==='tea'||scene==='street')Object.assign(s.thread,{dinner:'promise',due:s.days})
   if(scene==='dye')s.thread.key='shared'
   if(scene==='school')s.thread.bowl='use'
   if(scene==='post')s.thread.deliveryDay=s.days
   const data=read();data.slots[0]=s
   const raw=encode(data);decode(raw)
   await page.evaluate(str=>localStorage.setItem('liuxi-v1',str),raw)
   await page.reload()
   await click('[data-cmd=continue]')
   await page.locator('#root.game:not(.blocked)').waitFor()
   await snap(scene)
   const walkAfter=await page.evaluate(()=>JSON.parse(localStorage.getItem('liuxi-v1')).slots[0].walk)
   assert.equal(walkAfter.room,room)
   assert.equal(walkAfter.area,area)
   console.log(width,scene)
   await page.goto(url)
  }
  assert.deepEqual(errors,[])
  await page.close()
 }
}finally{await b.close()}
