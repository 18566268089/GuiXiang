import test from 'node:test'
import assert from 'node:assert/strict'
import {
  create, date, spend, advance, sleep, resolve, festival, summary, stageInfo, toFree, handover
} from '../engine.mjs'

const reload = s => JSON.parse(JSON.stringify(s))

// Each pending choice has to survive a reload, including each step of a year transition.
function finishEvents(s, choose = () => 0) {
  for (let i = 0; s.event; ++i) {
    assert.ok(i < 8, '事件应当可以在有限步骤内完成')
    const index = choose(s.event, s)
    assert.equal(typeof s.event.choices[index], 'string')
    assert.deepEqual(reload(s), s)
    resolve(s, index)
  }
}

function play(s, days, choose) {
  for (let i = 0; i < days && !s.ended; ++i) {
    sleep(s)
    finishEvents(s, choose)
  }
}

test('归乡日与跨季天气可复现，冬季之外不下雪', () => {
  const a = create('向晚', 'life', {}, 774)
  assert.equal(a.money, 680)
  assert.equal(a.energy, 100)
  assert.equal(a.mood, 75)
  assert.equal(a.minute, 420)
  assert.equal(a.place, 'home')
  assert.equal(a.event, null)
  assert.equal(date(a).age, 25)
  assert.match(stageInfo(a), /归乡/)
  const b = reload(a)
  const weather = new Set()
  for (let i = 0; i < 24; ++i) {
    const d = date(a)
    assert.deepEqual(date(b), d)
    assert.equal(d.year, 1 + Math.floor(i / 12))
    assert.equal(d.day, 1 + i % 3)
    assert.equal(d.season, '春夏秋冬'[Math.floor(i / 3) % 4])
    assert.ok(['晴', '阴', '雨', '雪'].includes(d.weather))
    if (d.season !== '冬') assert.notEqual(d.weather, '雪')
    weather.add(d.weather)
    play(a, 1)
    play(b, 1)
  }
  assert.ok(weather.size > 1)
})

test('扣费完整或无变化，23 点卡住时间，睡眠不被疲劳和余额阻断', () => {
  const s = create('十禾')
  s.bag = { 时蔬: 2 }
  for (const option of [
    { cost: 681 }, { energy: 101 }, { time: 961 }, { time: -1 }, { cost: NaN },
    { cost: 100, time: 20, needs: { 时蔬: 2, 竹篮: 1 } },
    { disabled: '今日歇业' }
  ]) {
    const before = reload(s)
    assert.ok(spend(s, option))
    assert.deepEqual(s, before)
  }
  assert.equal(spend(s, { cost: 680, energy: 100, time: 960, needs: { 时蔬: 2 } }), '')
  advance(s, 30)
  assert.deepEqual([s.minute, s.energy, s.money, s.bag.时蔬 || 0], [1380, 0, 0, 0])
  sleep(s)
  assert.equal(s.energy, 100)
  assert.equal(s.minute, 420)
  assert.ok(s.money >= 0)
})

test('节庆一天只可参加一次，缺席后也能得知结果', () => {
  const s = create('荷风')
  assert.equal(festival(s), null)
  play(s, 1)
  const absent = reload(s)
  s.place = 'square'
  const item = festival(s)
  assert.ok(item.label)
  assert.equal(spend(s, item), '')
  assert.equal(typeof item.run(), 'string')
  const before = reload(s)
  assert.ok(!festival(s) || festival(s).disabled)
  assert.ok(spend(s, item))
  item.run()
  assert.deepEqual(s, before)
  play(s, 1)
  play(absent, 1)
  assert.notDeepEqual(s.news, absent.news)
})

test('未决碎片锁住日历，选择影响后续片段，读档不跳过', () => {
  const a = create('若木')
  play(a, 1)
  sleep(a)
  assert.equal(a.event.kind, 'story')
  const b = reload(a)
  sleep(a)
  advance(a, 180)
  assert.ok(spend(a, { cost: 50 }))
  resolve(a, 99)
  assert.deepEqual(a, b)
  resolve(a, 0)
  resolve(b, 1)
  for (let i = 0; i < 5 && !a.event; i++) {
    sleep(a)
    sleep(b)
  }
  assert.equal(a.event.kind, 'story')
  assert.notEqual(a.event.text, b.event.text)
})

for (const length of [1, 2]) {
  test('人生每章住 ' + length + ' 年，年龄差额跳年，末章可进入自由档', () => {
    const s = create('余晓')
    const choose = event => event.kind === 'year' && event.choices.length > 1 ? length - 1 : 0
    const stages = ['归乡', '扎根', '盛年', '岁月', '余晖']
    for (let i = 0; i < stages.length; i++) {
      assert.equal(s.ended, false)
      assert.equal(s.stageIndex, i)
      assert.equal(date(s).stage, stages[i])
      assert.equal(date(s).age, [25, 30, 38, 50, 65][i])
      play(s, length * 12, choose)
    }
    assert.equal(s.ended, true)
    assert.equal(s.days, 60 * length)
    assert.equal(date(s).age, 65 + length)
    assert.match(summary(s), /余晓/)
    const final = reload(s)
    sleep(s)
    advance(s, 10)
    assert.deepEqual(s, final)
    toFree(s, { playerAge: false, npcAge: false, heir: false })
    assert.equal(s.ended, false)
    assert.equal(s.mode, 'free')
    assert.equal(s.money, final.money)
    assert.deepEqual(s.social, final.social)
    assert.deepEqual(s.business, final.business)
    play(s, 12)
    assert.equal(date(s).age, date(final).age)
    assert.equal(s.ended, false)
  })
}

test('自由档年龄速率、停止衰老与交棒操作互相独立', () => {
  for (const speed of [0.5, 1, 2]) {
    const s = create('小山', 'free', { speed, heir: false })
    play(s, 24)
    assert.equal(date(s).age, 25 + 2 * speed)
    handover(s)
    assert.equal(s.event, null)
  }
  const s = create('小山', 'free', { playerAge: false, heir: true })
  play(s, 12)
  assert.equal(date(s).age, 25)
  handover(s)
  assert.equal(s.event.kind, 'inherit')
  const cancel = reload(s)
  resolve(cancel, 1)
  assert.equal(cancel.name, '小山')
  const oldMoney = s.money
  finishEvents(s)
  assert.notEqual(s.name, '小山')
  assert.equal(s.money, oldMoney)
  assert.equal(s.ended, false)
})

test('章内再留一年后只跳过剩余年份，四种重心和社区选择产生实际结果', () => {
  const prepared = create('初晴')
  prepared.walk = { x: 310, y: 147 }
  play(prepared, 23, event => event.kind === 'year' ? 1 : 0)
  sleep(prepared)
  assert.equal(prepared.event.kind, 'year')
  assert.equal(prepared.event.choices.length, 1)
  assert.equal(date(prepared).age, 27)
  resolve(prepared, 0)
  assert.equal(prepared.event.kind, 'focus')
  assert.equal(prepared.event.jump, 3)
  for (const i of [0, 1, 2, 3]) {
    const partial = reload(prepared)
    resolve(partial, i)
    assert.equal(partial.event.kind, 'decision')
    const s = reload(partial)
    resolve(s, 1)
    assert.equal(s.event.kind, 'recap')
    assert.equal(date(s).age, 30)
    assert.equal(s.worldYears, 5)
    assert.equal(s.social.calendar, 5)
    assert.deepEqual(s.walk, prepared.walk)
    if (i === 0) assert.equal(s.money, prepared.money + 180)
    if (i === 1) assert.equal(Object.values(s.social.byId).filter(p => p.bond === 8).length, 2)
    if (i === 2) assert.equal(s.bag.木雕, 1)
    if (i === 3) assert.equal(s.mood, 100)
    finishEvents(s)
    play(s, 1)
    const f = festival(s)
    assert.equal(spend(s, f), '')
    f.run()
    assert.equal(s.bag.糯米糕, prepared.bag.糯米糕 + 1)
  }
})

test('自由模式自然离世与交棒分开控制，不因五章长度自动收尾', () => {
  const s = create('新禾', 'free', { speed: 2, heir: true, death: true })
  s.age = 64
  play(s, 11)
  sleep(s)
  assert.equal(s.event.kind, 'inherit')
  resolve(s, 1)
  assert.equal(s.name, '新禾')
  s.age = 78
  const solo = reload(s)
  solo.rules.heir = false
  const forever = reload(solo)
  forever.rules.death = false
  play(s, 12)
  play(solo, 12)
  play(forever, 120)
  assert.equal(s.generation, 2)
  assert.equal(s.ended, false)
  assert.equal(solo.ended, true)
  assert.equal(forever.ended, false)
  assert.equal(date(forever).age, 98)
  assert.match(summary(s), /新禾/)
})
