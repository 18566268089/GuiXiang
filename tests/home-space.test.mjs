import test from 'node:test'
import assert from 'node:assert/strict'
import {chapter} from '../src/debug/gm-chapters.mjs'
import {act} from '../src/core/state.mjs'
import {restore} from '../src/save/restore.mjs'
import {encodeProgress} from '../src/save/dialogue-save.mjs'
import {passable,scenes} from '../src/world/geography.mjs'
import {world} from '../src/world/world.mjs'
import {path,lineClear} from '../src/shared/terrain.mjs'

const room=scenes.room
const can=(x,y,zone='room',pad)=>passable(zone,x,y,pad)
const door=room.points.find(q=>q.id==='go-home')

test('小屋扩建保留旧档可站立的区域，新增地面能走到并返回门前',()=>{
  // 800 × 544 旧房间中家具挡住的整像素范围。旧档先校验脚下坐标，新增碰撞会使旧档失效。
  const oldWalls=[
    [73,164,209,235],[237,148,349,199],[385,147,443,183],[444,157,528,202],
    [544,164,686,222],[666,335,756,393],[230,336,344,386],[186,331,236,369],
    [267,410,313,436],[81,409,145,451],[483,358,571,414]
  ]
  let before=0,after=0
  for(let y=0;y<=room.h;y++)for(let x=0;x<=room.w;x++){
    const open=can(x,y)
    if(open)after++
    if(x<42||x>758||y<161||y>504||oldWalls.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b))continue
    before++
    if(!open)assert.fail('旧档位置被遮挡 '+x+','+y)
  }
  assert.ok(after>=before*1.5)
  assert.equal(door.x,room.spawns.home.x)
  assert.ok(door.y>room.spawns.home.y)
  const s=chapter('cook')
  for(const [x,y] of [[402,374],[400,420],[400,487],[619,263],[758,504],[902,267],[274,551],[890,553]]){
    const start={x,y}
    const loaded=restore(encodeProgress({...s,pos:start}))
    assert.deepEqual(loaded?.pos,start)
    const route=path(start,door,'room',can)
    assert.equal(route.at(-1),door)
    for(const [i,p] of route.entries())assert.ok(lineClear(i?route[i-1]:start,p,'room',can))
  }
})

test('从院子进屋后，方向键或摇杆向下走能直接从新门口回到院子',()=>{
  for(const joystick of [false,true]){
    const s=chapter('free')
    act(s,'go-home')
    act(s,'go-room')
    assert.equal(s.zone,'room')
    const scene=world({getContext:()=>null},null,{act:id=>act(s,id)})
    scene.reset(s)
    if(!joystick)scene.keys.add('arrowdown')
    for(let i=0;i<60&&s.zone==='room';i++)scene.move(1/60,{x:0,y:Number(joystick)},false)
    assert.equal(s.zone,'home')
    assert.deepEqual(s.pos,scenes.home.spawns.room)
  }
})
