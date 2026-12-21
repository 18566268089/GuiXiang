import {artIndex,pockets,pocketItems} from './satchel-data.mjs'
import {itemActions} from './business.mjs'
import {seedPage,crops} from './gardening.mjs'
import {icon} from './icons.mjs'
import {url} from './artwork.mjs'

// 图稿的留白略有不同，裁切线落在相邻物品间的透明区域。
const cols=[0,290,560,830,1105,1402],rows=[0,290,557,827,1122]
export function drawing(name){
 const i=artIndex(name)
 if(i===-1)return '<i class="bagDrawing heirloom">'+icon('bag')+'</i>'
 const x=i%5,y=Math.floor(i%20/5),w=cols[x+1]-cols[x],h=rows[y+1]-rows[y]
 return '<i aria-hidden="true" class="bagDrawing" style="background-image:var(--goods'+(1+Math.floor(i/20))+');background-size:'+140200/w+'% '+112200/h+'%;background-position:'+100*cols[x]/(1402-w)+'% '+100*rows[y]/(1122-h)+'%"></i>'
}
const empty={
 all:'行囊还空着。去老宅右边的菜畦看看吧。',
 food:'还没带吃的。去早市挑点新鲜的吧。',
 plants:'还没有花草。老宅菜畦可以种野花。',
 supply:'还没有用料。去竹坡走一走吧。',
 craft:'还没收进手作。去老街看看吧。'
}
const seeds=Object.keys(crops)
const verbs=['main','sell','all']

export function bindGoodsArt(host){
 for(let i=1;i<=4;i++)host.style.setProperty('--goods'+i,'url("'+url('goods'+i)+'")')
}

export function satchel(s,{esc,act,unavailable,clk,tap,bike,openSeeds}){
 // 只在这次开包期间记住选择，返回、切屏和取消料理时保留原来那一袋。
 let pocket='all',selected='',seedMode=openSeeds,seedInfo=false,scroll=0,restore=''
 const spec={kind:'satchel',title:'行囊',mount,refresh:()=>spec}
 function mount(layer){
  if(!layer.querySelector('#satchel')){
   layer.innerHTML='<article id="satchel" role="dialog" aria-modal="true" aria-label="行囊"></article>'
   const bag=layer.firstElementChild
   bag.style.setProperty('--satchel','url("'+url('satchel')+'")')
   bindGoodsArt(bag)
  }
  const bag=layer.firstElementChild
  const contents=pocketItems(s.bag,pocket)
  if(!contents.includes(selected))selected=''
  const seed=seeds.includes(s.home.seed)?s.home.seed:'时蔬'
  const seedOptions=seedPage(s).items
  const actions=selected?itemActions(s,selected):[]
  if(actions[0]?.play==='cook'&&!['home','street'].includes(s.walk.room)){
   actions[0]={...actions[0],disabled:'到老宅或老街店铺的灶台下厨'}
  }
  const tabs=pockets.map(p=>'<button type="button" data-pocket="'+p.id+'" aria-pressed="'+(!seedMode&&p.id===pocket)+'">'+p.label+'</button>').join('')
  function goods(){
   if(!contents.length)return '<p class="bagEmpty">'+icon('leaf')+empty[pocket]+'</p>'
   return contents.map(name=>{
    const safe=esc(name),n=s.bag[name]
    return '<button type="button" class="bagObject" data-good="'+safe+'" aria-pressed="'+(name===selected)+'">'+
     drawing(name)+'<b>'+safe+'</b><small>×'+n+'</small></button>'
   }).join('')
  }
  function packets(){
   return seeds.map((name,i)=>'<button type="button" class="bagObject seedPacket" data-seed="'+name+'" aria-pressed="'+(seed===name)+'" title="'+esc(seedOptions[i].desc)+'">'+
     drawing(name)+'<b>'+name+'<small>'+esc(seedOptions[i].desc.split(' · ')[0].replace('每畦 ','').replace(' 元','元'))+'</small></b></button>').join('')
  }
  function tag(){
   if(seedMode||seedInfo){
    return '<div class="bagPortrait">'+drawing(seed)+'<div><small>种子袋 · 正在用</small><h2>'+esc(seed)+'</h2></div></div>'+
     '<p>'+esc(seedOptions[seeds.indexOf(seed)]?.desc)+'</p><p class="bagHint">'+(seedMode?'点种子免费换种，播种时按畦付钱。':'翻过土后就能播种。')+'</p>'
   }
   if(!selected){
    return '<div class="bagWelcome">'+drawing('明信片')+'<div><h2>'+esc(s.name)+'的行囊</h2>'+
      '<p>'+(contents.length>6?'袋里有 '+contents.length+' 种，向上翻看更多。':contents.length?'点一样东西，拿起来看看。':'种子袋一直缝在包口。')+'</p></div></div>'
   }
   const a=actions[0],no=a&&unavailable(a)
   const header='<div class="bagPortrait">'+drawing(selected)+'<div><small>包里还有 '+s.bag[selected]+' 份</small><h2>'+esc(selected)+'</h2></div></div>'
   if(!a)return header+'<p>带在身边的旧物。</p>'
   const cost=[a.time&&a.time+' 分钟',a.energy&&'精力 −'+a.energy,a.cost&&a.cost+' 元',a.desc].filter(Boolean).join(' · ')
   return header+'<p class="bagEffect">'+esc(cost)+'</p>'+
    '<button type="button" class="bagPrimary" data-use="main" '+(no?'disabled':'')+'>'+icon(a.icon||'leaf')+esc(a.label)+'</button>'+
    (no?'<p class="bagWhy">'+esc(no)+'</p>':'')+
    '<div class="bagSale">'+actions.slice(1).map((o,i)=>{
     const reason=unavailable(o)
     return '<button type="button" data-use="'+verbs[i+1]+'" '+(reason?'disabled':'')+'><span>'+esc(o.label)+'</span><strong>'+esc(reason||o.desc.replace('收款 ','').replace(' · 本季加价收购',''))+'</strong></button>'
    }).join('')+'</div>'+(actions[1]?.desc.includes('本季加价')?'<small class="bagBonus">本季加价收购</small>':'')
  }
  bag.innerHTML='<section class="rucksack">'+
   '<h1>'+(seedMode?'种子袋':'行 囊')+'</h1>'+
   '<button type="button" class="packClose" aria-label="合上行囊" data-cmd="close">'+icon('close')+'</button>'+
   '<div class="bagTabs">'+tabs+'</div>'+
   '<div class="bagLining '+(!seedMode&&contents.length<=3?'sparse':'')+'" aria-label="包内物品">'+(seedMode?packets():goods())+'</div>'+
   '<button type="button" class="packTool seedTool" data-tool="seed" aria-pressed="'+seedMode+'">'+drawing('seed')+'<b>'+(seedMode?'收好种子':'种子袋')+'</b></button>'+
   (s.home.bike?'<button type="button" class="packTool bikeTool" data-tool="bike" '+(s.walk.room?'disabled':'')+'>'+drawing('bike')+'<b>'+(s.walk.room?'出门骑':s.walk.ride?'下车':'骑车')+'</b></button>':'')+
   '<div class="bagPurse">'+icon('coin')+s.money.toLocaleString('zh-CN')+' 元</div></section>'+
   '<aside class="bagTag" aria-live="polite"><div class="bagPaper">'+tag()+'</div>'+
   '<footer>'+icon('clock')+clk(s.minute)+icon('energy')+s.energy+icon('smile')+s.mood+'</footer></aside>'
  const lining=bag.querySelector('.bagLining')
  lining.scrollTop=scroll
  const focus=Array.from(bag.querySelectorAll('button')).find(b=>b.dataset.good===restore||b.dataset.pocket===restore||b.dataset.tool===restore)
  focus?.focus({preventScroll:true})
  bag.onclick=e=>{
   const b=e.target.closest('button')
   if(!b||b.disabled||b.dataset.cmd)return
   e.stopPropagation()
   const d=b.dataset
   tap()
   scroll=lining.scrollTop
   if(d.use){act(actions[verbs.indexOf(d.use)]);return}
   if(d.tool==='bike'){bike();return}
   seedInfo=false
   if(d.good!==undefined){
    selected=d.good;restore=selected
   }else if(d.seed){
    seedMode=false;seedInfo=true;scroll=0;restore='seed'
    act(seedOptions[seeds.indexOf(d.seed)])
    return
   }else{
    selected='';scroll=0
    if(d.tool==='seed'){seedMode=!seedMode;restore='seed'}
    if(d.pocket){pocket=d.pocket;seedMode=false;restore=pocket}
   }
   mount(layer)
  }
 }
 return spec
}
