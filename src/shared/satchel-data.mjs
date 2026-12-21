import {rows} from '../data/tables.mjs'
export const pockets=rows('pocket').map(row=>({id:row.key,label:row.label}))
const indices=new Map(rows('iconTile').map(row=>[row.key,row.tile]))
export const artIndex=name=>indices.get(name)??-1
