// 仅给新版打包人物图集。原画保留透明边缘，包内只存角色实际占用的矩形。
import sharp from 'sharp'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {portraitNames,portraitColumns} from '../src/render/cast-portraits.mjs'

const sources={
  xiaoman:[5,3],homeward:[4,4],journey:[4,3],fieldwork:[4,3],steps:[4,3],
  stationfolk:[4,4],platform:[4,3],villagefolk:[4,4],
  neighbors:[4,4],riverfolk:[4,4],streetlife:[4,4],homecoming:[4,2]
}
const path=name=>'art-source/village-cast/'+name+'.png'
const empty=(width,height)=>sharp({create:{width,height,channels:4,background:'#00000000'}})

// 先按透明通道找连通域，允许伸出的手、车轮、帽沿越过名义上的网格线。
function islands(alpha,width,height){
  const queue=new Uint32Array(alpha.length),list=[]
  function visit(i){
    if(alpha[i]>=75){alpha[i]=0;queue[end++]=i}
  }
  let end=0
  for(let start=0;start<alpha.length;start++){
    if(alpha[start]<75)continue
    let x0=width,y0=height,x1=0,y1=0
    end=0;visit(start)
    for(let n=0;n<end;n++){
      const i=queue[n],x=i%width,y=Math.floor(i/width)
      x0=Math.min(x,x0);x1=Math.max(x,x1)
      y0=Math.min(y,y0);y1=Math.max(y,y1)
      for(let j=i-width;j<=i+width;j+=width){
        if(x>0)visit(j-1)
        if(j!==i)visit(j)
        if(x<width-1)visit(j+1)
      }
    }
    if(end>1800)list.push({x0,y0,x1,y1,size:end})
  }
  return list
}
const cells={}
for(const [name,[columns,rows]] of Object.entries(sources)){
  if(process.argv.includes('--inspect')&&process.argv[3]&&name!==process.argv[3])continue
  const image=sharp(path(name))
  const {width,height,hasAlpha}=await image.metadata()
  assert.ok(hasAlpha)
  const list=islands(await image.extractChannel('alpha').raw().toBuffer(),width,height)
  list.sort((a,b)=>a.y0+a.y1-b.y0-b.y1)
  for(let r=0;r<rows;r++){
    const row=list.slice(r*columns,r*columns+columns).sort((a,b)=>a.x0-b.x0)
    if(process.argv.includes('--inspect'))console.log(name,r,row.map(b=>[b.x0,b.y0,b.x1,b.y1].join(',')).join('  '))
    for(const b of row){
      const left=Math.max(0,b.x0-2),top=Math.max(0,b.y0-2)
      ;(cells[name]??=[]).push({left,top,width:Math.min(width,b.x1+3)-left,height:Math.min(height,b.y1+3)-top})
    }
  }
  assert.equal(list.length,columns*rows,name+' 连通域数量不符')
}
if(process.argv.includes('--inspect'))process.exit(0)

// 每个坐标取偶数，手机减半后仍能准确截取。不同动作不必填满同一尺寸的矩形。
const coords={}
async function pack(sheet,names){
  const layers=[],width=1816,h=208,gap=6
  let x=gap,y=gap
  for(const name of names){
    const frames=[]
    const {data,info}=await sharp(path(name)).ensureAlpha().raw().toBuffer({resolveWithObject:true})
    for(let i=3;i<data.length;i+=4)if(data[i]<24)data[i]=0
    const raw={width:info.width,height:info.height,channels:4}
    for(const rect of cells[name]){
      const w=2*Math.round(rect.width*h/rect.height/2)
      if(x+w+gap>width){x=gap;y+=h+gap}
      const input=await sharp(data,{raw}).extract(rect).resize(w,h,{fit:'fill'}).png().toBuffer()
      layers.push({input,left:x,top:y})
      frames.push([x,y,w,h])
      x+=w+gap
    }
    coords[name]={sheet,frames}
  }
  const height=y+h+gap
  assert.ok(height<=2048,'人物图集过高')
  const {size}=await empty(width,height).composite(layers).webp({quality:94,alphaQuality:95,effort:5}).toFile('assets/atlas/'+sheet+'.webp')
  console.log(sheet,width,height,layers.length,size)
}
await pack('castHome',['xiaoman','homeward','journey','fieldwork','steps','neighbors','homecoming'])
await pack('castTown',['stationfolk','platform','villagefolk','riverfolk','streetlife'])
await writeFile('src/render/cast-frames.mjs','// 由 tools/pack-village-cast.mjs 生成。坐标是原图集上的 x、y、宽、高。\nexport const frames={\n'+
  Object.entries(coords).map(([id,q])=>'  '+id+':'+JSON.stringify(q)).join(',\n')+'\n}\n')

// 从同一套场景人物截取头肩。原画坐标表示头顶中心、截取边长。
const portraits={
  陈川:['platform',831,30,164],司机:['platform',782,415,154],收菜人:['platform',503,824,196],
  村长:['villagefolk',159,10,145],许知书:['neighbors',943,375,151],
  五金铺师傅:['neighbors',670,739,153],裁缝:['neighbors',673,1101,154],
  船工:['riverfolk',748,8,173],货栈小哥:['riverfolk',476,374,137],
  书摊摊主:['riverfolk',439,680,146],茶摊阿伯:['riverfolk',174,1030,159],我:['xiaoman',201,14,127]
}
const faces=[],side=192
for(const [i,key] of portraitNames.entries()){
  const [name,cx,top,d]=portraits[key],rect={left:cx-Math.floor(d/2),top,width:d,height:d}
  const raw=await sharp(path(name)).extract(rect).resize(side,side).extract({left:0,top:0,width:side,height:side-12}).png().toBuffer()
  const input=await sharp({create:{width:side,height:side,channels:3,background:['#f6dfb5','#d9e4cc','#f7dec8','#d8e3df'][i%4]}})
    .composite([{input:raw,left:0,top:12}]).png().toBuffer()
  faces.push({input,left:i%portraitColumns*side,top:Math.floor(i/portraitColumns)*side})
}
await empty(side*portraitColumns,side*faces.length/portraitColumns).composite(faces).webp({quality:94}).toFile('assets/atlas/castFaces.webp')
