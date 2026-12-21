// 运行 node legacy/tests/districts-browser.mjs 检查最新源文件。可设 TEST_URL 为正式包的 file: 地址。
// 默认只拦截本浏览器内的资源请求，以开发源文件返回页面和图片，不启动网络服务。
import {chromium} from 'playwright-core'
import fs from 'node:fs'
import {build} from 'esbuild'
import {create} from '../engine.mjs'
import {read,encode,decode} from '../storage.mjs'
import {lanes,roomDistrict,nearSite,districtNames} from '../lanes.mjs'
import {dialogueState} from '../dialogue.mjs'
import {start} from '../terrain.mjs'
import assert from 'node:assert/strict'
const url=process.env.TEST_URL||'http://localhost:45679/index.html'
fs.mkdirSync('qa',{recursive:true})
const script=process.env.TEST_URL?'':(await build({entryPoints:['legacy/main.mjs'],bundle:true,write:false,format:'iife'})).outputFiles[0].text
const exe=['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(x=>fs.existsSync(x))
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
  const snap=async k=>{await page.waitForTimeout(240);await page.screenshot({path:'qa/travel-'+k+'-'+width+'.jpg',quality:90})}
  await page.goto(url)
  const rooms=mobile?['home','cinema']:['home','cinema','pottery','house_qiao','greenhouse','attic','studio','sail','nursery','theatre']
  const targets=mobile?['alley','pond','island']:['alley','pond','orchard','willow','kiln','terrace','valley','coast','county','island']
  for(const scene of [...rooms,...targets]){
   const room=rooms.includes(scene)?scene:'',area=room?roomDistrict[room]:scene
   const s=create('小雨','free')
   dialogueState(s,true);s.place=nearSite(area)
   const a=lanes[area],spot=a.objects.find(o=>o.type==='visit')
   const [x,y]=room?[400,350]:[spot.x,spot.y+30]
   s.walk={...start(),area,x,y,room}
   s.journey={visited:Object.keys(districtNames),paused:false,moved:true,harvested:true,goal:null}
   const data=read();data.slots[0]=s
   s.town.works={attic:true,studio:true,greenhouse:true}
   const raw=encode(data);decode(raw)
   await page.evaluate(str=>localStorage.setItem('liuxi-v1',str),raw)
   await page.reload()
   await click('[data-cmd=continue]')
   await page.locator('#root.game:not(.blocked)').waitFor()
   await snap(scene)
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('liuxi-v1')).slots[0].walk.room),room)
   if(room==='home'){
    await click('[data-cmd=map]')
    await snap('map')
    const numbers=await page.evaluate(()=>[document.querySelectorAll('[data-where]').length,document.querySelectorAll('[data-room]').length])
    assert.deepEqual(numbers,[23,55])
    const conflicts=await page.evaluate(()=>{
     const pins=[...document.querySelectorAll('[data-where]')].map(el=>el.getBoundingClientRect())
     return pins.some((a,i)=>pins.some((b,j)=>i<j&&a.right>b.left&&a.left<b.right&&a.top<b.bottom&&a.bottom>b.top))
    })
    assert.equal(conflicts,false,'地图地点按钮发生重叠')
    const target=page.locator('summary').filter({hasText:'清河县城'})
    if(mobile)await target.tap()
    else await target.click()
    await click('[data-room=cinema]')
    await page.locator('#root.game:not(.blocked)').waitFor()
    const goal=await page.evaluate(()=>JSON.parse(localStorage.getItem('liuxi-v1')).slots[0].journey.goal)
    assert.equal(goal.id,'room:cinema')
    await click('[data-cmd=map]')
    await click('[data-where=pond]')
    const next=await page.evaluate(()=>JSON.parse(localStorage.getItem('liuxi-v1')).slots[0].journey.goal)
    assert.equal(next.area,'pond')
   }else if(!room){
    if(mobile)await click('.touch-action[data-cmd=interact]')
    else await page.keyboard.press('e')
    await page.locator('#layer:not([hidden])').waitFor()
    const field=page.locator('#field.visit')
    const title=await field.getAttribute('aria-label')
    console.log(width,scene,title)
    assert.equal(title,districtNames[scene])
    assert.equal((await field.locator('h2').innerText()).split(' · ')[0],title)
    assert.ok(await field.locator('.fieldObject .fieldStill').count()>0,'到访后能看见当地的实物')
    await click('[data-cmd=close]')
   }
   await page.goto(url)
  }
  assert.deepEqual(errors,[])
  await page.close()
 }
}finally{await b.close()}
