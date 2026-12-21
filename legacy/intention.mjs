import {districtNames} from './lanes.mjs'
import {routes} from './business-data.mjs'
import {today} from './daybook.mjs'
import {ticketReady} from './week-ticket.mjs'
import {weekInfo} from './week-state.mjs'

export function motive(g){
 if(!g)return ''
 if(g.id?.startsWith('trade:'))return g.label
 if(g.why)return g.why
 if(g.kind==='shop')return '去'+routes[g.id].name+'看看'
 if(g.kind==='person')return g.label.startsWith('找')?g.label:'和'+g.label+'见个面'
 if(g.kind==='place')return '去'+districtNames[g.area]
 if(g.kind==='crop')return '菜畦有收成了'
 return g.label
}
const nearText={
 'supper:cook':'去右侧灶台，切菜拌匀装盘','supper:table':'把菜放到靠窗的饭桌上',
 'supper:wash':'到床边的水池洗两只碗','supper:bowl':'看看饭桌上的纸条','supper:ticket':'去书桌拿票根',
 'supper:bank':'往左下方走到回水湾','supper:walk':'去长椅旁拎相机包','supper:print':'拆开院里的信封'
}
export function localStep(t){
 const {goal:g,object:o,label}=t
 if(o.type==='gate'||o.type==='exit'||o.type==='enter')return label
 if(nearText[g.id])return nearText[g.id]
 if(motive(g)!==label)return label
 return o.caption?'找'+o.caption:o.label!==label?o.label:'走近后互动'
}
export function quietLine(s){
 const a=s.supper
 if(ticketReady(s))return ['票背上有五家店的地址','翻过票根，挑一家去试工']
 if(a?.walk==='bag'&&a.walkDay===s.days)return ['小桥说明早送相片','今天先歇歇，或打开日记换件事']
 const week=weekInfo(s)
 if(week?.left)return [week.name+'还没捎来回音',week.left===1?'明早到老宅门口看看':'逛逛小镇，累了就点「休息」']
 if(!s.days&&a&&s.town.chapters[0]!==undefined)return ['明早，司机还会来信','去逛逛，或点「休息」过夜']
 const last=today(s)[0]
 if(last&&last.key!=='morning')return ['这件事记在日记里了','翻开看看，或点「休息」过夜']
 return ['今天想去哪里？','翻日记找件事，或点「产业」试工']
}
export function threadText(s){
 const a=s.supper
 if(!a)return ''
 const album=[]
 if(a.meal==='shared'||a.meal==='wash')album.push(a.confided?'那天没敢回的消息，我终于告诉了白梨。':'靠窗的位置留给我。白梨再也不用热第四遍饭了。')
 if(a.meal==='kept')album.push('那顿饭，我在靠窗的位置一个人吃完了。')
 if(a.meal==='returned')album.push('我把篮子送回去，欠白梨一顿饭。')
 if(a.seat)album.push(({keep:'我给自己多留了一天的退路。',release:'排队的人坐上了我的位子。',later:'我把空白车票收在了抽屉里。'})[a.seat])
 const week=weekInfo(s)
 if(week)album.push(['我在'+routes[s.week.trade].name+'留下了样品。',week.action,week.reply].filter(Boolean).join(' '))
 if(a.walk==='station'||a.walk==='private')album.push('河埠那天的两圈涟漪，'+(a.walk==='station'?'挂进了候车室。':'一张在小桥的包里，一张在我的桌上。'))
 return album.join('\n')
}
