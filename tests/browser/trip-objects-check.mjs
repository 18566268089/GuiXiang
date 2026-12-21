// 从项目根目录执行 node tests/browser/trip-objects-check.mjs。真实浏览器单独检查互动道具。
import assert from 'node:assert/strict'
import {readFile,mkdir} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
const script=(await build({stdin:{contents:"export {mountTripObject} from './src/ui/trip-objects.mjs';export {img} from './src/shared/artwork.mjs'",resolveDir:process.cwd()},write:false,bundle:true,format:'iife',globalName:'trip'})).outputFiles[0].text
const styles=await Promise.all(['style','paper','trip-objects'].map(n=>readFile('src/ui/styles/'+n+'.css','utf8')))
const assets={}
for(const name of ['materials','activities','rooms','furniture','castFaces']){
  assets[name]='data:image/webp;base64,'+(await readFile('assets/atlas/'+name+'.webp')).toString('base64')
}
await mkdir('qa',{recursive:true})
const browser=await chromium.launch({headless:true,executablePath})
const errors=[]
try{
  const p=await browser.newPage({viewport:{width:1366,height:768},hasTouch:true,isMobile:true})
  p.setDefaultTimeout(4200)
  p.on('pageerror',e=>errors.push(e.message))
  await p.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><style>'+styles.join('\n')+'</style><div id="overlay"></div>')
  await p.addScriptTag({content:script})
  await p.evaluate(async assets=>{
    const layer=document.querySelector('#overlay')
    await Promise.all(Object.entries(assets).map(async([key,url])=>{
      const img=trip.img[key]=new Image()
      img.src=url
      await img.decode()
      document.body.style.setProperty('--'+key,'url("'+url+'")')
    }))
    document.body.style.background='center / cover var(--rooms)'
    window.results=[]
    window.mount=(kind,reduced,chiefPhone,xuPhone)=>{
      const s={trip:{chiefPhone,xuPhone}}
      const before=JSON.stringify(s)
      function finish(key){
        if(JSON.stringify(s)!==before)throw new Error('物件修改了存档')
        results.push(key)
      }
      trip.mountTripObject(layer,kind,s,{done:r=>finish(r||'done'),close:()=>finish('cancel'),reduced})
    }
  },assets)
  const card=p.locator('#trip-object')
  const mount=(kind,reduced=true,chief=true,xu=true)=>p.evaluate(xs=>mount(...xs),[kind,reduced,chief,xu])
  const tap=id=>p.locator('[data-piece="'+id+'"]').tap()
  const win=async(value='done')=>{
    await card.waitFor({state:'detached'})
    assert.deepEqual(await p.evaluate(()=>results.splice(0)),[value])
    assert.deepEqual(errors,[])
  }
  const key=k=>p.keyboard.press(k)
  const loadStep=n=>p.waitForSelector('#trip-object[data-step="'+n+'"]')
  const advance=async()=>p.locator('.trip-advance').click()
  const shot=name=>p.screenshot({path:'qa/trip-object-'+name+'-'+p.viewportSize().width+'.jpg',quality:90})
  const dims=(width,height)=>p.setViewportSize({width,height})
  const kinds=['pole','cargo','slips','phone','unbox','fold']
  for(const [w,h] of [[320,568],[390,844],[568,320],[667,375],[844,390],[1024,720],[1366,768]]){
    await dims(w,h)
    for(const kind of kinds){
      await mount(kind)
      assert.ok(await card.evaluate(el=>el.scrollHeight<=el.clientHeight+2&&el.scrollWidth<=el.clientWidth+2),kind+' 画面溢出 '+w)
      if([390,1366,568].includes(w))await shot(kind)
      await key('Escape');await win('cancel')
    }
  }
  for(const [kind,n] of Object.entries({pole:2,cargo:1,slips:2,unbox:5,fold:6,phone:1})){
    await mount(kind,false)
    for(let i=0;i<n;i++){
      await loadStep(i)
      if(i>0)await shot(kind+'-'+i)
      await key('e')
    }
    await win(kind==='phone'?'self':kind==='fold'?'ticket':'done')
  }
  await dims(390,844)
  for(const [chief,xu] of [[true,true],[true,false],[false,true],[false,false]]){
    await mount('phone',true,chief,xu)
    assert.equal(await p.locator('[data-piece]').count(),1+Number(chief)+Number(xu))
    const contacts=await p.locator('[data-piece] i').evaluateAll(nodes=>nodes.map(el=>{
      const css=getComputedStyle(el)
      return [el.parentElement.dataset.piece,css.backgroundPosition,css.backgroundSize,css.backgroundImage!=='none',el.offsetWidth===el.offsetHeight]
    }))
    assert.deepEqual(contacts,[
      chief&&['chief','100% 0%','400% 300%',true,true],
      xu&&['xu','0% 50%','400% 300%',true,true]
    ].filter(Boolean))
    const target=xu?'xu':chief?'chief':'self'
    await tap(target);await win(target)
  }
  await mount('phone')
  await key('ArrowLeft');await key('Enter');await win('chief')
  await mount('fold')
  await tap('paper');await tap('shim');await tap('switch');await win('paper')
  await mount('slips')
  await tap('skip');await win()
  await mount('cargo');await tap('umbrella');await tap('leaf')
  await tap('cargo');await win()
  await mount('unbox')
  for(const id of ['right','left','wool','lamp','switch'])await tap(id)
  await win()
  const cdp=await p.context().newCDPSession(p)
  async function drag(id,dx,dy){
    const b=await p.locator('[data-piece="'+id+'"]').boundingBox(),board=await p.locator('.trip-view').boundingBox()
    const pt=t=>({x:b.x+b.width*.5+dx*t*board.width/800,y:b.y+b.height*.5+dy*t*board.height/480})
    const fire=(type,t)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:t==null?[]:[pt(t)]})
    await fire('touchStart',0)
    for(const t of [.25,.55,.8,1])await fire('touchMove',t)
    await fire('touchEnd',null)
  }
  await mount('pole',false)
  await drag('push',-180,0);await loadStep(0)
  await drag('push',170,-90);await loadStep(1)
  await dims(568,320)
  await drag('pull',-185,99);await win()
  await mount('slips');await drag('slide',0,-138);await tap('return');await win()
  await mount('fold',false);await tap('ticket')
  for(const [i,[x,y]] of [[167,0],[0,116],[100,0]].entries()){
    await drag('crease',x,y);await loadStep(i+2)
  }
  await drag('shim',259,0);await loadStep(5)
  await advance();await win('ticket')
  await mount('pole',false);await tap('push')
  await p.locator('.trip-close').tap()
  await win('cancel')
  await p.waitForTimeout(300)
  assert.deepEqual(await p.evaluate(()=>results),[])
  assert.deepEqual(errors,[])
  console.log('六种道具，七种视口，键盘、手机点按与拖动、转屏、取消、三种接站与两种垫脚均通过。')
}finally{await browser.close()}
