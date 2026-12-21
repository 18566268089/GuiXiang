// 《过桥》及四季变奏。乐谱、拨弦音色、气声与动作音均由本项目的合成代码生成，不加载样本。
// 以 D3 为宫，每小节八格。旋律条目依次为起点、五声音阶位置、持续格数。
// 前八小节由笛子领奏，后八小节以拨弦回应，留白处可以听见环境声。
const tunes = {
  标题: {
    bpm: 72, bass: [0, 3, 1, 0, -1, 2, -2, 0],
    lead: [
      [[1, 5, 1], [2, 6, 1], [3, 7, 2], [5, 8, 3]],
      [[0, 9, 3], [3, 8, 1], [4, 7, 3]],
      [[1, 6, 2], [3, 5, 1], [4, 4, 3]], [],
      [[0, 7, 3], [4, 9, 2], [6, 10, 2]],
      [[0, 8, 2], [3, 7, 2], [5, 6, 2]],
      [[1, 4, 1], [2, 6, 3], [6, 5, 2]], [[0, 5, 5]],
    ],
  },
  春: {
    bpm: 78, bass: [0, -1, 1, 3, 0, 2, 3, 0],
    lead: [
      [[1, 5, 1], [2, 6, 1], [3, 7, 2], [6, 8, 2]],
      [[0, 9, 3], [4, 7, 2], [6, 5, 1]], [],
      [[2, 6, 2], [4, 8, 3]], [[0, 10, 3], [4, 9, 1], [5, 8, 2]],
      [[2, 7, 3], [6, 9, 2]], [[0, 8, 3], [4, 6, 2]], [[0, 5, 4]],
    ],
  },
  夏: {
    bpm: 82, bass: [3, 0, 1, 3, 2, -1, 3, 0],
    lead: [
      [[0, 8, 2], [3, 6, 1], [5, 8, 2]],
      [[0, 7, 3], [4, 5, 1], [6, 4, 2]], [], [[1, 6, 1], [2, 8, 3], [5, 9, 2]],
      [[0, 7, 3], [4, 6, 1], [5, 7, 1]], [[1, 9, 2], [4, 10, 3]],
      [[0, 8, 2], [3, 6, 1], [4, 5, 4]], [],
    ],
  },
  秋: {
    bpm: 68, bass: [-1, 0, 2, 3, -1, 1, 3, 0],
    lead: [
      [[0, 9, 4], [5, 7, 2]], [[0, 8, 3], [4, 5, 3]],
      [[1, 4, 1], [2, 5, 1], [3, 7, 3]], [],
      [[1, 9, 2], [4, 7, 3]], [[1, 6, 3], [5, 4, 2]],
      [[0, 3, 3], [4, 6, 2], [6, 5, 2]], [[0, 5, 5]],
    ],
  },
  冬: {
    bpm: 61, bass: [0, -2, -1, 0, 1, -1, -2, 0],
    lead: [
      [[2, 5, 3], [6, 6, 2]], [[0, 8, 5]], [],
      [[0, 7, 3], [4, 5, 3]], [[0, 6, 3], [5, 4, 2]], [],
      [[2, 3, 2], [4, 4, 3]], [[0, 5, 5]],
    ],
  },
}

const scale = [0, 2, 4, 7, 9]
const pitch = n => 440 * 2 ** ((50 + 12 * Math.floor(n / 5) + scale[(n % 5 + 5) % 5] - 69) / 12)
const patterns = [
  [[0, 0], [2, 1], [3, 2], [6, 3]],
  [[0, 0], [2, 1], [4, 3], [5, 2]],
  [[0, 0], [3, 2], [5, 3]],
  [[0, 0], [2, 2], [5, 1]],
]
// 和声中各音按宫、商、角、徵、羽映射，非平均音程平移。
const chords = {
  '-2': [-2, 1, 3, 6], '-1': [-1, 2, 4, 7], 0: [0, 3, 5, 7],
  1: [1, 4, 6, 8], 2: [2, 4, 7, 9], 3: [3, 6, 8, 10],
}
const clampVolume = v => Math.max(0, Math.min(v, 1))
const volume = { music: 0.55, effects: 0.6 }
const scene = { season: '标题', weather: '晴', room: '', night: false, area: '' }
let player

function synthesizer(ctx) {
  const gain = (value, out) => {
    const node = ctx.createGain()
    node.gain.value = value
    node.connect(out)
    return node
  }
  const main = gain(0, ctx.destination)
  const music = gain(volume.music, main)
  const effects = gain(volume.effects, main)
  const instrument = gain(1, music)
  const plucks = new Map()
  const limit = new Map()
  const fluteWave = ctx.createPeriodicWave(
    new Float32Array(6), new Float32Array([0, 1, 0.095, 0.055, 0.012, 0.009]))
  const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let k = 0; k < data.length; k++) data[k] = Math.random() * 2 - 1

  function filter(type, hz, q, out) {
    const f = ctx.createBiquadFilter()
    f.type = type
    f.frequency.value = hz
    f.Q.value = q
    f.connect(out)
    return f
  }

  function pan(pos, out) {
    if (!pos || !ctx.createStereoPanner) return out
    const p = ctx.createStereoPanner()
    p.pan.value = pos
    p.connect(out)
    return p
  }

  // 两侧独立的短反射。只送到音乐总线，静音时不会从效果声道漏出。
  for (const [seconds, side] of [[0.19, -0.67], [0.29, 0.67]]) {
    const delay = ctx.createDelay(1)
    delay.delayTime.value = seconds
    const damp = filter('lowpass', 1800, 0.65, gain(0.14, pan(side, music)))
    instrument.connect(delay)
    delay.connect(damp)
    damp.connect(gain(0.28, delay))
  }

  function loop(out) {
    const src = ctx.createBufferSource()
    src.buffer = noise
    src.loop = true
    src.connect(out)
    src.start(ctx.currentTime, Math.random())
  }
  const breeze = gain(0, effects)
  const air = filter('lowpass', 340, 0.8, breeze)
  loop(air)
  const rain = gain(0, effects)
  loop(filter('bandpass', 1650, 0.72, rain))

  function smooth(param, target, seconds) {
    param.setTargetAtTime(target, ctx.currentTime, seconds)
  }
  function mix() {
    smooth(music.gain, volume.music, 0.035)
    smooth(effects.gain, volume.effects, 0.035)
    smooth(instrument.gain, scene.room ? 0.69 : scene.night ? 0.76 : 1, 0.65)
    const rainLevel = scene.weather === '雨' ? (scene.room ? 0.027 : 0.066) : 0
    smooth(rain.gain, rainLevel, 0.7)
    smooth(air.frequency, scene.room ? 180 : ['woods','post'].includes(scene.area) ? 760 : scene.weather === '雪' ? 265 : 430, 0.65)
    smooth(breeze.gain, scene.room ? 0.016 : scene.night ? 0.033 : 0.048, 0.64)
  }

  // 逐个音高生成弦音，拨弦瞬间有较亮的泛音，随后只剩基音和稍微偏移的双弦。
  function stringBuffer(n) {
    if (plucks.has(n)) return plucks.get(n)
    const f = pitch(n)
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const channel = buffer.getChannelData(0)
    const tau = 2 * Math.PI * f
    for (let i = 0; i < channel.length; i++) {
      const t = i / ctx.sampleRate
      const p = tau * t + 0.14 * (1 - Math.exp(-24 * t))
      const envelope = Math.min(t * 180, 1, (2 - t) * 5) * Math.exp(-t * (2.65 + f / 560))
      const soft = 0.65 * Math.sin(p) + 0.145 * Math.sin(p * 1.003)
      const bright = 0.19 * Math.sin(p * 2.001) + 0.105 * Math.sin(p * 3.003) + 0.056 * Math.sin(p * 4.007)
      channel[i] = (soft + bright * Math.exp(-5.8 * t)) * envelope
    }
    plucks.set(n, buffer)
    return buffer
  }

  function pluck(n, t, level, side, bus = instrument) {
    const src = ctx.createBufferSource()
    src.buffer = stringBuffer(n)
    src.connect(gain(level, pan(side, bus)))
    src.start(t)
  }

  function envelope(t, length, peak, attack, out) {
    const g = gain(0, out)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(peak, t + attack)
    g.gain.exponentialRampToValueAtTime(0.00001, t + length)
    return g
  }

  function rustle(t, length, level, hz, attack = 0.013, out = effects) {
    const src = ctx.createBufferSource()
    src.buffer = noise
    src.connect(filter('bandpass', hz, 0.85, envelope(t, length, level, attack, out)))
    src.start(t, Math.random(), length)
  }

  function slide(t, hz, end, length, level, side = 0) {
    const osc = ctx.createOscillator()
    osc.frequency.setValueAtTime(hz, t)
    osc.frequency.exponentialRampToValueAtTime(end, t + length * 0.7)
    osc.connect(envelope(t, length, level, 0.009, pan(side, effects)))
    osc.start(t)
    osc.stop(t + length)
  }

  function flute(n, t, len) {
    const out = pan(0.22, instrument)
    const g = gain(0, out)
    const note = ctx.createOscillator()
    const f = pitch(n)
    const peak = len > 0.72 ? 0.088 : 0.067
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(peak, t + 0.085)
    g.gain.linearRampToValueAtTime(peak * 0.82, t + len * 0.68)
    g.gain.linearRampToValueAtTime(0, t + len)
    note.setPeriodicWave(fluteWave)
    note.frequency.setValueAtTime(f * 0.958, t)
    note.frequency.exponentialRampToValueAtTime(f, t + 0.075)
    note.frequency.setValueAtTime(f, t + len * 0.78)
    note.frequency.linearRampToValueAtTime(f * 0.991, t + len)
    const vibrato = ctx.createOscillator()
    vibrato.frequency.value = 4.9
    const depth = gain(0, note.detune)
    depth.gain.setValueAtTime(0, t)
    depth.gain.linearRampToValueAtTime(9, t + Math.min(len * 0.6, 0.56))
    vibrato.connect(depth)
    vibrato.start(t)
    vibrato.stop(t + len)
    note.connect(g)
    note.start(t)
    note.stop(t + len)
    rustle(t, 0.26, 0.022, f * 2.5, 0.055, out)
  }

  function ambience(t, bar) {
    if (scene.room || scene.weather === '雪') return
    if(['ferry','river'].includes(scene.area)){
      rustle(t,1.37,.054,580,.52)
      rustle(t+.47,1.08,.041,920,.39)
    }else if(['street','dye'].includes(scene.area)&&!scene.night&&bar%4===1){
      for(const n of [0,.26,.51])slide(t+n,307,184,.108,.043,-.45)
    }else if(['school','market'].includes(scene.area)&&!scene.night&&bar%6===0){
      slide(t,1290,1302,.64,.016,.45);slide(t+.17,1080,1072,.71,.014,.46)
    }
    if (scene.weather === '雨') {
      slide(t + 0.06, 560, 930, 0.12, 0.025, -0.4)
      slide(t + 0.36, 470, 700, 0.16, 0.017, 0.52)
    } else if (scene.night) {
      if (scene.season !== '冬') {
        for (const offset of [0, 0.09, 0.21]) rustle(t + offset, 0.14, 0.012, 2250)
      }
    } else if (bar % 4 === 2 && scene.season !== '冬') {
      const side = bar < 8 ? -0.55 : 0.55
      slide(t, 1350, 1950, 0.22, 0.021, side)
      slide(t + 0.19, 1680, 1320, 0.28, 0.015, side)
    }
  }

  let grid = 0
  let next = ctx.currentTime + 0.09
  let phrase = scene.season
  let timer = null
  function tick() {
    if (ctx.state !== 'running') return
    if (next < ctx.currentTime) next = ctx.currentTime + 0.045
    while (next < ctx.currentTime + 0.23) {
      const pulse = grid % 8
      if (!pulse && phrase !== scene.season) {
        phrase = scene.season
        grid = 0
      }
      const tune = tunes[phrase]
      const beat = 30 / (tune.bpm - (scene.night ? 6 : 0))
      const bar = Math.floor(grid / 8)
      const line = bar % tune.bass.length
      const chord = chords[tune.bass[line]]
      if (volume.music > 0) {
        const pattern = patterns[(bar + Math.floor(bar / 8)) % patterns.length]
        for (const [step, degree] of pattern) {
          if (pulse !== step || (pulse && (scene.night || scene.season === '冬') && step % 2)) continue
          pluck(chord[degree], next, pulse ? 0.082 : 0.145, -0.24)
        }
        for (const [step, n, count] of tune.lead[line]) {
          if (pulse !== step) continue
          if (bar < 8 && !scene.room) flute(n, next + 0.017, count * beat * 0.97)
          else pluck(n, next + 0.027, 0.123, 0.29)
        }
      }
      if (volume.effects > 0 && pulse === 5) ambience(next, bar)
      grid = (grid + 1) % 128
      next += beat
    }
  }

  function play(key) {
    if (!volume.effects || ctx.state !== 'running') return
    const t = ctx.currentTime + 0.008
    const walk = key === 'foot' || key === 'step'
    const channel = walk ? 'foot' : key
    if ((limit.get(channel) ?? -1) > t) return
    limit.set(channel, t + (walk ? 0.2 : 0.071))
    const chime = (notes, interval = 0.1, amp = 0.11) =>
      notes.forEach((n, i) => pluck(n, t + interval * i, amp, 0, effects))
    if(/^string[1-5]$/.test(key))return chime([4+Number(key.at(-1))],.1,.16)
    switch (key) {
      case 'tap': slide(t, 460, 335, 0.082, 0.08); break
      case 'confirm': chime([6, 8], 0.064); break
      case 'door':
        slide(t, 159, 104, 0.22, 0.17)
        rustle(t + 0.03, 0.5, 0.16, 526)
        slide(t + 0.18, 305, 250, 0.12, 0.09)
        break
      case 'foot':
      case 'step':
        rustle(t, 0.18, 0.13, (scene.room ? 393 : 690) + Math.random() * 155)
        slide(t + 0.018, 139, 77, 0.15, 0.069)
        break
      case 'harvest': rustle(t, 0.32, 0.16, 1200); chime([7, 9, 10], 0.076); break
      case 'water':
        rustle(t, 0.8, 0.09, 1380, 0.16)
        slide(t + 0.07, 395, 660, 0.17, 0.059)
        slide(t + 0.19, 550, 900, 0.15, 0.045)
        break
      case 'hoe': rustle(t, 0.41, 0.23, 580); slide(t + 0.06, 154, 79, 0.2, 0.15); break
      case 'cast': rustle(t, 0.49, 0.095, 1040, 0.1); slide(t + 0.35, 275, 695, 0.23, 0.098); break
      case 'coin': chime([10, 13], 0.073, 0.086); break
      case 'sleep': chime([8, 7, 5, 3, 0], 0.216, 0.118); break
      case 'story': chime([5, 6, 7, 8], 0.143, 0.091); break
      case 'letter': rustle(t, 0.18, 0.115, 1470); rustle(t + 0.086, 0.32, 0.066, 1730); break
      case 'wood': slide(t, 318, 245, 0.195, 0.16); rustle(t, 0.17, 0.081, 760); break
      case 'heart': chime([4, 7, 9, 10], 0.135); break
      case 'success': chime([3, 5, 8, 10], 0.109, 0.13); break
    }
  }

  function pause() {
    clearInterval(timer)
    timer = null
    main.gain.cancelScheduledValues(ctx.currentTime)
    main.gain.setValueAtTime(0, ctx.currentTime)
    if (ctx.state !== 'closed') ctx.suspend()?.catch(() => {})
  }
  function start() {
    if (ctx.state !== 'running' || globalThis.document?.hidden) return
    if (timer === null) {
      smooth(main.gain, 0.83, 0.27)
      tick()
      timer = setInterval(tick, 94)
    }
  }
  function wake() {
    if (globalThis.document?.hidden) return
    if (ctx.state !== 'running') ctx.resume()?.then(start).catch(() => {})
    else start()
  }
  function visibility() {
    if (globalThis.document?.hidden) pause()
    else wake()
  }
  globalThis.document?.addEventListener('visibilitychange', visibility)
  globalThis.addEventListener?.('pagehide', pause)
  globalThis.addEventListener?.('pageshow', wake)
  mix()
  return { mix, play, wake }
}

export const sound = {
  unlock() {
    try {
      const Audio = globalThis.AudioContext || globalThis.webkitAudioContext
      if (!Audio) return
      if (!player) player = synthesizer(new Audio())
      player.wake()
    } catch { /* 无音频设备或浏览器拒绝播放时，保留无声游戏。 */ }
  },
  configure(settings = {}) {
    for (const key of Object.keys(volume)) {
      if (Number.isFinite(settings[key])) volume[key] = clampVolume(settings[key])
    }
    player?.mix()
  },
  scene(season, weather, room, night, area='') {
    if (!Object.hasOwn(tunes, season)) season = '标题'
    if (scene.season === season && scene.weather === weather && scene.room === room && scene.night === night && scene.area === area) return
    Object.assign(scene, { season, weather, room, night, area })
    player?.mix()
  },
  fx(key) {
    player?.play(key)
  },
}
