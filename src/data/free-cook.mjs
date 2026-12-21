import {rows} from './tables.mjs'

export const ingredients=rows('freeIngredient')
export const dishes=rows('freeDish')
export const orders=rows('freeOrder')

function index(list,key){
  return Object.freeze(Object.fromEntries(list.map(row=>[row[key],row])))
}
export const ingredient=index(ingredients,'key')
export const dishByKey=index(dishes,'key')
export const orderById=index(orders,'id')
export const methods=Object.freeze([...new Set(dishes.map(r=>r.method))])
export const cutName=Object.freeze({slice:'切片',strip:'切丝',dice:'切丁',chunk:'切块',mixed:'混切'})
