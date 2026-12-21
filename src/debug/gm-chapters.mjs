import {rows} from '../data/tables.mjs'
import {lessonCrop,cropCatalog} from '../data/catalog.mjs'
import {materials,pace} from '../data/data.mjs'
import {act,advance,doWork,newGame,sleep,tick,useItem} from '../core/state.mjs'
import {finishObject} from '../systems/travel/trip.mjs'

const harvestDay=2+cropCatalog[lessonCrop].nights
const params={收成日:harvestDay,收成后1日:harvestDay+1,收成后2日:harvestDay+2,教学作物:lessonCrop}
export const chapters=rows('chapter').map(row=>({
  id:row.key,label:row.label,detail:row.detail.replace(/\{([^}]+)\}/g,(_,k)=>params[k])
}))

// 用同一条试玩路线从头走到指定节点。每次从新游戏开始，不借用当前进度或外部存档。
const answers={teacher:1,request:0}
export function chapter(id){
  if(!chapters.some(c=>c.id===id))throw new RangeError('未知的剧情节点')
  const s=newGame()
  function read(){
    while(s.talk){
      const {talk,line}=s
      advance(s,answers[talk])
      if(talk===s.talk&&line===s.line)throw new Error('剧情节点缺少选择 · '+talk)
    }
  }
  function play(...ids){
    for(const action of ids){
      act(s,action)
      read()
    }
  }
  function finish(kind,value){
    if(!finishObject(s,kind,value))throw new Error('剧情物件未就绪 · '+kind)
    read()
  }
  function rest(){
    sleep(s)
    read()
  }

  if(id==='arrival')return s
  read()
  play('go-home','chief','go-hill')
  if(id==='gather')return s
  play(...materials,'go-home','go-room')
  doWork(s,'repair')
  read()
  if(id==='cook')return s
  doWork(s,'cook')
  read()
  play('bed','go-home','go-farm')
  if(id==='lesson')return s
  play('plot0','plot0','plot0')
  if(id==='free')return s
  if(id==='seedLoan'){
    let plot=1
    for(const [name,count] of Object.entries(s.seeds)){
      for(let n=0;n<count&&plot<s.plots.length;n++){
        useItem(s,'seed',name)
        const point='plot'+plot++
        play(point,point,point)
      }
    }
  }
  play('go-home','go-center','go-home','go-room')
  rest()
  play('go-home','go-farm')
  // 教学作物可能需要多晚。和正常游玩一样，浇水、回屋、过夜后才增长。
  while(s.day<harvestDay){
    const day=s.day
    play('plot0','go-home','go-room')
    rest()
    if(s.day===day)throw new Error('教学地块无法过夜')
    play('go-home','go-farm')
  }
  if(id==='harvest'||id==='seedLoan')return s
  play('plot0','chief')
  useItem(s,'pack',lessonCrop)
  play('go-home','go-center','teacher','rod')
  finish('pole')
  play('go-home','go-room')
  rest()
  play('go-home','go-station','go-town')
  if(id==='out')return s
  play('parcel')
  finish('cargo')
  if(id==='chen')return s
  play('noodles')
  finish('slips')
  play('noodles','market')
  finish('ledger')
  play('go-station')
  finish('phone','chief')
  play('go-home','go-room')
  tick(s,Math.ceil((pace.dusk-s.minute)/pace.dayRate))
  if(id==='light')return s
  play('lamp')
  finish('unbox')
  finish('fold','ticket')
  rest()
  play('go-home','go-station','go-town')
  return s
}
