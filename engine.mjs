import {threadMorning} from './thread.mjs'
import {arcMorning} from './trade-arcs-state.mjs'
import {supperMorning} from './homecoming.mjs'
import {weekLength,weekMorning} from './week-state.mjs'
import {inTheMorning} from './daybook.mjs'
import {supplyMorning} from './suppliers.mjs'
import {townDay,legacy} from './town.mjs'
import { world as w, seasons, chapters, focus } from './world-data.mjs'
import {
  initSocial, socialNight, socialYears, socialSummary, inheritSocial, heirInfo, bondUp, personInfo, people
} from './social.mjs'
import { initBusiness, businessNight, businessYears, businessSummary } from './business.mjs'

const yearDays = w.seasons.length * w.seasonDays
const chapter = s => chapters[s.stageIndex]
const ageOf = s => Math.floor(s.age)
const between = (n, lo, hi) => Math.max(lo, Math.min(hi, n))

function rulesFor(mode, rules) {
  if (mode === 'life') return { ...w.defaultRules, ...w.lifeRules }
  const out = { ...w.defaultRules }
  for (const k of Object.keys(out)) {
    const value = rules?.[k]
    if (k === 'speed' ? w.speeds.includes(value) : typeof value === 'boolean') out[k] = value
  }
  return out
}

export function create(name, mode = 'life', rules = {}, seed = 1) {
  mode = mode === 'free' ? 'free' : 'life'
  const s = {
    name: String(name || '').trim() || '小满', mode, rules: rulesFor(mode, rules),
    seed: Number.isFinite(seed) ? seed : 1, days: 0, minute: w.wake, place: 'home',
    ...w.opening, bag: { ...w.opening.bag }, home: {},
    age: chapters[0].age, worldYears: 0, stageIndex: 0, yearsHere: 0, generation: 1,
    event: null, ended: false, journal: [], news: [], memories: [], village: [],
    fairs: 0, lastFair: -1, echo: '', lineage: [],
  }
  initBusiness(s)
  initSocial(s)
  morning(s)
  log(s, (mode==='free'?'老宅门口的树又发了新芽。':'班车到站，我攥着一张被水泡花的单程票。') + s.name + '，欢迎回到柳溪镇。')
  return s
}

// Pure day-based sampling keeps weather and headlines stable across renders and saves.
function sampleIndex(s, salt, size, day = s.days) {
  let v = Math.imul(s.seed ^ salt, 0x9e3779b9) ^ Math.imul(day + 1, 0x85ebca6b)
  v = Math.imul(v ^ (v >>> 16), 0xc2b2ae35)
  return ((v ^ (v >>> 13)) >>> 0) % size
}

export function date(s) {
  const season = w.seasons[Math.floor((s.days % yearDays) / w.seasonDays)]
  const skies = seasons[season].weather
  return {
    year: Math.floor(s.days / yearDays) + 1, season, day: s.days % w.seasonDays + 1,
    age: ageOf(s), stage: s.mode === 'free' ? '自在' : chapter(s).name,
    weather: s.days === 0 ? '晴' : skies[sampleIndex(s, 1, skies.length)],
  }
}

export function stageInfo(s) {
  if (s.ended) return '日子已写成一册。可以回看这一程。'
  if (s.mode === 'free') {
    const age = s.rules.playerAge ? '本人每年增长 ' + s.rules.speed + ' 岁' : '本人年龄保持不变'
    const npc = s.rules.npcAge ? '居民随年成长' : '居民年龄固定'
    const heir = s.rules.heir ? '可以主动把家业交给下一代' : '不交接家业'
    const end = s.rules.death && s.rules.playerAge ? '，' + w.oldAge + ' 岁走完这一生' : ''
    return '自由生活 · 第 ' + s.generation + ' 代\n' + age + '，' + npc + '。' + heir + end + '。'
  }
  const next = chapters[s.stageIndex + 1]
  const goal = next ? '进入「' + next.name + '」时 ' + next.age + ' 岁' : '准备写下人生回顾'
  const stay = s.yearsHere + 1 < w.maxYears ? '今年冬末可继续住一年' : '今年冬末将为本章收笔'
  return chapter(s).name + ' · 章内第 ' + Math.min(s.yearsHere + 1, w.maxYears) + ' 年（共 ' + w.minYears + '～' + w.maxYears + ' 年）\n' + stay + '。' + goal + '。'
}

export function log(s, text) {
  if (!text) return
  const { year, season, day } = date(s)
  s.journal.unshift('第' + year + '年 · ' + season + day + '日　' + text)
  if (s.journal.length > w.journalLimit) s.journal.length = w.journalLimit
}

function remember(s, line) {
  const text = ageOf(s) + ' 岁 · ' + line
  s.memories.push(text)
  if (s.memories.length > w.memoryLimit) s.memories.shift()
  log(s, text)
}

function publish(s, lines) {
  for (const line of lines) {
    if (!line) continue
    s.news.push(line)
    log(s, line)
  }
}

export function advance(s, minutes) {
  if (!s.ended && !s.event && Number.isFinite(minutes) && minutes > 0)
    s.minute = Math.min(w.bedtime, s.minute + minutes)
}

// Validate the whole basket before mutating even a single stack.
export function spend(s, option) {
  if (s.ended || s.event) return '请先读完眼前的故事。'
  if (!option || option.disabled) return option?.disabled || '暂时不能进行。'
  const { time = 0, energy = 0, cost = 0, needs = {} } = option
  if (![time, energy, cost].every(n => Number.isFinite(n) && n >= 0)) return '行动消耗无效。'
  if (time + s.minute > w.bedtime) return '要赶在晚上十一点前完成，明天再来吧。'
  if (s.energy < energy) return '还差 ' + (energy - s.energy) + ' 点精力，先吃点东西或休息吧。'
  if (cost > s.money) return '还差 ' + (cost - s.money) + ' 元。'
  const items = Object.entries(needs || {})
  for (const [item, n] of items) {
    if (!Number.isSafeInteger(n) || n < 1) return '物品用量无效。'
    const have = Object.hasOwn(s.bag, item) ? s.bag[item] : 0
    if (have < n) return '还缺 ' + item + ' × ' + (n - have) + '。'
  }
  advance(s, time)
  s.energy -= energy
  s.money -= cost
  for (const [item, n] of items) if ((s.bag[item] -= n) === 0) delete s.bag[item]
  return ''
}

function reward(s, item) {
  s.bag[item] = (s.bag[item] || 0) + 1
}

function cheer(s, value) {
  s.mood = between(s.mood + value, 0, w.maxMood)
}

export function festival(s) {
  const { day, season } = date(s)
  if (s.ended || day !== w.fairDay || s.days === s.lastFair) return null
  const fair = seasons[season].fair
  const today = s.days
  const project = s.village[w.seasons.indexOf(season)]
  const gifts = [fair.gift]
  if (project) gifts.push(project.gift)
  const mood = Math.min(w.fairMood, w.maxMood - s.mood)
  const detail = '心情 +' + mood + '，街坊好感各 +' + w.fairBond + '（最多 100）。带回' + gifts.join('、') + '。'
  return {
    label: '参加' + fair.title, icon: fair.icon, time: w.fairTime, energy: w.fairEnergy, desc: detail,
    get disabled() { return s.days !== today || s.lastFair === today ? '今天的集会已经散了。' : '' },
    run() {
      if (s.days !== today || s.lastFair === today || s.ended || s.event) return '今天的集会已经散了。'
      s.lastFair = today
      s.fairs++
      cheer(s, w.fairMood)
      for (const p of people) bondUp(s, p.id, w.fairBond)
      for (const item of gifts) reward(s, item)
      return [fair.title + ' · ' + fair.scene, project?.line, detail].filter(Boolean).join('\n')
    },
  }
}

function morning(s) {
  townDay(s,date(s))
  const { season, day } = date(s)
  const { fair, news } = seasons[season]
  s.news = []
  if (s.days === 0) {
    s.news.push('回到柳溪的第一天。去集市逛逛，或到河埠坐一会儿。')
    if (s.social.invite) {
      const p = personInfo(s, s.social.invite.id)
      s.news.push(p.name + '约你今天' + p.invite[1] + '。')
    }
  }
  if (day === w.fairDay) s.news.push('今日广场有' + fair.title + '，想凑热闹就去看看。')
  if (day === w.fairDay + 1) publish(s, [s.lastFair === s.days - 1 ? fair.after : fair.missed])
  if (day === w.fairDay - 1) s.news.push('明日广场见，镇上要办' + fair.title + '。')
  if (season === w.seasons.at(-1) && day === w.seasonDays && s.mode === 'life') {
    s.news.unshift(s.yearsHere + 1 < w.maxYears ? '年尾了。今晚可以决定是否再住一年。' : '本章的最后一天。今晚就要翻到下一页。')
  }
  // Use a single seed for each season and walk the bulletin list without adjacent repeats.
  const offset = sampleIndex(s, 2, news.length, s.days - day + 1)
  s.news.push(news[(offset + day - 1) % news.length])
}

function ask(s, kind, title, text, choices, extra = {}) {
  s.event = { kind, title, text, choices, ...extra }
}

function fragment(s) {
  // The protagonist's autobiographical scenes stay in life mode. Social stories run in either mode.
  if (s.mode !== 'life') return
  const c = chapter(s)
  const day = s.days % yearDays
  if (s.yearsHere > 0) {
    if (day === w.extraDay) publish(s, [c.motif + ' · 后来\n' + c.extra])
    return
  }
  const part = w.storyDays.indexOf(day)
  if (part < 0) return
  const entry = c.story[part]
  ask(s, 'story', entry.title, [s.echo, entry.text].filter(Boolean).join('\n'),
    entry.options.map(o => o.label), { part })
}

function answerStory(s, event, index) {
  const c = chapter(s)
  const script = c.story[event.part]
  const choice = script.options[index]
  s.echo = choice.echo || ''
  cheer(s, w.storyMood)
  if(s.town)s.town.choices[s.stageIndex*3+event.part]=index
  const line = script.title + ' · ' + choice.result
  if (event.part === c.story.length - 1) remember(s, line)
  else log(s, line)
  s.news.unshift(line)
}

function ageBy(s, years) {
  s.worldYears += years
  if (s.rules.playerAge) s.age += years * s.rules.speed
  return socialYears(s, years)
}

function turnYear(s) {
  const c = chapter(s)
  const next = chapters[s.stageIndex + 1]
  const canStay = s.yearsHere < w.maxYears
  const going = next ? '翻到「' + next.name + '」 · ' + next.age + ' 岁' : '写下人生回顾'
  const jump = next ? Math.max(0, next.age - ageOf(s)) : 0
  const note = next ? '翻页会再走过 ' + jump + ' 年。先选生活重心，再为小镇留下一处改变。' : '你可以把这一生写进日记。以后还可以带着原有产业和关系继续自由生活。'
  const end = canStay ? '也可以在这里再过一年。' : '本章已过完两年。'
  ask(s, 'year', c.name + ' · 围炉岁末', '这一年过完，你 ' + ageOf(s) + ' 岁了。' + end + '\n' + note,
    canStay ? [going, '再住一年'] : [going], { jump })
}

function chooseYear(s, event, index) {
  if (index === 1) {
    remember(s, '决定在「' + chapter(s).name + '」里再住一年。')
    return
  }
  if (s.stageIndex === chapters.length - 1) {
    ask(s, 'ending', '余晖 · 写给过去的自己', summary(s), ['合上日记，珍藏这一生'])
    return
  }
  ask(s, 'focus', '往后的 ' + event.jump + ' 年', '想把日子花在哪里？往后的感情、婚育与开店，仍由你亲自决定。',
    focus.map(f => f.label + ' · ' + f.tip), { jump: event.jump })
}

function chooseFocus(s, event, index) {
  const d = chapter(s).decision
  const season = w.seasons[s.stageIndex]
  ask(s, 'decision', d.title, d.text + '\n选定后，每年' + season + '季参加广场节庆会多收一份礼物。',
    d.options.map(o => o.label + ' · ' + o.gift), { jump: event.jump, focusIndex: index })
}

function applyFocus(s, f, years) {
  if (f.cash) {
    const cash = years * f.cash
    s.money += cash
    return '积蓄 +' + cash + ' 元。'
  }
  if (f.bond) {
    const close = [...people].sort((a, b) => s.social.byId[b.id].bond - s.social.byId[a.id].bond)
    return close.slice(0, f.count).map(p => personInfo(s, p.id).name + ' 好感 +' + bondUp(s, p.id, f.bond)).join('、') + '。'
  }
  if (f.mood) cheer(s, f.mood)
  for (const gift of f.gifts) reward(s, gift)
  return '带回' + f.gifts.join('、') + '。'
}

function jumpToChapter(s, event, index) {
  const project = chapter(s).decision.options[index]
  const f = focus[event.focusIndex]
  const next = chapters[s.stageIndex + 1]
  // Recompute on load. Only the compressed years go through businessYears.
  const years = Math.max(0, next.age - ageOf(s))
  const delta = applyFocus(s, f, years)
  s.village[s.stageIndex] = { ...project }
  s.stageIndex++
  s.yearsHere = 0
  s.echo = ''
  const effects = years ? [...ageBy(s, years), ...businessYears(s, years, f.key)] : []
  const result = f.label + ' · ' + project.line
  remember(s, result)
  publish(s, effects)
  ask(s, 'recap', next.name + ' · ' + ageOf(s) + ' 岁',
    [years + ' 年过去了。' + f.line, delta, project.line, ...effects].join('\n'),
    ['开始新章'])
}

function askHandover(s, final) {
  const heir = heirInfo(s)
  const intro = final ? '这一生即将落笔。' : '还想再看看明年的春天，也可以晚些交棒。'
  const label = '让' + heir.name + '接过钥匙'
  ask(s, 'inherit', '把家交到谁手上',
    intro + '\n' + heir.name + '（' + Math.floor(heir.age) + ' 岁）将成为下一代主角。保留老宅、产业、钱物和往事，新一代从自己的感情生活开始。交接后无法撤销。',
    final ? [label] : [label, '这次先不交接'], { final })
}

export function handover(s) {
  if (s.mode === 'free' && s.rules.heir && !s.ended && !s.event) askHandover(s, false)
}

function freeYear(s, oldAge) {
  const age = ageOf(s)
  const reachesEnd = s.rules.playerAge && s.rules.death && age >= w.oldAge
  if (reachesEnd) {
    if (s.rules.heir) askHandover(s, true)
    else ask(s, 'ending', '回望这一生', summary(s), ['收好日记'])
  } else if (s.rules.heir && age >= w.succession && Math.floor((age - w.succession) / w.askAgain) > Math.floor((oldAge - w.succession) / w.askAgain)) {
    askHandover(s, false)
  }
}

function passOn(s, event, index) {
  if (index !== 0 || !s.rules.heir || s.mode !== 'free') return
  const old = s.name
  const heir = heirInfo(s)
  s.lineage.push({ name: old, age: ageOf(s), year: date(s).year })
  s.name = inheritSocial(s)
  s.age = Math.floor(heir.age)
  s.generation++
  s.yearsHere = 0
  s.echo = ''
  remember(s, old + '把老宅的钥匙交给了' + s.name + '。')
  ask(s, 'recap', '第 ' + s.generation + ' 代 · ' + s.name,
    '手按在磨光的门框上，你向屋里喊了一声：“我回来了。”\n老宅、钱物和产业照旧。认识认识身边的街坊吧。',
    ['推门进屋'])
}

export function sleep(s) {
  if (s.ended || s.event) return
  const previousAge = ageOf(s)
  s.days++
  s.place = 'home'
  s.minute = w.wake
  s.energy = w.opening.energy
  if (s.mood < w.opening.mood) s.mood = Math.min(w.opening.mood, s.mood + w.nightlyRecovery)
  morning(s)
  publish(s,supplyMorning(s))
  publish(s, businessNight(s))
  publish(s, socialNight(s))
  if(s.supper&&s.mode==='life'&&s.days<weekLength)s.dawnMoney=s.money
  else delete s.dawnMoney
  const personal = [...weekMorning(s), ...threadMorning(s), ...arcMorning(s), ...supperMorning(s)].filter(Boolean)
  inTheMorning(s, personal)
  if (personal.length) {
    s.news.unshift(...personal)
    for (const line of personal) log(s, line)
  }
  if (s.days % yearDays === 0) {
    s.yearsHere++
    publish(s, ageBy(s, 1))
    if (s.mode === 'life') {
      if (s.yearsHere >= w.minYears) turnYear(s)
    }
    else freeYear(s, previousAge)
  } else fragment(s)
}

const answers = {
  story: answerStory,
  year: chooseYear,
  focus: chooseFocus,
  decision: jumpToChapter,
  inherit: passOn,
  recap() {},
  ending(s) {
    s.ended = true
    log(s, '把这一生的回忆，夹进日记最后一页。')
  },
}

// Pending choices are data, never callbacks. Reject invalid indexes before a save
// can reach the choice handlers, including a jump out of the final chapter.
function validEvent(s) {
  const e = s.event
  if (e === null) return true
  if (!e || s.ended || typeof e.kind !== 'string' || !Object.hasOwn(answers, e.kind) ||
      typeof e.title !== 'string' || typeof e.text !== 'string' ||
      !Array.isArray(e.choices) || !e.choices.every(label => typeof label === 'string')) return false
  const count = e.choices.length
  if (e.kind === 'recap' || e.kind === 'ending') return count === 1
  if (e.kind === 'inherit') return s.mode === 'free' && s.rules.heir &&
    typeof e.final === 'boolean' && count === (e.final ? 1 : 2)
  if (s.mode !== 'life') return false
  if (e.kind === 'story') return Number.isInteger(e.part) &&
    chapter(s).story[e.part]?.options.length === count && w.storyDays[e.part] === s.days % yearDays
  if (s.days % yearDays !== 0 || s.yearsHere < w.minYears) return false
  const next = chapters[s.stageIndex + 1]
  if (e.jump !== (next ? Math.max(0, next.age - ageOf(s)) : 0)) return false
  if (e.kind === 'year') return count === (s.yearsHere < w.maxYears ? 2 : 1)
  if (!next) return false
  if (e.kind === 'focus') return count === focus.length
  return e.kind === 'decision' && Number.isInteger(e.focusIndex) && !!focus[e.focusIndex] &&
    count === chapter(s).decision.options.length
}

export function validWorld(s) {
  const natural = n => Number.isSafeInteger(n) && n >= 0
  const bounded = (n, min, max) => Number.isFinite(n) && n >= min && n <= max
  const strings = v => Array.isArray(v) && v.every(x => typeof x === 'string')
  if (!s || !['free', 'life'].includes(s.mode) || typeof s.name !== 'string' || !s.name.trim() ||
      !Number.isFinite(s.seed) || !natural(s.days) || !bounded(s.minute, w.wake, w.bedtime) ||
      !natural(s.money) || !bounded(s.energy, 0, w.opening.energy) || !bounded(s.mood, 0, w.maxMood) ||
      !natural(s.stageIndex) || !chapter(s) || typeof s.ended !== 'boolean' ||
      !bounded(s.age, 0, Number.MAX_SAFE_INTEGER) || !natural(s.worldYears) || !natural(s.yearsHere) ||
      (s.mode === 'life' && s.yearsHere > w.maxYears) || !natural(s.generation) || !s.generation ||
      !natural(s.fairs) || !Number.isSafeInteger(s.lastFair) || s.lastFair > s.days ||
      !strings(s.journal) || !strings(s.news) || !strings(s.memories) || typeof s.echo !== 'string' ||
      !s.bag || typeof s.bag !== 'object' || Array.isArray(s.bag) || !Object.values(s.bag).every(natural) ||
      !Array.isArray(s.lineage) || !s.lineage.every(p => p && typeof p.name === 'string' && natural(p.age) && natural(p.year)) ||
      !Array.isArray(s.village) || !s.village.every((p, i) => p && typeof p.line === 'string' &&
        chapters[i]?.decision?.options.some(option => option.gift === p.gift))) return false
  return Object.entries(rulesFor(s.mode, s.rules)).every(([k, v]) => s.rules?.[k] === v) && validEvent(s)
}

export function resolve(s, index) {
  const e = s.event
  if (s.ended || !e || !Number.isInteger(index) || index < 0 || index >= e.choices.length) return
  if (!Object.hasOwn(answers, e.kind)) return
  s.event = null
  answers[e.kind](s, e, index)
}

export function toFree(s, rules = {}) {
  if (!s.ended || s.event) return
  s.mode = 'free'
  s.rules = rulesFor('free', rules)
  s.ended = false
  s.yearsHere = 0
  s.echo = ''
  const note = '往后的日子自己写。老宅、街坊和手里的家业，都还在柳溪。'
  remember(s, note)
  s.news.unshift(note)
}

export function summary(s) {
  const former = s.lineage.map(p => p.name + '（' + p.age + ' 岁交棒）').join('、')
  return [
    s.name + '，' + ageOf(s) + ' 岁。回到柳溪镇后，镇上已过了 ' + s.worldYears + ' 个年头。你赴过 ' + s.fairs + ' 场节庆，手边存着 ' + s.money + ' 元。',
    former && '一起守过这间老宅的人\n' + former,
    legacy(s),
    socialSummary(s),
    businessSummary(s),
    s.memories.length && '记得那一年\n' + s.memories.join('\n'),
    '帆布箱还放在门后，车票早已褪了色。如今路过的人问你住哪儿，你会指着老宅说，那里就是我家。',
  ].filter(Boolean).join('\n\n')
}
