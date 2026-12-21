# 0022 · 让小满和街坊生活在同一本画里

2026-12-21 · 新版回村篇已接入，动作观感待制作人试玩。

[面馆动图](../screens/cast/cast-preview.gif) · [站前街改前](../screens/cast/cast-town-before.jpg) · [同镜头改后](../screens/cast/cast-town.jpg) · [电脑离线版](../../dist/归乡·新版.html) · [手机离线版](../../dist/归乡·新版手机.html)

## 为什么要重画

[面馆旧画面](../screens/cast/cast-chen-before.jpg)里陈川端着碗仰头，小满靠轮廓和色块表现。同一场对话里，两个人的衣褶、面部和手势差别很大。把旧立绘上下挪动可以省素材，但不能表现手上在做什么。沿用旧版关节绘制可以连贯走动，代价是要逐件重做衣物材质与五官，才能和街景的画笔一致。

这次采用一套暖色绘本动作原画。地图人物与头像共用素材，保留小满的卷袖、布挎包和深色长裤。按人物正在做的事、说话人、距离和脚下走过的路切换动作。剧情选择和存档结构保持原样。

## 如何看动作

| 进入方式 | 可对照的画面 |
| --- | --- |
| 第一天从车站回来 | [村长探身叫住小满](../screens/cast/cast-chief.jpg)。留意小满提着行李低头停步，村长随后会指路。 |
| GM → 剧情 → 学种菜 | [第一垄地](../screens/cast/cast-farm.jpg)。锄地、撒种、浇水各有动作，菜心、萝卜和南瓜收获时手里的东西不同。 |
| GM → 剧情 → 村里走走，从老屋往右 | 进村中心后先看[许老师蹲下捞船](../screens/cast/cast-teacher.jpg)，接下一句看[她起身认人](../screens/cast/cast-boat.jpg)。 |
| GM → 剧情 → 重游柳溪镇 → 传送 → 站前街 | 离面馆几步稍等，陈川会擦手、端碗。走近再开口，观察[说话和倾听](../screens/cast/cast-chen.jpg)。沿路往东南能看见[收菜人蹲下择菜](../screens/cast/cast-market.jpg)。 |
| 从老街去河埠 | 对照[小满骑车](../screens/cast/cast-bike.jpg)及[船工收绳](../screens/cast/cast-wharf.jpg)。试试移动时切换奔跑，停下再与人说话。 |

[GM 调试手册](0021-village-gm.md)可从设置或 F8 打开。剧情与传送选好后点「进入 GM」。观察闲时动作要关闭「减弱动效」。动图由游戏移动、交谈和绘制代码回放，固定镜头隐藏界面，便于比较人物。

## 素材来源和范围

以下 12 张透明 PNG 共 167 个独立形象，计入备选姿势。原画由 OpenAI 内置 imagegen 根据项目已有的 [绘本街坊](../../assets/atlas/neighbors1.webp) 和同批人物图生成。AI 参与原画生成、图集处理和代码编写，工具没有提供具体模型版本。逐张参考和生成要求见[生成提示词](../../art-source/village-cast/prompts.md)。这批未另行下载第三方人物。用于本地试玩，发行授权、署名与渠道 AI 披露要求【待确认】，由发行负责人按所用工具条款和目标平台复核。

| 原画 | 像素 | 姿势数 | 用途 |
| --- | --- | ---: | --- |
| [xiaoman](../../art-source/village-cast/xiaoman.png) | 1536 × 1024 | 15 | 小满正面、侧面、背面与步行 |
| [homeward](../../art-source/village-cast/homeward.png) | 1536 × 1024 | 16 | 跑步、交谈、捡拾和抱箱 |
| [journey](../../art-source/village-cast/journey.png) | 1448 × 1086 | 12 | 锄地、洒水、收菜心与骑车 |
| [fieldwork](../../art-source/village-cast/fieldwork.png) | 1536 × 1024 | 12 | 播种、收萝卜、抱南瓜和提行李 |
| [steps](../../art-source/village-cast/steps.png) | 1536 × 1024 | 12 | 交替步伐、回头与停步 |
| [neighbors](../../art-source/village-cast/neighbors.png) | 1086 × 1448 | 16 | 推车、听人说话、量线与递物 |
| [homecoming](../../art-source/village-cast/homecoming.png) | 1774 × 887 | 8 | 村长认人、递种与指路，许知书捞船与起身 |
| [stationfolk](../../art-source/village-cast/stationfolk.png) | 1199 × 1312 | 16 | 陈川、司机、收菜人和过路人 |
| [platform](../../art-source/village-cast/platform.png) | 1312 × 1199 | 12 | 站前街的平视、工作与对话姿态 |
| [villagefolk](../../art-source/village-cast/villagefolk.png) | 1086 × 1448 | 16 | 村长、许知书、五金铺师傅和裁缝 |
| [riverfolk](../../art-source/village-cast/riverfolk.png) | 1199 × 1312 | 16 | 船工、货栈小哥、书摊摊主和茶摊阿伯 |
| [streetlife](../../art-source/village-cast/streetlife.png) | 1086 × 1448 | 16 | 操场孩子和亭边吹笛人，另留一组拍照备选 |

## 接入与代价

- [打包脚本](../../tools/pack-village-cast.mjs)按透明边界分帧，核对数量，保留脚底和道具的空隙。生成 [castHome](../../assets/atlas/castHome.webp)、[castTown](../../assets/atlas/castTown.webp)、[坐标表](../../src/render/cast-frames.mjs)与 [12 张头像](../../assets/atlas/castFaces.webp)。手机离线版按一半分辨率打包。两份文件均嵌入资源。
- [场景和道具](../../src/render/scenes.mjs)负责落点、遮挡和人与人的朝向。[动作](../../src/render/cast.mjs)按职业分配工作、说话和倾听姿势。[移动](../../src/world/world.mjs)按实际位移换步，原地碰墙不计脚步。提物时上身和脚步分开取帧。头像按[说话人](../../src/render/cast-portraits.mjs)取图，旁白与心里话不显示头像。
- 主要代价是关键姿势之间存在跳切，部分职业仍在固定工位循环，新增动作需要另画。改动对白顺序后须核对 `scenePose` 所指的台词。未实现连续骨骼动画或全镇作息模拟。旧版备份和旧版角色代码保持独立。

## 复查

1. `npm run build:cast` 从原画重建图集，再运行 `npm run build:village` 重建两个离线包。
2. `node village/cast-check.mjs` 输出 12 张实景到 `qa/`。比较站前街三位街坊的肢体变化、关闭环境动效后的逐像素稳定性，以及对齐脚底后主角走跑、农活的 21 组差异。差异检测只说明画面发生了变化，姿态、手势、视线是否自然仍需看实景。
3. `node tools/cast-preview.mjs` 生成面馆动图。运行 `npm run check:village` 可复查剧情、引导、手机布局、物件、跨区和 GM。浏览器手机视口只能检查触屏交互和布局，安卓设备上的流畅度与解码内存【待确认】，需在目标机型上打开手机离线包观察。
