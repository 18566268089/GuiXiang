// 从项目根目录运行 node tests/browser/town-map-check.mjs，单独检查镇图与各区地点。
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {chromium} from 'playwright-core'
import {panel} from '../../src/ui/paper.mjs'
import {pointArea} from '../../src/systems/travel/town-walk.mjs'
import {scenes} from '../../src/world/geography.mjs'

const read=file=>readFileSync(new URL('../../src/'+file,import.meta.url),'utf8')
const styles=[...read('index.html').matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(m=>read(m[1])).join('\n')
const stops={
  town:['parcel','noodles','market','go-station','seedShop'],street:['hardware','tailor','tea','ownShop'],
  wharf:['ferry','pier','cargoShed'],school:['bell','books','mail']
}
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(f=>f&&existsSync(f))
const browser=await chromium.launch({executablePath,headless:true})
try{
  const page=await browser.newPage({hasTouch:true,isMobile:true})
  await page.setContent(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
    <style>${styles}</style><section id="overlay"></section>`)
  const seen=['hardware','pier','mail']
  const widths=[[320,568],[390,844],[568,320],[844,390],[1024,690],[1280,720],[1440,900]]
  for(const [width,height] of widths){
    await page.setViewportSize({width,height})
    for(const [zone,selected,stage] of [['town','street','notice'],['town','street','done'],
      ['street','wharf','done'],['wharf','school','done'],['school','town','done']]){
      const s={zone,minute:1070,trip:{stage},walks:{visited:['town',zone],seen}}
      const area=stage==='done'?selected:'town'
      await page.locator('#overlay').evaluate((el,html)=>el.innerHTML=html,panel(s,'map',selected))
      const actual=await page.evaluate(()=>{
        const sheet=document.querySelector('.folio')
        const keys=selector=>[...document.querySelectorAll(selector)].map(el=>el.dataset.key)
        const covered=[...sheet.querySelectorAll('button')].some(el=>{
          const r=el.getBoundingClientRect()
          return !el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
        })
        return {
          fits:!covered&&sheet.scrollHeight===sheet.clientHeight&&sheet.scrollWidth===sheet.clientWidth,
          current:keys('[aria-current=location]'),selected:keys('[aria-pressed=true]'),
          locked:keys('[data-do=area]:disabled'),stops:keys('.lx-stops button'),
          seen:keys('.lx-stops button:has(.ic)'),bus:keys('.lx-tools [data-do=local]'),
          departure:document.querySelector('.lx-bus b').textContent
        }
      })
      assert.deepEqual(actual,{fits:true,current:[zone],selected:[area],
        locked:stage==='done'?[]:['street','wharf','school'],stops:stops[area],
        seen:stops[area].filter(id=>seen.includes(id)),bus:['go-station'],departure:'18:10'},
        `${width}×${height} · ${zone} → ${area} (${stage})`)
      for(const id of actual.stops){
        assert.equal(pointArea(id),area)
        assert.ok(scenes[area].points.some(p=>p.id===id),id)
      }
    }
  }
  console.log('镇图通过，已核对首访锁定、四区位置、十五个目的地、到访标记、末班车与七种窗口尺寸。')
}finally{
  await browser.close()
}
