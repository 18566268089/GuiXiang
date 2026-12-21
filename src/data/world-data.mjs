import {rows,get} from './tables.mjs'
const {energy,mood,maxMood,recovery,seasonDays,fairDay,journalLimit}=get('opening',1)
export const seasons=Object.freeze(Object.fromEntries(rows('season').map(row=>[
  row.key,{weather:row.weather,fair:{title:row.fair}}
])))
export const world=Object.freeze({
  seasons:Object.keys(seasons),seasonDays,fairDay,opening:{energy,mood},maxMood,
  nightlyRecovery:recovery,journalLimit
})
