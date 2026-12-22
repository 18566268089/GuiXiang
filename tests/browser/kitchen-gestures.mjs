// 只通过画布上的真实鼠标、触屏轨迹下刀和翻炒。坐标使用灶台的 720 × 480 逻辑画布。
export async function drag(page,touch,x1,y1,x2,y2){
  const surface=page.locator('#freeCook #surface')
  await surface.scrollIntoViewIfNeeded()
  const r=await surface.boundingBox()
  const point=(x,y)=>({x:r.x+x*r.width/720,y:r.y+y*r.height/480})
  const from=point(x1,y1),to=point(x2,y2)
  if(touch){
    const send=(type,touchPoints)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints})
    await send('touchStart',[from])
    for(let i=1;i<=6;i++)await send('touchMove',[point(x1+(x2-x1)*i/6,y1+(y2-y1)*i/6)])
    await send('touchEnd',[])
  }else{
    await page.mouse.move(from.x,from.y)
    await page.mouse.down()
    await page.mouse.move(to.x,to.y,{steps:6})
    await page.mouse.up()
  }
}

export async function stirWok(page,touch){
  for(let n=0;n<7;n++)await drag(page,touch,190,252,520,160)
}
