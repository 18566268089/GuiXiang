import test from 'node:test'
import assert from 'node:assert/strict'
import {act,advance,currentLine,restore,sleep,useItem} from '../src/core/state.mjs'
import {chapter} from '../src/debug/gm-chapters.mjs'
import {encodeProgress} from '../src/save/dialogue-save.mjs'
import {basket,lessonCrop as crop,cropCatalog,pumpkin,radish} from '../src/data/catalog.mjs'
import {finishObject} from '../src/systems/travel/trip.mjs'
import {goal} from '../src/systems/travel/guides.mjs'
import {activeLines} from '../src/systems/story/conversations.mjs'
import {
  seedOffers,seedRule,seedShopDefaults,canShopSeeds,quoteSeeds,buySeeds,boughtSeeds,keptPurchase,
  canBorrow,lowSeedStock,issueLoan,missingForLoan,loanCrop,canRepay,repaySeeds,canRescue,rescueSeeds
} from '../src/systems/farming/seed-shop.mjs'

const resume=s=>restore(encodeProgress(s))
const price=name=>seedOffers.find(row=>row.name===name).price
const buy=(s,cart)=>assert.equal(buySeeds(s,quoteSeeds(s,cart)),true)
function read(s,choice=0){
  while(s.talk){
    const {talk,line}=s
    advance(s,choice)
    assert.ok(talk!==s.talk||line!==s.line)
  }
}
function play(s,...ids){
  for(const id of ids){
    act(s,id)
    read(s)
  }
}
function fullField(){
  const s=chapter('free')
  let i=1
  for(const [name,n] of Object.entries(s.seeds)){
    useItem(s,'seed',name)
    for(let k=0;k<n;k++){
      const id='plot'+i++
      play(s,id,id,id)
    }
  }
  assert.deepEqual(s.seeds,basket())
  play(s,'go-home','go-room','bed')
  // 自由行动的床先打开睡前页，确认后才过夜。
  sleep(s)
  play(s,'go-home','go-farm')
  assert.equal(s.plots[0].stage,'ripe')
  act(s,'plot0')
  while(s.talk==='first')advance(s)
  assert.equal(s.talk,'kettle')
  return s
}

test('只在首收余种不超过门槛时借出。借种、通知和旧档断点互不串线',()=>{
  for(const left of [0,seedRule.lowStock,seedRule.lowStock+1]){
    const s=chapter('seedLoan')
    s.seeds[crop]=left
    const borrow=left<=seedRule.lowStock
    act(s,'plot0')
    while(s.talk==='first')advance(s)
    assert.equal(s.talk,'kettle')
    const lines=activeLines(s)
    assert.equal(lines.some(l=>l.cue==='offerSeeds'),borrow)
    for(let i=0;i<=8;i++){
      const old=structuredClone(s)
      delete old.seedShop
      old.line=i
      for(const withId of [true,false]){
        if(withId)old.dialogueId=130001+i
        else delete old.dialogueId
        const loaded=restore(JSON.stringify(old))
        assert.equal(activeLines(loaded)[loaded.line].id,130001+i)
        assert.equal(loaded.seedShop.debt,0)
      }
    }
    read(s)
    assert.equal(s.seeds[crop],left+(borrow?seedRule.loanCount:0))
    act(s,'go-home')
    assert.equal(s.zone,'home')
    play(s,'go-room')
    sleep(s)
    assert.equal(s.talk,'notice')
    assert.equal(activeLines(s).some(l=>l.condition==='种子待还'),borrow)
    while(s.talk){
      assert.deepEqual(resume(s),s)
      advance(s)
    }
    assert.equal(s.trip.stage,'notice')
  }
})

test('买给村长和另买萝卜的回礼不同，忘记还也能继续探索，末班车有优先权',()=>{
  for(const extra of [0,1]){
    const s=chapter('town')
    Object.assign(s.seedShop,{debt:seedRule.loanCount,loanCropId:cropCatalog[crop].id,loaned:true})
    assert.equal(goal(s).id,'seedShop')
    assert.equal(goal({...s,minute:1439}).id,'go-station')
    buy(s,{[crop]:s.seedShop.debt,[radish]:extra})
    assert.notEqual(goal(s).id,'seedShop')
    play(s,'go-station','go-home','go-farm')
    assert.equal(goal(s).id,'chief')
    act(s,'chief')
    advance(s)
    advance(s,0)
    assert.equal(s.talk,'seedThanks')
    assert.equal(activeLines(s).find(l=>l.condition).condition,extra?'另买种子':'只还种子')
    assert.equal(s.seedShop.debt,0)
    read(s)
    assert.deepEqual(resume(s),s)
  }
})

test('满田首收不自动返种。漏壶一场戏逐句续读，讲完只出借一次，余种充足时不借',()=>{
  let s=fullField()
  assert.deepEqual(s.seeds,basket())
  while(s.talk==='kettle'){
    assert.equal(canBorrow(s),true)
    assert.equal(issueLoan(s),false)
    const next=resume(s)
    assert.deepEqual(next,s)
    s=next
    advance(s)
  }
  assert.equal(s.trip.kettle,true)
  assert.equal(s.seeds[crop],seedRule.loanCount)
  assert.equal(s.seed,crop)
  assert.equal(s.seedShop.debt,seedRule.loanCount)
  assert.equal(missingForLoan(s),seedRule.loanCount)
  assert.equal(repaySeeds(s),false)
  assert.equal(issueLoan(s),false)
  assert.deepEqual(resume(s),s)
  const stocked=chapter('harvest')
  stocked.seeds[crop]=seedRule.lowStock+1
  const before={...stocked.seeds}
  assert.equal(lowSeedStock(stocked),false)
  play(stocked,'plot0')
  assert.equal(stocked.trip.kettle,true)
  assert.deepEqual(stocked.seeds,before)
  assert.equal(stocked.seedShop.debt,0)
  assert.equal(issueLoan(stocked),false)
})

test('首次进镇就能分次采购。少买、买错、已播下的份数都不抵债，归还后余种仍可播',()=>{
  const s=fullField()
  read(s)
  play(s,'chief','go-home','go-room')
  sleep(s)
  read(s)
  play(s,'go-home','go-station','go-town')
  assert.equal(s.trip.stage,'out')
  assert.equal(act(s,'seedShop').open,'seedShop')
  const n=s.seedShop.debt
  buy(s,{[crop]:n-1,[pumpkin]:1})
  assert.equal(missingForLoan(s),1)
  assert.equal(keptPurchase(s),false)
  assert.equal(canRepay(s),false)
  play(s,'parcel')
  assert.equal(finishObject(s,'cargo'),true)
  read(s)
  assert.equal(s.trip.stage,'box')
  buy(s,{[crop]:1})
  assert.equal(missingForLoan(s),0)
  assert.equal(boughtSeeds(s,pumpkin),1)
  assert.equal(keptPurchase(s),true)
  assert.deepEqual(resume(s),s)
  play(s,'noodles')
  assert.equal(finishObject(s,'slips'),true)
  read(s)
  assert.equal(s.trip.stage,'met')
  assert.equal(canShopSeeds(s),true)
  play(s,'go-station')
  assert.equal(finishObject(s,'phone','chief'),true)
  read(s)
  play(s,'go-home','go-farm')
  const short=structuredClone(s)
  short.seeds[crop]=n-1
  assert.equal(missingForLoan(short),1)
  assert.equal(repaySeeds(short),false)
  assert.equal(canRepay(s),true)
  const before=s.seeds[crop]
  act(s,'chief')
  assert.equal(s.talk,'seedReturn')
  read(s,1)
  assert.equal(s.seeds[crop],before)
  assert.equal(s.seedShop.debt,n)
  act(s,'chief')
  assert.equal(s.talk,'seedReturn')
  advance(s)
  assert.ok(currentLine(s)[2])
  assert.deepEqual(resume(s),s)
  advance(s,0)
  assert.equal(s.talk,'seedThanks')
  assert.equal(s.seeds[crop],before-n)
  assert.equal(s.seedShop.debt,0)
  assert.equal(s.seedShop.repaid,n)
  assert.equal(keptPurchase(s),true)
  const words=[]
  while(s.talk){
    assert.deepEqual(resume(s),s)
    words.push(currentLine(s)[1])
    advance(s)
  }
  assert.ok(words.join('').includes(cropCatalog[pumpkin].seedName))
  assert.ok(words.at(-1).includes('我知道'))
  assert.equal(repaySeeds(s),false)
  assert.deepEqual(resume(s),s)
  useItem(s,'seed',pumpkin)
  play(s,'plot0','plot0')
  assert.equal(s.plots[0].crop,pumpkin)
})

test('种摊可混买，空筐与超量拒收。看报价不扣款，换档、改价、重复交钱均失败',()=>{
  const s=chapter('town'),before=structuredClone(s)
  for(const bad of [null,[],{}, {unknown:1},{[crop]:0},{[crop]:-1},{[crop]:0.5},
    {[crop]:'1'},{[crop]:Number.MAX_SAFE_INTEGER},{[crop]:seedRule.orderLimit,[radish]:1}]){
    const bill=quoteSeeds(s,bad)
    assert.ok(bill.reason)
    assert.equal(buySeeds(s,bill),false)
  }
  const cart={[crop]:2,[radish]:1,[pumpkin]:0},bill=quoteSeeds(s,cart)
  const total=price(crop)*2+price(radish)
  assert.deepEqual([bill.count,bill.total,bill.reason],[3,total,''])
  cart[crop]++
  assert.equal(buySeeds(s,{...bill,total:0}),false)
  assert.equal(buySeeds(resume(s),bill),false)
  assert.deepEqual(s,before)
  assert.equal(buySeeds(s,bill),true)
  assert.equal(buySeeds(s,bill),false)
  assert.equal(s.cash,before.cash-total)
  assert.equal(s.spent,before.spent)
  assert.equal(s.seedShop.spent,total)
  assert.equal(s.seedShop.orders,1)
  assert.equal(s.seeds[crop],before.seeds[crop]+2)
  assert.equal(s.seeds[radish],before.seeds[radish]+1)
  assert.equal(s.seeds[pumpkin],before.seeds[pumpkin])
  assert.ok(s.entries.at(-1).text.includes(cropCatalog[radish].seedName))
  assert.deepEqual(resume(s),s)
})

test('付款瞬间复验地点、行程、对白、余额与库存，整单失败不发任何种子',()=>{
  const base=chapter('out'),cart={[radish]:1,[crop]:1}
  for(const change of [s=>s.day++,s=>s.zone='farm',s=>s.trip.stage='home',s=>s.trip.pending='cargo',
    s=>s.talk='parcel',s=>s.cash=price(crop)+price(radish)-1,s=>s.seeds[crop]=Number.MAX_SAFE_INTEGER,
    s=>s.seedShop.spent=Number.MAX_SAFE_INTEGER]){
    const s=structuredClone(base),bill=quoteSeeds(s,cart)
    assert.equal(bill.reason,'')
    change(s)
    const before=structuredClone(s)
    assert.equal(buySeeds(s,bill),false)
    assert.deepEqual(s,before)
  }
  base.cash=price(crop)
  assert.ok(quoteSeeds(base,cart).reason)
  buy(base,{[crop]:1})
  assert.equal(base.cash,0)
})

test('断炊救急仅限手头没钱、无种、无菜、田地空闲，欠种累加且不能靠救急抵账',()=>{
  const s=fullField()
  read(s)
  s.cash=0
  s.produce=basket()
  s.seeds=basket()
  s.plots=s.plots.map(()=>({...s.plots[0]}))
  for(const change of [t=>t.seeds[pumpkin]=1,t=>t.produce[crop]=1,t=>t.crate[radish]=1,
    t=>t.plots[0].stage='growing',t=>t.plots[0].stage='ripe',t=>t.zone='home',
    t=>t.cash=Math.min(...seedOffers.map(o=>o.price))]){
    const blocked=structuredClone(s)
    change(blocked)
    assert.equal(canRescue(blocked),false)
    assert.equal(rescueSeeds(blocked),false)
  }
  assert.equal(canRescue(s),true)
  act(s,'chief')
  assert.equal(s.talk,'seedRescue')
  assert.deepEqual(resume(s),s)
  read(s)
  assert.equal(s.seeds[crop],seedRule.rescueCount)
  assert.equal(s.seedShop.debt,seedRule.loanCount+seedRule.rescueCount)
  assert.equal(missingForLoan(s),s.seedShop.debt)
  assert.equal(rescueSeeds(s),false)
  assert.equal(repaySeeds(s),false)
  assert.deepEqual(resume(s),s)
})

test('旧档不补发借种，种子存档拒绝缺字段、未知作物、超额抵账或伪造账目',()=>{
  const old=chapter('town'),before={...old.seeds}
  delete old.seedShop
  const s=resume(old)
  assert.deepEqual(s.seedShop,seedShopDefaults())
  assert.deepEqual(s.seeds,before)
  assert.equal(issueLoan(s),false)
  buy(s,{[radish]:2})
  const id=cropCatalog[radish].id
  assert.deepEqual(s.seedShop.bought,{[id]:2})
  assert.equal(loanCrop(s),crop)
  for(const damage of [m=>delete m.orders,m=>m.spent=-1,m=>m.orders=3,m=>m.loaned='0',
    m=>m.credit=1,m=>m.debt=-1,m=>m.loanCropId=0,m=>m.bought[id]=1.5,
    m=>m.bought[radish]=1,m=>m.bought[0]=1,m=>m.bought=null]){
    const broken=structuredClone(s)
    damage(broken.seedShop)
    assert.equal(resume(broken),undefined)
  }
})
