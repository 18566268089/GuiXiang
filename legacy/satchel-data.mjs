export const pockets=[
  {id:'all',label:'随身'},
  {id:'food',label:'吃食'},
  {id:'plants',label:'花草'},
  {id:'supply',label:'用料'},
  {id:'craft',label:'手作'},
]

// 每张图按行读 20 格。画稿位置固定，不能随存档、分袋或商店排序改变。
const atlas=new Map([
  ['时蔬','food'],['鲜鱼','food'],['莲藕','food'],['山菇','food'],['茶叶','food'],
  ['竹材','supply'],['野花','plants'],['山果','food'],['鸡蛋','food'],['面粉','food'],
  ['糯米糕','food'],['鱼汤','food'],['花束','plants'],['竹篮','craft'],['桂花酥','food'],
  ['明信片','craft'],['木雕','craft'],['青梅酒','food'],['河石','supply'],['风筝','craft'],

  ['稻米','food'],['小麦','food'],['豆角','food'],['黄豆','food'],['青椒','food'],
  ['茄子','food'],['番茄','food'],['南瓜','food'],['红薯','food'],['萝卜','food'],
  ['玉米','food'],['草莓','food'],['梅子','food'],['菊花','plants'],['桂花','plants'],
  ['荷花','plants'],['芦苇','plants'],['桑叶','plants'],['蓝靛','plants'],['虾仁','food'],

  ['豆腐','food'],['咸肉','food'],['红糖','food'],['糯米','food'],['竹纸','supply'],
  ['棉线','supply'],['麻布','supply'],['陶土','supply'],['木料','supply'],['松脂','supply'],
  ['旧铜件','supply'],['箬叶扇','craft'],['竹茶盘','craft'],['乌篷船模','craft'],['花窗书签','craft'],
  ['竹笼灯','craft'],['苇编席','craft'],['青布钱袋','craft'],['蓝印围裙','craft'],['布老虎','craft'],

  ['油纸伞','craft'],['陶茶盏','craft'],['荷叶碟','craft'],['青瓷花瓶','craft'],['雨铃','craft'],
  ['木凳','craft'],['提梁食盒','craft'],['相框','craft'],['榫卯书架','craft'],['戏台模型','craft'],
  ['干花书签','craft'],['香囊','craft'],['花冠','plants'],['盆景','plants'],['手捧花','plants'],
  ['花灯','craft'],['门环花饰','plants'],['桌花','plants'],['seed'],['bike'],
].map(([name,pocket],index)=>[name,{index,pocket}]))

export const artIndex=name=>atlas.get(name)?.index??-1
export const pocketFor=name=>atlas.get(name)?.pocket

export function pocketItems(bag,id='all'){
  return Object.keys(bag).filter(name=>bag[name]>0&&(id==='all'||pocketFor(name)===id))
}
