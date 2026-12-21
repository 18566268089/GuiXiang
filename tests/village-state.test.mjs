import test from 'node:test'
import assert from 'node:assert/strict'
import { scenes, passable } from '../src/world/geography.mjs'
import { crops, initialCash, materials, pace, plotCount } from '../src/data/data.mjs'
import { inventory } from '../src/ui/pack.mjs'
import { available, ingredients, recipes } from '../src/systems/cooking/recipes.mjs'
import { eat } from '../src/core/commands.mjs'
import {encodeProgress} from '../src/save/dialogue-save.mjs'
import {
  act, advance, block, clock, currentLine, doWork, farm, full, newGame, nextJob,
  quote, ready, restore, sleep, tick, useItem, visible
} from '../src/core/state.mjs'
// 冻结重构前的发放结果，独立于作物数量和运行时奖励实现。
const openingSeeds = Object.freeze({ 菜心: 3, 萝卜: 2, 南瓜: 1 })

// 路线测试只使用玩家可执行的动作。每一行对白与每次换区都可以是重读点。
function roundTrip(s) {
  const loaded = restore(encodeProgress(s))
  assert.deepEqual(loaded, s, [s.day, s.zone, s.phase, s.talk, s.line].join('/'))
  return loaded
}
function finish(s, name, answer = 0) {
  assert.equal(s.talk, name)
  const read = []
  while (s.talk) {
    assert.ok(read.length < 60, name + ' 对白未结束')
    const [who, line, options] = currentLine(roundTrip(s))
    read.push([who, line])
    advance(s, options ? answer : undefined)
  }
  roundTrip(s)
  return read
}
function go(s, to) {
  act(s, 'go-' + to)
  assert.equal(s.zone, to)
  roundTrip(s)
}
function refuse(s, to, message) {
  const before = roundTrip(s)
  const result = act(s, 'go-' + to)
  assert.ok(result.message)
  if (message) assert.equal(result.message, message)
  assert.deepEqual(s, before)
}
function returnHome() {
  const s = newGame()
  finish(s, 'arrival')
  go(s, 'home')
  act(s, 'chief')
  finish(s, 'door')
  return s
}
function atDinner() {
  const s = returnHome()
  go(s, 'hill')
  for (const m of materials) act(s, m)
  go(s, 'home')
  assert.equal(act(s, 'go-room').open, 'repair')
  doWork(s, 'repair')
  finish(s, 'hungry')
  return s
}
function atDawn() {
  const s = atDinner()
  doWork(s, 'cook')
  finish(s, 'night')
  act(s, 'bed')
  finish(s, 'dawn')
  return s
}
function startLesson() {
  const s = atDawn()
  go(s, 'home')
  finish(s, 'morning')
  go(s, 'farm')
  finish(s, 'field')
  return s
}
function free() {
  const s = startLesson()
  for (const name of ['seed', 'water', 'taught']) {
    act(s, 'plot0')
    finish(s, name)
  }
  return s
}
function tomorrow(s) {
  if (s.zone !== 'room') {
    if (s.zone !== 'home') go(s, 'home')
    go(s, 'room')
  }
  assert.equal(act(s, 'bed').open, 'sleep')
  const day = s.day
  sleep(s)
  if (s.talk === 'notice') finish(s, 'notice')
  assert.equal(s.day, day + 1)
  go(s, 'home')
}

test('村庄以老屋为中心，车站、村中心、后山、田垄方位正确，各区出入口能落脚', () => {
  const point = id => scenes.home.points.find(p => p.id === 'go-' + id)
  const door = point('room')
  assert.ok(point('hill').y < door.y && point('farm').y > door.y)
  assert.ok(point('station').x < door.x && point('center').x > door.x)
  for (const [zone, area] of Object.entries(scenes)) {
    for (const p of [...Object.values(area.spawns), ...area.points]) {
      assert.ok(passable(zone, p.x, p.y), zone + ' 的落脚点被挡住 ' + JSON.stringify(p))
    }
  }
  assert.equal(passable('center', ...scenes.center.pond.slice(0, 2)), false)
})

test('首日独自下车，独白不能被移动或交互打断，村长只在老屋门前相遇', () => {
  const s = newGame()
  assert.equal(s.zone, 'station')
  assert.equal(s.day, 1)
  assert.equal(s.cash, initialCash)
  assert.equal(full(s.seeds), 0)
  const before = roundTrip(s)
  act(s, 'chief')
  act(s, 'go-home')
  doWork(s, 'repair')
  sleep(s)
  tick(s, 86400)
  assert.deepEqual(s, before)
  const lines = finish(s, 'arrival')
  assert.ok(lines.some(([speaker]) => speaker === '心里话'))
  assert.ok(lines.every(([speaker]) => !speaker || speaker === '心里话'))
  refuse(s, 'town')
  go(s, 'home')
  assert.ok(visible(s, 'chief'))
  for (const zone of ['center', 'farm']) refuse(s, zone, '先修缮房屋吧。')
  act(s, 'go-room')
  const doorstep = finish(s, 'door')
  assert.ok(doorstep.some(([speaker, line]) => speaker === '村长' && line.includes('后山')))
  assert.equal(visible(s, 'chief'), false)
})

test('首日可来回探索，木板和藤条不重复，未完成修屋不入夜', () => {
  const s = returnHome()
  tick(s, 86400)
  assert.equal(s.minute, pace.dayStart)
  assert.equal(clock(s), '白天')
  for (const zone of ['center', 'farm']) refuse(s, zone, '先修缮房屋吧。')
  refuse(s, 'room')
  go(s, 'station')
  refuse(s, 'town')
  go(s, 'home')
  go(s, 'hill')
  for (const m of ['wood2', 'wood0', 'vine']) {
    assert.ok(visible(s, m))
    act(s, m)
    assert.equal(visible(s, m), false)
    const before = roundTrip(s)
    act(s, m)
    assert.deepEqual(s, before)
  }
  assert.equal(ready(s), false)
  go(s, 'home')
  doWork(s, 'repair')
  refuse(s, 'room')
  go(s, 'hill')
  act(s, 'wood1')
  assert.ok(ready(s))
  go(s, 'home')
  const before = roundTrip(s)
  assert.equal(act(s, 'go-room').open, 'repair')
  tick(s, 86400)
  assert.deepEqual(s, before)
  doWork(s, 'repair')
  assert.equal(clock(s), '夜晚')
  assert.equal(s.zone, 'room')
  assert.equal(s.day, 1)
  assert.equal(s.talk, 'hungry')
})

test('先取齐材料再回来，也必须见过村长才能修房', () => {
  const s = newGame()
  finish(s, 'arrival')
  go(s, 'home')
  go(s, 'hill')
  for (const m of materials) act(s, m)
  go(s, 'home')
  doWork(s, 'repair')
  assert.equal(s.night, false)
  act(s, 'go-room')
  finish(s, 'door')
  assert.equal(act(s, 'go-room').open, 'repair')
})

const inBag = (s, name) => inventory(s).find(i => i.name === name)?.count || 0

test('行囊按实际进度收起修窗材料，首晚白饭和鸡蛋只在吃饭时一起用掉', () => {
  const s = returnHome()
  go(s, 'hill')
  for (const m of materials) act(s, m)
  assert.equal(inBag(s, '木板'), 3)
  assert.equal(inBag(s, '藤条'), 1)
  assert.equal(eat(s, 'egg'), false)
  go(s, 'home')
  doWork(s, 'repair')
  assert.equal(inBag(s, '木板') + inBag(s, '藤条'), 0)
  assert.equal(eat(s, 'egg'), false)
  finish(s, 'hungry')
  const before = roundTrip(s)
  for (const n of ['白饭', '鸡蛋']) {
    assert.equal(ingredients(s)[n], 1)
    assert.equal(inBag(s, n), 1)
  }
  assert.equal(available(s, 'egg'), '')
  assert.equal(eat(s, '菜心'), false)
  assert.equal(eat(s, '无此菜'), false)
  assert.deepEqual(s, before)
  assert.ok(eat(s, 'egg'))
  const after = roundTrip(s)
  assert.equal(after.talk, 'night')
  assert.equal(after.lastMeal, 1)
  assert.equal(inBag(s, '白饭') + inBag(s, '鸡蛋'), 0)
  assert.equal(eat(s, 'egg'), false)
  assert.deepEqual(s, after)
})

test('三道家常菜只用行囊里的菜，种子、竹筐与次日结算独立', () => {
  assert.deepEqual(recipes.map(r => r.id), ['egg', '菜心', '萝卜', '南瓜'])
  for (const n of Object.keys(crops)) {
    const s = free()
    const supply = s.seeds[n]
    assert.ok(supply > 0)
    assert.equal(inBag(s, n + '籽'), supply)
    s.produce[n] = 2
    assert.equal(eat(s, n), false)
    for (let i = 0; i < 2; i++) assert.ok(useItem(s, 'pack', n))
    go(s, 'home')
    go(s, 'room')
    assert.equal(inBag(s, n), 0)
    assert.ok(available(s, n).includes(n))
    assert.equal(eat(s, n), false)
    go(s, 'home')
    go(s, 'farm')
    assert.ok(useItem(s, 'unpack', n))
    go(s, 'home')
    go(s, 'room')
    assert.equal(inBag(s, n), 1)
    assert.equal(ingredients(s)[n], 1)
    assert.ok(available(s, 'egg'))
    assert.equal(available(s, n), '')
    assert.ok(eat(s, n))
    const after = roundTrip(s)
    assert.equal(inBag(after, n), 0)
    assert.equal(after.crate[n], 1)
    assert.equal(after.seeds[n], supply)
    assert.match(available(after, n), /吃饱/)
    assert.equal(eat(s, n), false)
    assert.deepEqual(s, after)
    sleep(s)
    assert.equal(s.cash, after.cash + crops[n].price)
    assert.ok(available(s, n).includes(n))
  }
})

test('修屋直达夜晚，饭未吃完不能上床；饭后独白结束才进入次日', () => {
  const s = atDinner()
  refuse(s, 'home')
  const before = roundTrip(s)
  assert.ok(act(s, 'bed').message)
  assert.equal(act(s, 'stove').open, 'cook')
  sleep(s)
  tick(s, 86400)
  assert.deepEqual(s, before)
  doWork(s, 'cook')
  sleep(s)
  assert.equal(s.day, 1)
  assert.ok(finish(s, 'night').some(([speaker]) => speaker === '心里话'))
  assert.ok(act(s, 'stove').message)
  refuse(s, 'home')
  act(s, 'bed')
  assert.equal(s.day, 2)
  assert.equal(clock(s), '清晨')
  assert.equal(s.zone, 'room')
  finish(s, 'dawn')
  assert.equal(full(s.seeds), 0)
  assert.ok(act(s, 'bed').message)
  go(s, 'home')
  assert.equal(s.talk, 'morning')
  assert.equal(full(s.seeds), 0)
  finish(s, 'morning')
  assert.deepEqual(s.seeds, openingSeeds)
  assert.equal(s.bamboo, 2)
  for (const zone of ['center', 'hill', 'station']) refuse(s, zone)
})

test('村长带种第一垄，翻土、播种、浇水、听完叮嘱后才解锁，车站仍不能去镇子', () => {
  const s = startLesson()
  assert.equal(s.plots.length, plotCount)
  const before = roundTrip(s)
  tick(s, 86400)
  assert.ok(act(s, 'plot1').message)
  assert.ok(act(s, 'crate').message)
  useItem(s, 'seed', '南瓜')
  assert.deepEqual(s, before)
  const p = s.plots[0]
  assert.equal(nextJob(p), '翻土')
  act(s, 'plot0')
  finish(s, 'seed')
  assert.equal(nextJob(p), '播种')
  go(s, 'home')
  refuse(s, 'center')
  go(s, 'farm')
  assert.equal(s.talk, '')
  act(s, 'plot0')
  finish(s, 'water')
  assert.equal(s.seeds.菜心, openingSeeds.菜心 - 1)
  assert.equal(p.crop, '菜心')
  assert.equal(nextJob(p), '浇水')
  act(s, 'plot0')
  assert.ok(block(s, 'center'))
  assert.equal(p.wet, true)
  finish(s, 'taught')
  assert.equal(s.phase, 'free')
  assert.equal(s.minute, pace.freeStart)
  go(s, 'home')
  go(s, 'hill')
  go(s, 'home')
  go(s, 'station')
  refuse(s, 'town')
  tick(s, 86400)
  assert.equal(s.minute, pace.dayEnd)
  assert.equal(s.night, true)
  assert.equal(s.day, 2)
  refuse(s, 'town')
})

test('初遇许知书可在回答前读档，选项决定当下与隔日回应，误触不能代答', () => {
  const s = free()
  go(s, 'home')
  go(s, 'center')
  assert.equal(s.talk, 'teacher')
  while (!currentLine(s)[2]) {
    assert.equal(s.talk, 'teacher')
    advance(s)
  }
  const paused = roundTrip(s)
  advance(s)
  advance(s, 2)
  tick(s, 100)
  assert.deepEqual(s, paused)
  const paths = [0, 1].map(answer => {
    const p = roundTrip(paused)
    advance(p, answer)
    const now = finish(p, 'teacher')
    assert.ok(p.met)
    assert.equal(p.meetDay, 2)
    assert.equal(p.answer, answer)
    go(p, 'home')
    go(p, 'center')
    assert.equal(p.talk, '')
    assert.ok(act(p, 'pond').message)
    tomorrow(p)
    go(p, 'center')
    act(p, 'teacher')
    const later = finish(p, 'echo')
    assert.ok(p.echo)
    act(p, 'teacher')
    finish(p, 'chat')
    return { now, later }
  })
  assert.notDeepEqual(paths[0].now, paths[1].now)
  assert.notDeepEqual(paths[0].later, paths[1].later)
})

test('错过第二天仍可认识老师，赠送每天一次，隔天回礼和重读都不能重复领种', () => {
  const s = free()
  tomorrow(s)
  go(s, 'farm')
  act(s, 'plot0')
  finish(s, 'first')
  assert.equal(s.produce.菜心, crops.菜心.yield)
  assert.equal(s.seeds.菜心, openingSeeds.菜心 - 1)
  assert.equal(useItem(s, 'gift', '菜心'), undefined)
  go(s, 'home')
  go(s, 'center')
  finish(s, 'teacher', 1)
  assert.equal(s.meetDay, 3)
  assert.equal(act(s, 'teacher').open, 'gift')
  assert.ok(useItem(s, 'gift', '菜心'))
  finish(s, 'gift')
  assert.equal(useItem(s, 'gift', '菜心'), undefined)
  assert.equal(s.produce.菜心, crops.菜心.yield - 1)
  const seeds = s.seeds.南瓜
  tomorrow(s)
  go(s, 'center')
  act(s, 'teacher')
  finish(s, 'echo')
  act(s, 'teacher')
  const loaded = roundTrip(s)
  finish(loaded, 'reply')
  assert.equal(loaded.seeds.南瓜, seeds + 1)
  act(loaded, 'teacher')
  assert.equal(loaded.seeds.南瓜, seeds + 1)
  assert.equal(loaded.talk, '')
})

test('萝卜没浇不长，浇水睡一晚只长一轮；竹材仅搭一次架，增产不返种', () => {
  const s = free()
  assert.ok(useItem(s, 'seed', '萝卜'))
  farm(s, 1)
  assert.equal(useItem(s, 'stake', null, 1), undefined)
  farm(s, 1)
  assert.equal(s.plots[1].crop, '萝卜')
  assert.ok(useItem(s, 'stake', null, 1))
  assert.equal(s.bamboo, 0)
  assert.equal(useItem(s, 'stake', null, 1), undefined)
  tomorrow(s)
  go(s, 'farm')
  assert.equal(s.plots[1].age, 0)
  for (let i = 0; i < crops.萝卜.nights; i++) {
    farm(s, 1)
    assert.equal(nextJob(s.plots[1]), '查看')
    farm(s, 1)
    tomorrow(s)
    go(s, 'farm')
    assert.equal(s.plots[1].age, i + 1)
    assert.equal(s.plots[1].wet, false)
  }
  assert.equal(nextJob(s.plots[1]), '收获')
  farm(s, 1)
  finish(s, 'first')
  assert.equal(s.produce.萝卜, crops.萝卜.yield + 1)
  assert.equal(s.seeds.萝卜, openingSeeds.萝卜 - 1)
  assert.equal(s.plots[1].stage, 'wild')
  assert.equal(s.plots[1].stake, false)
})

test('南瓜种子不足不透支，换种不重翻土，无效操作不扣库存', () => {
  const s = free()
  assert.ok(useItem(s, 'seed', '南瓜'))
  for (const i of [1, 2]) { farm(s, i); farm(s, i) }
  assert.equal(s.seeds.南瓜, 0)
  assert.equal(farm(s, 2).open, 'seeds')
  assert.equal(s.plots[2].stage, 'dug')
  const before = roundTrip(s)
  for (const i of [-1, plotCount]) farm(s, i)
  for (const n of ['葡萄', 'constructor', '南瓜']) {
    for (const mode of ['gift', 'meal', 'seed', 'pack', 'unpack']) useItem(s, mode, n)
  }
  assert.deepEqual(s, before)
  useItem(s, 'seed', '萝卜')
  farm(s, 2)
  assert.equal(s.plots[2].crop, '萝卜')
})

test('收成可装筐、取回或留给自己，一觉后只结算留在筐里的菜', () => {
  const s = free()
  tomorrow(s)
  go(s, 'farm')
  farm(s, 0)
  finish(s, 'first')
  assert.equal(act(s, 'crate').open, 'crate')
  for (let i = 0; i < crops.菜心.yield; i++) assert.ok(useItem(s, 'pack', '菜心'))
  assert.equal(useItem(s, 'pack', '菜心'), undefined)
  assert.ok(useItem(s, 'unpack', '菜心'))
  const due = (crops.菜心.yield - 1) * crops.菜心.price
  assert.equal(quote(s.crate), due)
  assert.equal(s.cash, initialCash)
  go(s, 'home')
  go(s, 'room')
  assert.equal(useItem(s, 'unpack', '菜心'), undefined)
  assert.equal(act(s, 'stove').open, 'meal')
  assert.ok(useItem(s, 'meal', '菜心'))
  assert.ok(act(s, 'stove').message)
  assert.equal(s.produce.菜心, 0)
  tomorrow(s)
  assert.equal(s.paid, due)
  assert.equal(s.cash, initialCash + due)
  assert.equal(full(s.crate), 0)
  tomorrow(s)
  assert.equal(s.paid, 0)
  assert.equal(s.cash, initialCash + due)
  go(s, 'station')
  assert.equal(s.trip.noticeDay, 3)
  assert.equal(block(s, 'town'), '')
  act(s, 'go-town')
  finish(s, 'outward')
  assert.equal(s.zone, 'town')
  assert.equal(s.cash, initialCash + due)
})

test('拒绝旧版、截断、越界和阶段互相矛盾的导入，不影响手头进度', () => {
  const s = newGame()
  for (const raw of ['{', 'null', '{}', JSON.stringify({ slots: [s] })]) assert.equal(restore(raw), undefined)
  const bad = [
    { format: 'old' }, { day: 0 }, { cash: -1 }, { minute: -99 }, { pos: { x: 0, y: 0 } },
    { zone: 'town' }, { zone: 'center', pos: scenes.center.spawns.start }, { phase: 'free' },
    { phase: 'dinner' }, { day: 3, phase: 'lesson' }, { dir: 'east' }, { picked: ['vine', 'vine'] },
    { picked: ['pot'] }, { seeds: { ...s.seeds, 菜心: -1 } }, { seeds: {} }, { plots: [] },
    { seed: 'toString' }, { talk: 'unknown' }, { line: 999 }, { answer: 6 }, { night: 'true' }, { met: 'false' },
    ...[{ age: -1 }, { stage: 'toString' }, { stage: 'ripe', crop: '豆角' }, { wet: 'false' }]
      .map(change => ({ plots: [{ ...s.plots[0], ...change }, ...s.plots.slice(1)] }))
  ]
  const accepted = bad.filter(change => restore(JSON.stringify({ ...s, ...change })))
  assert.deepEqual(accepted, [])
  assert.deepEqual(s, newGame())
})
