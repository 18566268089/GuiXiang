import {scenes,passable} from '../world/geography.mjs'
import {dialogue} from '../systems/story/story.mjs'
import {crops,materials,pace,plotCount} from '../data/data.mjs'
import {loadDining} from '../systems/travel/noodle.mjs'
import {loadSeedShop,canRepay,canRescue} from '../systems/farming/seed-shop.mjs'
import {loadLife} from '../systems/life/life.mjs'
import {loadTrip} from './trip-save.mjs'
import {loadWalk} from '../systems/travel/town-walk.mjs'
import {loadConfigState} from './config-save.mjs'
import {restoreDialogue} from './dialogue-save.mjs'
import {loadCareer} from '../systems/career/introductions.mjs'

export function restore(json){
  try{
    const s=JSON.parse(json),integer=n=>Number.isSafeInteger(n)&&n>=0
    if(!s||!Object.hasOwn(scenes,s.zone)||!integer(s.day)||s.day<1||!integer(s.cash))return
    if(!passable(s.zone,s.pos.x,s.pos.y)||!Number.isFinite(s.minute)||!['up','down','left','right'].includes(s.dir))return
    const phases=s.day===1?['arrival','door','gather','dinner','sleep']:s.day===2?['morning','lesson','free']:['free']
    if(!phases.includes(s.phase)||s.day===1&&['farm','center'].includes(s.zone)||s.phase!=='free'&&s.zone==='center')return
    if(!Array.isArray(s.picked)||new Set(s.picked).size!==s.picked.length||s.picked.some(n=>!materials.includes(n)))return
    if(s.minute<pace.dayStart||s.minute>pace.dayEnd||![-1,0,1].includes(s.answer))return
    if([s.night,s.met,s.echo,s.intro,s.replied].some(n=>typeof n!=='boolean'))return
    if(s.night!==(s.minute>=pace.dusk)||s.met!==(s.meetDay>0)||s.meetDay>s.day||s.giftDay>s.day)return
    const zones={arrival:['station'],door:['station','home','hill'],gather:['station','home','hill'],dinner:['room'],sleep:['room'],morning:['room','home'],lesson:['room','home','farm']}
    if(zones[s.phase]&&!zones[s.phase].includes(s.zone))return
    if(s.day===1&&s.night!==(s.zone==='room')||s.phase==='arrival'&&s.talk!=='arrival'||s.phase==='morning'&&s.zone==='home'&&s.talk!=='morning')return
    if(!integer(s.line)||!loadConfigState(s)||!loadSeedShop(s)||!restoreDialogue(s))return
    if(!Array.isArray(s.plots)||s.plots.length!==plotCount||s.plots.some(p=>!['wild','dug','growing','ripe'].includes(p.stage)||typeof p.wet!=='boolean'||typeof p.stake!=='boolean'||!integer(p.age)||(['growing','ripe'].includes(p.stage)?!Object.hasOwn(crops,p.crop):p.crop!==null)))return
    if(!Object.hasOwn(crops,s.seed)||s.lastGift!==''&&!Object.hasOwn(crops,s.lastGift))return
    if(![s.bamboo,s.harvests,s.meetDay,s.giftDay,s.paid,s.lastMeal].every(integer))return
    if(!loadTrip(s)||!loadWalk(s)||typeof s.talk!=='string'||s.talk&&(!Object.hasOwn(dialogue,s.talk)||!dialogue[s.talk](s)[s.line]))return
    if(!loadLife(s)||!loadDining(s)||!loadCareer(s)||s.lastMeal>s.day)return
    if(s.talk==='seedReturn'&&!canRepay(s)||s.talk==='seedRescue'&&!canRescue(s))return
    if(s.talk==='seedThanks'&&(!s.seedShop.repaid||s.seedShop.debt||s.zone!=='farm'))return
    return s
  }catch{return}
}
