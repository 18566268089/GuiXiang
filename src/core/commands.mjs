// 玩家操作改变可存档的进度。界面只负责收集输入、显示结果。
import {doWork,useItem} from './state.mjs'
import {available} from '../systems/cooking/recipes.mjs'

export function eat(s,id){
  if(available(s,id))return false
  if(id==='egg'){doWork(s,'cook');return s.phase==='sleep'}
  return useItem(s,'meal',id)||false
}

export function readNews(s){s.readDay=s.day}
export function dismissTrip(s){
  if(!s?.trip.pending)return false
  s.trip.pending=''
  return true
}
export function chat(s){
  s.talk=s.zone==='farm'?'farmer':'chat'
  s.line=0
}
export function setFacing(s,dir){s.dir=dir}
export function moveTo(s,{x,y,dir}){
  s.pos={x,y}
  setFacing(s,dir)
}
export function faceSpeaker(s){
  if(s.talk==='teacher'||s.talk==='door')setFacing(s,'right')
  else if(s.talk==='morning'||s.talk==='field')setFacing(s,'left')
  else return
  return s.dir
}
