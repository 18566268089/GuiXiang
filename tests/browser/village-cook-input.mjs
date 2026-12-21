import assert from 'node:assert/strict'

// 下刀和掌火都走真实输入。根据旧版仪表读出绿色区间，避免依赖机器速度。
export async function cookToReady(p,touch){
 const game='#lx-play'
 const playing=p.locator(game)
 await p.waitForSelector(game+'[data-state=cut]')
 await playing.evaluate(el=>Promise.allSettled(el.getAnimations().filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished)))
 const pad=await p.locator(game+' .lx-hold').boundingBox()
 const pointer={x:pad.x+pad.width/2,y:pad.y+pad.height/2}
 const cdp=touch?await p.context().newCDPSession(p):null
 let held=false
 async function set(down){
   if(held===down)return
   if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:down?'touchStart':'touchEnd',touchPoints:down?[pointer]:[]})
   else await p.keyboard[down?'down':'up']('Space')
   held=down
 }
 const seen=new Set()
 try{
   for(let n=0;n<300;n++){
     const [step,x,l,r]=await playing.evaluate(el=>{
       const zone=el.querySelector('.lx-zone').style
       return [el.dataset.state,parseFloat(el.querySelector('.lx-pin').style.left),parseFloat(zone.left),100-parseFloat(zone.right)]
     })
     seen.add(step)
     if(step==='win')break
     assert.notEqual(step,'miss')
     const mid=(l+r)/2
     if(step==='cut'&&Math.abs(x-mid)<(r-l)*.3){
       await set(true);await set(false)
     }
     if(step==='heat'){
       if(x<mid-5)await set(true)
       if(x>mid+5)await set(false)
     }
     await p.waitForTimeout(62)
   }
 }finally{await set(false);await cdp?.detach()}
 assert.deepEqual([...seen],['cut','heat','win'])
}

export async function cookToTable(p,touch){
 await cookToReady(p,touch)
 await p.waitForSelector('#eat [data-do=eat]')
}
