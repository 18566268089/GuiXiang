import {hull} from '../../systems/cooking/cut.mjs'

export function drawing(c,img){
  function at(x,y,a,draw){
    c.save();c.translate(x,y);c.rotate(a);draw();c.restore()
  }
  function oval(x,y,w,h,color,a=0,edge=null,l=1){
    c.beginPath();c.ellipse(x,y,w,h,a,0,2*Math.PI);c.fillStyle=color;c.fill()
    if(edge){c.strokeStyle=edge;c.lineWidth=l;c.stroke()}
  }
  function shape(path,fill,stroke,w=1){
    const p=new Path2D(path)
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p)}
  }
  function grad(x,y,x2,y2,...colors){
    const g=c.createLinearGradient(x,y,x2,y2)
    colors.forEach((stop,i)=>g.addColorStop(i/(colors.length-1),stop));return g
  }
  function sprite(name,x,y,w,h){
    if(img[name]?.width)c.drawImage(img[name],x-w/2,y-h/2,w,h)
  }
  function sketch(cut,id){
    const [,b,h,s]=palette[id]
    const edge=palette[id][0],block=(x,y)=>`<g transform="translate(${x},${y})"><path d="M0 5 9 0 18 5 18 15 9 20 0 15Z" fill="${b}" stroke="${edge}" stroke-width="1.2"/><path d="m0 5 9 4 9-4-9-5Z" fill="${s}"/><path d="m0 5 9 4v11l-9-5Z" fill="${edge}" opacity=".42"/><path d="m2 5 7-3 5 2" fill="none" stroke="${h}" stroke-width="1.4"/></g>`
    let part=cut==='strip'?[0,1,2,3].map((n)=>`<rect x="7" y="${6+n*7}" width="38" height="5.7" rx="2" fill="${s}" stroke="${edge}" stroke-width="1.1" transform="rotate(${-20+n*3} 26 20)"/>`).join(''):
      cut==='slice'?[0,1,2].map(n=>`<g transform="translate(${14+n*12} ${18+n*3}) rotate(24)"><ellipse cy="3" rx="10" ry="13" fill="${b}" stroke="${edge}"/><ellipse rx="10" ry="13" fill="${s}" stroke="${edge}"/><ellipse rx="6" ry="8" fill="${h}" opacity=".8"/></g>`).join(''):
      cut==='chunk'?`<g transform="scale(1.32)">${block(2,9)+block(20,4)}</g>`:block(14,2)+block(29,14)+block(6,17)
    return `<svg viewBox="0 0 54 42" aria-hidden="true">${part}</svg>`
  }
  // 新菜的色板依次是轮廓、底色、高光和刀口的颜色。
  const newPalette={
    tomato:['#a62d1d','#ed3927','#ffd074','#ff7544'],
    chicken:['#ab5b45','#ee9478','#fff0ce','#ffbcaa'],
    tofu:['#9f7749','#f0d5a0','#fffced','#fff5d4'],
    pumpkin:['#9f531b','#f49218','#ffe79d','#ffbc36'],
    potato:['#925024','#dd9f50','#ffe2a1','#ffda81'],
    mushroom:['#5b2c19','#975027','#ffe09d','#e2bc80']
  }
  const newContours={
    tomato:'M205 231C205 171 276 140 361 140C470 140 525 175 525 231C525 296 457 327 360 327C263 327 205 295 205 231Z',
    chicken:'M156 238C156 178 212 153 293 153C399 153 510 204 566 254Q596 282 552 294C465 316 272 328 194 296Q156 278 156 238Z',
    tofu:'M158 197Q158 189 168 184L236 156Q246 152 258 152H558Q572 152 572 166V263Q572 272 562 277L491 309Q482 313 470 313H173Q158 313 158 299Z',
    pumpkin:'M153 252Q169 153 331 150Q487 145 573 207Q602 231 561 271Q513 317 361 317Q226 317 169 281Q151 269 153 252Z',
    potato:'M159 240Q164 188 223 169C271 153 372 147 459 157Q542 167 563 212Q583 254 545 283C501 316 334 318 249 307Q153 294 159 240Z',
    mushroom:'M209 227C216 170 287 141 373 141C467 141 519 182 521 235C524 301 463 325 361 325C269 325 198 296 209 227Z'
  }
  const palette={...newPalette,carrot:['#b43a0a','#ed6c11','#ffbd45','#ff9833'],radish:['#b3ac88','#f5edce','#fffff4','#fff9dd'],ham:['#9e3b32','#e86861','#ffb498','#fc9081'],apple:['#a33520','#d63c24','#ffbb64','#ffe3a0']}
  function outlinePath(id){
    if(newContours[id])return newContours[id]
    const carrot=id==="carrot",white=id==="radish",ham=id==="ham"
    let path=ham?'M212 156H518C598 156 602 313 518 313H212C128 313 128 156 212 156Z':
      carrot?'M183 169C226 137 375 171 484 187Q555 199 584 222Q604 238 575 251C525 277 266 328 197 305C146 293 138 204 183 169Z':
      white?'M188 166C253 141 457 149 528 173Q565 186 584 219Q595 236 615 224Q595 246 584 245C559 289 504 304 418 311C290 323 191 319 169 293Q131 238 188 166Z':
      'M176 192Q194 136 312 160Q556 126 573 193Q607 242 555 288Q512 334 358 306Q220 332 176 277Q147 233 176 192Z'
    return path
  }
  function outline(id){
    // 仅取可食部分的轮廓，去掉叶柄以及果皮上的细小凹陷。
    const path=document.createElementNS('http://www.w3.org/2000/svg','path')
    path.setAttribute('d',outlinePath(id))
    const len=path.getTotalLength()
    const sample=Array.from({length:120},(_,i)=>{
      const {x,y}=path.getPointAtLength(i/120*len)
      return {x,y}
    })
    return hull(sample)
  }
  function whole(id,leaves=true){
    if(newContours[id]){drawFreshIngredient(id,leaves);return}
    const [edge,mid,hi,core]=palette[id],carrot=id==='carrot',white=id==='radish',ham=id==='ham'
    if((carrot||white)&&leaves){
      at(187,232,0,()=>{
        for(let i=-3;i<=3;i++){
          const ang=i*.165
          at(0,0,ang,()=>{
            const len=109+15*Math.cos(i*5)
            shape(`M0 0Q-50 -6 -${len} 6`,null,'#466424',7)
            for(let j=0;j<4;j++){
              at(-40-j*21,3*Math.cos(j*3),(-1)**j*(.39+i*.07),()=>{
                shape('M0 0Q-15 -20 -40 -6Q-22 12 0 0Z',grad(0,-9,0,4,'#acc751','#659730','#396326'),'#3e6926',1.2)
                shape('M-2 0L-32 -6',null,'#d6df758c',1.4)
              })
            }
          })
        }
      })
    }
    const path=outlinePath(id)
    shape(path,grad(0,152,0,318,mid,hi,mid,mid,edge),edge,3)
    c.save();c.clip(new Path2D(path))
    if(white){
      c.fillStyle=grad(150,0,271,0,'#679242','#c6df75c7','#e6f1c300');c.fillRect(135,100,160,225)
    }
    if(ham){
      oval(206,234,49,78,core,0,edge,3)
      for(let i=0;i<34;i++)oval(205+Math.cos(i*3)*35,232+Math.sin(i*2)*53,2+i%4,2+i%3,i%3?'#ffd4ac':'#c14338',i*1.6)
    }
    for(let j=0;j<56;j++){
      const x=174+((j*183.7)%395),y=160+((j*61)%154)
      const len=7+j%19
      shape(`M${x} ${y}q-3 ${len*.5} 0 ${len}`,null,j%3?'#fff9cf45':'#8a45152e',1+j%3)
    }
    shape('M191 182Q254 156 421 187Q298 180 212 202Z','#fffcce58')
    shape('M192 297Q378 322 570 245',null,'#80371821',12)
    for(let n=0;n<260;n++){
      oval(161+(n*47.51)%436,155+(n*89.4)%166,1+n%2,.9,n%3?'#fff9cc3b':'#70341420')
    }
    c.restore()
  }
  function drawFreshIngredient(id,leaves){
    const [edge,mid,hi]=newPalette[id],path=newContours[id]
    const line=(d,col,w)=>shape(d,null,col,w)
    const sheen=(x,y,r,a,b)=>{
      const g=c.createRadialGradient(x,y,3,x,y,r)
      g.addColorStop(0,a);g.addColorStop(1,b)
      return g
    }
    c.save()
    c.lineCap='round';c.lineJoin='round'
    shape(path,grad(0,143,0,319,mid,hi,mid,mid,edge),edge,4)
    c.clip(new Path2D(path))
    if(id==='tofu'){
      shape('M159 188H485V314H158Z',grad(0,190,0,314,'#ffeec0','#eccc93','#cfad75'))
      shape('M481 192L572 154V275L481 315Z',grad(478,230,576,272,'#c19c64','#e7c287','#b48b52'))
      shape('M155 189L240 147H579L572 160L483 200Q480 202 466 202L166 200Z',grad(300,150,305,200,'#fff5d6','#fffdf0','#fff2c9'))
      line('M161 193Q163 201 180 201H467Q479 201 487 197L572 160','#a9814b',2)
      line('M167 195Q170 198 185 198L469 198M482 204V305','#fffbe6',4)
      line('M171 209H447M171 219V283M494 205L554 179','#fff4d3a6',4)
      line('M167 301Q172 309 188 309H473Q482 309 488 306L557 274','#9a74485c',3)
      for(let i=0;i<101;i++){
        const x=164+(i*73.26)%410,y=151+(i*41.34)%157
        const top=y<201-Math.max(0,x-480)*.45,r=1.2+2.2*((i*1.31)%1)
        oval(x,y+1,r,top?r*.5:r,'#fffde4ad')
        oval(x,y,r,top?r*.45:r*.91,top?'#cdb37988':'#96692e66')
      }
      for(let i=0;i<27;i++)line('M'+(175+i*11)+' 205q2 39 0 99','#98643011',1)
    }else if(id==='potato'){
      shape(path,sheen(305,180,241,'#fff8a9','#ac602713'))
      shape('M157 226Q205 149 383 160C446 158 523 173 530 210Q459 177 355 188Q237 182 157 245Z','#ffdd8966')
      shape('M169 267Q201 300 372 293Q561 292 566 224L577 313H159Z','#88411532')
      line('M185 211Q207 188 253 183M271 179L305 176','#fff4bc97',9)
      for(const [x,y,s,a] of [[207,238,1,-.2],[278,209,.9,.4],[303,261,1,-.6],[232,278,.67,-.2],[410,233,1.1,-.2],[457,198,.8,.6],[510,248,.8,-.3],[450,285,.82,-.2],[366,176,.6,0]]){
        at(x,y,a,()=>{
          c.scale(s,s)
          oval(0,0,14,9,'#9a592423')
          line('M-9 2Q0 -6 8 2','#ffe4a3',5)
          line('M-9 0Q0 -8 8 0','#b47432',5)
          oval(-2,-2,4,2.5,'#834821')
          oval(12,5,1.9,1.6,'#a05427')
        })
      }
    }else if(id==='tomato'){
      shape(path,grad(233,132,377,339,'#ff9270','#fe4825','#eb2818','#ac2418'))
      oval(365,222,155,83,grad(0,142,0,305,'#ff8a52','#ff5d39','#f0451d'),0,'#ffb97a',3)
      oval(365,221,141,70,'#c91c15')
      // 番茄籽沿切面里的五道果腔排列。
      at(365,222,0,()=>{
        c.scale(1,.51)
        for(let i=0;i<5;i++)at(0,0,i*Math.PI*.4+.23,()=>{
          shape('M31 -2Q90 -51 115 -50C149 -46 151 56 113 58Q89 57 31 -2Z',grad(37,0,137,0,'#d7260e','#f35418','#cf1f0d'),'#ff8e49',4)
          shape('M24 0Q73 10 108 70Q88 44 23 27Z','#ff9d62')
          shape('M19 1Q53 4 82 22Q56 22 22 18Z','#ffc188')
          line('M82 -29Q125 -43 124 -10','#ffb9568c',7)
          for(let j=0;j<5;j++){
            const x=76+Math.sin(j*.78)*28,y=(j-2)*13
            oval(x,y,9,4.8,'#98241266',(j-2)*.2)
            oval(x-1,y-3,8,4.3,'#ffe692',(j-2)*.2,'#ffb94a',1.3)
          }
        })
        oval(0,0,51,38,'#ff9d62')
        oval(0,0,37,27,'#ffcb91')
        line('M-27 6Q-9 -22 23 -7','#fff2b6',7)
      })
      line('M228 192Q247 162 322 150 M329 149L347 148','#fff1bfaa',6)
      line('M253 290Q280 306 339 311','#fc8a56aa',5)
    }else if(id==='chicken'){
      shape(path,sheen(277,206,270,'#ffcfb9','#d25649a8'))
      shape('M147 233C178 154 301 143 423 189Q259 162 216 244Z','#ffdfc2a3')
      shape('M155 263Q205 303 303 288T486 271Q557 279 585 260V320H151Z','#c652455e')
      for(let i=0;i<13;i++){
        at(203+i*22+Math.cos(i*2)*8,265+Math.sin(i*.7)*12,.16+i*.027,()=>{
          line('M-27 38Q-31 -33 22 -99','#b43e3530',2.1)
          line('M-23 38Q-22 -45 29 -107','#ffebd36b',3.5)
        })
      }
      shape('M168 212Q242 159 340 165Q184 164 168 212Z','#fff4d490')
      shape('M200 288Q274 245 320 236Q286 235 243 247Z','#ffddb95e')
      shape('M155 235Q193 246 252 212Q363 166 510 238Q459 220 370 220Q435 235 465 271Q383 223 314 229C256 238 183 272 155 247Z','#ffe7cc')
      shape('M167 239Q226 247 298 205Q388 193 446 216Q371 203 300 219Q212 251 167 247Z','#fff6dd')
      shape('M195 294Q346 270 506 296Q364 283 301 317Z','#ffe4c6bd')
      line('M185 214Q201 187 241 181M258 176L285 173M285 213Q348 195 381 204','#fffae195',8)
      line('M216 275L274 256M412 285Q437 293 483 290M490 239L524 252','#fff6e98a',4)
    }else if(id==='pumpkin'){
      shape(path,grad(300,147,336,317,'#fd8510','#ffb522','#ffe470','#f4970b','#ac4a19'))
      shape('M145 230Q192 289 370 289Q523 289 588 211V329H147Z',grad(300,253,303,316,'#638446','#506629','#324523'),'#704a1f',2)
      line('M150 230Q201 288 370 288Q523 288 588 209','#ffdc61',7)
      for(let n=0;n<12;n++){
        const x=167+n*35,y=291-.00103*(x-351)**2
        at(x,y,(366-x)*.002,()=>{
          line('M-6 7L-2 9L-5 21M1 24L1 17','#9ea643',5)
          line('M9 7L8 18','#142b1866',3)
        })
      }
      shape('M227 209Q254 162 348 158Q474 157 521 201Q471 246 364 241Q261 237 227 209Z',grad(306,159,310,242,'#934011','#c85210','#eb8614'),'#fed465',5)
      for(let j=0;j<23;j++){
        const x=244+j*11,y=227-.0025*(x-366)**2
        at(x,y,(x-365)/370,()=>{
          line('M0 4Q9 -8 -3 -25','#ffaf277d',4)
          if(j%2===0)at(0,-8-Math.sin(j)*5-j%5*3,j*.53,()=>{
            oval(1,2,11,6,'#732c1577')
            oval(0,0,10,6,'#ffe299',0,'#ffeeb3',1.6)
            oval(-1,0,6,3.5,'#f2c77c')
          })
        })
      }
      line('M179 217Q189 206 209 198M188 243Q241 272 339 273M386 271Q520 259 550 227','#fff5a78f',7)
    }else if(id==='mushroom'){
      shape(path,sheen(326,170,188,'#d58a45','#663116'))
      shape('M207 240Q240 278 343 274Q481 280 520 233Q518 324 361 323Q202 320 207 240Z',grad(0,248,0,327,'#8e532b','#ecbf79','#ffe9bc'),'#642e15',3)
      for(let i=-10;i<=10;i++){
        const x=364+i*14,y=275-i*i*.22
        line('M'+x+' '+y+' l'+(-i*3.8)+' 37','#85431c74',2.7)
      }
      shape('M311 271Q320 279 317 330H402Q387 281 409 272Z',grad(307,292,405,302,'#b27d40','#f5d6a1','#fff0c2','#c48a45'),'#87502a',2.4)
      line('M331 287L334 314M370 281L372 310M380 286L382 304','#99713c59',2)
      shape('M209 228C220 161 290 140 369 140Q509 140 522 226Q482 279 356 277C274 277 231 260 209 228Z',sheen(314,163,196,'#ce8546','#6d3219'),'#522415',3)
      shape('M252 185L343 198L407 153L393 193L468 187L400 215L452 256L360 227L286 256L318 217Z','#632a14')
      shape('M266 191L350 201L398 163L384 199L451 192L392 214L441 250L360 221L295 250L331 212Z',grad(0,167,0,252,'#dba166','#fff0bf','#efba76'))
      line('M237 209Q246 199 253 197M275 176Q302 160 344 159M452 171L463 176','#ffdb9e96',6)
      line('M220 227Q245 254 293 262M359 272Q447 273 494 240','#cb885c70',5)
    }
    for(let i=0;i<370;i++){
      const x=154+(i*261.43)%427,y=138+(i*143.297)%189
      oval(x,y,.8+i%3,.86,i%2?'#fff6df47':'#5f321927',i*.43)
    }
    c.restore()
    if(id==='tomato'&&leaves){
      at(228,180,-.78,()=>{
        shape('M0 0Q-30 -26 -52 -13L-31 -1Q-56 13 -60 30L-27 11Q-28 33 -12 40L-9 16L11 26L8 6L31 1L8 -9Q17 -25 6 -42Z',grad(0,-29,0,31,'#89b442','#527e2b','#3b5c29'),'#38511e',2.6)
        line('M-30 0Q-47 -19 -40 -42','#506828',9)
        line('M-27 2Q-33 -10 -39 -28M-2 9L7 20M0 4L20 2M-3 0L6 -24','#b9d978',3)
      })
    }
  }
  return {c,at,oval,shape,grad,sprite,sketch,newPalette,palette,outline,whole}
}
