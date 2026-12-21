import test from 'node:test'
import assert from 'node:assert/strict'
import {
  W, H, RW, RH, sites, outside, cabins, buildings, seats, treeList, bridges,
  start, pass, distance, closestSite, path, lineClear, plot, center, riverHalf,
} from '../terrain.mjs'
import { size } from '../gardening.mjs'
import { crowd, spots } from '../walk.mjs'
import { create } from '../engine.mjs'
import { people } from '../social.mjs'

// Pointer movement aims slightly below the object. Test the rendered path too:
// a route can have legal vertices and still brush a wall between those points.
function route(from, dest, label, room = '') {
  const steps = path(from, dest, room)
  assert.ok(steps.length, label + ' 找不到路线')
  let prev = from
  for (const p of steps) {
    assert.ok(lineClear(prev, p, room), label + ' 路段受阻')
    const span = distance(prev, p)
    for (let step = 1; step < span; ++step) {
      const x = prev.x + (p.x - prev.x) * step / span
      const y = prev.y + (p.y - prev.y) * step / span
      if (!pass(x, y, room)) {
        assert.fail(label + ' 路线在 (' + x.toFixed(2) + ', ' + y.toFixed(2) + ') 与场景碰撞')
      }
    }
    assert.ok(pass(p.x, p.y, room), label + ' 落脚点不可走')
    prev = p
  }
  return steps
}

function reachable(from, object, label, range, room = '', offset = 24) {
  const dest = { x: object.x, y: object.y + offset }
  const last = route(from, dest, label, room).at(-1)
  assert.ok(distance(last, object) <= range, label + ' 未进入互动范围')
  return last
}

test('出生点与门外落脚点均可通行，地图边界、树干与建筑会挡路', () => {
  const p = start()
  assert.ok(pass(p.x, p.y))
  assert.equal(closestSite(p.x, p.y), 'home')
  assert.deepEqual([p.dir, p.room, p.ride], ['down', '', false])
  for (const [x, y] of [[0, p.y], [W, p.y], [p.x, 0], [p.x, H]]) assert.equal(pass(x, y), false)
  for (const {x, y, h, id} of buildings) {
    assert.equal(pass(x, y - h / 3), false, id)
    assert.equal(pass(x, y + 63), true, id)
    assert.equal(closestSite(x, y + 63), id)
  }
  assert.ok(treeList.length)
  for (const {x, y} of treeList) assert.equal(pass(x, y), false, '树干 ' + x + ',' + y)
})

test('旧档迁移前的连片地形可抵达八个地点、场外互动对象和全部菜畦', () => {
  const p = start()
  assert.equal(Object.keys(sites).length, 8)
  for (const id of Object.keys(sites)) assert.ok(outside.some(o => o[4] === id), id)
  for (const [x, y, , label] of outside) reachable(p, {x, y}, label, 71)
  for (let i = 0; i < size; i++) {
    const [x, y] = plot(i)
    reachable(p, { x, y }, '菜畦 ' + i, 43, '', 6)
  }
})

test('五十五间室内不穿墙、不穿家具，每个可操作点都能走近再返回门垫', () => {
  const spawn = { x: 400, y: 423 }
  const exit = { x: 400, y: 493 }
  assert.equal(cabins.length, 55)
  for (const room of cabins) {
    assert.ok(pass(spawn.x, spawn.y, room))
    assert.ok(pass(exit.x, exit.y, room))
    for (const [x, y] of [[0, 320], [RW, 320], [400, 0], [400, RH]]) assert.equal(pass(x, y, room), false)
    for (const [x, y, , type, label] of seats[room]) {
      assert.equal(pass(x, y, room), false, room + ' 家具中心')
      if (!type) continue
      const arrived = reachable(spawn, {x, y}, label, 81, room)
      reachable(arrived, exit, label + ' → 门垫', 81, room)
    }
  }
})

test('两座桥都能直行过河，非桥位置需绕行，点击水面会停在岸上', () => {
  assert.equal(bridges.length, 2)
  for (const y of bridges) {
    const c = center(y)
    const d = riverHalf(y) + 64
    const west = { x: c - d, y }
    const east = { x: c + d, y }
    assert.deepEqual(route(west, east, '桥面 ' + y), [east])
    assert.ok(lineClear(east, west))
    assert.equal(pass(center(y + 64), y + 64), false)
    assert.equal(pass(center(y - 64), y - 64), false)
  }
  const y = 920
  const c = center(y)
  const d = riverHalf(y) + 64
  const west = { x: c - d, y }
  const east = { x: c + d, y }
  assert.ok(!lineClear(west, east))
  const crossing = route(west, east, '跨河绕行')
  assert.ok(crossing.some(p => bridges.some(b => Math.abs(p.y - b) < 49)))
  assert.ok(distance(crossing.at(-1), east) < 1)
  const bank = route(west, { x: c, y }, '向河心移动').at(-1)
  assert.ok(bank.x <= center(bank.y)-riverHalf(bank.y))
  const right=route(east, { x:c-30, y }, '东岸点水').at(-1)
  assert.ok(right.x >= center(right.y)+riverHalf(right.y))
})

test('旧档在四个时段与节庆聚集时，街坊均有可达的落脚点', () => {
  const s = create('木棉', 'life', {}, 9)
  const ids = people.map(p => p.id).sort()
  const checked = new Set()
  for (const day of [0, 1, 2, 3, 4, 7, 10]) {
    for (const hour of [7, 12, 17, 21]) {
      s.days = day
      s.minute = hour * 60
      const actors = crowd(s)
      assert.deepEqual(actors.map(a => a.id).sort(), ids)
      if (day === 1 && hour === 17) assert.ok(actors.every(a => a.place === 'square'))
      for (const a of actors) {
        assert.ok(pass(a.x, a.y), a.name)
        const key = a.x + ',' + a.y
        if (checked.has(key)) continue
        checked.add(key)
        reachable(start(), a, a.name + ' · ' + sites[a.place][2], 79)
      }
    }
  }
  assert.ok(checked.size >= ids.length)
})

test('同日重载不在已采集点周围补刷或移动其他捡拾物',()=>{
 const s=create('小满')
 const first=spots(s)
 assert.ok(first.length>2)
 s.home.gather=first.filter((_,i)=>i%2===0).map(o=>o.index)
 assert.deepEqual(spots(s),first.filter((_,i)=>i%2===1))
})

test('码头能从岸边走到木板尽头，侧面与尽头以外仍是水面',()=>{
 assert.ok(lineClear({x:1072,y:977},{x:1232,y:977}))
 for(const [x,y] of [[1246,977],[1216,939],[1216,1014]])assert.equal(pass(x,y),false)
})
