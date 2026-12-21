import {careerRule,careerDishes} from '../data/career.mjs'
import {lessonCrop} from '../data/catalog.mjs'
import {finishWalk} from '../systems/travel/town-walk.mjs'
import {scenes} from '../world/geography.mjs'
import {shopRule,openShop} from '../systems/career/shop.mjs'
import {chapter} from './gm-chapters.mjs'
import {gmAction} from './gm-actions.mjs'

// 只改第五天的 GM 副本，地图通行与存档检查走正式入口。
export function careerStart(key){
  const s=chapter('town')
  const target={xu:'center',craft:'farm',partner:'town',lease:'street'}[key]
  if(!target)throw new RangeError('未知的手艺起点')
  const draft=target===s.zone?s:gmAction(s,'warp',target).state
  const c=draft.career
  if(key==='xu'){
    draft.day=Math.max(draft.day,careerRule.giftCount+1)
    c.gifts=careerRule.giftCount-1
    if(c.gifts)c.lastGiftDay=draft.day-1
    draft.produce[lessonCrop]++
  }
  if(key==='partner'||key==='lease'){
    c.recipes=careerDishes.slice(0,careerRule.inviteCount).map(d=>d.key)
    if(c.recipes.includes('chenDish'))draft.dining={sharedDay:draft.day,last:'noodles',orders:1}
    if(c.recipes.includes('xuDish')){
      draft.day=Math.max(draft.day,careerRule.giftCount+1)
      c.gifts=careerRule.giftCount;c.lastGiftDay=draft.day
    }
    if(key==='lease'){
      draft.cooked[c.recipes[0]]=shopRule.practice
      draft.cash+=shopRule.openCost
    }
  }
  return draft
}

// 试玩直达只生成独立的 GM 草稿。正常游戏仍须完成邀约和拜师。
export function workroomStart(craft){
  const draft=careerStart('lease')
  const c=draft.career
  c.recipes=careerDishes.map(d=>d.key)
  finishWalk(draft,'hardware')
  c.kettle='fixed';c.apprentice=true
  openShop(draft)
  const {x,y}=scenes.street.points.find(p=>p.id===(craft?'hardware':'ownShop'))
  draft.pos={x,y}
  return gmAction(draft,'stock','produce').state
}
