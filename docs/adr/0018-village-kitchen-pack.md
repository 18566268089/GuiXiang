# 0018 · 恢复旧版灶台和行囊

2026-12-21 · 已采纳 · [旧版行囊决定](0012-satchel.md) · [旧版现场交互](0013-encounters.md) · [回村篇范围](../design/新版归村实现.md)

## 差异与取舍

[旧版行囊](../../qa/pack-w1366.jpg)有包口挂件、五个分袋、物件图与独立物签。[旧版灶台](../../qa/encounter-390-cook.png)先在木案挑菜，再看配料，确认后[切配](../../qa/book-cook-start.jpg)、[掌火](../../qa/book-cook-heat.jpg)。回村篇此前另写了简版物袋，首晚直接打开炒饭动作，此后用选项消耗蔬菜。此次按用户要求，恢复两处旧版界面和动线，数据使用回村篇存档。

| 入口 | 打开时 | 动作与返回 |
| --- | --- | --- |
| 行囊、田边种子袋 | 沿用旧帆布图、缝线分类、角标、钱袋与物签。电脑左右排，手机竖屏上下排，短横屏压缩边距。 | 点物件只看说明。选种、骑车、搭架、去灶台或田边按现有条件执行。收成仍由田边竹筐结算。 |
| 屋里灶台 | 保留旧绿标题、木案、菜品、材料数量、缺料标记和下厨按钮。首晚默认选中蛋炒饭。 | 确认后切配和掌火，做完再吃。取消不扣食材，吃完才提交一次。首晚接饭后独白，平日按已有收成烹饪。 |

两处都暂停行走和时钟。按 Esc 或点关闭逐层返回。保留新版教学锁和种子库存，旧版的商店、付费种子和直售逻辑不接入。核对旧版实景、键盘和触控、重复提交、取消重进、缺料、旧存档以及横竖屏布局。

## 实现与画面对照

| 场景 | Web 4.4.0 | 回村篇 |
| --- | --- | --- |
| 电脑行囊 | [鸡蛋物签](../../qa/village-kitchen-legacy-pack-1366.jpg) | [鸡蛋物签](../../qa/village-kitchen-new-pack-1366.jpg) |
| 电脑灶台 | [旧菜谱](../../qa/village-kitchen-legacy-stove-1366.jpg) | [第一晚](../../qa/village-kitchen-new-stove-1366.jpg) |
| 手机行囊 | [竖屏](../../qa/village-kitchen-legacy-pack-390.jpg) | [竖屏](../../qa/village-kitchen-new-pack-390.jpg) · [横屏](../../qa/village-kitchen-new-pack-568.jpg) |
| 手机灶台 | [竖屏](../../qa/village-kitchen-legacy-stove-390.jpg) | [竖屏](../../qa/village-kitchen-new-stove-390.jpg) · [横屏](../../qa/village-kitchen-new-stove-568.jpg) |
| 切配与上桌 | [切配](../../qa/village-kitchen-legacy-cut-390.jpg) | [切配](../../qa/village-kitchen-new-cut-390.jpg) · [第一碗饭](../../qa/village-kitchen-first-eat-390.jpg) |

[行囊](../../src/ui/pack.mjs)复用旧版布袋图、物件图和 [satchel.css](../../legacy/satchel.css)。从吃食袋选中收成后，角色走到灶台、田边竹筐或许老师身边。走到目的地不扣物品，遇到剧情先对话。由行囊进入灶台，返回时保留原布袋和选中的物品。

[灶台](../../src/ui/kitchen.mjs)复用旧版 [场景组件](../../legacy/field-ui.mjs) 和 [切配掌火](../../legacy/play.mjs)。蛋炒饭用行李里的白饭和鸡蛋，日常三道菜各用一份对应收成。两道汤粥沿用旧青花碗，[新增绘制](../../src/render/kitchen-art.mjs)萝卜片、南瓜块和汤面。[吃饭](../../src/ui/dinner.mjs)沿用每日一餐限制和原存档字段。

## 复核入口

运行 `npm run build:village` 后执行 `npm run check:village`。[新旧对照](../../tests/browser/check-village-kitchen.mjs)在七种视口检查主图、布局和按钮，另用键盘与触屏模拟检查下厨、取消和读档。[跨区检查](../../tests/browser/check-village-life.mjs)覆盖拿菜回家、原路返回行囊、装筐与赠礼。[库存检查](../../tests/village-state.test.mjs)覆盖首晚食材、三种收成及重复结算。手机画面来自 Chromium 触控仿真，安卓浏览器的本地文件打开和触感仍待真机复核。
