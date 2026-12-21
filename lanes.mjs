import {firstSupper} from './homecoming.mjs'
// 一张图一套局部坐标。门牌、落脚点和路网共用同一个出口表。
import {rng,path,sites} from './terrain.mjs'
import {approaches,approachTrails,travelLanes,isWater} from './travel-map.mjs'
import {branches,households,extensions,facilities,travelRooms} from './travel-data.mjs'
export {branches}
const places={
 home:{
  name:'老宅巷', hub:[564,851], w:1290,h:1190,
  buildings:[[560,748,0,335,267,'老宅','home']],
  doors:{station:[167,805],market:[1107,891],river:[585,1064],post:[368,320]},
  trails:[[[0,773],[273,817],[560,852],[801,884],[1070,899],[1290,886]],[[551,755],[561,880],[605,981],[547,1190]],[[288,816],[350,667],[320,488],[392,254],[295,0]]],
  trees:[[245,731,1,223],[357,642,1,225],[862,604,2,204],[419,969,4,159],[1006,775,5,224],[736,1081,0,211]],
  props:[[340,855,8],[430,775,9],[443,813,10],[694,840,11]],
  fence:[[274,745,123],[714,673,218],[928,844,82],[263,948,123],[658,983,171],[418,421,212]],
  objects:[[335,862,'bench','竹椅歇脚'],[441,806,'cat','摸摸花卷'],[680,824,'seeds','菜畦 · 种子袋'],[432,756,'bike','骑车']],
 },
 market:{
  name:'早市与花摊',hub:[583,550],bridge:542,
  buildings:[[524,435,2,313,239,'柳溪早市']],
  doors:{home:[146,541],farm:[745,214],square:[1210,542]},
  trails:[[[0,555],[300,517],[552,550],[868,542],[1370,542]],[[530,416],[529,562],[629,693],[699,731]],[[622,547],[738,364],[749,55]]],
  trees:[[302,389,1,213],[840,380,5,182],[898,817,5,252],[385,794,1,196]],
  props:[[721,696,11],[794,704,7],[306,665,4],[273,711,5],[300,428,11],[647,689,11]],
  fence:[[220,754,184],[639,783,179]],
  objects:[[531,451,'market','逛集市'],[721,698,'flower','春信花铺']],
 },
 river:{
  name:'河埠',hub:[653,541],bridge:760,pier:470,
  buildings:[],doors:{home:[437,195],street:[1210,760],ferry:[976,467]},
  trails:[[[409,0],[443,238],[551,376],[669,526],[699,731],[905,760],[1370,760]],[[635,524],[733,475],[964,475]],[[143,815],[436,617],[653,526]]],
  trees:[[319,371,1,218],[516,770,0,244],[780,314,5,219],[372,554,5,206],[296,799,2,189],[812,910,5,226]],
  props:[[426,453,8],[567,792,11]],fence:[[305,649,87],[440,589,98],[676,342,96]],
  objects:[[841,489,'river','河埠钓鱼'],[316,685,'river','回水湾 · 钓鱼'],[425,460,'bench','河边歇脚']],
 },
 street:{
  name:'老街',hub:[591,565],
  buildings:[[434,471,3,307,260,'巷口食堂','street'],[991,478,1,270,219,'山竹手作坊','workshop'],[706,294,2,214,175,'老布行']],
  doors:{river:[145,559],square:[1133,221],tea:[866,898],dye:[707,346]},
  trails:[[[0,578],[295,547],[569,568],[819,538],[1054,574],[1190,533]],[[1035,549],[1183,408],[1119,0]],[[712,321],[699,541],[771,673],[899,1020]],[[434,477],[431,556],[489,771]]],
  trees:[[192,428,0,204],[865,352,1,147],[324,731,1,190],[982,858,4,226]],
  props:[[225,608,11],[575,473,7],[1038,688,4],[1038,733,5],[676,729,8],[355,476,11]],
  fence:[[515,693,202],[890,769,167],[174,661,114]],
  objects:[[611,682,'street','街坊委托']],
 },
 square:{
  name:'戏台广场',hub:[629,585],
  buildings:[[629,427,4,336,287,'柳溪戏台']],
  doors:{market:[145,550],street:[570,881],woods:[1166,483],school:[881,216]},
  trails:[[[0,537],[363,572],[644,541],[952,558],[1350,450]],[[625,430],[621,602],[522,1020]],[[996,543],[917,306],[887,0]],[[355,627],[757,648],[931,625]]],
  trees:[[311,426,0,198],[1021,438,1,221],[391,864,4,232],[1050,792,0,221]],
  props:[[489,712,8],[710,718,8],[334,635,4],[333,682,5]],
  fence:[[185,444,139],[890,805,93]],
  objects:[[629,445,'square','戏台广场'],[881,511,'board','镇上布告']],
 },
 woods:{
  name:'竹坡',hub:[694,531],buildings:[],doors:{farm:[147,501],square:[891,891]},
  trails:[[[0,520],[316,462],[434,537],[714,501],[750,722],[987,1020]],[[418,537],[619,311],[879,232],[1078,313]]],
  trees:[[545,457,3,219],[812,411,4,231],[522,744,3,259],[920,549,3,187],[254,682,4,218],[1029,844,3,232],[317,299,3,194],[627,872,3,195]],
  props:[[370,552,8],[998,311,11]],fence:[[770,620,176],[363,394,95]],
  objects:[[690,490,'woods','竹林采集'],[371,559,'bench','山间歇脚'],[992,319,'material','挑一根老竹']],
 },
 farm:{
  name:'田埂与农舍',hub:[557,505],buildings:[[436,422,1,270,219,'宋家农舍','farm']],
  doors:{market:[473,890],woods:[1176,415]},
  trails:[[[480,1020],[453,707],[561,533],[735,456],[1008,460],[1350,397]],[[413,423],[508,521],[772,612],[1035,624]]],
  trees:[[265,330,0,181],[673,377,1,191],[224,703,2,213],[1103,762,5,236]],
  props:[[302,465,11],[870,609,11]],fence:[[315,541,137],[642,774,202],[862,774,204]],
  objects:[[305,473,'farm','田间帮工'],[864,610,'garden','农园 · 看水渠']],
 },
 tea:{
  name:'茶馆前街',hub:[661,543],buildings:[[738,459,5,360,296,'栖柳茶馆 · 客房','tea']],
  doors:{street:[367,217]},
  trails:[[[330,0],[396,300],[536,567],[744,549],[733,457]],[[531,561],[361,734],[412,895]],[[744,556],[902,708],[1065,696]]],
  trees:[[273,475,1,251],[1048,416,1,200],[626,809,5,248],[816,789,1,163],[221,715,0,177]],
  props:[[980,656,4],[965,709,5],[320,622,4],[362,664,5],[546,453,7],[954,465,8]],
  fence:[[172,549,204],[884,796,185]],
  objects:[[980,655,'tea','檐下茶座'],[321,627,'tea','临街喝茶']],
 },
}
export const bank=y=>1015+26*Math.sin(y*.009)
export const stream=(area,y)=>bank(y)+(area.pier?0:4)
export const isPier=(a,x,y,pad=0)=>a.pier&&x>=815&&x<=988-pad&&Math.abs(y-a.pier)<=30-pad
const block=(x,y,w,h)=>[x-w/2,y-h,x+w/2,y]
function make(id,a,n){
 a.id=id;a.w??=1350;a.h??=1020
 Object.assign(a.doors,approaches[id])
 for(const [to,pos] of Object.entries(approaches[id]||{})){
  const [x,y]=pos
  const nearest=a.trails.flat().filter(([u,v])=>u>100&&u<a.w-100&&v>160&&v<a.h-80)
    .sort(([l,t],[r,b])=>Math.hypot(l-x,t-y)-Math.hypot(r-x,b-y))[0]
  a.trails.push([...(approachTrails[id]?.[to]||[nearest]),pos])
 }
 a.buildings=a.buildings.map(([x,y,tile,w,h,name,room,art])=>({x,y,tile,w,h,name,room,art,id}))
 a.objects=a.objects.map(([x,y,type,label,k])=>({x,y,type,label,id:k||id}))
 for(const b of a.buildings)if(b.room)a.objects.push({x:b.x,y:b.y+15,type:'enter',label:'进'+b.name,id:b.room})
 const walls=a.buildings.map(b=>block(b.x,b.y-5,b.w*.86,b.h*.64))
 for(const [x,y,t] of a.props)if(t!==10)walls.push(block(x,y-8,t===8?90:44,21))
 for(const [x,y,w] of a.fence)walls.push(block(x+w/2,y-4,w,12))
 if(id==='farm')walls.push([615,656,1053,745],[782,249,1012,374])
 if(id==='square')walls.push(block(881,504,58,23))
 if(id==='woods')walls.push(block(690,483,61,20))
 const rnd=rng(150+n)
 for(let i=0;i<540;i++){
  const x=Math.round(rnd()*a.w),y=Math.round(rnd()*a.h)
  if(x>118&&x<a.w-101&&y>152&&y<a.h-60&&!(id==='woods'&&(x<186||x>1100||y<203)))continue
  if(a.bridge&&Math.abs(x-bank(y))<160||a.trees.some(([u,v])=>Math.hypot(x-u,y-v)<74)||Object.values(a.doors).some(([u,v])=>Math.hypot(x-u,y-v)<123))continue
  if(a.travel&&(isWater(id,x,y,32)||a.buildings.some(b=>Math.abs(x-b.x)<b.w/2+65&&y<b.y+140)))continue
  a.trees.push([x,y,id==='woods'?(i%2?3:4):[0,1,2,4,5][i%5],132+rnd()*103])
 }
 const signs=[...Object.values(a.doors),...a.objects.filter(o=>o.type==='visit'||o.type==='enter').map(o=>[o.x,o.y])]
 a.trees=a.trees.filter(([x,y,,h])=>!signs.some(([u,v])=>Math.abs(x-u)<h*.48&&y>v-20&&y<v+h+10))
  .map(([x,y,tile,h])=>{walls.push(block(x,y+3,48,29));return {x,y,tile,h}})
 a.pass=(x,y,pad=0)=>{
  if(!Number.isFinite(x+y)||x<105||x>a.w-106||y<161||y>a.h-87)return false
  if(a.travel&&isWater(id,x,y,pad))return false
  if(a.bridge&&!isPier(a,x,y,pad)&&Math.abs(y-a.bridge)>43-pad&&Math.abs(x-stream(a,y))<123+pad)return false
  return !walls.some(([l,t,r,b])=>x>=l-pad&&x<=r+pad&&y>=t-pad&&y<=b+pad)
 }
 return a
}
export const lanes=Object.fromEntries(Object.entries({...places,...travelLanes()}).map(([id,a],n)=>[id,make(id,a,n)]))
export const roomNames={home:'老宅里',street:'巷口小食堂',workshop:'山竹手作坊',farm:'农舍',tea:'茶馆里',...travelRooms}
export const roomDistrict={street:'street',workshop:'street',farm:'farm',home:'home',tea:'tea',
 ...Object.fromEntries(Object.keys(extensions).map(k=>[k,'home'])),
 ...Object.fromEntries(Object.entries(households).map(([k,r])=>[k,r.area])),
 ...Object.fromEntries(Object.entries(facilities).map(([k,r])=>[k,r[0]]))}
export const chapters={station:['home',0,'镇口车站'],dye:['street',1,'裁缝巷'],ferry:['river',2,'对岸码头'],school:['square',3,'旧校院'],post:['home',4,'山脊邮路']}
export const districtNames={...Object.fromEntries(Object.entries(lanes).map(([id,m])=>[id,m.name])),...Object.fromEntries(Object.entries(chapters).map(([id,r])=>[id,r[2]]))}
export const nearSite=id=>branches[id]?nearSite(branches[id][0]):chapters[id]?.[0]||id
export const openRoad=(s,id)=>s.mode==='free'||s.stageIndex>=(chapters[id]?.[1]??branches[id]?.[1]??0)
export const bridgeClosed=(s,from,to)=>s?.town?.river===3&&!s.town.works?.levee&&
 ((from==='river'&&to==='street')||(from==='street'&&to==='river'))
export const adjacent=(id,s)=>(lanes[id]?Object.keys(lanes[id].doors):[chapters[id][0]]).filter(v=>!bridgeClosed(s,id,v))
export function directions(s,from,to){
 if(!openRoad(s,to))return []
 const queue=[[from]],seen=new Set([from])
 for(const route of queue){
  const u=route.at(-1)
  if(u===to)return route
  for(const v of adjacent(u,s))if(!seen.has(v)&&openRoad(s,v)){queue.push([...route,v]);seen.add(v)}
 }
 return []
}
export function routeTo(p,target,area){
 if(p.room)return path(p,target,p.room)
 const can=(x,y,room,pad)=>area.pass(x,y,pad)
 return path(p,target,'',can)
}
export function findFooting(area,x,y){
 if(area.pass(x,y))return {x,y}
 for(let r=7;r<=175;r+=7)for(let i=0;i<16;i++){
  const a=i*Math.PI/8,u=Math.round(x+r*Math.cos(a)),v=Math.round(y+r*Math.sin(a))
  if(area.pass(u,v))return {x:u,y:v}
 }
 return {x:area.hub[0],y:area.hub[1]}
}
export const visits=['station','dye','ferry','school','post']
export function initJourney(s,first,station){
 const fresh=first&&s.mode==='life'
 if(!s.journey){
  if(fresh)s.supper=firstSupper()
  const old=s.walk
  let area=fresh?'station':old?.room?roomDistrict[old.room]:s.place
  s.journey={visited:[area],paused:!first,moved:!fresh,harvested:!first,goal:null}
  if(fresh)s.walk={area,x:station.start[0],y:station.start[1],room:'',dir:'right',ride:false}
  else if(old?.room)old.area=area
  else {
   const [x,y]=lanes[area].hub,[ox,oy]=sites[area]
   const pos=area==='home'&&old&&lanes.home.pass(old.x,old.y)&&Math.hypot(ox-old.x,oy-old.y)<458?{x:old.x,y:old.y}:old&&Math.hypot(ox-old.x,oy-old.y)<299?findFooting(lanes[area],old.x-ox+x,old.y-oy+y-94):{x,y}
   s.walk={area,...pos,dir:old?.dir||'down',ride:!!old?.ride,room:''}
  }
 }
 s.place=nearSite(s.walk.area)
}
export function validJourney(s){
 const j=s.journey,p=s.walk
 if(j===undefined)return p?.area===undefined
 const id=v=>typeof v==='string'&&Object.hasOwn(districtNames,v)&&openRoad(s,v)
 return !!j&&!!p&&id(p.area)&&(!p.room||roomDistrict[p.room]===p.area)&&
  Array.isArray(j.visited)&&j.visited.every(id)&&[j.moved,j.paused,j.harvested].every(x=>typeof x==='boolean')&&
  (j.goal===null||!!j.goal&&id(j.goal.area)&&['place','shop','person','story','crop'].includes(j.goal.kind)&&
   (j.goal.source===undefined||['woods','river','street','farm','market'].includes(j.goal.source))&&
   ['label','id'].every(k=>typeof j.goal[k]==='string'&&j.goal[k].length<96)&&['room','why','desc','caption','ingredient'].every(k=>j.goal[k]===undefined||typeof j.goal[k]==='string'&&j.goal[k].length<=360))
}
