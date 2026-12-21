import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {resolve,basename} from 'node:path'
import {build} from 'esbuild'
import {rows} from '../src/data/tables.mjs'
import {districts,exits,locations,pointLabel,visits} from '../src/data/maps.mjs'
import {scenes,passable} from '../src/world/geography.mjs'
import {nextHop,onBus} from '../src/systems/travel/town-walk.mjs'

test('十个区域共用出口和落脚点，100 组起终点均可达，步行不会跳过两座车站',()=>{
  const zones=Object.keys(scenes)
  assert.equal(zones.length,10)
  assert.equal(Object.values(districts).flat().length,15)
  assert.ok(districts.street.some(([key])=>key==='ownShop'))
  assert.equal(Object.keys(visits).length,9)
  for(const [zone,scene] of Object.entries(scenes)){
    for(const {x,y} of [...scene.points,...Object.values(scene.spawns)]){
      assert.ok(passable(zone,x,y),zone+' '+x+','+y)
    }
    for(const exit of exits[zone]){
      assert.ok(scene.points.some(point=>point.id==='go-'+exit.to))
      assert.ok(scenes[exit.to].spawns[zone])
      assert.ok(exits[exit.to].some(reverse=>reverse.to===zone))
      assert.equal(onBus(zone,exit.to),[zone,exit.to].sort().join('/')==='station/town')
    }
    for(const dest of zones){
      let here=zone
      const seen=new Set()
      while(here!==dest){
        assert.ok(!seen.has(here),zone+' 到 '+dest+' 循环')
        seen.add(here)
        const next=nextHop(here,dest)
        assert.ok(exits[here].some(e=>e.to===next))
        here=next
      }
      assert.equal(nextHop(dest,dest),dest)
    }
  }
})

test('只改内存中的地图行，落脚点、路牌、寻路、镇图、见闻和剧情站位同步改变',async()=>{
  const data=Object.fromEntries(['zone','mapSpawn','mapPoint','mapExit','mapStage','townStop','townVisit']
    .map(key=>[key,structuredClone(rows(key))]))
  const station=data.zone.find(z=>z.key==='station').id
  const town=data.zone.find(z=>z.key==='town').id
  const hardware=data.mapPoint.find(p=>p.key==='hardware')
  const area=data.zone.find(z=>z.id===hardware.zoneId)
  const spawn=data.mapSpawn.find(p=>p.zoneId===station&&p.origin==='start')
  const stage=data.mapStage.find(r=>r.talk==='outward')
  const stop=data.townStop.find(row=>row.pointId===hardware.id)
  const visit=data.townVisit.find(row=>row.pointId===hardware.id)
  const roads=data.mapExit.filter(e=>data.mapPoint.some(p=>p.id===e.pointId&&p.zoneId===town&&e.passage==='foot'))
  const oldRoute=nextHop('town','school')
  ;[roads[0].priority,roads[1].priority]=[roads[1].priority,roads[0].priority]
  area.name='槐树街'
  hardware.label='补锅铺'
  hardware.x+=1
  spawn.x+=1
  stage.y+=1
  stop.label='桥头补锅铺'
  visit.journal='补好了一口锅。'
  const {outputFiles}=await build({
    stdin:{resolveDir:resolve(import.meta.dirname,'../src'),contents:`
      export {locations,stageAt,pointLabel} from './data/maps.mjs'
      export {scenes} from './world/geography.mjs'
      export {nextHop,places} from './systems/travel/town-walk.mjs'
      export {townAtlas} from './ui/town-map.mjs'`},
    write:false,bundle:true,format:'esm',
    plugins:[{name:'map-fixture',setup(builder){
      builder.onLoad({filter:/\.json$/},({path})=>{
        const name=basename(path,'.json')
        if(Object.hasOwn(data,name))return {contents:JSON.stringify(data[name]),loader:'json'}
      })
    }}]
  })
  const mod=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
  assert.equal(mod.scenes.station.spawns.start.x,spawn.x)
  assert.equal(mod.scenes.street.points.find(p=>p.id==='hardware').x,hardware.x)
  assert.equal(mod.locations.street,area.name)
  assert.equal(mod.pointLabel('street','hardware'),hardware.label)
  assert.equal(mod.stageAt('station','driver','outward').y,stage.y)
  assert.notEqual(mod.nextHop('town','school'),oldRoute)
  assert.deepEqual(mod.places.hardware,['street',hardware.label,visit.journal])
  const html=mod.townAtlas({zone:'street',trip:{stage:'done'},minute:720})
  assert.ok(html.includes(area.name)&&html.includes(stop.label))
  assert.equal(locations.street,rows('zone').find(z=>z.key==='street').name)
  assert.equal(pointLabel('street','hardware'),rows('mapPoint').find(p=>p.key==='hardware').label)
})

test('地图导表拒绝缺出口、非法站位、错误帧、挡路及错配见闻',()=>{
  const validation=spawnSync(process.env.PYTHON||'python',['-B','-X','utf8','-c',`
import json,sys
from pathlib import Path
from copy import deepcopy
sys.path.insert(0,'tools/config')
from map_rules import validate
def load(p):return json.loads(Path(p).read_text(encoding='utf-8'))
schema=load('config/schema/tables.json')
src={k:{r['id']:r for r in load('config/generated/'+k+'.json')} for k in schema['tables']}
def check(db):
    errors=[]
    validate(db,schema,lambda *args:errors.append(args))
    return errors
assert not check(src)
for table,field,bad in [('mapStage','talk','missing'),('mapObject','tile',-1),
                         ('mapSpawn','x',0),('townVisit','pointId',-1),('mapExit','pointId',-1),
                         ('mapBank','periodA',0),('townCopy','text','{bad}')]:
    db=deepcopy(src)
    next(iter(db[table].values()))[field]=bad
    errors=check(db)
    assert any(e[0] in (table,'mapPoint') for e in errors),(table,errors)
db=deepcopy(src)
next(a for a in db['atlas'].values() if a['key']=='houses')['preload']=False
assert any(e[0]=='mapObject' for e in check(db))
`],{cwd:resolve(import.meta.dirname,'..'),encoding:'utf8'})
  assert.equal(validation.status,0,validation.stdout+validation.stderr)
})
