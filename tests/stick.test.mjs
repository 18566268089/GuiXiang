import test from 'node:test'
import assert from 'node:assert/strict'
import { bindStick, stickVector } from '../stick.mjs'

function surface(width) {
  return {
    clientWidth: width,
    getBoundingClientRect: () => ({ width }),
    setPointerCapture(id) { this.capture = id },
    hasPointerCapture(id) { return this.capture === id },
    releasePointerCapture() { this.capture = null },
    pointer(type, clientX, clientY, pointerId = 1, pointerType = 'touch') {
      const handler = type === 'lostpointercapture' ? 'onlostpointercapture' : 'onpointer' + type
      this[handler]({ clientX, clientY, pointerId, pointerType, button: 0 })
    },
  }
}

function setup(config) {
  const view = surface(360), pad = surface(100), knob = surface(44)
  const css = new Map(), classes = new Set()
  pad.querySelector = () => knob
  knob.style = {}
  pad.style = { setProperty: css.set.bind(css), removeProperty: css.delete.bind(css) }
  pad.classList = { add: classes.add.bind(classes), remove: classes.delete.bind(classes) }
  const game = { paused: false, taps: [], stops: 0 }
  const input = bindStick(view, pad, {
    controls: config && (() => config),
    paused: () => game.paused,
    interrupt: () => game.stops++,
    tap: e => game.taps.push([e.clientX, e.clientY]),
  })
  return { view, pad, knob, input, game, css, classes }
}

test('小幅抖动不动，轻推到快跑连续，斜向和脱圈不超速', () => {
  for (const diameter of [91, 100, 113]) {
    assert.deepEqual(stickVector(3, 4, diameter), { x: 0, y: 0 })
    const speed = pull => stickVector(pull, 0, diameter).x
    assert.ok(speed(7) > 0 && speed(7) < speed(15) && speed(15) < speed(30) && speed(30) < 1)
    assert.equal(speed(46), 1)
    assert.deepEqual(stickVector(300, -400, diameter), { x: .6, y: -.8 })
  }
})

test('默认固定杆偏心落指不走，第二指不能抢占或松开摇杆', () => {
  const { view, pad, knob, input, game } = setup()
  pad.pointer('down', 29, 76)
  assert.equal(input.isHolding(), true)
  pad.pointer('move', 34, 76)
  assert.deepEqual(input.vector, { x: 0, y: 0 })
  pad.pointer('move', 29, -130)
  assert.equal(knob.style.transform, 'translate(0px,-28px)')
  for (const second of [view, pad]) {
    second.pointer('down', 60, 50, 2)
    second.pointer('move', 102, 50, 2)
    second.pointer('up', 102, 50, 2)
    assert.deepEqual(input.vector, { x: 0, y: -1 })
  }
  assert.equal(pad.capture, 1)
  pad.pointer('up', 29, -130)
  assert.equal(pad.capture, null)
  assert.equal(input.isHolding(), false)
  assert.deepEqual(input.vector, { x: 0, y: 0 })
  assert.deepEqual(game.taps, [])
})

test('自由杆只在选定侧拖动时出现，回到起点和松手不触发寻路', () => {
  for (const side of ['left', 'right']) {
    const { view, css, classes, input, game } = setup({ mode: 'stick', stick: 'free', side })
    const x = side === 'left' ? 40 : 320
    view.pointer('down', 360 - x, 30)
    view.pointer('move', x, 30)
    assert.equal(input.isHolding(), false)
    view.pointer('up', x, 30)
    view.pointer('down', x, 30)
    view.pointer('move', x, 32)
    assert.equal(classes.size, 0)
    view.pointer('move', x, 60)
    assert.equal(input.isHolding(), true)
    assert.ok(classes.has('tracking'))
    assert.equal(css.get('--floating-x'), x + 'px')
    assert.equal(css.get('--floating-y'), '30px')
    assert.equal(game.stops, 1)
    view.pointer('move', x, 30)
    view.pointer('up', x, 30)
    assert.equal(classes.size + css.size, 0)
    assert.deepEqual(game.taps, [])
  }
})

test('各种模式在触屏轻点抬手时寻路，拖动或系统取消都不算轻点', () => {
  for (const config of [{ mode: 'touch', stick: 'free' }, { stick: 'fixed' }, { enabled: false, stick: 'free' }, { stick: 'free' }]) {
    const { view, game } = setup(config)
    view.pointer('down', 40, 100)
    assert.deepEqual(game.taps, [])
    view.pointer('up', 40, 101)
    view.pointer('down', 40, 100)
    view.pointer('move', 40, 120)
    view.pointer('up', 40, 100)
    view.pointer('down', 40, 100)
    view.pointer('up', 60, 100)
    view.pointer('down', 40, 100)
    view.pointer('cancel', 40, 100)
    assert.deepEqual(game.taps, [[40, 101]])
    assert.equal(game.stops, config.stick === 'free' && config.mode !== 'touch' && config.enabled !== false ? 1 : 0)
  }
})

test('取消、丢失捕获、暂停或清场后旧触点不再生效，鼠标仍可直接点地', () => {
  for (const event of ['cancel', 'lostpointercapture', 'pause', 'clear']) {
    const { view, input, game, css, classes } = setup({ stick: 'free' })
    view.pointer('down', 53, 90)
    view.pointer('move', 53, 180)
    if (event === 'clear') input.clear()
    else if (event === 'pause') {
      game.paused = true
      view.pointer('move', 53, 110)
      view.pointer('down', 67, 90, 2)
      view.pointer('up', 67, 90, 2)
      game.paused = false
    } else view.pointer(event, 53, 180)
    assert.equal(input.isHolding(), false)
    assert.equal(css.size + classes.size, 0)
    assert.deepEqual(input.vector, { x: 0, y: 0 })
    view.pointer('move', 53, 180)
    view.pointer('up', 53, 90)
    view.pointer('down', 20, 42, 3, 'mouse')
    assert.deepEqual(game.taps, [[20, 42]])
    assert.equal(view.capture, null)
  }
})
