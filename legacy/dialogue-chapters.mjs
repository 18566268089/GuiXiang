import {say,me,act,choice,scene,wayfinder,clothScene,recordingScene,mealScene,deskScene,homecoming,airs} from './dialogue-scenes.mjs'
import {newStory} from './thread.mjs'
import {threadCalendar} from './thread-calendar.mjs'
import {chapters} from './world-data.mjs'

// 自主探索先发生过的决定，在年历上成为后续，绝不让人重做同一个选择。
export function chapterScene(s,d) {
  if(newStory(s))return threadCalendar(s,d)
  const chapter=chapters[s.stageIndex], part=s.event.part
  const title=chapter.story[part].title
  const driver=t=>say('司机',t),seam=t=>say('裁缝的女儿',t),host=t=>say('广播员',t)
  const cook=t=>say('禾师傅',t),guest=t=>say('背箱子的年轻人',t)
  const entry=d.seen.letter?'在邮路上碰过面的年轻人':'一个背着帆布箱的年轻人'
  const prompt=(lines,a,b)=>scene(title,lines,[a,b])
  switch(s.stageIndex*3+part){
    case 0:return prompt([
      act('帆布箱有个夹层。里头躺着一张去城里的单程票。'),
      me('“等挣够钱，就回来把……”'),act('铅笔字被水泡花了。'),
      me('那时候连回来一趟，都觉得得交份成绩单。')
    ],choice('（用铅笔轻轻拓下去）',[act('“站牌”。最后两个字浮上来了。'),me('我记起来了，下车总淋一身雨。')]),
       choice('师傅，当年我跟您念叨过什么？',[driver('你说，站牌下连个躲雨的地方都没有。'),driver('后来每逢下雨，我都把车往檐下靠一靠。')]))
    case 1:return wayfinder(d)
    case 2:return prompt([
      ...(d.route==='map'?[act('售票窗压着一摞新印的小地图。')]:d.route==='steps'?[act('车轮滑过修平的台阶，箱子没再颠一下。')]:[]),
      driver('明早靠窗还剩一个座儿。给你留着吗？'),
      act('车门开着，眼前空着一级踏板。')
    ],choice('先给别人留吧。',[driver('成。明天我就不问了。'),act('你第一次在常住地址那栏写下柳溪镇。')]),
       choice('以后出门，我买往返票。',[driver('那回来的这一程，也得靠窗吧？'),me('对。能看见桥。')]))
    case 3:return prompt([
      act('一封写着“柳溪巷七号”的挂号信里，掉出一把细细的钥匙。'),
      me('这儿是七号。可这钥匙比我的锁小了一圈。'),seam('改门牌前，七号是我家裁缝铺。老街背面那道布行门洞，还认得吗？')
    ],choice('走，去试试那只旧抽屉。',[act('转了半圈，抽屉松开了。下面压着一本簿子。'),seam('我妈的量衣簿。')]),
       choice('寄信的人是你吗？',[seam('嗯。老铺停了多年，我想把里头的簿子拿出来晒晒。'),seam('沿老街的布行门洞走，找我就好。')]))
    case 4:return prompt([
      act('一小块碎花布夹在量衣簿里。那一页写着“春游，袖子多留一寸”。'),
      me('我老嫌这件外套大。'),seam('我妈说，多留一寸，小人儿就能多穿一个春天。')
    ],choice('（照着纸样缝个小包）',[seam('穿针我来，你放心缝。'),act('针脚有点歪，一寸布也没浪费。')]),
       choice('我得拍下来给老同学看看。',[act('手机接二连三地响。十几张照片上，都是一样的碎花。'),me('原来咱们班，人人都多留了一寸。')]))
    case 5:return clothScene(d)
    case 6:return prompt([
      host('对岸又通船了。录音机从旧广播室搬出来，里面还卡着这个。'),
      act('磁带的标签写着“柳溪的声音”。放出来却只有沙沙声。'),me('先别擦掉。')
    ],choice('（用铅笔把磁带慢慢卷平）',[act('细小的吆喝声从杂音里一点点钻出来。'),host('卖豆花的！她现在还在早市呢。')]),
       choice('带到芦荡边，再放一遍。',[act('河边的风和磁带里的声音叠在一起。'),me('原来是芦苇。')]))
    case 7:return recordingScene(d)
    case 8:return prompt([
      ...(d.sound?[act(airs[d.sound])]:[act('收音机里有人在给一位夜班司机读信。')]),
      host('有人来信了。在外地开夜班车的。'),
      say('信上','夜里看不见路边的房子。听你们放这段，眼前就有了回家的路。'),
      host('你想回他一句什么？')
    ],choice('（在回信的末尾画一盏灯）',[me('这盏灯刚装在街口。夜里回来，一眼就能认出来。')]),
       choice('（接过话筒）',[me('夜路长。师傅，一路平安。'),act('你把最后四个字，说得很慢。')]))
    case 9:
      if(d.meal)return scene('碗边那道细线',[
        cook('那只碗你见过吧。这里磕了一小块，端着的时候，大拇指总是去摸它。'),
        me('怎么舍不得换？'),cook('小时候有一回放学晚了，就这只碗里还留着热饭。')
      ])
      return prompt([
      act('广场后墙拆开，顺校后巷能走到公共食堂。一只青边碗滚出了旧柜子。'),
      d.he==='help'?me('碗底这个歪歪扭扭的“禾”字……当年他拿这碗压住了纸角。'):me('“禾”。这是碗主人的名字？'),
      say('修墙的师傅','校门口以前有张小桌子。常有孩子趴在上头写作业。')
    ],choice('（把刻字拓下来，贴到街口）',[act('傍晚，拓片旁边多了一行字。'),say('留言','劳驾，帮我留着。')]),
       choice('（把碗洗净，放在窗边）',[say('老教师','我教过他。你等等，我给他打个电话。')]))
    case 10:return d.meal?scene('多备一副筷子',[
      cook(d.meal==='noodle'?'上次那碗面，我多试了两回。':'上回那盘小炒，试菜帖上已经印上了。'),
      me('打算常回来做饭了？'),cook('嗯。等校门一开，先把饭焖上。')
    ]):mealScene(d)
    case 11:return deskScene(d)
    case 12:
      if(d.welcome)return scene('再走一趟',[guest('上次没敢问。您当时……也差点走了吗？'),me('差一点。后来觉得，先吃了饭再说吧。'),act('你们沿着新修的邮路，又走了一遍。')])
      return {...homecoming(d),title,lines:[act(entry+'停在老宅门外，手里捏着一封信。'),...homecoming(d).lines]}
    case 13:return prompt([
      act('信纸在山风里轻轻发抖。'),guest('这封写给以后。我想知道，到时候我过得怎么样。'),
      guest('您呢？有没有话，想捎给二十五岁那个人？')
    ],choice('空下来也不必内疚。',[me('记得在河边多坐一会儿。'),act('他把这句话抄在了信封背面。')],{message:'rest'}),
       choice('没想好也能先回来。',[guest('这句也说给我听，行吗？'),me('嗯。那时候我要是也能听到，就好了。')],{message:'home'}))
    case 14:return prompt([
      act('晚风扫过屋瓦。日记摊在老桌上，夹页里掉出几枚褪色的车票。'),
      ...(d.print==='later'?[act('你讲起小桥替你收着的那张照片。')]:d.photo==='tree'?[act('照片里的树梢，被你一根指头就遮住了。')]:d.photo==='shoes'?[act('你指了指门槛那张照片，年轻人笑着低头看看自己的鞋。')]:[act('门还开着，风从树下吹进来。')]),
      guest(d.message==='home'?'我也想先回来住一阵子。':'要不咱们明天也去河边坐坐？')
    ],choice('我把第一页念给你听。',[me(d.legacy?'“帆布箱落在老宅的门槛上。”':'“明早，要我给你留个靠窗的？”'),act('念到当年说不出口的心事，你们都笑了。')]),
       choice('（翻到空白页，记下今天）',[me('今天很平常。'),act('想了想，你又在后面添了四个字。'),me('我很喜欢。')]))
  }
}
