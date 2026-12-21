import {careerRule,ct,careerDishes} from '../data/career.mjs'
import {farmRule} from '../data/catalog.mjs'
import {sprite} from '../shared/artwork.mjs'
import {shopRule,readiness} from '../systems/career/shop.mjs'
import {icon} from '../shared/icons.mjs'
import {drawing} from '../shared/satchel.mjs'

const tabs={farm:['noteFarm','时蔬'],cook:['noteCook','提梁食盒'],craft:['noteMake','木料'],shop:['noteShop','蓝印围裙']}
const pageTo={xuDish:['center','teacher'],chenDish:['town','noodles'],bookDish:['school','books'],homeDish:['room','lamp']}
const dishNotes={xuDish:'noteXu',chenDish:'noteChen',bookDish:'noteBook',homeDish:'noteHome'}
const keepsakes={xuDish:'花束',chenDish:'鱼汤',bookDish:'竹纸',homeDish:'竹笼灯'}
const route=(zone,id,caption,art,done=false,key='')=>`<button class="cbClue" data-do="clue" data-key="${zone}/${id}/${key}">
    ${drawing(art)}<span>${caption}</span>${icon(done?'leaf':'pin')}</button>`

export function careerBook(s,page){
  if(!Object.hasOwn(tabs,page))page='farm'
  const c=s.career,shop=c.shop,progress=readiness(s)
  const canVisit=s.trip.stage==='done'
  const crops=s.plots.findIndex(p=>p.stage==='growing'&&!p.stake)
  const status=c.stakeHarvest?ct('noteTrade'):ct('noteTry')
  const info={
    farm:ct('noteFarmTip',{count:s.harvests,orders:s.seedShop.orders}),
    cook:ct('noteLearned',{count:progress.recipes,goal:progress.count}),
    craft:ct('notePlans',{count:c.plans.length}),
    shop:ct('noteService',{count:shop.served,net:shop.receipts-shop.purchases})
  }
  function body(){
    if(s.phase!=='free')return '<p>'+ct(s.day===1?'noteFirst':'noteCropFirst')+'</p>'
    if(page==='cook'){
      return careerDishes.map(d=>{
        const known=c.recipes.includes(d.key)
        const [zone,id]=known?['room','stove']:pageTo[d.key]
        const [title,clue]=known?[d.label,ct('noteHave')]:ct(dishNotes[d.key],{gift:c.gifts,goal:careerRule.giftCount}).split(' · ')
        const picture=known?`<canvas class="bagDrawing" width="168" height="153" data-tile="${d.tile}" aria-hidden="true"></canvas>`:drawing(keepsakes[d.key])
        return `<button class="cbSlip" data-do="clue" data-key="${zone}/${id}/${known?d.key:''}">
          ${picture}<b>${title}</b><small>${clue||''}</small>${icon(known?'leaf':'pin')}</button>`
      }).join('')
    }
    if(page==='farm'){
      const seed=s.day<careerRule.seedDay?'noteSeed':s.seedShop.orders?'noteCrop':'noteBuy'
      const action=!s.harvests?'plot0':'chief'
      const mark=s.harvests&&s.trip.stage!=='start'?route('town','seedShop',ct('noteStall'),'seed'):route('farm',action,ct(seed),'时蔬')
      const stake=crops>=0?route('farm','plot'+crops,status,'竹材',c.stakeHarvest):''
      return (s.harvests&&s.trip.stage!=='start'?'<p>'+ct(seed)+'</p>':'')+mark+
        '<p>'+ct('noteStake',{amount:farmRule.stakeBonus})+'</p>'+stake
    }
    if(page==='craft'){
      const chief=c.kettle==='none'||c.kettle==='fixed'
      const visit=chief?route('farm','chief',ct(c.kettle==='none'?'noteRepair':'noteReturn'),'竹篮'):''
      const fix=c.kettle==='leak'?route('street','hardware',ct('notePay',{fee:careerRule.repairFee}),'旧铜件'):''
      const plan=['fixed','returned'].includes(c.kettle)?route('street','hardware',ct(c.made.wedge?'noteCraft':'noteTeach'),'木料'):''
      return visit+fix+plan+(c.made.grip?'<p>'+ct('noteWater',{amount:careerRule.gripPercent})+'</p>':'')
    }
    const meal=c.invited?(c.partner?'noteWork':'noteRefused'):c.leaveFirst?'noteBusy':progress.recipes>=progress.count?'noteInvite':'noteCookMore'
    const own=shop.opened?ct('shopOwn'):ct('noteAlone')
    const enough=c.invited||progress.recipes>=progress.count
    return (enough?route('town','noodles',ct(meal),'蓝印围裙'):route('room','stove',ct(meal),'提梁食盒'))+
      (shop.opened?'':'<p>'+ct('noteOpen',{...progress,cash:s.cash,cost:shopRule.openCost})+'</p>')+
      route('street','ownShop',own,'青布钱袋')
  }
  return `<article id="careerBook" aria-label="${ct('noteTitle')}">
    <header><h2>${ct('noteTitle')}</h2><button class="round" data-do="close" aria-label="${ct('noteClose')}">${icon('close')}</button></header>
    <nav>${Object.entries(tabs).map(([key,[name]])=>`<button data-do="careers" data-key="${key}" aria-pressed="${key===page}">${ct(name)}</button>`).join('')}</nav>
    <div class="cbSpread"><div class="cbPrint">${drawing(tabs[page][1])}<b>${info[page]}</b>
      ${page==='shop'&&shop.opened?`<small>${ct('shopTab',{receipts:shop.receipts,purchases:shop.purchases})}</small>`:''}</div>
      <div class="cbLeaf ${page==='cook'&&s.phase==='free'?'cbRecipes':''}">${body()}${page!=='farm'&&!canVisit?`<small>${ct('noteLimit')}</small>`:''}</div>
    </div></article>`
}

export function mountCareerBook(host,s,page){
  host.innerHTML=careerBook(s,page)
  for(const dish of host.querySelectorAll('.cbSlip canvas')){
    const c=dish.getContext('2d')
    sprite(c,'kitchen',2,84,152,167,151)
    sprite(c,'meals',Number(dish.dataset.tile),83,124,121,106)
  }
  host.querySelector('[aria-pressed=true]').focus({preventScroll:true})
}
