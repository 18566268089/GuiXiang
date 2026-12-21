import test from 'node:test'
import assert from 'node:assert/strict'
import { places } from './places.mjs'
import { scenes, ids } from './stories.mjs'
import { W, H, terrain, distance, follow } from './navigation.mjs'

const directions = ['up', 'down', 'left', 'right']
const expected = [...'ABCDEFG']

function onScreen([x,y]) {
  assert.ok(x >= 0 && x <= W && y >= 0 && y <= H, '画面外坐标 ' + [x,y])
}

function walk(nav, from, to) {
  const path = nav.route(from, to)
  assert.deepEqual(path.at(-1), to, '目的地不可达 ' + from + ' → ' + to)
  let prev = from
  for (const next of path) {
    // 每半像素复核一次，避免复用寻路时较稀疏的视线采样。
    const samples = Math.ceil(distance(prev, next) * 2)
    for (let i = 1; i <= samples; ++i) {
      const x = prev[0] + (next[0] - prev[0]) * i / samples
      const y = prev[1] + (next[1] - prev[1]) * i / samples
      if (!nav.valid(x, y)) assert.fail('路线越界 ' + prev + ' → ' + next + '，位置 ' + [x,y])
    }
    prev = next
  }
  const actor = { pos: [...from], path: [...path], dir: 'down' }
  for (let frame = 0; actor.path.length && frame < 1000; ++frame) {
    follow(actor, frame % 2 ? 4.7 : 9.5)
    assert.ok(nav.valid(...actor.pos))
    assert.ok(directions.includes(actor.dir))
  }
  assert.equal(actor.path.length, 0, '自动行走未结束')
  assert.deepEqual(actor.pos, to)
}

test('七幅底图、地点与剧情逐一对应', () => {
  assert.deepEqual(ids, expected)
  assert.deepEqual(Object.keys(places).sort(), expected)
  assert.deepEqual([W,H], [1600,900])
  assert.equal(new Set(ids.map(id => scenes[id].name)).size, expected.length)
  assert.notEqual(scenes.F.receiver, scenes.F.person)
  assert.ok(scenes.F.receiver?.trim())
})

for (const id of expected) {
  const place = places[id]
  const scene = scenes[id]
  const nav = terrain(place)
  const points = [place.start, ...place.stops.map(s => s.at)]

  test(id + ' 出生点、活动范围与三个交互点匹配剧情', () => {
    for (const polygon of [place.field, ...(place.holes ?? [])]) {
      assert.ok(polygon.length >= 3)
      polygon.forEach(onScreen)
    }
    assert.ok(place.height > 0 && place.height < H)
    if (place.cat) assert.ok(nav.valid(...place.cat))
    assert.equal(place.stops.length, 3)
    assert.equal(new Set(points.map(String)).size, 4)
    for (const point of points) {
      onScreen(point)
      assert.ok(nav.valid(...point), '无法站立 ' + point)
    }
    for (const {pin,box:[x,y,w,h],dir} of place.stops) {
      onScreen([x,y])
      onScreen([x+w,y+h])
      assert.ok(w > 0 && h > 0)
      assert.ok(pin[0] >= x && pin[0] <= x+w && pin[1] >= y && pin[1] <= y+h)
      assert.ok(directions.includes(dir))
    }
    assert.equal(scene.tasks.length, 2)
    assert.equal(scene.verbs.length, place.stops.length)
    assert.equal(scene.replies.length, 2)
    for (const reply of scene.replies) assert.equal(reply.length, 2)
    assert.notEqual(scene.replies[0][0], scene.replies[1][0])
    assert.notEqual(scene.replies[0][1], scene.replies[1][1])
    for (const text of [scene.title, scene.place, scene.person, scene.hint, scene.take,
      scene.say, scene.again, scene.extra, ...scene.tasks, ...scene.verbs, ...scene.replies.flat()]) {
      assert.ok(typeof text === 'string' && text.trim().length)
    }
  })

  test(id + ' 出生、取菜、送菜、第三点之间的 12 条路线可走完', () => {
    for (const from of points) for (const to of points) {
      if (from !== to) walk(nav, from, to)
    }
  })

  test(id + ' 键盘八向滑动到边界后能返回所有目标，场外点击落回可走区域', () => {
    for (const from of points) for (const dx of [-6,0,6]) for (const dy of [-6,0,6]) {
      if (!dx && !dy) continue
      let pos = [...from]
      let steps = 0
      for (; steps < 400; ++steps) {
        const next = nav.slide(pos, dx, dy)
        assert.ok(nav.valid(...next), '滑动越界 ' + next)
        assert.ok(next[0] === pos[0] || next[0] === pos[0] + dx)
        assert.ok(next[1] === pos[1] || next[1] === pos[1] + dy)
        if (distance(next, pos) === 0) break
        pos = next
      }
      assert.ok(steps > 0 && steps < 400, '起点卡住或无法停止 ' + [from,dx,dy])
      for (const to of points) assert.deepEqual(nav.route(pos, to).at(-1), to)
    }
    for (const target of [[0,0],[W,0],[0,H],[W,H],[-1,H/2],[W+25,H+25]]) {
      assert.equal(nav.valid(...target), false)
      const path = nav.route(place.start, target)
      assert.ok(path.length)
      for (const p of path) assert.ok(nav.valid(...p))
    }
  })
}

test('G 蓝色三轮车挡住去小船的直线，点击和键盘都不能穿车', () => {
  const place = places.G
  const nav = terrain(place)
  const [pickup, delivery, boat] = place.stops.map(s => s.at)
  const cart = [618,454]
  assert.equal(nav.valid(...cart), false)
  for (const from of [place.start, pickup, delivery]) {
    assert.equal(nav.clear(from, boat), false)
    assert.ok(nav.route(from, boat).length > 1)
    assert.ok(nav.route(boat, from).length > 1)
  }
  const projected = nav.route(place.start, cart).at(-1)
  assert.ok(nav.valid(...projected))
  assert.ok(distance(projected, cart) < distance(place.start, cart))
  walk(nav, place.start, projected)
  let pos = [...pickup]
  for (let i = 0; i < 40; ++i) {
    pos = nav.slide(pos, 0, -6)
    assert.ok(nav.valid(...pos))
  }
  assert.ok(pos[1] > cart[1] && pos[1] < pickup[1])
  assert.deepEqual(nav.slide(pos, 0, -6), pos)
  assert.deepEqual(nav.slide(pos, 6, -6), [pos[0]+6,pos[1]])
})
