import {byKey} from './tables.mjs'
import {phrase} from './travel.mjs'

// 标记只对应程序提供的数据，所有必填参数在导表时核对。
export function feedback(key,values){
  const {text}=byKey('feedback',key)
  return values===undefined?text:phrase(text,values)
}
