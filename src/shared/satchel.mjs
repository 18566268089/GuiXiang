import {artIndex} from './satchel-data.mjs'
import {icon} from './icons.mjs'
import {url} from './artwork.mjs'

// 图稿的留白略有不同，裁切线落在相邻物品间的透明区域。
const cols=[0,290,560,830,1105,1402],rows=[0,290,557,827,1122]
export function drawing(name){
 const i=artIndex(name)
 if(i===-1)return '<i class="bagDrawing heirloom">'+icon('bag')+'</i>'
 const x=i%5,y=Math.floor(i%20/5),w=cols[x+1]-cols[x],h=rows[y+1]-rows[y]
 return '<i aria-hidden="true" class="bagDrawing" style="background-image:var(--goods'+(1+Math.floor(i/20))+');background-size:'+140200/w+'% '+112200/h+'%;background-position:'+100*cols[x]/(1402-w)+'% '+100*rows[y]/(1122-h)+'%"></i>'
}

export function bindGoodsArt(host){
 for(let i=1;i<=4;i++)host.style.setProperty('--goods'+i,'url("'+url('goods'+i)+'")')
}
