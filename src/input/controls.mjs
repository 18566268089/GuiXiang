import { bindStick } from './stick.mjs'
import { layoutButtons } from './control-layout.mjs'
import { preset, controlKeys, defaultControls, defaultLayout, validControls, buttonSizes, orientation, mirrorLayout, normalizeButtons, mobileLabels } from './controls-data.mjs'
import { icon, blossom } from '../shared/icons.mjs'

// 操作偏好属于这台设备。换存档也保留，且与旧版的进度完全分开。
const storeKey = 'liuxi-village-prefs-v1'
const screenType = () => orientation(innerWidth, innerHeight)
const copy = data => JSON.parse(JSON.stringify(data))
const bikeIcon = '<svg class="ic" aria-hidden="true" viewBox="0 0 28 24"><circle cx="6" cy="16" r="4.6"/><circle cx="22" cy="16" r="4.6"/><path d="m6 16 5-8h8l-5 8H6m8 0L9 5M6 5h6m10 11L18 3h4"/></svg>'
const mirrorIcon = '<svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="M3 8h17l-4-4M21 16H4l4 4"/></svg>'
const keys = { stick: '摇杆', action: '互动', bike: '骑车' }
const channels = { music: '音乐', effects: '音效' }

function load() {
  const prefs = { music: preset.music, effects: preset.effects, reduced: matchMedia('(prefers-reduced-motion:reduce)').matches, muted: false, controls: defaultControls() }
  try {
    const data = JSON.parse(localStorage.getItem(storeKey))
    if (data?.controls && validControls(data.controls)) prefs.controls = data.controls
    for (const k of Object.keys(channels)) if (Number.isFinite(data?.[k]) && data[k] >= 0 && data[k] <= 1) prefs[k] = data[k]
    for (const k of ['reduced', 'muted']) if (typeof data?.[k] === 'boolean') prefs[k] = data[k]
  } catch { /* 禁用本地存储时，本次仍能调整。 */ }
  return prefs
}

function pads(editor) {
  return controlKeys.map(k => {
    const content = k === 'stick' ? '<i></i>' : k === 'bike' ? bikeIcon : icon('leaf')
    if (!editor && k === 'stick') return '<div data-vkey="stick" aria-label="移动摇杆">' + content + '</div>'
    return '<button type="button" data-vkey="' + k + '"' + (editor ? ' aria-label="拖动' + keys[k] + '"' : '') +
      '>' + content + '<span>' + keys[k] + '</span></button>'
  }).join('')
}

function pair(label, prop, options) {
  return '<div class="vc-pair" role="group" aria-label="' + label + '"><b>' + label + '</b>' +
    Object.entries(options).map(([k, text]) => '<button data-' + prop + '="' + k + '">' + text + '</button>').join('') + '</div>'
}

const panel = `
  <section class="vc-paper">
    <div class="vc-head">${blossom.replaceAll('petal','vc-petal').replaceAll('bloom','vc-bloom')}<h2>游戏设置</h2><button aria-label="关闭设置" data-op="close">${icon('close')}</button></div>
    <div class="vc-page">
      <div>
        <h3>${icon('leaf')} 移动与按键</h3>
        ${pair('移动方式', 'mode', { stick: '摇杆模式', touch: '触屏模式' })}
        ${pair('摇杆类型', 'stick', { fixed: '固定摇杆', free: '自由摇杆' })}
        <p class="vc-tip"></p>
        <button data-op="edit"><strong>拖动调整键位</strong><small></small>${icon('arrow')}</button>
        <div class="vc-line"><button data-op="mirror">${mirrorIcon}左右互换</button><button data-op="reset">恢复默认</button></div>
        <p>横屏、竖屏分别记忆，互换和恢复只改当前方向。</p>
      </div>
      <div>
        <h3>${icon('music')} 声音与画面</h3>
        ${Object.entries(channels).map(([k, name]) => '<label>' + name + '<input type="range" aria-label="' + name + '" data-audio="' + k + '" min="0" max="100"><output></output></label>').join('')}
        <div class="vc-line"><button data-switch="muted">${icon('mute')}静音</button><button data-switch="reduced">${icon('check')}减弱动效</button></div>
        <p class="vc-keys">WASD 或方向键移动，Shift 切换奔跑，E 互动。学完种地后按 B 骑车。</p>
        <p class="vc-warn" role="status" hidden>浏览器未允许保存，偏好仅在本次打开时有效。</p>
      </div>
    </div>
    <div class="vc-foot"><button data-op="home">${icon('home')}回到标题</button><button data-op="gm" title="GM 调试（F8）">GM 调试</button><button data-op="close">完成</button></div>
  </section>
  <section class="vc-editor" hidden>
    <div class="vc-strip"><div><strong></strong><small>把三个按键拖到顺手的位置</small></div>
      <button data-edit="cancel">取消</button><button data-edit="mirror">${mirrorIcon}左右互换</button><button data-edit="reset">重置</button><button data-edit="save">完成</button>
    </div>${pads(true)}
  </section>`

function position(root, points, sizes) {
  for (const k of controlKeys) {
    const style = root.querySelector('[data-vkey=' + k + ']').style
    style.setProperty('--cx', points[k].x + 'px')
    style.setProperty('--cy', points[k].y + 'px')
    style.setProperty('--size', sizes[k] + 'px')
  }
}

export function createControls({ canvas, paused, interrupt, tap, interact, bike, settings, obstacles, home, gm }) {
  const prefs = load()
  const mobile = matchMedia('(pointer:coarse), (any-pointer:coarse), (max-width:760px)')
  const layer = document.createElement('div')
  layer.className = 'vc-pads'
  layer.innerHTML = '<div class="vc-safe"></div><div class="vc-play" hidden>' + pads(false) + '</div>'
  const menu = document.createElement('dialog')
  menu.className = 'vc-menu'
  menu.setAttribute('aria-label', '游戏设置')
  menu.innerHTML = panel
  document.body.append(layer, menu)
  const find = sel => menu.querySelector(sel)
  find('[data-op=gm]').hidden = !gm
  const play = layer.querySelector('.vc-play')
  const editor = find('.vc-editor')
  const actionKey = play.querySelector('[data-vkey=action]')
  const bikeKey = play.querySelector('[data-vkey=bike]')
  const safeArea = layer.querySelector('.vc-safe')
  let visible = false, side, drag, draft, bounds, points, axis, thumb

  const blocked = () => !visible || menu.open || paused()
  const stick = bindStick(canvas, play.querySelector('[data-vkey=stick]'), {
    paused: blocked, interrupt, tap,
    controls: () => ({ ...prefs.controls, side, enabled: mobile.matches })
  })
  function clear() {
    stick.clear()
    thumb = null
  }

  // 预览和游戏用同一个可放置区域。安全区之外另留编辑条高度。
  function frame() {
    const width = innerWidth, height = innerHeight
    const r = safeArea.getBoundingClientRect()
    const safe = { left: r.left, right: width - r.right, top: r.top, bottom: height - r.bottom }
    return { width, height, safe, obstacles: obstacles?.() || [], sizes: buttonSizes(width, height) }
  }
  function layout() {
    const c = prefs.controls
    play.hidden = !visible || !mobile.matches || menu.open
    if (play.hidden) return
    const f = frame()
    const positions = layoutButtons({ ...f, ...c[screenType()] })
    side = positions.stick.x > f.width / 2 ? 'right' : 'left'
    play.dataset.control = c.mode === 'touch' ? 'touch' : c.stick
    position(play, positions, f.sizes)
  }
  function update({ visible: show, action, canBike, riding }) {
    if (visible !== show) {
      visible = show
      if (!visible) clear()
      layout()
    }
    if (!mobile.matches || !visible) return
    const text = action || '互动'
    if (text !== actionKey.lastElementChild.textContent || !!action !== actionKey.classList.contains('vc-near')) {
      actionKey.lastElementChild.textContent = text
      actionKey.classList.toggle('vc-near', !!action)
      actionKey.classList.toggle('vc-long', text.length > 3)
    }
    if (bikeKey.hidden !== !canBike) bikeKey.hidden = !canBike
    const label = riding ? '下车' : '骑车'
    if (bikeKey.lastElementChild.textContent !== label) {
      bikeKey.lastElementChild.textContent = label
      bikeKey.classList.toggle('vc-riding', !!riding)
    }
  }

  actionKey.onclick = () => { if (!blocked()) interact() }
  bikeKey.onclick = () => { if (!blocked() && !bikeKey.hidden) bike() }
  // 推杆时另一只手的触点不会触发浏览器默认 click。
  play.onpointerdown = e => {
    const key = e.target.closest('button')
    if (!key || e.pointerType !== 'touch' || e.isPrimary || blocked() || thumb) return
    thumb = { key, id: e.pointerId }
    key.setPointerCapture(e.pointerId)
  }
  play.onpointerup = e => {
    if (e.pointerId !== thumb?.id) return
    const { key } = thumb
    thumb = null
    if (key.contains(document.elementFromPoint(e.clientX, e.clientY))) key.click()
  }
  play.onpointercancel = play.onlostpointercapture = e => { if (thumb?.id === e.pointerId) thumb = null }

  function refresh() {
    const c = prefs.controls, o = screenType(), p = c[o]
    for (const prop of ['mode', 'stick']) for (const b of menu.querySelectorAll('[data-' + prop + ']')) {
      b.setAttribute('aria-pressed', String(c[prop] === b.dataset[prop]))
    }
    find('[data-stick]').parentElement.hidden = c.mode === 'touch'
    const right = (p.positions.stick?.x ?? (p.side === 'left' ? 0 : 1)) > .5
    find('.vc-tip').textContent = c.mode === 'touch' ? '轻点地面行走，靠近后点互动。学完种地后可骑车。' :
      c.stick === 'fixed' ? mobileLabels.fixed : (right ? '右' : '左') + '半屏拖动唤出摇杆，松手停下。也可点地行走。'
    find('[data-op=edit] small').textContent = mobileLabels[o] + ' · ' + (Object.keys(p.positions).length ? '自定义' : p.side === 'left' ? '标准' : '左右互换')
    for (const slider of menu.querySelectorAll('[data-audio]')) {
      slider.value = Math.round(prefs[slider.dataset.audio] * 100)
      slider.nextElementSibling.textContent = slider.value
    }
    for (const b of menu.querySelectorAll('[data-switch]')) b.setAttribute('aria-pressed', String(prefs[b.dataset.switch]))
  }
  function save() {
    try { localStorage.setItem(storeKey, JSON.stringify(prefs)) }
    catch { find('.vc-warn').hidden = false }
    refresh()
    settings?.(prefs)
  }
  function open(inGame = true) {
    if (menu.open) return
    clear()
    interrupt()
    find('[data-op=home]').hidden = !inGame || !home
    refresh()
    menu.showModal()
    layout()
    find('.vc-page').scrollTop = 0
  }
  function close() {
    if (draft) return finish(false)
    menu.close()
    layout()
  }

  function release() {
    if (!drag) return
    const { el, id } = drag
    drag = null
    el.classList.remove('vc-moving')
    if (el.hasPointerCapture(id)) el.releasePointerCapture(id)
  }
  function preview() {
    release()
    axis = screenType()
    bounds = frame()
    points = layoutButtons({ ...bounds, ...draft[axis] })
    position(editor, points, bounds.sizes)
    find('.vc-strip strong').textContent = mobileLabels[axis] + '键位'
  }
  function finish(commit) {
    release()
    if (commit) { prefs.controls = draft; save() }
    draft = null
    editor.hidden = true
    find('.vc-paper').hidden = false
    refresh()
    find('[data-op=edit]').focus({ preventScroll: true })
  }
  function move(key, x, y) {
    const norm = p => normalizeButtons(p, bounds.width, bounds.height)
    const positions = norm({ ...points, [key]: { x, y } })
    points = layoutButtons({ ...bounds, positions, active: key, side: draft[axis].side })
    draft[axis] = { side: points.stick.x > bounds.width / 2 ? 'right' : 'left', positions: norm(points) }
    position(editor, points, bounds.sizes)
  }
  editor.onpointerdown = e => {
    const el = e.target.closest('[data-vkey]')
    if (!el || drag || e.button !== 0) return
    e.preventDefault()
    const key = el.dataset.vkey
    drag = { key, el, id: e.pointerId, x: e.clientX - points[key].x, y: e.clientY - points[key].y }
    el.setPointerCapture(e.pointerId)
    el.classList.add('vc-moving')
  }
  editor.onpointermove = e => {
    if (drag?.id === e.pointerId) move(drag.key, e.clientX - drag.x, e.clientY - drag.y)
  }
  editor.onpointerup = editor.onlostpointercapture = editor.onpointercancel = e => {
    if (drag?.id === e.pointerId) release()
  }
  // Android 浏览器在连续拖动后有时会省略下一次 click。滑动设置页仍交由浏览器滚动。
  let pressed
  menu.addEventListener('touchstart', e => {
    const b = e.target.closest('button:not([data-vkey])')
    pressed = b && e.touches.length === 1 ? { b, start: e.touches[0] } : null
  }, { passive: true })
  menu.addEventListener('touchend', e => {
    if (!pressed || !e.cancelable) return
    const { b, start } = pressed, t = e.changedTouches[0]
    pressed = null
    if (t.identifier !== start.identifier || Math.hypot(t.clientX - start.clientX, t.clientY - start.clientY) > 6) return
    e.preventDefault()
    if (!drag && b.contains(document.elementFromPoint(t.clientX, t.clientY))) b.click()
  }, { passive: false })
  menu.oncancel = e => { e.preventDefault(); close() }
  menu.onkeydown = e => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return }
    const key = e.target.dataset.vkey
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    if (key && dir && draft) {
      e.preventDefault()
      const step = e.shiftKey ? 1 : 6
      move(key, points[key].x + step * dir[0], points[key].y + step * dir[1])
    }
  }
  menu.oninput = e => {
    const k = e.target.dataset.audio
    if (!k) return
    prefs[k] = e.target.valueAsNumber / 100
    prefs.muted = false
    save()
  }
  menu.onclick = e => {
    e.stopPropagation()
    const b = e.target.closest('button')
    if (!b) return
    const { mode, stick, op, edit, switch: toggle } = b.dataset
    if (op === 'close') return close()
    if (op === 'home') { close(); home(); return }
    if (op === 'gm') { close(); gm(); return }
    if (op === 'edit') {
      draft = copy(prefs.controls)
      find('.vc-paper').hidden = true
      editor.hidden = false
      preview()
      find('[data-edit=save]').focus({ preventScroll: true })
      return
    }
    if (edit === 'cancel' || edit === 'save') return finish(edit === 'save')
    if (toggle) prefs[toggle] = !prefs[toggle]
    else if (mode) prefs.controls.mode = mode
    else if (stick) prefs.controls.stick = stick
    else if (edit || op) {
      const c = draft || prefs.controls, o = screenType()
      c[o] = (edit || op) === 'reset' ? defaultLayout() : mirrorLayout(c[o])
      if (draft) return preview()
    } else return
    save()
  }
  function resize() {
    clear()
    layout()
    if (draft) preview()
    else if (menu.open) refresh()
  }
  addEventListener('resize', resize)
  mobile.addEventListener('change', resize)
  addEventListener('blur', () => { clear(); release() })
  document.addEventListener('visibilitychange', () => { if (document.hidden) { clear(); release() } })
  queueMicrotask(() => settings?.(prefs))
  return {
    get vector() { return stick.vector },
    get mobile() { return mobile.matches },
    get opened() { return menu.open },
    get prefs() { return prefs },
    toggleMute(){prefs.muted=!prefs.muted;save()},
    bindSurface:stick.bind, clear, open, update, layout
  }
}
