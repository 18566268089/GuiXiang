import {careerRule,ct} from '../../data/career.mjs'

// 两种赠礼共用同一天。只在实物已经成功转交时调用。
export function gaveTeacher(s){
  const c=s.career
  if(c.lastGiftDay!==s.day){
    c.lastGiftDay=s.day
    c.gifts++
  }
  if(c.recipes.includes('xuDish'))return ''
  if(c.gifts>=careerRule.giftCount){
    if(!s.talk){s.talk='cookXu';s.line=0}
    return ''
  }
  return ' · '+ct('noteGift',{count:c.gifts,goal:careerRule.giftCount})
}
