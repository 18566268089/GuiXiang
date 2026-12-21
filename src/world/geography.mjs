// 图上的建筑、门前落脚点和人物站位以脚底为原点。标记单独对准物件。
const here=(x,y)=>({x,y})
const point=(id,x,y,tx=x,ty=y-63,r=75)=>({id,x,y,tx,ty,r})
const exit=(where,x,y,tx=x,ty=y-78)=>point('go-'+where,x,y,tx,ty,86)
const cottage=(x,y,tile,w,h)=>['cottages',tile,x,y,w,h]
const fence=(x,y,w)=>['banks',1,x,y,w,Math.min(46,w*.25)]
const bench=(x,y)=>['furniture',8,x,y,122,67]
const pile=(x,y)=>['details',8,x,y,86,65]
const flowers=(x,y)=>['furniture',11,x,y,84,62]
const roadside=(x,y)=>['banks',6,x,y,83,64]
const roomItem=(i,x,y,w,h)=>['furniture',i,x,y,w,h]
const outside={w:1220,h:900}

import {street,school} from './streets.mjs'
import {wharf} from './wharf.mjs'
import {farmRule} from '../data/catalog.mjs'
export const scenes={
 street,school,wharf,
 station:{
  ...outside,seed:130,
  spawns:{start:here(615,509),home:here(933,500),town:here(614,509)},
  points:[exit('town',440,464,446,344),exit('home',1060,492,1062,400)],
  lanes:[[[0,426],[340,457],[630,490],[845,452],[1040,490],[1230,497]],
         [[359,455],[344,586],[511,643],[727,611],[834,460]]],
  buildings:[['district',0,672,400,351,243]],
  props:[bench(290,415),flowers(199,414),fence(281,362,196),roadside(456,432),roadside(1062,473),
    bench(757,616),flowers(882,408),flowers(510,408),fence(977,373,169),
    fence(456,586,173),fence(990,598,239),flowers(599,587)],
  trees:[[129,365,0,221],[441,296,1,247],[877,290,0,279],[1049,375,1,217],
         [193,617,5,242],[598,807,1,197],[882,764,2,215],[1123,716,0,204]]
 },
 home:{
  ...outside,seed:221,
  spawns:{start:here(548,513),station:here(274,526),hill:here(820,295),farm:here(571,663),center:here(945,530),room:here(535,486)},
  points:[exit('station',155,532,153,445),exit('hill',821,182,823,90),
    exit('center',1070,521,1072,430),exit('farm',564,785,565,691),
    point('go-room',560,473,557,325),point('chief',396,536,436,409,81)],
  people:{chief:here(436,511)},
  lanes:[[[0,537],[208,531],[432,513],[568,539],[798,508],[1067,519],[1230,523]],
         [[828,0],[820,226],[816,406],[774,508]],[[560,434],[564,542],[579,686],[551,900]]],
  buildings:[['houses',0,556,442,356,276]],
  props:[roadside(153,519),roadside(823,164),roadside(1072,500),roadside(565,768),
    fence(256,423,204),fence(940,427,157),pile(371,454),
    bench(325,642),fence(252,683,230),fence(814,659,242),flowers(708,459),flowers(690,672)],
  trees:[[147,309,5,218],[286,420,1,256],[476,280,4,262],[705,259,3,201],
    [974,363,2,217],[1090,353,0,268],[170,748,0,230],[398,863,3,186],[839,893,1,198],[1094,747,5,240]]
 },
 hill:{
  ...outside,seed:332,
  spawns:{start:here(602,661),home:here(602,661)},
  points:[exit('home',608,792,608,705),
    point('wood0',413,565),point('wood1',702,335),point('wood2',918,546),point('vine',352,323)],
  lanes:[[[610,900],[602,646],[425,584],[319,426],[348,325],[506,288],[708,337],[910,412],[918,556],[754,626],[612,662]],
         [[607,657],[556,466],[700,333]]],
  buildings:[],props:[roadside(608,775)],
  trees:[[152,346,4,245],[242,303,3,242],[399,204,4,254],[575,180,4,216],[818,244,3,220],
    [977,268,4,269],[1102,514,3,258],[158,625,3,204],[274,669,4,214],[422,835,0,186],
    [635,565,1,163],[720,552,3,139],[879,842,3,200],[1060,733,4,223],[227,514,0,180]]
 },
 room:{
  w:800,h:544,
  spawns:{start:here(402,374),home:here(400,420),bed:here(237,260)},
  points:[exit('home',400,487,400,449),point('bed',157,280,132,106),
    point('stove',619,263,617,96),point('lamp',360,365,277,225,66)],
  props:[roomItem(0,141,232,148,151),roomItem(1,293,196,120,103),
    roomItem(7,414,180,58,68),['supper',4,486,199,87,90],
    roomItem(2,615,219,154,120),roomItem(3,711,390,95,120),
    ['supper',1,287,383,123,101],['supper',3,211,366,48,72],
    roomItem(5,290,433,44,43),roomItem(7,113,448,64,81),
    roomItem(6,527,411,92,115)]
 },
 farm:{
  ...outside,seed:450,
  spawns:{start:here(535,335),home:here(535,335)},
  points:[exit('home',583,186,582,92),point('chief',429,406,385,289),point('crate',917,455,919,336),
    ...Array.from({length:farmRule.plotCount},(_,i)=>point('plot'+i,499+i%3*115,473+Math.floor(i/3)*97,undefined,undefined,59))],
  people:{chief:here(385,385)},
  lanes:[[[590,0],[585,231],[587,348],[383,413],[338,551],[435,664],[633,700],[847,635],[910,467],[769,348],[587,348]]],
  buildings:[],
  props:[roadside(582,167),fence(356,315,208),fence(815,313,222),fence(587,786,360),
    bench(924,433),pile(1012,412),flowers(262,326),flowers(393,794)],
  trees:[[164,372,4,230],[332,278,1,239],[829,262,2,235],[1017,304,0,265],
    [150,654,5,235],[1098,689,3,210],[281,837,0,197],[891,867,1,166]]
 },
 town:{
  w:1560,h:1040,seed:894,
  spawns:{start:here(505,548),station:here(505,548),street:here(1325,496),wharf:here(688,874)},
  points:[exit('station',349,534,228,339),point('parcel',484,438,456,262),
    point('noodles',905,464,853,350),point('market',1243,829,1196,677),
    exit('street',1440,496,1430,408),exit('wharf',687,955,687,900)],
  people:{driver:here(298,514),noodles:here(847,461),market:here(1195,793)},
  // 站前石板街向东到菜市。摊后的小路绕过亭子，从南面回到候车处。
  lanes:[[[120,538],[348,540],[514,525],[745,502],[948,528],[1135,492],[1372,490]],
    [[345,532],[318,687],[313,881],[594,906],[892,891],[1195,882],[1377,833],[1402,631],[1372,490]],
    [[697,275],[700,513],[720,673],[681,902],[686,1040]],[[1064,509],[1032,659],[1035,885]],
    [[1368,490],[1560,492]],
    [[484,432],[514,525]],[[900,437],[949,528]],[[1232,815],[1195,882]]],
  buildings:[['district',0,424,380,333,230],['district',4,893,400,322,243],
    ['district',1,1312,350,282,225],cottage(151,763,3,214,174),
    ['houses',3,507,817,250,205],['houses',4,865,779,218,189],
    ['houses',2,1216,747,296,225]],
  props:[['districtProps',0,214,493,213,136],['districtProps',5,266,424,43,86],
    bench(562,620),flowers(472,623),['details',7,602,415,92,65],roadside(721,462),
    ['furniture',8,788,443,92,48,'noodles'],flowers(1018,411),['details',7,1103,417,97,69],
    ['districtProps',1,1209,386,100,83],flowers(1383,367),
    pile(209,807),fence(463,612,158),flowers(620,841),
    ['details',7,930,822,88,64],bench(840,832),flowers(944,675),
    ['details',0,1096,769,67,49],['details',7,1337,792,85,65],
    ['crops',7,1131,814,54,54],roadside(1384,762),fence(1165,990,244)],
  trees:[[118,319,0,224],[235,232,1,245],[552,209,0,230],[616,381,1,237],
    [813,228,3,222],[1075,341,0,252],[1192,189,1,213],[1460,446,5,226],
    [141,633,3,183],[162,954,1,244],[362,736,0,197],[586,1030,3,201],
    [775,697,1,185],[966,993,0,172],[1100,672,3,186],[1481,922,1,246]]
 },
 center:{
  ...outside,seed:573,
  spawns:{start:here(421,526),home:here(421,526)},
  points:[exit('home',162,515,161,417),point('teacher',465,517,518,405,81),
    point('pond',536,590,610,556),point('rod',386,440,347,260,64)],
  people:{teacher:here(518,507)},
  pond:[737,632,188,114],
  lanes:[[[0,518],[207,513],[436,486],[624,461],[795,436],[928,439]],
         [[421,370],[448,488],[417,605],[490,666],[528,598],[490,489]]],
  buildings:[cottage(411,362,0,242,202),cottage(825,381,2,257,205),cottage(247,670,5,209,166)],
  props:[roadside(161,495),flowers(529,376),flowers(702,399),fence(620,349,137),
    fence(464,755,185),bench(448,715),flowers(339,686),pile(972,401)],
  trees:[[161,326,5,272],[251,383,1,214],[585,273,0,248],[1061,343,3,268],
    [382,841,2,173],[614,896,0,152],[1075,601,5,246],[830,935,1,177]]
 }
}

// 固体区域按脚底与物件接地面计算，树冠、屋檐允许从背后绕过。
function bounds([key,,x,y,w,h]){
 const large=['houses','cottages','district'].includes(key)
 const span=w*(large?.425:.43)
 const height=h*(large?.66:key==='banks'?.21:.42)
 return [x-span-5,y-height-5,x+span+5,y+3]
}
for(const [zone,area] of Object.entries(scenes)){
 area.walls=[...(area.buildings||[]),...area.props].map(bounds)
 if(area.extraWalls)area.walls.push(...area.extraWalls)
 for(const [x,y] of area.trees||[])area.walls.push([x-16,y-21,x+16,y+3])
 // 常住角色有固定站位。村长只在开场经过老屋，院子要能穿行。
 if(zone!=='home')for(const {x,y} of Object.values(area.people||{})){
  area.walls.push([x-20,y-16,x+20,y+6])
 }
}
export function passable(zone,x,y,pad=0){
 const a=scenes[zone]
 if(!a||!Number.isFinite(x+y))return false
 const inside=zone==='room'
 const u=inside?42:85
 if(x<u||x>a.w-u||y<(inside?161:138)||y>a.h-(inside?40:64))return false
 if(a.blocked?.(x,y,pad))return false
 if(a.pond){
   const [cx,cy,rx,ry]=a.pond
   if(Math.hypot((x-cx)/(rx+10+pad),(y-cy)/(ry+8+pad))<1)return false
 }
 return !a.walls.some(([l,t,r,b])=>x>=l-pad&&x<=r+pad&&y>=t-pad&&y<=b+pad)
}
