import {get,rows} from '../data/tables.mjs'

// 导出顺序按稳定 ID 排列，沿用同层摆件的绘制顺序。街巷的折点单独按 step 连接。
const grouped=new Map()
for(const name of ['mapSpawn','mapPoint','mapLane','mapObject','mapTree','mapResident','mapPond','mapWall']){
  const byArea=new Map()
  for(const row of rows(name)){
    if(!byArea.has(row.zoneId))byArea.set(row.zoneId,[])
    byArea.get(row.zoneId).push(row)
  }
  grouped.set(name,byArea)
}

function paths(segments){
  const paths=new Map()
  for(const {path,x,y} of [...segments].sort((a,b)=>a.path-b.path||a.step-b.step)){
    if(!paths.has(path))paths.set(path,[])
    paths.get(path).push([x,y])
  }
  return [...paths.values()]
}
const obstacle=({left,top,right,bottom})=>[left,top,right,bottom]
export function buildArea(zone){
  const local=name=>grouped.get(name).get(zone.id)??[]
  const area={w:zone.width,h:zone.height}
  if(zone.seed!==null)area.seed=zone.seed
  area.spawns=Object.fromEntries(local('mapSpawn').map(({fromId,origin,x,y})=>
    [fromId?get('zone',fromId).key:origin,{x,y}]))
  area.points=local('mapPoint').map(({key:id,x,y,tx,ty,radius:r})=>({id,x,y,tx,ty,r}))
  if(local('mapLane').length)area.lanes=paths(local('mapLane'))
  if(zone.seed!==null)area.buildings=[]
  area.props=[]
  for(const {layer,atlas,tile,x,y,width,height,tag} of local('mapObject')){
    const item=[atlas,tile,x,y,width,height]
    if(tag!==null)item.push(tag)
    if(layer==='building')(area.buildings??=[]).push(item)
    else area.props.push(item)
  }
  const trees=local('mapTree')
  if(trees.length)area.trees=trees.map(({x,y,tile,size})=>[x,y,tile,size])
  for(const {actorId,x,y} of local('mapResident')){
    const {key,name,age}=get('actor',actorId)
    const npc={x,y}
    if(age!==null)Object.assign(npc,{speaker:name,age})
    ;(area.people??={})[key]=npc
  }
  const [pond]=local('mapPond')
  if(pond)area.pond=[pond.x,pond.y,pond.rx,pond.ry]
  if(local('mapWall').length)area.extraWalls=local('mapWall').map(obstacle)
  return area
}
