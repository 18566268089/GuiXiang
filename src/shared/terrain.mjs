export function rng(n){return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296}}
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)

export function lineClear(a,b,room,can){
 const n=Math.ceil(distance(a,b)*1.5)
 for(let i=1;i<=n;i++) if(!can(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n,room,i===n?0:.45))return false
 return true
}
// 搜索最短可达网格，再将相邻且可直达的步点合并。场景提供碰撞判定。
export function path(origin,target,room,can){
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
