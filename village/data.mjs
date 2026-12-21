export const locations={station:'车站',home:'老屋',room:'屋里',hill:'后山',farm:'田垄',center:'村中心',town:'站前街',street:'东门老街',wharf:'柳溪河埠',school:'书院巷'}
export const plotCount=6
export const materials=['wood0','vine','wood1','wood2']
export const initialCash=328
export const crops={
  菜心:{nights:1,price:4,seeds:3,art:'时蔬',yield:2},
  萝卜:{nights:2,price:7,seeds:2,art:'萝卜',yield:3},
  南瓜:{nights:3,price:14,seeds:1,art:'南瓜',yield:3}
}
export const basket=()=>Object.fromEntries(Object.keys(crops).map(n=>[n,0]))
export const pace={walk:186,run:296,ride:398,dayRate:.82,dayStart:420,freeStart:540,dayEnd:1320,dusk:1120}
export const saveKey='guixiang.village.1'
export const itemInfo={
  车票:['明信片','小小的一张纸。去时折起来，回时摊平了。'],
  白饭:['稻米','临走前装进饭盒的白饭。可以在灶台做炒饭。'],
  鸡蛋:['鸡蛋','包在旧报纸里，一路上居然没磕破。'],
  木板:['木料','后山拆下来的旧窗板。还差的几块也在那里找。'],
  藤条:['棉线','拧成一股，拿来固定松动的窗板。'],
  竹材:['竹材','村长带来的竹子。两截刚好够给一垄菜搭架，多收一份。'],
  纸船:['明信片','池边那张备课纸折成的小船。明天再去找许知书。']
}
export const pondText=['两只水黾把云分开，又轻轻拢在了一起。','廊下有个孩子喊了一声“许老师”。','风从对岸吹过来。水面上，一只纸船歪歪斜斜地绕开荷叶。']
