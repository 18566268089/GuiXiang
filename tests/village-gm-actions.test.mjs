import test from 'node:test'
import assert from 'node:assert/strict'
import {world} from '../src/data/world-data.mjs'
import {locations,crops,materials,pace} from '../src/data/data.mjs'
import {act,advance,doWork,restore,tick,useItem} from '../src/core/state.mjs'
import {bus,finishObject} from '../src/systems/travel/trip.mjs'
import {cashMax,gmAction} from '../src/debug/gm-actions.mjs'
import {chapter} from '../src/debug/gm-chapters.mjs'

function check(s,command,value,success=true){
  const original=structuredClone(s)
  const result=gmAction(s,command,value)
  assert.deepEqual(s,original,'命令改动了传入的进度')
  assert.ok(result.message)
  if(!success){
    assert.deepEqual(Object.keys(result),['message'],command+' '+value)
    return result.message
  }
  assert.ok(result.state,result.message)
  assert.deepEqual(restore(JSON.stringify(result.state)),result.state)
  return result.state
}
const reject=(s,command,value)=>check(s,command,value,false)
function read(s){
  while(s.talk)advance(s,0)
  assert.deepEqual(restore(JSON.stringify(s)),s)
}

test('GM 现金、补给和状态恢复不影响原档，不接受错误命令、无效数值和坏档',()=>{
  const s=chapter('free')
  for(const value of [-1,1.25,NaN,Infinity,'15','',null,false,cashMax+1])reject(s,'cash',value)
  for(const value of [0,cashMax])assert.equal(check(s,'cash',value).cash,value)
  for(const command of ['warp','stock','__proto__','constructor'])reject(s,command,'__proto__')
  reject({...s,day:0},'cash',0)
  reject(null,'recover')
  const full=check({...s,energy:1,mood:1},'recover')
  assert.equal(full.energy,world.opening.energy)
  assert.equal(full.mood,world.maxMood)
  for(const key of ['produce','seeds']){
    const gained=check(s,'stock',key)
    for(const crop of Object.keys(crops))assert.equal(gained[key][crop],s[key][crop]+10)
    assert.equal(gained.harvests,0)
  }
  assert.equal(check(s,'stock','bamboo').bamboo,s.bamboo+10)
  reject({...s,bamboo:Number.MAX_SAFE_INTEGER},'stock','bamboo')
})

test('GM 传送保留见面事件、禁止抢跑首趟班车、物件交互和点灯',()=>{
  const farm=chapter('free')
  assert.match(reject(farm,'warp','town'),/剧情/)
  const center=check(farm,'warp','center')
  assert.equal(center.talk,'teacher')
  for(const command of ['warp','time','recover','tomorrow'])reject(center,command)
  read(center)
  assert.equal(center.met,true)
  const out=chapter('out')
  reject(out,'warp','room')
  reject(out,'warp','street')
  act(out,'parcel')
  assert.equal(out.trip.pending,'cargo')
  reject(out,'cash',1)
  reject(out,'tomorrow')
  const met=chapter('chen')
  act(met,'noodles');read(met)
  assert.equal(finishObject(met,'slips'),true)
  read(met)
  const homebound=check(met,'warp','home')
  assert.equal(homebound.talk,'returning')
  read(homebound)
  assert.equal(homebound.trip.pending,'phone')
  assert.equal(finishObject(homebound,'phone','self'),true)
  read(homebound)
  const doorstep=check(homebound,'warp','room')
  assert.equal(doorstep.talk,'walkHome')
  read(doorstep)
  const room=check(doorstep,'warp','room')
  assert.equal(room.trip.stage,'home')
  reject(room,'tomorrow')
  reject(room,'warp','town')
})

test('GM 点灯后十区之间均可传送，天黑进镇不越过末班，回村允许调到夜里',()=>{
  const base=chapter('town')
  tick(base,1)
  for(const from of Object.keys(locations)){
    const here=from===base.zone?base:check(base,'warp',from)
    reject(here,'warp',from)
    for(const to of Object.keys(locations)){
      if(from===to)continue
      const there=check(here,'warp',to)
      assert.equal(there.zone,to)
      assert.equal(there.minute,base.minute)
      assert.equal(there.talk,'')
    }
  }
  for(const value of [bus.lastBack+1,pace.dayStart-1,430.1,NaN,'900'])reject(base,'time',value)
  assert.equal(check(base,'time',bus.lastBack).minute,bus.lastBack)
  const room=check(base,'warp','room')
  reject(room,'time',pace.dayEnd+1)
  const night=check(room,'time',pace.dayEnd)
  assert.equal(night.night,true)
  const river=check(night,'warp','wharf')
  assert.equal(river.minute,bus.lastBack)
  assert.equal(river.night,false)
  assert.ok(river.walks.visited.includes('wharf'))
  const next=check(river,'tomorrow')
  assert.equal(next.day,base.day+1)
  assert.equal(next.minute,pace.dayStart)
  assert.equal(next.zone,'room')
})

test('GM 补齐未捡到的材料仍需亲手修窗，教学期间不能调时间或提前催熟',()=>{
  const gather=chapter('gather')
  act(gather,materials[1])
  const withWood=check(gather,'materials')
  assert.deepEqual(new Set(withWood.picked),new Set(materials))
  reject(withWood,'materials')
  act(withWood,'go-home')
  assert.equal(act(withWood,'go-room').open,'repair')
  doWork(withWood,'repair');read(withWood)
  for(const s of [withWood,chapter('lesson')]){
    reject(s,'warp','farm')
    reject(s,'time',pace.dusk)
    for(const command of ['materials','tomorrow','water','ripe'])reject(s,command)
  }
  doWork(withWood,'cook');read(withWood)
  const dawn=check(withWood,'tomorrow')
  assert.equal(dawn.talk,'dawn')
  assert.equal(dawn.day,2)
})

test('GM 浇水和过夜沿用菜地生长，催熟保留竹架，实际收菜后才会触发首收和结算',()=>{
  const farm=chapter('free')
  reject(farm,'ripe')
  reject(farm,'water')
  useItem(farm,'seed','南瓜')
  act(farm,'plot1');act(farm,'plot1')
  useItem(farm,'stake','',1)
  const wet=check(farm,'water')
  assert.ok(wet.plots[1].wet)
  const morning=check(wet,'tomorrow')
  assert.equal(morning.plots[1].age,1)
  const ripe=check(morning,'ripe')
  assert.equal(ripe.plots[1].stage,'ripe')
  assert.equal(ripe.plots[1].stake,true)
  assert.equal(ripe.plots[1].age,crops.南瓜.nights)
  assert.deepEqual(ripe.plots[2],farm.plots[2])
  assert.equal(ripe.harvests,0)
  reject(ripe,'ripe')
  const harvest=check(ripe,'warp','farm')
  act(harvest,'plot1')
  assert.equal(harvest.talk,'first')
  read(harvest)
  assert.equal(harvest.produce.南瓜,crops.南瓜.yield+1)
  useItem(harvest,'pack','南瓜')
  const early=check(harvest,'tomorrow')
  assert.equal(early.talk,'notice')
  read(early)
  assert.equal(early.day,4)
  assert.equal(early.cash,harvest.cash+crops.南瓜.price)
  assert.equal(check(early,'warp','town').talk,'outward')
  const notice=check(check(harvest,'warp','room'),'time',pace.dusk)
  assert.equal(notice.talk,'notice')
  read(notice)
  assert.equal(notice.day,3)
  reject(notice,'warp','town')
})
