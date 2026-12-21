import { date, spend, log } from './engine.mjs'
import { practice, rank } from './business.mjs'
import { balance } from './business-data.mjs'

// 老宅菜畦独立于经营路线的农园。只共用行囊、农事经验和熟练加成。
const size = 12
const crops = {
  时蔬:{cost:0, harvest:2, icon:'leaf',   note:'菜种从老宅的陶罐里取，随时可用'},
  野花:{cost:3, harvest:2, icon:'flower', note:'送给花店主，或到木工桌扎成花束'},
  山果:{cost:6, harvest:2, icon:'leaf',   note:'栽下红果小苗，收成能吃也能酿酒'},
  莲藕:{cost:8, harvest:2, icon:'leaf',   note:'种藕浅埋在泥里，适合煨汤'},
  山菇:{cost:10,harvest:2, icon:'tree',   note:'铺上菌种，盖一层湿稻草'},
  茶叶:{cost:12,harvest:3, icon:'tea',    note:'移栽茶苗，新芽可泡茶待客'},
}
export { size, crops }
const steps = {
  raw:    {label:'翻土',action:'hoe',time:10,energy:2},
  tilled: {label:'播种',action:'hoe',time:5,energy:1},
  sown:   {label:'浇水',action:'water',time:5,energy:1},
  wet:    {label:'已浇水',action:'water'},
  ready:  {label:'收获',action:'harvest',time:10,energy:2},
}
const valid = i => Number.isInteger(i) && i>=0 && i<size
const seed = s => Object.hasOwn(crops,s.home.seed) ? s.home.seed : '时蔬'
const first = i => i<2 ? {state:i===0?'ready':'sown',name:'时蔬'} : {state:'raw',name:''}
const yieldOf = (s,name) => crops[name].harvest + Number(rank(s,'农事') >= balance.skillHarvest)

function read(s,i) {
  const bed = s.home.plots?.[i]
  if (!bed) return first(i)
  if (bed.state==='raw' || bed.state==='tilled') return {state:bed.state,name:''}
  if (Object.hasOwn(steps,bed.state) && Object.hasOwn(crops,bed.name)) return bed
  return {state:'raw',name:''}
}

function init(s) {
  if (!Array.isArray(s.home.plots) || s.home.plots.length !== size) {
    s.home.plots = Array.from({length:size},(_,i)=>read(s,i))
  }
  s.home.seed = seed(s)
}

export function plotState(s,i) {
  if (!valid(i)) return {state:'raw',name:'',label:'离开菜畦',action:'hoe',desc:'请选一块菜地。'}
  const {state,name} = read(s,i)
  const step = steps[state]
  const selected = seed(s)
  const cost = state === 'tilled' ? crops[selected].cost : 0
  const crop = state === 'tilled' ? selected : name
  const amount = state === 'ready' ? ' ×' + yieldOf(s,name) : ''
  const label = step.label + (crop ? ' · ' + crop + amount : '')
  const desc = state === 'wet' ? '已浇透，睡一晚再来收。' :
    [step.time + ' 分钟', '精力 −' + step.energy, cost && '种子 ' + cost + ' 元',
      state === 'raw' && '下一步播种' + selected,
      state === 'sown' && (date(s).weather==='雨' ? '今天有雨，可等雨水浇灌' : '浇水后隔夜成熟'),
    ].filter(Boolean).join(' · ')
  return {...step,name,state,label,desc,cost}
}

export function farmStep(s,i) {
  const row = plotState(s,i)
  if (!valid(i) || row.state === 'wet') return row.desc
  const reason = spend(s,row)
  if (reason) return reason
  init(s)
  const {plots,seed} = s.home
  let result
  switch (row.state) {
    case 'raw':
      plots[i] = {state:'tilled',name:''}
      result = '松好了土。可以播种' + seed + '，也可以先去种子袋换种。'
      break
    case 'tilled':
      plots[i] = {state:'sown',name:seed}
      result = '种下' + seed + (row.cost ? '，花了 ' + row.cost + ' 元' : '') + '。浇水后睡一晚就能收。'
      break
    case 'sown':
      plots[i] = {state:'wet',name:row.name}
      result = row.name + '浇透了，明早来收。'
      break
    case 'ready': {
      const gained = yieldOf(s,row.name)
      s.bag[row.name] = (s.bag[row.name] || 0) + gained
      plots[i] = {state:'raw',name:''}
      result = '收获' + row.name + ' ×' + gained + '，已装进行囊。' + practice(s,'农事')
      break
    }
  }
  log(s,result)
  return result
}

export function seedPage(s) {
  return {title:'种子袋',sub:'正在用 · ' + seed(s),
    text:'先翻土，再播种、浇水，过一夜就能收。雨天不用浇，没浇的地也不会枯萎。换种免费，播种时付钱。',
    items:Object.entries(crops).map(([name,c]) => ({
      label:name + (name===seed(s) ? ' · 已选' : ''),icon:c.icon,
      desc:(c.cost ? '每畦 ' + c.cost + ' 元' : '免费') + ' · 收 ' + yieldOf(s,name) + ' 份 · ' + c.note,
      run:() => {
        if (s.ended || s.event) return
        s.home.seed = name
        return '已选' + name + '。在翻过的地里播种。'
      },
    })), refresh:()=>seedPage(s),
  }
}

// 在 sleep 前使用当天的天气。成熟后留在原畦，不自动进包。
export function gardenNight(s) {
  if (s.ended || s.event) return ''
  init(s)
  const rain = date(s).weather === '雨'
  let count = 0
  for (let i=0;i<size;i++) {
    const bed = read(s,i)
    if (bed.state === 'wet' || (rain && bed.state === 'sown')) {
      s.home.plots[i] = {state:'ready',name:bed.name}
      count++
    }
  }
  return count ? '老宅旁有 ' + count + ' 畦新收成，等你去摘。' : ''
}
