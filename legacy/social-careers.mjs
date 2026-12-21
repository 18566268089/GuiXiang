// 一人两种职业结局。第三段的进展与最终选择都会送到相熟的另一户。
const lines=`
qiao|照片档案员|流动摄影师|底片盒里还有个学徒时代的笑脸。|旧照片上认出来的人，后来都重拍了一次。
mu|木匠乐队领奏|制琴师|工作台下面总算不是琴匣的住处了。|上回听到一段新曲，里头还有刨子的声音。
shu|乡土志编辑|走读课老师|原来作文和脚印都能画成地图。|镇上的孩子写起自己的街巷，能把纸写到背面。
yan|陪护茶室主人|乡间巡诊医生|那盒馄饨出乎意料地好吃。|值班表上终于留了休息的空格。
tao|轮值茶馆掌柜|夜班茶摊主|她那张小桌，留给了好些不敢进门的人。|刚才又有人打听，末班车到了还能不能喝茶。
he|水边课老师|河埠失物管理员|船头的两个字，我隔着河也能念出来。|何伯的竹竿有好几个人抢着接。
song|种子公社管事|试验田顾问|我也领了一包南瓜籽。|借出去的种子，有一包坐了两天车才回来。
li|告别花店掌柜|干花课老师|等车的人路过那张小卡片，都要停一下。|花车还没过桥，消息先传遍了整条街。
lan|定制车师傅|流动修车人|那辆低架车，真有人骑去赶集了。|车子改好了，最开心的是原来只肯走路的人。
chuan|家宴厨师|百家灶主理人|原来一碟萝卜也能还人情。|厨房里添了好多只旧碗，大小都是一家的分量。
xi|追花养蜂人|蜂校老师|开花时间抄了一份给我，卖花也用得上。|蜂箱上的小梅花都晒褪了，蜂倒还认得。
wei|巡回放映员|影院放映师|就为那两秒胶片，他把灯调了三次。|放映箱有了新去处，片尾的灯还得我来看。
tang|订制陶器匠|陶艺课老师|那个握不了碗的人，总算自己端住了热汤。|手艺人看手的习惯，陶轮教得比布匹还仔细。
lu|山路邮递员|代写家书的邮差|那只受潮的信袋如今添了层防水布。|寄信的人开始多留一个地址，收不到也有处找。
du|客运教练|环镇巴士司机|他说坐在后排，总算看清了自己家的窗户。|老师傅交出去一串钥匙，换来了一群记得他的人。
ye|晨摊师傅|夜豆花摊主|半张饼换半碗豆花的孩子，后来又来过。|这锅豆花有人接手照看了，她总算能歇口气。
jia|染坊师傅|布样馆馆长|那双蓝手套，摸起来像极了春天的水。|外婆那块布挑出来的纹样，够我们用好多年。
fan|衣料配货师|缝补桌管事|你们量出来的半截布，刚好给孩子做围布。|不卖整匹也能做生意，他把零头珍惜得很。
ning|儿童陪护老师|陪护站负责人|她把我交班簿上乱七八糟的字都理顺了。|值班人学会了换班，陪床的人也能歇一会儿。
yuan|步道勘察员|桥梁课老师|他在桥头记了我们跑步的节奏。|桥边留了能停下来的地方，队伍慢一点也不要紧。
xia|换宿组织人|新手客房掌柜|替旅人收信的匣子里，最近多了一张地图。|夏姐总算知道，头一回在外面过夜有多忐忑了。
bao|清河船长|造船师傅|小伙子嘴上说怕水，修出来的船可稳当。|上回系的绳结，他闭着眼睛也能解了。
fen|小报编辑|活字印刷师|秦师傅肯给小名也刻个章，旧照片好认多了。|这回镇上平常人的名字，全印到纸上了。
cheng|流动理发师|上门理发师|小围布做得不错，剩下半尺还得留给他。|现在剪头不用下楼，工具包比布样包还轻。
wan|灌溉管事|梯田课老师|吴姐试的那半块田，苗长得比人高。|我们田头开始轮班了，半夜不用再等着同一个人。
tong|听鸟领队|鸟声馆馆员|我的面包筐得先盖好才能出门了。|每天清早，我总等他记完鸟声才开炉。
mei|少儿戏班老师|街头戏本作者|梅老师慢下来的那一板，总算让我赶上了。|现在唱戏的每一句，台下都有人能接得上。
yun|夜路照明员|观测站管理员|银幕底下那行小灯，是他蹲着调好的。|他还会来瞧散场的灯，再赶回去看天上的星星。
shi|合脚鞋匠|旧鞋讲解员|孩子们从鞋底的泥巴，写到了一整条回家的路。|那一排小脚印，够我给下一班学生讲半天。
xun|早餐桌掌柜|社区炉师傅|他的面包筐盖得严，雀儿倒还天天去听壶响。|我巡完林子回来，正好赶上烤炉开门。
qin|小店夜校老师|画账先生|账单上那些小鱼，总算有人知道是她画的。|她把算盘推开还真不习惯，两只手都拿着笔。
han|慢跑社领队|运动会教练|桥头让他们跑过一回，脚步声比图还管用。|那群孩子现在过桥，最后一个总有人陪。`

export const careers=Object.fromEntries(lines.trim().split('\n').map(row=>{
  const [id,left,right,middle,end]=row.split('|')
  return [id,{roles:[left,right],middle,end}]
}))
export function shareNews(s,p,r){
  if(r.arrival||![3,6].includes(r.step))return ''
  const partner=s.social.byId[p.friend]
  if(!partner||partner.arrival)return ''
  partner.letter=r.step
  const before=partner.bond
  partner.bond=Math.min(100,before+2)
  return partner.name+'也听说了这件事。'+(before!==partner.bond?'你和'+partner.name+'更熟了些。':'')
}
export function letterLine(s,p){
  const r=s.social.byId[p.id],other=s.social.byId[p.friend]
  if(!r.letter||!other||other.arrival||r.arrival||other.step<r.letter)return ''
  const rule=careers[other.id]
  if(r.letter===3)return other.name+'托我给你捎句话。'+rule.middle
  return other.name+'如今是'+rule.roles[other.choices[5]]+'了。'+rule.end
}

export function careerNote(s,p,r){
  if(r.arrival)return ''
  const friend=s.social.byId[p.friend],links=friend&&!friend.arrival?'常来往 · '+friend.name:''
  const job=careers[p.id]
  if(r.step===6)return '后来 · '+job.roles[r.choices[5]]+'　'+p.story[5][2+r.choices[5]][1]+'\n'+links
  return '往事 '+r.step+'/6 · '+p.story[r.step][0]+'　'+links
}
