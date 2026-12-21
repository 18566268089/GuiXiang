import {indoorSeats,additions} from './travel-rooms.mjs'
// 单位为场景像素，所有角色坐标均落在脚底。
export const W=2580,H=1730,RW=800,RH=544
export const sites={
 home:[560,748,'老宅',0], farm:[716,315,'田园',1], market:[635,1290,'集市',2],
 street:[1750,1240,'老街',3],square:[1640,504,'广场',4],tea:[2180,795,'茶馆',5],
 woods:[2140,292,'后山',-1],river:[1100,968,'河埠',-1],
}
export const shops={food:'street',craft:'street',garden:'farm',inn:'tea',flower:'market'}
const newer=indoorSeats()
export const cabins=['home','street','tea','farm','workshop',...Object.keys(newer)]
export const buildings=Object.entries(sites).filter(([,v])=>v[3]>=0).map(([id,[x,y,,tile]])=>({x,y,id,tile,w:[335,255,270,302,242,325][tile],h:[267,210,205,266,215,286][tile]}))
export const bridges=[535,1268]
export const onPier=(x,y,pad=0)=>x>=1081+pad&&x<=1234-pad&&y>=950+pad&&y<=1007-pad
export const center=y=>1280+Math.sin(y*.006)*39+Math.cos(y*.011)*25
export const riverHalf=y=>95+22*Math.cos(y*.009)
export const plot=(i)=>[744+(i%4)*54,717+Math.floor(i/4)*49]
export const seats={
 ...newer,
 home:[[160,208,0,'sleep','上床休息'],[396,193,1,'journal','书桌 · 日记'],[631,198,2,'cook','厨房 · 做饭'],[98,406,7],[310,327,4,'rest','喝茶歇脚'],[607,424,6,'decor','装点家里'],[306,395,5]],
 street:[[123,212,2,'food','灶台 · 食堂'],[356,190,1,'street','街坊委托'],[642,212,3,'journal','账房 · 日记'],[160,365,4,'hall','客桌 · 接待'],[475,350,4,'hall2','右桌 · 接待'],[635,389,11,'box','外带矮柜'],[163,430,5],[710,416,7]],
 workshop:[[168,211,1,'workshop','开料台 · 竹器'],[421,198,6,'journal','老图谱'],[639,236,4,'craft','日用木工'],[631,414,11],[120,389,8,'rest','长凳'],[268,381,7]],
 tea:[[132,225,0,'inn','客房 · 民宿'],[410,203,1,'tea','茶馆柜台'],[620,210,3,'journal','读报'],[210,355,4,'tea','喝茶与下棋'],[208,420,5],[607,382,4,'tea','茶座'],[708,420,7]],
 farm:[[151,202,6,'garden','农园账簿'],[389,213,1,'seeds','种子袋'],[646,221,11,'farm','农家活'],[635,394,7],[202,398,8,'rest','长凳']],
}
// 碗槽在床和书桌间，留一条通道到桌边。交互点由饭约状态决定。
export const supperSink=[282,202,11]
seats.home.push(supperSink,...additions)
export const outside=[
 [560,763,'enter','进老宅','home'],[716,332,'enter','进农舍','farm'],[635,1305,'market','逛集市','market'],
 [1750,1256,'enter','进老街店铺','street'],[1640,524,'square','戏台广场','square'],[2180,812,'enter','进茶馆','tea'],
 [2128,306,'woods','后山采集','woods'],[1118,964,'river','河埠钓鱼','river'],
 [335,862,'bench','竹椅歇脚','home'],[441,806,'cat','摸摸花卷','home'],[680,824,'seeds','菜畦 · 种子袋','home'],
 [855,357,'farm','田间帮工','farm'],[890,1312,'flower','春信花铺','market'],[1905,1283,'street','老街漫步','street'],
 [1756,631,'board','镇上布告','square'],[432,756,'bike','骑车','home'],
]
export const paths=[
 [[255,1350],[315,1050],[505,930],[560,795],[650,555],[710,360],[790,130],[962,30]],
 [[130,560],[362,574],[650,555],[970,535],[1430,535],[1620,557],[1940,540],[2128,306],[2320,180]],
 [[615,550],[980,535],[1010,830],[1050,966],[1020,1268],[1080,1470],[1170,1700]],
 [[308,1050],[635,1350],[890,1350],[1020,1268],[1480,1268],[1750,1304],[2080,1283],[2380,1450]],
 [[1420,190],[1490,500],[1550,665],[1500,891],[1480,1268],[1640,1600]],
 [[1500,897],[1770,895],[1968,945],[2175,849],[2350,930]],
 [[1940,540],[1940,868],[1950,1268],[2060,1600]],
 [[555,842],[660,845],[892,893],[1050,966]],
 [[570,805],[343,830],[235,750]],
]
export function rng(n){return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296}}
export const treeList=[]
const random=rng(553)
const along=(x,y)=>paths.some(points=>points.slice(1).some(([a,b],i)=>{
 const [u,v]=points[i],k=Math.max(0,Math.min(1,((x-u)*(a-u)+(y-v)*(b-v))/((a-u)**2+(b-v)**2)))
 return Math.hypot(u+k*(a-u)-x,v+k*(b-v)-y)<83}))
for(let i=0;i<2100;i++){
 const x=Math.round(random()*W),y=Math.round(random()*H),edge=x<115||x>W-110||y<90||y>H-94,
 forest=x>1910&&y<465
 if(Math.abs(x-center(y))<riverHalf(y)+29 || along(x,y) || treeList.some(t=>Math.hypot(x-t.x,(y-t.y)*1.2)<(edge?64:forest?93:155)))continue
 if(outside.some(([a,b])=>Math.abs(x-a)<112&&Math.abs(y-b-28)<122)||buildings.some(t=>Math.abs(x-t.x)<t.w*.61&&y>t.y-t.h-28&&y<t.y+160))continue
 if(x>292&&x<1010&&y>615&&y<1020)continue
 let tile= forest?(random()<.54?3:4): Math.abs(x-center(y))<240?5:[0,0,1,2,4][Math.floor(random()*5)]
 treeList.push({x,y,tile,h:135+random()*80})
}
treeList.push({x:342,y:693,tile:1,h:231},{x:855,y:631,tile:2,h:183},{x:1076,y:799,tile:5,h:212},{x:1512,y:452,tile:0,h:247},{x:247,y:933,tile:0,h:174})
export const furnitureSize=[[146,151],[125,95],[146,111],[115,157],[106,76],[49,47],[94,164],[60,77],[119,70],[87,66],[53,50],[78,62]]
export const start=()=>({x:560,y:851,dir:'down',room:'',ride:false})
const solid=buildings.map(({x,y,w,h})=>[x-w*.42,y-h*.60,x+w*.42,y-5]).concat(treeList.map(({x,y})=>[x-17,y-24,x+17,y+1]))
for(const [x,y,r] of [[340,845,48],[890,1300,28],[1760,620,22],[2128,283,24]])solid.push([x-r,y-25,x+r,y+4])
const zones=new Map()
for(const r of solid)for(let i=Math.floor((r[0]-15)/128);i<=Math.floor((r[2]+15)/128);i++)
for(let j=Math.floor((r[1]-15)/128);j<=Math.floor((r[3]+15)/128);j++){let k=i*100+j;if(!zones.has(k))zones.set(k,[]);zones.get(k).push(r)}
export function pass(x,y,room='',padding=0){
 if(room){
  return x>48&&x<RW-48&&y>=159&&y<RH-40&&!seats[room].some(([u,v,index])=>Math.abs(x-u)<furnitureSize[index][0]*.42+6+padding && y>=v-furnitureSize[index][1]*.45-5-padding && y<v+5+padding)
 }
 if(x<84||x>W-84||y<84||y>H-80)return false
 if(!onPier(x,y,padding)&&!bridges.some(b=>Math.abs(b-y)<49)&&Math.abs(x-center(y))<riverHalf(y)+12+padding)return false
 return !(zones.get(Math.floor(x/128)*100+Math.floor(y/128))||[]).some(r=>x>=r[0]-9-padding&&x<=r[2]+9+padding&&y>=r[1]-3-padding&&y<=r[3]+2+padding)
}
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export const closestSite=(x,y)=>Object.keys(sites).sort((a,b)=>Math.hypot(sites[a][0]-x,sites[a][1]-y)-Math.hypot(sites[b][0]-x,sites[b][1]-y))[0]
export function lineClear(a,b,room,can=pass){
 const n=Math.ceil(distance(a,b)*1.5)
 for(let i=1;i<=n;i++) if(!can(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n,room,i===n?0:.45))return false
 return true
}
// 搜索最短可达网格，再将相邻且可直达的步点合并。河面只走桥。
export function path(origin,target,room='',can=pass){
 // 点水面时沿所在岸找钓点，避免走到另一侧。实际点在对岸陆地才过桥。
 if(can===pass&&!room&&!onPier(target.x,target.y)&&!bridges.some(b=>Math.abs(target.y-b)<49)&&Math.abs(target.x-center(target.y))<riverHalf(target.y)+12){
   const side=origin.x<=center(origin.y)?-1:1
   const x=side<0&&onPier(1230,target.y)?1230:center(target.y)+side*(riverHalf(target.y)+17)
   target={x,y:target.y}
 }
 if(lineClear(origin,target,room,can))return [target]
 const gap=24, cols=120,queue=[], seen=new Set()
 let best=null
 const add=(x,y,parent)=>{
 const idx=Math.round(y/gap)*cols+Math.round(x/gap)
 if(seen.has(idx)||!can(x,y,room)||!lineClear(parent,{x,y},room,can))return
 seen.add(idx);const p={x,y,parent};queue.push(p)
 if(!best||distance(p,target)<distance(best,target))best=p
 }
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)add((Math.round(origin.x/gap)+i)*gap,(Math.round(origin.y/gap)+j)*gap,origin)
 for(let n=0;n<queue.length&&distance(best,target)>17;n++){
 const p=queue[n]
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)if(i||j)add(p.x+i*gap,p.y+j*gap,p)
 }
 const list=[]
 for(let p=best;p&&p!==origin;){list.unshift({x:p.x,y:p.y})
 let next=p.parent
 while(next&&next!==origin&&lineClear(next.parent,p,room,can))next=next.parent
 p=next}
 if(list.length&&lineClear(list.at(-1),target,room,can))list.push(target)
 return list
}
