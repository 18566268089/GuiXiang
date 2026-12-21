// The walkable polygon follows the floor of each illustration. Actor origin = centre of the feet.
export const W=1600,H=900
export const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
export const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export const direction=(x,y)=>Math.abs(x)>Math.abs(y)?(x>0?'right':'left'):(y>0?'down':'up')
function includes(polygon,x,y){
 let hit=false
 for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
  const a=polygon[i],b=polygon[j]
  if((a[1]>y)!==(b[1]>y) && x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit
 }
 return hit
}
export function terrain(scene){
 const field=scene.field,holes=scene.holes||[]
 const outlines=[field,...holes]
 const valid=(x,y)=>includes(field,x,y)&&!holes.some(shape=>includes(shape,x,y))
 const gap=18,cols=Math.ceil(W/gap),rows=Math.ceil(H/gap)
 const index=(x,y)=>y*cols+x
 const nodes=[],grid=[]
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  const p=[x*gap+gap/2,y*gap+gap/2]
  if(valid(...p)){
   const id=index(x,y)
   nodes.push(id);grid[id]=p
  }
 }
 function nearest(target){
  let best=Infinity,place
  for(const k of nodes){
   const n=grid[k],d=(target[0]-n[0])**2+(target[1]-n[1])**2
   if(d<best){place=k;best=d}
  }
  return place
 }
 function clear(a,b){
  if(!valid(...b))return false
  // Intersect every boundary analytically to prevent cutting tiny corners between samples.
  const dx=b[0]-a[0],dy=b[1]-a[1]
  for(const border of outlines){
   for(let i=0,j=border.length-1;i<border.length;j=i++){
    const p=border[j],q=border[i],u=q[0]-p[0],v=q[1]-p[1]
    const det=dx*v-dy*u
    if(!det)continue
    const X=p[0]-a[0],Y=p[1]-a[1]
    const t=(X*v-Y*u)/det
    if(t<=0||t>=1)continue
    const w=(X*dy-Y*dx)/det
    if(w>=0&&w<=1)return false
   }
  }
  return true
 }
 function route(from,to){
  if(!valid(...to))to=grid[nearest(to)]
  if(clear(from,to))return [to]
  const start=nearest(from),end=nearest(to),open=[start]
  const prev=new Map([[start,null]])
  let best=start
  for(let i=0;i<open.length;i++){
   const k=open[i],p=grid[k]
   if(distance(p,to)<distance(grid[best],to))best=k
   if(k===end)break
   for(const d of [1,-1,cols,-cols,cols+1,cols-1,-cols-1,-cols+1]){
    const n=k+d
    if(prev.has(n)||!grid[n]||Math.abs(grid[n][0]-p[0])>gap||!clear(p,grid[n]))continue
    prev.set(n,k);open.push(n)
   }
  }
  const steps=[]
  for(let k=best;k!=null;k=prev.get(k))steps.unshift(grid[k])
  if(clear(steps.at(-1),to))steps.push(to)
  const result=[]
  let pos=from
  for(let i=0;i<steps.length;){
   let j=steps.length-1
   while(j>=i&&!clear(pos,steps[j]))j--
   if(j<i)break
   pos=steps[j]
   result.push(pos);i=j+1
  }
  return result
 }
 function slide(point,dx,dy){
  const [x,y]=point
  if(valid(x+dx,y+dy))return [x+dx,y+dy]
  if(dx&&valid(x+dx,y))return [x+dx,y]
  if(dy&&valid(x,y+dy))return [x,y+dy]
  return point
 }
 return {valid,clear,route,slide}
}
export function follow(actor,amount){
 while(actor.path.length){
  const end=actor.path[0],len=distance(end,actor.pos)
  if(len<1){actor.pos=end;actor.path.shift();continue}
  const x=end[0]-actor.pos[0],y=end[1]-actor.pos[1]
  actor.dir=direction(x,y)
  if(len<=amount){actor.pos=end;actor.path.shift()}
  else actor.pos=[actor.pos[0]+amount*x/len,actor.pos[1]+amount*y/len]
  break
 }
}

