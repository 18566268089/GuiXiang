import assert from 'node:assert/strict'
import {districts} from '../districts.mjs'
import {lanes} from '../lanes.mjs'
export const current=page=>page.evaluate(()=>{const d=JSON.parse(localStorage.getItem('liuxi-v1'));return d.slots[d.active]})
export async function finishTalk(page,answer=1){
 await page.locator('.storyCard').waitFor({timeout:4500})
 for(let i=0;i<5&&await page.locator('.storyCard').count();i++){
  const answering=await page.locator('[data-tale="0"]').count()
  await page.keyboard.press(answering?String(answer):'f')
 }
 assert.equal(await page.locator('.storyCard').count(),0)
}
export async function aim(page,x,y,hot,stop=false){
 const state=await current(page)
 const p=state.walk
 const {width:w,height:h}=page.viewportSize()
 const a=districts[p.area]||lanes[p.area]
 const z=Math.max(.83,Math.min(1.46,Math.max(w/1090,h/765)),w/a.w,h/a.h)
 const u=Math.min(a.w-w/z,Math.max(0,p.x-w/z/2))
 const v=Math.min(a.h-h/z,Math.max(0,p.y-h/z*(w<h?.46:h>510?.599:.53)))
 const tx=(x-u)*z,ty=(y-v)*z
 assert.ok(tx>0&&tx<w&&ty>0&&ty<h,JSON.stringify([p,tx,ty]))
 await page.waitForTimeout(120)
 if(w<760)await page.touchscreen.tap(tx,ty)
 else await page.mouse.click(tx,ty)
 if(stop)return
if(hot)await page.locator('#hot').filter({hasText:hot}).waitFor({timeout:8600})
 else await page.waitForFunction(([a,b])=>{
   const s=JSON.parse(localStorage.getItem('liuxi-v1')),p=s.slots[s.active].walk
   return Math.hypot(a-p.x,b-p.y)<47
 },[x,y],{timeout:8300})
 await page.waitForTimeout(hot?970:160)
}
export async function homecoming(page,{mobile=false,pic=async()=>{},tree=false,skip=false}={}){
 await page.locator('.storyCard').waitFor({timeout:7500})
 await pic('driver')
 await finishTalk(page)
 await pic('station')
 if(mobile){
  for(const x of [748,883,1010,1140,1276])await aim(page,x,493)
 }else await aim(page,1044,573)
 await aim(page,1384,696,'去老宅巷')
 await page.keyboard.press('e')
 assert.equal((await current(page)).walk.area,'home')
 await pic('lane')
 await page.keyboard.down('d')
 await page.locator('.storyCard').waitFor()
 await page.keyboard.up('d')
 await pic('gate')
 await finishTalk(page)
 await pic('field')
 if(skip)await aim(page,560,698,'进老宅')
 else if(tree)await aim(page,382,685,'靠着树')
 else await aim(page,547,806,'推进门内')
 await page.keyboard.press('e')
 await finishTalk(page)
 const s=await current(page)
 assert.equal(s.dialogue.photo,skip?'skip':tree?'tree':'shoes')
 assert.deepEqual(s.journey.visited,['station','home'])
 assert.ok(!await page.locator('.unsaved').count())
}
