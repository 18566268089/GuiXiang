import {byTheRiver} from './homecoming.mjs'
import { date } from './engine.mjs'
import {chapters} from './world-data.mjs'
import {threadPlace} from './thread.mjs'
import { people, socialConfig as C, places, dates, ageLines, newcomers, echoes } from './social-data.mjs'
import {roadStage} from './social-neighbors.mjs'
import {careers,shareNews,letterLine,careerNote} from './social-careers.mjs'
import {residences,branches,travelRooms} from './travel-data.mjs'

export { people }
const base = new Map(people.map(p => [p.id, p]))
const indexById=new Map(people.map((p,i)=>[p.id,i]))
const names={...places,away:'柳湾试工',station:'镇口',dye:'染坊院',ferry:'对岸码头',school:'公共食堂',post:'山脊邮路',
  ...Object.fromEntries(Object.entries(branches).map(([id,row])=>[id,row[2]])),...travelRooms,'room:home':'老宅内'}
const open=(s,id)=>Object.hasOwn(places,id)||!!s.journey&&(s.mode==='free'||s.stageIndex>=roadStage[id])
const fallback=['market','street','farm','square','river','tea','woods','street']
const join = (...parts) => parts.filter(Boolean).join(' · ')
const cut = (x, ceiling) => Math.min(ceiling, Math.max(0, x))
const ageLine = age => ageLines.find(([start]) => start <= age)
const pending = (s, id) => s.social.invite?.id === id && !s.social.invite.done
const storyOf = r => r.arrival ? newcomers.story : base.get(r.id).story
const get = (s, id) => s.social.byId[id]
const nameOf = (s,id) => get(s,id).name
const today = (s,r,key) => r.last[key] === s.days

function resident(p, name = p.name, age = p.age, arrival = 0) {
  return { id:p.id, name, age, arrival, bond:0, days:0, step:0, choices:[], last:{},
    family:null, visits:0, elder:false, talkCount:0 }
}

export function initSocial(s) {
  s.social = {
    version:2,
    byId:Object.fromEntries(people.map(p => [p.id,resident(p)])),
    children:[], partner:null, married:false, dates:0, since:null, wed:null,
    invite:null, lastFamily:-1, calendar:0, history:[], generation:0, births:0,
  }
  invite(s)
}

// 只迁移完整的原版八户，拒绝把损坏的新档当成旧档补齐。
export function migrateSocial(s){
  const a=s?.social,b=a?.byId
  if(!b||a.version!==undefined||typeof b!=='object'||Array.isArray(b)||Object.keys(b).length!==8||
    !people.slice(0,8).every(p=>b[p.id]?.id===p.id))return
  const years=s.rules?.npcAge&&Number.isSafeInteger(a.calendar)?a.calendar*s.rules.speed:0
  for(const p of people.slice(8))b[p.id]=resident(p,p.name,Math.min(C.maximumAge,p.age+years))
  a.version=2
}

export function validSocialLife(s){
  const a=s?.social
  if(!a||(a.version!==undefined&&a.version!==2))return false
  if(!a.byId||!Array.isArray(a.children))return false
  for(const p of people){
    const r=a.byId[p.id]
    if(!r||r.letter!==undefined&&![3,6].includes(r.letter)||r.turn!==undefined&&![1,2,3,4].includes(r.turn))return false
  }
  if(a.partner&&!base.get(a.partner)?.romance)return false
  if(a.children.some(c=>!c||c.choices!==undefined&&(!Array.isArray(c.choices)||c.choices.length!==5||
    c.choices.some(x=>![-1,0,1].includes(x)))))return false
  const h=a.homeLife
  return h===undefined||!!h&&['','tea','walk'].includes(h.ritual)&&Number.isSafeInteger(h.day)&&h.day>=0&&
    typeof h.reply==='string'&&h.reply.length<240&&Number.isSafeInteger(h.visits)&&h.visits>=0
}

export function personInfo(s,id) {
  const row = base.get(id)
  if (!row) return null
  const r = get(s,id)
  const desc = r.arrival ? '新搬来的' + row.role + '，从旧邻居手中接过了这份差事。' : row.desc
  const romance = row.romance && r.age >= C.adult && !r.elder && !r.family
  const role=!r.arrival&&r.step===6?careers[id].roles[r.choices[5]]:row.role
  return { ...row, name:r.name, age:Math.floor(r.age), desc, romance,role }
}

// 回乡第一趟晾相纸的约定临时覆盖日常作息，节庆时照常赴会。
export function photoLocation(s) {
  const d=s.dialogue
  if (!d || d.legacy || s.generation!==1 || s.stageIndex!==0) return ''
  const now=date(s)
  if (now.day===C.festivalDay && s.minute>=C.festivalHours[0]*60 && s.minute<C.festivalHours[1]*60) return ''
  if (!d.photo && (d.opening||d.pending?.key==='opening')) return 'home'
  if (d.photo && !d.seen.dry && s.days<=d.photoDay+1) return 'river'
  return ''
}

function location(s,p,now) {
  const r = get(s,p.id)
  if(p.id==='qiao'&&!r.arrival&&byTheRiver(s))return 'river'
  if(p.id==='li'&&!r.arrival&&s.dialogue?.photo&&['waiting','carry','wash'].includes(s.supper?.meal))return 'room:home'
  const appointment=!r.arrival&&threadPlace(s,p.id)
  if(appointment)return appointment
  const hour = s.minute / 60,i=indexById.get(p.id)
  const fair=now.day===C.festivalDay&&hour>=C.festivalHours[0]&&hour<C.festivalHours[1]
  if(fair&&(!s.journey||Math.floor(hour)-C.festivalHours[0]===Math.floor(i/8)))return 'square'
  if (s.social.partner===p.id&&s.social.married&&(hour>=20||hour<8))return s.journey?'room:home':'home'
  if(!r.arrival && (p.id==='qiao'||p.id==='li')){
    const loc=photoLocation(s)
    if(loc&&(p.id==='qiao'||loc==='home'))return loc
  }
  if(s.journey&&hour>=20&&open(s,residences[p.id]))return 'house_'+p.id
  const part=C.dayParts.filter(t=>hour>=t).length
  let stop=p.route[part]
  if(!r.arrival&&r.step===6&&part===1&&r.choices[5]===1)stop=p.route[2]
  if(!open(s,stop)||fair&&stop==='square')stop=fallback[(i+part)%fallback.length]
  if(fair&&stop==='square')stop='market'
  if(s.town?.river===3&&['coast','pond','river','ferry'].includes(stop))stop='tea'
  const wet = now.weather === '雨' || now.weather === '雪'
  if(wet&&['river','woods','farm','square','pond','orchard','terrace','valley','coast'].includes(stop)){
    return open(s,p.indoors)?p.indoors:fallback[(i+5)%fallback.length]
  }
  return stop
}

export function residents(s,place) {
  const now = date(s)
  return people.filter(p => location(s,p,now) === place).map(p => p.id)
}
export const residentPlace=(s,id)=>base.has(id)?location(s,personInfo(s,id),date(s)):''

export function relation(s,id) {
  if (!base.has(id)) return ''
  const r = get(s,id)
  const title = s.social.partner === id ? (s.social.married ? '伴侣' : '恋人')
    : r.elder ? '长辈' : C.levels.find(([floor]) => r.bond >= floor)[1]
  return join(title, String(r.bond))
}

export function bondUp(s,id,amount) {
  if (!base.has(id) || !Number.isFinite(amount)) return 0
  const r = get(s,id)
  const prior = r.bond
  r.bond = cut(prior + amount, C.maxBond)
  return r.bond - prior
}

function remember(s,text) {
  s.social.history.unshift(text)
  if (s.social.history.length > C.keepsakes) s.social.history.pop()
  return text
}

function signed(n) {
  return n > 0 ? '+' + n : String(n)
}

// 仅保存选择序号与日期。回调属于打开的页面，不能进入存档。
// spend 统一扣物品、时间和精力。旧菜单失效时，不再次发放好感或写入剧情。
function activity(s,p,key,stats,info,outcome) {
  const r = get(s,p.id)
  const day = s.days
  const social = s.social
  const gen = social.generation
  const { time, energy, mood = 0, bond = 0 } = stats
  const disabled = today(s,r,key) ? '今天已经做过了' : info.disabled
  return {
    time, energy, ...info, disabled,
    desc:join(info.desc, bond && '好感 ' + signed(cut(r.bond + bond, C.maxBond) - r.bond),
      mood && '心情 ' + signed(cut(s.mood + mood, C.maxMood) - s.mood)),
    run() {
      if (disabled || s.ended || s.event || s.days !== day || social !== s.social ||
          social.generation !== gen || get(s,p.id) !== r || today(s,r,key)) return
      if (!today(s,r,'met')) r.days++
      r.last.met = r.last[key] = day
      const gained = bondUp(s,p.id,bond)
      const before = s.mood
      s.mood = cut(s.mood + mood,C.maxMood)
      const result = outcome()
      return join(result, gained && '好感 ' + signed(gained), s.mood !== before && '心情 ' + signed(s.mood - before))
    },
  }
}

function conversation(s,p,now) {
  const r = get(s,p.id)
  const lines = r.arrival ? newcomers.lines : p.lines
  const i = r.talkCount++
  if (r.echo && !today(s,r,'story')) {
    r.echo = false
    return echoes[p.id].at(-1)[r.choices.at(-1)]
  }
  if (!r.arrival && i % lines.length === 1 && (now.weather === '雨' || now.weather === '雪')) return p.rain
  if (!r.arrival && r.age >= C.retirement && i % lines.length === 0) return p.senior
  if (r.family && i % lines.length === 2) {
    const f = r.family
    if (f.child) return '家里孩子把客厅堆满了旧报纸，非要给猫盖一栋楼。'
    return f.married ? '今天打算早点回家，两个人一起包馄饨。' : '这周末和' + f.name + '约好了去走走。'
  }
  return lines[i % lines.length]
}

function giftPage(s,p) {
  const items = Object.entries(s.bag).filter(([,count]) => count > 0)
    .sort(([a],[b]) => Number(p.likes.includes(b)) - Number(p.likes.includes(a)))
    .map(([name,count]) => {
      const favorite = p.likes.includes(name)
      const stats = favorite ? {...C.gift,bond:C.favorite} : C.gift
      return activity(s,p,'gift',stats,{
        label:name, icon:'gift', needs:{[name]:1}, desc:join(favorite && '很喜欢','有 ' + count + ' 份'),
      }, () => p.name + '收下了' + name + (favorite ? '。“你还记得我最喜欢这个！”' : '，笑着说了声谢谢。'))
    })
  return {title:'送份心意',person:p.id,sub:p.name,items,
    text:(items.length ? '' : '行囊里还没有礼物，去后山走走吧。\n') + '喜欢' + p.likes.join('、') + '。每天可以送一件。',
    refresh:() => giftPage(s,p)}
}

export function carriedGifts(s,id){
  const p=personInfo(s,id)
  if(!p||today(s,get(s,id),'gift'))return []
  return giftPage(s,p).items
}

function storyHint(r) {
  const days = C.storyDays[r.step] - r.days
  const bond = C.storyBond[r.step] - r.bond
  if (days > 0) return '再相处 ' + days + ' 天'
  if (bond > 0) return '还差 ' + bond + ' 好感'
}

function storyPage(s,p) {
  const r = get(s,p.id)
  const step = r.step
  const [title,opening,...options] = storyOf(r)[step]
  const prior = step && !r.arrival ? echoes[p.id][step - 1][r.choices.at(-1)] : ''
  const text = prior ? prior + '\n\n' + opening : opening
  return {title,sub:p.name,person:p.id,text,
    refresh:() => socialPage(s,p.id),
    items:options.map(([label,result],choice) => activity(s,p,'story',C.story,{
      label,icon:'book',disabled:storyHint(r),
    }, () => {
      delete r.turn
      r.step++
      r.choices.push(choice)
      if (!r.arrival && r.step === storyOf(r).length) r.echo = true
      const shared=shareNews(s,p,r)
      return remember(s, p.name + ' · ' + title + '｜' + label + (/[。！？]$/.test(label)?'':'。') + result +shared)
    })),
  }
}

function memoryPage(s,p) {
  const r = get(s,p.id)
  const scenes = storyOf(r)
  const text = r.choices.map((choice,i) => {
    const [title,,...options] = scenes[i]
    const [label,answer] = options[choice]
    return title + ' · ' + label + '\n' + answer
  }).join('\n\n')
  return {title:'一起走过',sub:p.name,text,person:p.id}
}

function invitation(s,p) {
  const r = get(s,p.id)
  if(s.thread?.appointment===s.social.invite?.day&&s.thread?.guest===p.id&&!r.arrival){
    const again=s.thread.table==='call'
    return [again?'约好再碰头':'窗边那顿饭',again?'去茶馆碰面，到了再点菜':'傍晚在茶馆碰面，坐窗边',
      again?'你先拨了电话。两个人在茶馆门口同时举着手机笑了。':'你们各点一道菜。刚好加起来是一桌小时候爱吃的。',
      again?'电话那头说，有空再约一回。':'靠窗的菜没凉。对方依约先吃了，给你捎了一包点心。',
      '茶馆的伙计笑说，昨天两个人吃完还坐了足足一壶茶。']
  }
  if(p.id==='song'&&!r.arrival&&s.generation===1&&s.dialogue?.shop?.song){
    const call=p.invite.slice()
    const place=s.dialogue.shop.song.choice==='door'?'留在门口':'夹在竹篮里'
    call[2]='老宋揭开锅盖。“上回你'+place+'的那片锅巴，我到现在都记得。这回换你尝尝我的。”你们把一圈锅巴掰成两半。'
    return call
  }
  return r.arrival ? ['认识新邻居','带新邻居走一遍老街','你们用脚步量完了这条街。','新邻居自己走了一遍老街，已经认得路了。','新邻居来道谢，还托人捎来几句问候。'] : p.invite
}

function invite(s) {
  const a=s.social
  let id
  if(s.days%2===0) id=people[(s.days/2)%people.length].id
  else if(s.days%6===3){
    const familiar=people.filter(p=>get(s,p.id).days>0)
    id=a.partner||familiar[Math.floor(s.days/6)%familiar.length]?.id
  }
  if(s.thread?.appointment===s.days&&s.thread.guest)id=s.thread.guest
  if(!id||threadPlace(s,id)==='away')return
  s.social.invite = {id,day:s.days,done:false}
}

export function socialNight(s) {
  const news = []
  const call = s.social.invite
  if (call && call.day < s.days) {
    const p = personInfo(s,call.id)
    news.push(invitation(s,p)[call.done ? 4 : 3])
    s.social.invite = null
  }
  if(s.social.married&&s.social.partner&&s.social.homeLife?.day===s.days-1){
    const name=nameOf(s,s.social.partner)
    const rite=s.social.homeLife.ritual
    if(rite)news.push(name+(rite==='tea'?'把两只杯子洗净倒扣在一起，等你回来泡茶。':'在门口放好了两双鞋，等你一起走一段。'))
  }
  if (!s.social.invite) {
    invite(s)
    if(!s.social.invite)return news
    const p = personInfo(s,s.social.invite.id)
    news.push(p.name + '约你今天' + invitation(s,p)[1] + '。')
  }
  return news
}

function dateActivity(s,p) {
  const a = s.social
  const r = get(s,p.id)
  return activity(s,p,'date',C.date,{label:'一起约会',icon:'heart',speech:'family:date:'+p.id,desc:'空出一段只属于两个人的时间'}, () => {
    const first = !r.arrival && a.dates % (dates.length + 1) === 0
    const result = first ? p.date : dates[a.dates % dates.length]
    a.dates++
    return p.name + '和你约会。' + result
  })
}

function single(s,p,r) {
  const a = s.social
  const limit = C.romance
  const wait = (r.last.separation ?? -C.reconcileDays) + C.reconcileDays - s.days
  const disabled = a.partner ? '已有恋人或伴侣' : wait > 0 ? '给彼此一些时间' :
    r.days < limit.days || r.bond < limit.bond || r.step < limit.stories ?
      '相处 ' + limit.days + ' 天、好感 ' + limit.bond + '、读过 ' + limit.stories + ' 段往事' : ''
  return activity(s,p,'decision',C.confide,{
    label:'向' + p.name + '表白',icon:'heart',disabled,
    confirm:'向' + p.name + '说出心意，开始一段专一的恋爱？',
  }, () => {
    a.partner = p.id
    a.since = s.days
    a.dates = 0
    return remember(s,'和' + p.name + '成为恋人。' + (r.arrival ? '走过这么多陌生的路，终于有人同行。' : p.love))
  })
}

function partnerActions(s,p) {
  const a = s.social
  const r = get(s,p.id)
  const limit = C.proposal
  const items = [dateActivity(s,p)]
  if (!a.married) {
    const ready = r.bond >= limit.bond && a.dates >= limit.dates && s.days - a.since >= limit.days
    items.push(activity(s,p,'decision',C.wedding,{
      label:'认真求婚',icon:'heart',confirm:'和' + p.name + '结婚，共同打理老宅？是否养育孩子可以以后再决定。',
      disabled:ready ? '' : '恋爱满 ' + limit.days + ' 天、约会 ' + limit.dates + ' 次、好感 ' + limit.bond,
      desc:'一起走过 ' + (s.days - a.since) + ' 天，约会 ' + a.dates + ' 次',
    }, () => {
      a.married = true
      a.wed = s.days
      return remember(s,'和' + p.name + '结婚了。街坊们拼了三张长桌，老宅的灯一直亮到深夜。')
    }))
  } else {
    items.push(activity(s,p,'domestic',C.family,{label:'一起过日子',icon:'home',speech:'family:home:'+p.id,
      desc:a.homeLife?.ritual==='walk'?'走我们熟悉的小路':a.homeLife?.ritual==='tea'?'烧壶水，聊聊今天':'留一点两个人的时间'},()=>p.name+'和你在老宅度过了一段安静的时间。'))
    const prev = a.children.at(-1)?.day ?? a.wed
    const wait = C.childGap - (s.days - prev)
    items.push(activity(s,p,'decision',C.child,{
      label:'一起领养孩子',icon:'home',confirm:'你们准备好迎接一位新家人了吗？一同领养后，孩子会留在你家长大。',
      disabled:a.children.length >= C.maxChildren ? '家里的小床都住满了' : wait > 0 ? '再等 ' + wait + ' 天' : '',
      desc:'迎接一名小宝宝，今后可在家人页陪伴',
    }, () => {
      const given = newcomers.given[a.births++ % newcomers.given.length]
      const name = Array.from(s.name)[0] + given
      a.children.push({name,age:0,day:s.days,parent:p.id})
      return remember(s,'你和' + p.name + '把孩子接回家，取名' + name + '。窗边的小床上，挂着一只竹铃。')
    }))
  }
  items.push(activity(s,p,'decision',C.separation,{
    label:'好好谈谈，选择分开',icon:'leaf',
    confirm:'和' + p.name + (a.married ? '结束婚姻' : '结束恋爱') + '？此后仍能作为朋友相处。' +
      (a.children.length ? '孩子仍由你照顾。' : ''),
  }, () => {
    r.last.separation = s.days
    endPartnership(a)
    return remember(s,'你和' + p.name + '决定分开。回家的路上，你们最后一次手牵手。')
  }))
  return items
}

function endPartnership(a) {
  a.partner = a.since = a.wed = null
  delete a.homeLife
  a.married = false
  a.dates = 0
}

export function householdPage(s) {
  const a = s.social
  const day = s.days
  const items = a.children.map((child,index) => ({
    speech:'family:child:'+index,
    label:'陪陪' + child.name, icon:'home', time:C.family.time,
    desc:Math.floor(child.age) + ' 岁 · 心情 +' + C.family.mood,
    disabled:a.lastFamily === day ? '今天已陪过家人' : '',
    run() {
      if (s.days !== day || s.social !== a || a.lastFamily === day || !a.children.includes(child)) return
      a.lastFamily = day
      s.mood = cut(s.mood + C.family.mood,C.maxMood)
      return '和' + child.name + '一起。' + ageLine(child.age)[2]
    },
  }))
  if(a.married&&a.partner)items.unshift(partnerActions(s,personInfo(s,a.partner)).find(o=>o.speech==='family:home:'+a.partner))
  return {title:'家人和旧时光',paper:'handnotes',items,
    text:[a.partner && join(a.married ? '伴侣' : '恋人',nameOf(s,a.partner)),...a.history].filter(Boolean).join('\n\n'),
    refresh:()=>householdPage(s)}
}

function storyReady(s,r) {
  return r.step < storyOf(r).length && !today(s,r,'story') && !storyHint(r)
}

// 与旧稿的动作共享当日次数、熟悉天数和亲密度。只有答完话才结算一次。
export function spokenTalk(s,id,line) {
  const p=personInfo(s,id)
  if(!p)return
  return activity(s,p,'talk',C.talk,{},()=>{
    const r=get(s,id)
    r.talkCount++
    delete r.letter
    delete r.turn
    if(s.thread?.pending)delete s.thread.pending[id]
    if(s.social.partner===id&&s.social.homeLife)s.social.homeLife.reply=''
    if(r.echo && !today(s,r,'story'))r.echo=false
    return line
  })
}

export function spokenStory(s,id) {
  const p=personInfo(s,id)
  if(p&&storyReady(s,get(s,id)))return storyPage(s,p)
}

function directory(s) {
  const a = s.social
  const now = date(s)
  const items = people.map(({id}) => {
    const p = personInfo(s,id)
    const due = pending(s,id)
    return {
      label:join(p.name,p.role),person:id,icon:due ? 'star' : a.partner === id ? 'heart' : 'person',
      desc:join(names[location(s,p,now)],relation(s,id),due && '今天有约',storyReady(s,get(s,id)) && '有新往事'),
      run:()=>socialPage(s,id),
    }
  })
  if (a.children.length || a.partner || a.history.length) items.unshift({
    label:'家人和旧时光',icon:'home',desc:join(a.partner && nameOf(s,a.partner), ...a.children.map(c=>c.name)),
    run:()=>householdPage(s),
  })
  return {title:'街坊邻里',sub:'柳溪镇',items,refresh:()=>directory(s),
    text:'见面聊聊，结伴去逛，多来往就能听到街坊们的故事。'}
}

export function socialPage(s,id) {
  if (!base.has(id)) return directory(s)
  const now = date(s)
  const p = personInfo(s,id)
  const r = get(s,id)
  const a = s.social
  const items = []
  if (pending(s,id)) {
    const call = invitation(s,p)
    items.push(activity(s,p,'invite',C.invite,{label:'赴约 · ' + call[0],icon:'star',desc:'仅今天，' + call[1],disabled:s.thread?.appointment===s.days&&s.thread.table==='same'&&s.minute<960?'今天下午四点后，在茶馆碰面。':''}, () => {
      a.invite.done = true
      return remember(s,p.name + ' · ' + call[2])
    }))
  }
  if (storyReady(s,r)) {
    items.push({label:'往事 · ' + storyOf(r)[r.step][0],icon:'book',desc:'听一段故事，做个选择',speech:'story:'+id,run:()=>storyPage(s,p)})
  }
  items.push(
    activity(s,p,'talk',C.talk,{label:'聊几句',icon:'chat',speech:'npc:'+id}, () => p.name + '说，“' + conversation(s,p,now) + '”'),
    activity(s,p,'visit',C.outing,{label:r.arrival ? '逛逛老街' : p.visit,icon:'leaf'}, () => {
      r.visits++
      return r.arrival ? '你和' + p.name + '挨家挨户逛过了老街的小店。' : p.together
    }),
    {label:'送份心意',icon:'gift',desc:'喜欢' + p.likes.join('、'),speech:'gift:'+id,run:()=>giftPage(s,p),
      disabled:today(s,r,'gift') ? '今天已送过礼物' : ''},
  )
  if (a.partner === id) items.push(...partnerActions(s,p))
  else if (p.romance) items.push(single(s,p,r))
  if (a.children.length && a.partner === id) items.push({label:'家人和旧时光',icon:'home',run:()=>householdPage(s)})
  if (r.step) items.push({label:'翻看共同回忆',icon:'book',desc:r.step + ' 段往事',run:()=>memoryPage(s,p)})
  const family = r.family && ('和' + r.family.name + (r.family.married ? '已成家' : '正在交往') + (r.family.child ? '，有了孩子。' : '。'))
  const hint = r.step < storyOf(r).length && (today(s,r,'story') ? '改日再来走走。' : storyHint(r))
  return {title:p.name,person:id,sub:join(p.role,p.age + ' 岁',names[location(s,p,now)],relation(s,id)),
    text:[p.desc,family,join('已相处 ' + r.days + ' 天',hint),careerNote(s,p,r),letterLine(s,p)].filter(Boolean).join('\n'),
    items,refresh:()=>socialPage(s,id)}
}

function nextHousehold(s,p,r,i,news) {
  const a = s.social
  const successor = r.arrival + 1
  const last = newcomers.last[(i + successor) % newcomers.last.length]
  const first = newcomers.given[(Math.floor(i/newcomers.last.length) + successor + i) % newcomers.given.length]
  const aging = s.rules.death ? '在亲友的陪伴下走完一生。' : '搬去县城和家人团聚。'
  const name = last + first
  const entry = r.name + aging + name + '搬进镇里，接下了' + p.role + '的工作。'
  news.push(remember(s,entry))
  if (a.partner === p.id) endPartnership(a)
  if (a.invite?.id === p.id) a.invite = null
  delete a.byId[p.friend].letter
  a.byId[p.id] = resident(p,name,C.heirAge + i,successor)
}

// 居民自己的婚育只在自由模式启用。玩家的告白、结婚和领养始终要手动确认。
function neighborYear(s,news) {
  const a = s.social
  const all = Object.values(a.byId)
  for (const r of all) {
    if (r.id === a.partner || !r.family) continue
    const f = r.family
    if (s.rules.romance && !f.married && a.calendar - f.since >= C.weddingDelay) {
      f.married = true
      news.push(r.name + '与' + f.name + '在茶馆摆了喜酒，给每家都送了喜糖。')
    }
    if (s.rules.birth && f.married && !f.child && a.calendar - f.since >= C.birthDelay && r.age < C.lastFamilyAge) {
      f.child = true
      news.push(r.name + '家添了新成员，婴儿车第一次推过了河埠。')
    }
  }
  if (!s.rules.romance) return
  const freeCount = people.filter(p => personInfo(s,p.id).romance && p.id !== a.partner).length
  const candidates = all.filter(r =>
    !r.family && !r.elder && r.id !== a.partner && r.age >= C.adult && r.age < C.retirement &&
    (!base.get(r.id).romance || (freeCount > C.reserveCandidates && r.days === 0)))
  if (!candidates.length) return
  const r = candidates[(a.calendar - 1) % candidates.length]
  const index = people.findIndex(p => p.id === r.id)
  r.family = {name:newcomers.neighbor[index]||newcomers.last[index%12]+newcomers.given[(index*5+Math.floor(index/12))%12],since:a.calendar,married:false,child:false}
  news.push(r.name + '和邻镇的' + r.family.name + '在一起了。黄昏散步的路上，多了一对并肩的身影。')
}

export function socialYears(s,years) {
  const news = []
  if (!Number.isSafeInteger(years) || years <= 0) return news
  const a = s.social
  const delta = s.rules.npcAge ? s.rules.speed : 0
  // 按世界年顺次计算，跳过若干年也能保留儿童上学、成年等节点。
  for (let y=0;y<years;y++) {
    a.calendar++
    if (delta) {
      for (const child of a.children) {
        const previous = ageLine(child.age)
        child.age = Math.min(C.maximumAge,child.age + delta)
        const current = ageLine(child.age)
        if (previous !== current) news.push(remember(s,child.name + current[1]))
      }
      people.forEach((p,i) => {
        const r = get(s,p.id)
        const age = r.age
        r.age = Math.min(C.maximumAge,age + delta)
        if (age < C.retirement && r.age >= C.retirement) news.push(r.name + '满了' + C.retirement + '岁，开始把手里的活慢慢教给年轻人。')
        const dies = s.rules.death && r.age >= C.moveAge + i%8
        const retires = s.mode === 'life' && r.age >= C.moveAge && !p.romance
        if (dies || retires) nextHousehold(s,p,r,i,news)
      })
    }
    // 章与章之间保持玩家实际参与过的选择。尚未讲完的故事只留线索，不替玩家跳过。
    const turn=chapters.findIndex(c=>c.age===chapters[0].age+a.calendar)
    if(turn>0){
      const friends=people.map(p=>get(s,p.id)).filter(r=>!r.arrival&&r.step>0)
        .sort((u,v)=>v.bond-u.bond)
      for(const r of friends)r.turn=turn
      for(const r of friends.slice(0,2))news.push(careerUpdate(s,personInfo(s,r.id)))
    }
    if (s.mode === 'free') neighborYear(s,news)
  }
  return news
}

export function careerUpdate(s,p){
  const r=get(s,p.id)
  if(!r.turn||!r.step||r.arrival)return ''
  if(r.step<6){
    const [label]=p.story[r.step-1][2+r.choices.at(-1)]
    return r.name+'还留着那年《'+p.story[r.step-1][0]+'》的记录。“'+label+'”后面，刚多了一行小字。'
  }
  const work=p.role
  return ['',r.name+'的新名片印好了。职业一栏，写着“'+work+'”。',
    '镇报来访，想听'+r.name+'讲讲，最初为什么会当'+work+'。',
    '校后巷的孩子们写信给'+r.name+'，想跟着当一天'+work+'。',
    r.name+'把做'+work+'的这些年写进了一本小册子，扉页留着你的名字。'][r.turn]
}

export function heirInfo(s) {
  const a = s.social
  const born = a.children.find(child => child.age >= C.adult && child.age < C.handoffAge)
  if (born) return {name:born.name,age:Math.floor(born.age)}
  const next = newcomers.next
  const index = a.generation % next.length
  const name = next[index] === s.name ? next[(index + 1) % next.length] : next[index]
  return {name,age:C.heirAge}
}

export function inheritSocial(s) {
  const a = s.social
  const heir = heirInfo(s)
  remember(s,s.name + '把家里的钥匙交给了' + heir.name + '。')
  a.generation++
  for (const r of Object.values(a.byId)) {
    if (a.partner === r.id || a.children.some(c => c.parent === r.id)) r.elder = true
    r.bond = r.days = r.visits = r.talkCount = 0
    r.last = {}
    delete r.letter
    delete r.turn
    // 老街坊仍然记得过去，已发生的故事留在相册里。
  }
  a.children = []
  endPartnership(a)
  return heir.name
}

export function socialSummary(s) {
  const a = s.social
  const close = Object.values(a.byId).filter(r => r.bond > 0 || r.step > 0)
    .sort((x,y) => y.bond - x.bond).map(r => r.name + '（' + relation(s,r.id) + (!r.arrival&&r.step===6?' · '+personInfo(s,r.id).role:'')+'）')
  const family = [a.partner && nameOf(s,a.partner) + (a.married ? '与你成了家。' : '与你相恋。'),
    ...a.children.map(c => c.name + '已经' + Math.floor(c.age) + '岁了。')].filter(Boolean)
  return [close.length ? '相识的街坊\n' + close.join('、') : '街坊们的灯火，记得你走过的每个夜晚。',
    ...family,...a.history.slice(0,3)].join('\n')
}
