import test from 'node:test'
import assert from 'node:assert/strict'
import { create, sleep, resolve, validWorld, handover } from '../engine.mjs'
import { start } from '../terrain.mjs'
import { farmStep } from '../gardening.mjs'
import { read, write, encode, decode } from '../storage.mjs'
import { defaultControls, mirrorLayout } from '../controls-data.mjs'

const empty = () => ({
  slots: [null, null, null, null, null], active: 0, cleared: false, books: [],
  settings: { music: 0.38, effects: 0.6, reduced: false },
})

function sample() {
  const data = empty()
  const s = create('夏禾')
  s.walk = start()
  s.home.deco = [{ x: 120, y: 190, i: 2 }]
  s.home.future = { 鸟笼: true }
  farmStep(s, 3)
  data.slots[0] = s
  data.books.push({ title: '画册', text: '第 0 页' })
  return data
}

test('本地存储被禁时保持可玩，可导出文件并无损读取扩展字段', () => {
  assert.deepEqual(read(), empty())
  assert.equal(write(sample()), false)
  const data = sample()
  assert.deepEqual(decode(encode(data)), data)
  for (const malformed of ['{', '{}', 'null', '[]', '不是 JSON']) {
    assert.throws(() => decode(malformed), /[\u4e00-\u9fa5]/u)
  }
})

test('旧档可沿用默认操作，两套布局和偏好可独立存取', () => {
  const data = sample()
  assert.deepEqual(decode(encode(data)), data)
  const controls = data.settings.controls = defaultControls()
  controls.mode = 'touch'
  controls.stick = 'free'
  controls.portrait.positions = { stick: { x: .25, y: .9 }, bike: { x: .77, y: .3 }, action: { x: .9, y: .69 } }
  controls.landscape = mirrorLayout(controls.portrait)
  const saved = decode(encode(data))
  assert.equal(saved.settings.controls.landscape.positions.stick.x, .75)
  assert.deepEqual(saved, data)
})

test('导入时拒绝非法模式、越界坐标和未知按键', () => {
  const data = sample()
  const c = defaultControls()
  for (const controls of [null, { ...c, mode: 'tap' }, { ...c, stick: '' }, { ...c, portrait: null },
    ...[{ jump: { x: 0, y: 0 } }, { bike: { x: 1.01, y: .6 } }, { stick: { x: .2, y: '-1' } }, { action: null }]
      .map(positions => ({ ...c, landscape: { side: 'right', positions } }))]) {
    data.settings.controls = controls
    assert.throws(() => decode(JSON.stringify(data)), /档案格式/)
  }
})

test('全部章节的每个待选事件、换代与完成页可以读回', () => {
  const data = sample()
  let s = data.slots[0]
  const check = () => {
    assert.ok(validWorld(s), s.event?.kind)
    data.slots[0] = s
    const next = decode(encode(data)).slots[0]
    assert.deepEqual(next, s)
    s = next
  }
  for (let day = 0; day < 120 && !s.ended; day++) {
    sleep(s)
    while (s.event) {
      check()
      resolve(s, s.event.kind === 'year' ? s.event.choices.length - 1 : 0)
    }
  }
  assert.equal(s.ended, true)
  check()
  s = create('阿秋', 'free')
  handover(s)
  check()
  resolve(s, 0)
  check()
})

test('错误的坐标、剧情选项、人物进度、产业数据和原型键均不可导入', () => {
  for (const corrupt of [
    d => { d.active = 5 },
    d => { d.settings.music = 1.4 },
    d => { d.slots[0].walk.x = 1e6 },
    d => { d.slots[0].walk.room = '后山' },
    d => { d.slots[0].home.deco[0].i = -1 },
    d => { d.slots[0].home.plots[0].state = '坏了' },
    d => { d.slots[0].business.shops = { food: { level: 30 } } },
    d => { d.slots[0].social.byId.qiao.step = 200 },
    d => { d.slots[0].rules.speed = 0 },
    d => { d.slots[0].days = -1 },
    d => { d.slots[0].event = { kind: 'story', choices: ['是'], text: '', title: '', part: 32 } },
    d => { d.slots[0].home.deep = JSON.parse('{"__proto__":{"poison":true}}') },
    d => { d.slots[0].home.patch = [{ constructor: {} }] },
    d => { d.extra = { prototype: {} } },
  ]) {
    const data = sample()
    corrupt(data)
    assert.throws(() => decode(JSON.stringify(data)), /[\u4e00-\u9fa5]/u)
  }
  assert.equal({}.poison, undefined)
})

test('一个槽位损坏时抢救同档的其他进度，读取不覆盖损坏原件', t => {
  const key = 'liuxi-v1'
  const raw = new Map()
  globalThis.localStorage = { getItem: k => raw.get(k) || null, setItem: (k, v) => raw.set(k, v) }
  t.after(() => { delete globalThis.localStorage })
  const data = sample()
  assert.equal(write(data), true)
  assert.ok(raw.has(key))
  assert.deepEqual(read(), data)
  data.slots[1] = { name: '残缺存档' }
  data.cleared = true
  const backup = JSON.stringify(data)
  raw.set(key, backup)
  const recovered = read()
  assert.deepEqual(recovered.slots[0], data.slots[0])
  assert.equal(recovered.slots[1], null)
  assert.equal(recovered.cleared, true)
  assert.equal(raw.get(key), backup)
  globalThis.localStorage.setItem = () => { throw new Error('已满') }
  assert.equal(write(recovered), false)
  raw.set(key, 'not-json')
  assert.deepEqual(read(), empty())
})
