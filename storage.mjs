import {validControls} from './controls-data.mjs'
import './supper.mjs'
import './week-story.mjs'
import {validWeek} from './week-state.mjs'
import {validTicket} from './week-ticket.mjs'
import {validSupper} from './homecoming.mjs'
import {validArcs} from './trade-arcs.mjs'
import {validThread} from './thread.mjs'
import {validBook} from './daybook.mjs'
import {validSupplies} from './suppliers.mjs'
import {validTown} from './town-save.mjs'
import './chronicle.mjs'
import {validTravel} from './travel.mjs'
import {migrateSocial,validSocialLife} from './social.mjs'
import {catalog} from './shop-catalog.mjs'
import {validJourney} from './lanes.mjs'
import {validShops} from './shop-memory.mjs'
import {validDialogue} from './dialogue.mjs'
// 本地存档与文件导入共用一份格式。读取时不覆盖原件，导入时整份通过才交给 UI。
import {validService} from './serving.mjs'
import { validWorld } from './engine.mjs'
import { balance, routes } from './business-data.mjs'
import { people, newcomers, socialConfig } from './social-data.mjs'
import { size, crops } from './gardening.mjs'
import { W, H, RW, RH, sites, cabins, furnitureSize } from './terrain.mjs'

const key = 'liuxi-v1'
const count = 5
const blocked = new Set(['__proto__', 'prototype', 'constructor'])
const defaults = () => ({
  slots: Array(count).fill(null), active: 0, cleared: false, books: [],
  settings: { music: 0.38, effects: 0.6, reduced: false },
})
const record = x => x !== null && typeof x === 'object' && !Array.isArray(x)
const text = x => typeof x === 'string'
const flag = x => typeof x === 'boolean'
const nat = x => Number.isSafeInteger(x) && x >= 0
const range = (n, max) => Number.isFinite(n) && n >= 0 && n <= max
const table = x => record(x) && Object.values(x).every(nat)
const book = b => record(b) && text(b.title) && text(b.text)
const settings = o => record(o) && range(o.music, 1) && range(o.effects, 1) && flag(o.reduced) && validControls(o.controls)
const person = id => people.some(p => p.id === id)
const active = i => nat(i) && i < count

function validHome(home, walk) {
  if (!record(home)) return false
  if (walk !== undefined) {
    if (!record(walk) || !['left', 'right', 'down', 'up'].includes(walk.dir) ||
        !flag(walk.ride) || (walk.room !== '' && !cabins.includes(walk.room)) ||
        !range(walk.x, walk.room ? RW : W) || !range(walk.y, walk.room ? RH : H)) return false
  }
  if (home.deco !== undefined && !(Array.isArray(home.deco) && home.deco.every(d =>
    record(d) && range(d.x, RW) && range(d.y, RH) && nat(d.i) && d.i < furnitureSize.length && (d.cost == null || nat(d.cost))))) return false
  if (home.gather != null && !(Array.isArray(home.gather) && home.gather.every(nat))) return false
  if (home.seed !== undefined && !(text(home.seed) && Object.hasOwn(crops, home.seed))) return false
  if (home.plots === undefined) return true
  return Array.isArray(home.plots) && home.plots.length === size && home.plots.every(p =>
    record(p) && (['raw', 'tilled'].includes(p.state) ||
      (['sown', 'wet', 'ready'].includes(p.state) && text(p.name) && Object.hasOwn(crops, p.name))))
}

function validBusiness(b) {
  if (!record(b) || !record(b.shops) || !table(b.skills) || !table(b.visits) ||
      !flag(b.bloom) || !nat(b.wages) || !nat(b.turnover)) return false
  return Object.entries(b.shops).every(([id, shop]) => {
    if (!Object.hasOwn(routes, id) || !record(shop) || !flag(shop.auto) ||
        ![shop.level, shop.received, shop.paid, shop.served, shop.count].every(nat) ||
        shop.level >= balance.levels.length || shop.served > shop.count) return false
    const { crop, room } = shop
    if (crop !== undefined && !(id === 'garden' && record(crop) && flag(crop.watered) &&
      nat(crop.cash) && nat(crop.left) && catalog('garden').some(r => r.item === crop.item && r.nights >= crop.left))) return false
    if (room !== undefined && !(id === 'inn' && record(room) && flag(room.tea) && nat(room.cash) &&
      nat(room.left) && room.left > 0 && catalog('inn').some(r => r.nights >= room.left))) return false
    return true
  })
}

function validResident(r, p) {
  if (!record(r) || r.id !== p.id || !text(r.name) || !range(r.age, socialConfig.maximumAge) ||
      !range(r.bond, socialConfig.maxBond) || !flag(r.elder) || !table(r.last) ||
      ![r.arrival, r.step, r.days, r.visits, r.talkCount].every(nat)) return false
  const story = r.arrival ? newcomers.story : p.story
  if (!Array.isArray(r.choices) || r.choices.length !== r.step || r.step > story.length ||
      !r.choices.every((n, i) => nat(n) && n < story[i].length - 2)) return false
  const f = r.family
  return f === null || (record(f) && text(f.name) && nat(f.since) && flag(f.married) && flag(f.child))
}

function validSocial(a) {
  if (!record(a) || !record(a.byId) || !Array.isArray(a.history) || !a.history.every(text) ||
      ![a.calendar, a.generation, a.dates, a.births].every(nat) || !Number.isInteger(a.lastFamily) ||
      ![a.since, a.wed].every(v => v === null || nat(v)) || !flag(a.married) ||
      !(a.partner === null ? !a.married : person(a.partner))) return false
  if (a.invite !== null && !(record(a.invite) && person(a.invite.id) &&
      nat(a.invite.day) && flag(a.invite.done))) return false
  if (!Array.isArray(a.children) || !a.children.every(c => record(c) && text(c.name) &&
      range(c.age, socialConfig.maximumAge) && nat(c.day) && person(c.parent))) return false
  return Object.keys(a.byId).length === people.length && people.every(p => validResident(a.byId[p.id], p))
}

function slot(s) {
  migrateSocial(s)
  return s === null || (validWorld(s) && text(s.place) && Object.hasOwn(sites, s.place) &&
    validWeek(s) && validTicket(s) &&
    validHome(s.home, s.walk) && validJourney(s) && validTravel(s) && validTown(s) && validSupplies(s.town) && validSupper(s) && validThread(s) && validBook(s) && validShops(s) && validArcs(s) && validDialogue(s) && validService(s) && validSocial(s.social) && validSocialLife(s) && validBusiness(s.business))
}

function check(data) {
  if (!record(data) || !Array.isArray(data.slots) || data.slots.length !== count || !active(data.active) ||
      !flag(data.cleared) || !settings(data.settings) || !Array.isArray(data.books) || !data.books.every(book))
    throw new Error('档案格式不符，请选择柳溪镇导出的完整存档。')
  for (let i = 0; i < count; ++i) {
    if (!slot(data.slots[i])) throw new Error('第 ' + (i + 1) + ' 个存档不完整或数据异常，未导入。')
  }
  return data
}

function guard(k, v) {
  if (blocked.has(k) || (typeof v === 'number' && !Number.isFinite(v)))
    throw new Error('存档中含有无效的字段或数字。')
  return v
}

function parse(str) {
  if (typeof str !== 'string') throw new Error('请选择完整的存档文件。')
  try {
    return JSON.parse(str.replace(/^\uFEFF/, ''), guard)
  } catch {
    throw new Error('无法读取这份存档，文件有损坏或含不支持的字段。')
  }
}

export function decode(str) {
  return check(parse(str))
}

export function encode(data) {
  try {
    return JSON.stringify(check(data), guard)
  } catch {
    throw new Error('档案里有不完整或无法保存的内容，未导出。')
  }
}

export function write(data) {
  try {
    globalThis.localStorage.setItem(key, encode(data))
    return true
  } catch {
    return false
  }
}

export function read() {
  const blank = defaults()
  let data
  try {
    const str = globalThis.localStorage.getItem(key)
    if (!str) return blank
    data = parse(str)
    return check(data)
  } catch {
    // 存储被禁或 JSON 不完整时从空档开始。若同一份档案中仅一个槽坏了，保住其他槽与回忆。
    if (!record(data) || !Array.isArray(data.slots)) return blank
    const slots = blank.slots.map((_, i) => slot(data.slots[i]) ? data.slots[i] : null)
    return {
      ...data, slots, active: active(data.active) ? data.active : blank.active,
      cleared: flag(data.cleared) && data.cleared,
      books: Array.isArray(data.books) ? data.books.filter(book) : [],
      settings: settings(data.settings) ? data.settings : blank.settings,
    }
  }
}
