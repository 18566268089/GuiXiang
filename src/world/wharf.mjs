export const bank=x=>615+19*Math.sin(x/143)+13*Math.sin(x/89)
export const deck=[[723,535,887,800],[668,800,942,921]]
// 石岸、木板与可行走范围共用同一条轮廓。栈桥两段接缝处不内缩。
function blocked(x,y,pad=0){
 if(y<=bank(x)-8-pad)return false
 return !deck.some(([l,t,r,b],i)=>x>=l+14+pad&&x<=r-14-pad&&
   y>=(i?t+9+pad:t)&&y<=(i?b-8-pad:b+10+pad))
}

const arrival={x:763,y:338}
const boatman={x:658,y:565},porter={x:1055,y:416}
const stop=(id,x,y,tx,ty,r=76)=>({id,x,y,tx,ty,r})
export const wharf={
 w:1640,h:1080,seed:936,
 spawns:{start:{...arrival},town:arrival,school:{x:1365,y:458}},
 points:[
  stop('go-town',763,182,763,105,86),stop('go-school',1494,458,1494,374,86),
  stop('ferry',715,550,boatman.x,boatman.y-101),
  stop('pier',807,871,807,793),
  stop('cargoShed',1112,410,porter.x,porter.y-101)
 ],
 lanes:[
  [[763,0],[763,182],[763,338],[802,446],[803,550],[805,608]],
  [[266,332],[311,452],[515,458],[802,446],[991,439],[1112,410],[1281,448],[1494,458],[1640,458]],
  [[503,343],[515,458],[715,550],[803,550]]
 ],
 buildings:[
  ['cottages',5,266,332,261,199],['cottages',4,503,343,246,200],
  ['houses',1,1120,352,339,238]
 ],
 props:[
  ['details',8,151,388,76,62],['details',7,412,379,76,59],
  ['districtProps',1,404,559,114,86],['banks',1,519,551,138,39],
  ['details',6,234,564,83,64],['details',0,588,578,64,44],
  ['details',0,953,374,66,48],['details',0,1004,385,53,40],
  ['banks',1,1343,340,152,41],['details',8,1306,369,85,62],
  ['furniture',8,1187,565,112,58],['banks',1,1024,537,139,36],
  ['banks',6,678,317,81,64],['banks',6,1501,414,81,64]
 ],
 trees:[
  [102,317,3,196],[180,218,1,232],[386,193,0,207],[629,278,1,193],
  [901,236,3,203],[1017,178,0,218],[1297,222,1,199],[1474,310,0,225],
  [139,558,5,246],[298,593,1,173],[583,503,0,158],
  [947,532,1,152],[1342,599,5,219],[1544,575,3,166]
 ],
 people:{ferry:{...boatman,speaker:'船工',age:68},cargoShed:{...porter,speaker:'货栈小哥',age:27}},
 extraWalls:[[1160,352,1248,381]],
 blocked
}
