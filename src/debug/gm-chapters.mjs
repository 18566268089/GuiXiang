import {lessonCrop,cropCatalog} from '../data/catalog.mjs'
import {materials,pace} from '../data/data.mjs'
import {act,advance,doWork,newGame,sleep,tick,useItem} from '../core/state.mjs'
import {finishObject} from '../systems/travel/trip.mjs'

const harvestDay=2+cropCatalog[lessonCrop].nights
export const chapters=[
  {id:'arrival',label:'回村车站',detail:'第 1 天 · 开场独白'},
  {id:'gather',label:'后山拾料',detail:'第 1 天 · 修窗前'},
  {id:'cook',label:'老屋晚饭',detail:'第 1 夜 · 灶台教学'},
  {id:'lesson',label:'学种菜',detail:'第 2 天 · 第一垄地'},
  {id:'free',label:'村里走走',detail:'第 2 天 · 初见许知书前'},
  {id:'harvest',label:'第一茬菜',detail:'第 '+harvestDay+' 天 · '+lessonCrop+'待收'},
  {id:'out',label:'初到镇上',detail:'第 '+(harvestDay+1)+' 天 · 行包房取件前'},
  {id:'chen',label:'陈记面馆',detail:'第 '+(harvestDay+1)+' 天 · 回答陈川前'},
  {id:'light',label:'拆箱点灯',detail:'第 '+(harvestDay+1)+' 夜 · 窗边的箱子'},
  {id:'town',label:'重游柳溪镇',detail:'第 '+(harvestDay+2)+' 天 · 四个街区全开'}
]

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
  if(id==='harvest')return s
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
