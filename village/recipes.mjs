// 食谱只认回村篇随身食材。第一晚的白饭与蛋属于行李，余量由饭后剧情决定。
export const recipes=[
  {id:'egg',label:'蛋炒饭',tile:0,needs:{白饭:1,鸡蛋:1},desc:'切点葱花，把蛋炒香，再下白饭。'},
  {id:'菜心',label:'清炒菜心',tile:1,needs:{菜心:1},desc:'把菜梗切成小段，趁着锅热快炒。'},
  {id:'萝卜',label:'萝卜汤',tile:7,needs:{萝卜:1},task:'simmer',desc:'将萝卜切块，慢慢煮到透亮。'},
  {id:'南瓜',label:'南瓜粥',tile:8,needs:{南瓜:1},task:'simmer',desc:'切下几块南瓜，熬出一碗金黄的稠粥。'}
]
export function ingredients(s){
  const carried=Number(s.day===1&&s.phase!=='sleep'&&s.lastMeal!==1)
  return {...s.produce,白饭:carried,鸡蛋:carried}
}
export function available(s,id){
  const recipe=recipes.find(r=>r.id===id)
  if(!recipe||id==='egg'&&s.day!==1)return '这道菜不在今天的灶台上。'
  if(s.lastMeal===s.day)return '今天已经吃饱了，明天再来吧。'
  if(s.zone!=='room')return '回到老屋的灶台旁再下厨。'
  if(!['dinner','free'].includes(s.phase)||s.talk)return '先把眼前的事忙完吧。'
  const stock=ingredients(s)
  const lack=Object.entries(recipe.needs).filter(([n,count])=>!(stock[n]>=count)).map(([n])=>n)
  return lack.length?'还缺'+lack.join('和')+'。':s.phase==='dinner'&&id!=='egg'?'今晚先做蛋炒饭。':''
}
