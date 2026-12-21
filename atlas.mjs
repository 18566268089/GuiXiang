import {adjacent,openRoad,districtNames,chapters,branches,directions,roomDistrict,roomNames,bridgeClosed} from './lanes.mjs'
import {extensions,households} from './travel-data.mjs'
import {tools} from './travel-rooms.mjs'
import {seasonTrees,seasonHouses} from './artwork.mjs'

// 五条出镇的路从主镇生长。未到过的地方保留虚线，先能辨别方向，再慢慢认出屋顶。
const pins={
 post:[10,14,'邮路','district',5],alley:[30,14,'石榴巷','cottages',0],orchard:[50,14,'果林','grove',2],
 pond:[70,14,'林塘','grove',5],valley:[90,14,'风铃谷','grove',3],
 farm:[50,33,'田埂','roof',1],woods:[70,33,'竹坡','grove',3],county:[90,33,'县城','landmarks',4],
 station:[10,52,'车站','district',0],home:[30,52,'老宅巷','roof',0],market:[50,52,'早市','roof',2],
 square:[70,52,'戏台','roof',4],school:[90,52,'校院','district',3],
 ferry:[10,71,'码头','district',2],river:[30,71,'河埠','grove',5],willow:[50,69,'柳湾','cottages',1],
 street:[70,71,'老街','roof',3],kiln:[90,71,'旧窑场','landmarks',1],
 island:[10,90,'白鹭岛','cottages',5],coast:[30,90,'海岸','landmarks',5],dye:[50,90,'裁缝巷','district',1],
 tea:[70,90,'茶馆','roof',5],terrace:[90,90,'茶山','grove',4]
}
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const opens=k=>'第'+'一二三四五'[(chapters[k]||branches[k])?.[1]||0]+'章'
function drawing(x,y,kind,i,w){
 return '<span class="'+kind+'" style="left:'+x+'%;top:'+y+'%;width:'+w+'%;background-position:'+i%3*50+'% '+Math.floor(i/3)*100+'%"></span>'
}
function roomList(s,area){
 const away=area!==s.walk.area
 const locked=!openRoad(s,area)
 const ids=Object.keys(roomDistrict).filter(k=>roomDistrict[k]===area)
 if(!ids.length)return ''
 ids.sort((a,b)=>Number(!!households[a])-Number(!!households[b]))
 const tabs=ids.map(k=>{
  const person=households[k],owner=person&&s.social?.byId?.[person.id]
  const label=owner?owner.name+'家':roomNames[k]
  const renovate=extensions[k]&&!s.town?.works?.[k]
  const r=s.travel?.records[k],done=r&&r.day<s.days
  const hint=k===s.walk.room?'在这里':renovate?'从老宅修缮':r?.batch&&done?'已可领取':r?.batch?'明日可取':
   person&&done?'留了回信':r?.day===s.days?'今日来过':person?.object||tools[k]||'进屋'
  return '<button type="button" data-room="'+k+'"'+(locked||renovate?' disabled':'')+'><b>'+esc(label)+'</b><small>'+hint+'</small></button>'
 })
 const open=!away&&!locked||ids.some(k=>s.travel?.records[k]?.batch&&s.travel.records[k].day<s.days)
 return '<details class="atlasBlock"'+(open?' open':'')+'><summary><span>'+districtNames[area]+'</span><small>'+
 (locked?opens(area)+'开放':away?ids.length+' 处': '你在这一带')+'</small></summary><div>'+tabs.join('')+'</div></details>'
}
export function townAtlas(s,season){
 const here=s.walk.area,known=s.journey.visited
 const goal=s.journey.goal
 const route=goal&&!s.journey.paused?directions(s,here,goal.area):[]
 const road=[],guide=[],labels=[],paint=[],closed=bridgeClosed(s,'street','river')
 for(const [k,[x,y,name,kind,n]] of Object.entries(pins)){
  const locked=!openRoad(s,k),seen=known.includes(k)||here===k,chosen=route.at(-1)===k
  for(const v of adjacent(k,s)){
   if(k>=v||locked||!openRoad(s,v))continue
   const [u,b]=pins[v]
   const curve=k==='river'&&v==='street'?'Q50 88':('Q'+((x+u)/2+1.1)+' '+((y+b)/2+1.7))
   const edge='<path d="M'+x+' '+y+' '+curve+' '+u+' '+b+'"/>'
   road.push(edge)
   if(route.includes(k)&&route.includes(v)&&Math.abs(route.indexOf(k)-route.indexOf(v))===1)guide.push(edge)
  }
  if(seen)paint.push(drawing(x,y-1,kind,n,kind==='grove'?9:11))
  const state=locked?opens(k)+'开放':here===k?'你在这里':seen?'到过':'未到过'
  const title=districtNames[k]+' · '+state
  labels.push('<button type="button" data-where="'+k+'" class="'+(locked?'shut':here===k?'here':seen?'seen':'clue')+
   (chosen?' aim':'')+'" style="left:'+x+'%;top:'+y+'%" aria-label="'+title+'" title="'+title+'"'+(locked?' disabled':'')+'>'+
   name+(locked?'<small>'+opens(k)+'</small>':'')+'</button>')
 }
 const [px,py]=pins[here]
 const scenery=[[3,29,4],[9,34,1],[16,32,0],[6,41,2],[20,43,5],[35,31,1],[39,20,2],[59,23,4],[78,27,0],[42,61,3],[96,61,5],[84,82,2]]
 const map='<div class="chart atlas"><div class="sketch" aria-hidden="true" style="--grove:var(--'+seasonTrees(season)+');--roof:var(--'+seasonHouses(season)+')">'+
  '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><g fill="none" stroke="#80b5ad" stroke-width="4"><path d="M34 0Q45 18 40 41T41 58Q45 64 26 69T24 84L15 103"/></g>'+
  '<path fill="#92beb2" d="M-1 76Q9 79 12 106H-1"/><path fill="#8bb7b0" d="M0 93Q20 89 41 103H0"/>'+
  '<g stroke="#f9e2a9" stroke-width="2.1" fill="none">'+road.join('')+'</g><g stroke="#977346" stroke-width=".39" stroke-dasharray=".7 1" fill="none">'+road.join('')+
  '</g><g fill="none" stroke="#b04427" stroke-width="1" stroke-linecap="round" stroke-dasharray="1.1 1.6">'+guide.join('')+'</g></svg>'+
  scenery.map(([x,y,i])=>drawing(x,y,'grove',i,8)).join('')+paint.join('')+'</div>'+labels.join('')+
  '<i style="left:'+(px-6)+'%;top:'+(py-3)+'%"></i></div>'
 const path=route.length?'<p class="atlasPath">去'+esc(goal.label)+'　'+route.map(k=>pins[k][2]).join(' → ')+'</p>':''
 const flood=closed?'<p class="atlasPath">河埠木桥涨水封路，可经老宅、早市和戏台绕行。</p>':''
 const order=[here,...Object.keys(pins).filter(k=>k!==here).sort((a,b)=>+openRoad(s,b)- +openRoad(s,a))]
 return map+path+flood+'<h3 class="atlasDirectory">找一户人家或一间铺子</h3><div class="atlasList">'+order.map(k=>roomList(s,k)).join('')+'</div>'
}
