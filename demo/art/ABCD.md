# 老宅可玩小样 · A、B、C、D 场景底图

每张图都以本项目的[老宅概念图](../../docs/design/美术选型/说明与提示词.md)为唯一编辑输入，先逐张查看，再用内置 image_gen 编辑。移除院子里行走的主角、橘猫及各自的地面投影，补回路面纹理。在门口左侧增加一位穿蓝灰色围裙的女邻居，其余空间留给实时角色。四幅底图均为 1672 × 941，直接复制生成的 PNG，逐份核对 SHA-256 相同。没有裁切、缩放或程序修图。

| 底图 | 编辑目标 | 邻居脚底位置 | 约占画高 | 目视核对 |
| --- | --- | --- | --- | --- |
| [A.png](A.png) | [暖色绘本](../../docs/design/美术选型/A-gouache.png) | 40.3%，40.3% | 18.5% | 自行车和门框之间站着一位邻居，院内保留树影和光斑。 |
| [B.png](B.png) | [像素田园](../../docs/design/美术选型/B-pixel.png) | 42.2%，47.0% | 17.8% | 邻居靠近门边的花盆。院中留出像素土路和斑驳树影。 |
| [C.png](C.png) | [江南水墨](../../docs/design/美术选型/C-ink.png) | 40.0%，41.7% | 20.0% | 门左侧的邻居按水墨人物比例绘制。庭院露出浅色纸纹。 |
| [D.png](D.png) | [层叠纸雕](../../docs/design/美术选型/D-paper.png) | 42.8%，44.7% | 19.8% | 围裙和衣摆保留纸片层次。弯路连通石阶与木桥。 |

脚底位置按画面左上角为原点，以宽、高百分比估算。人物高度与提示词中的 16～18% 有少量偏差，实际互动区域宜按上表定位。邻居已绘入底图。

## 最终提示词

### A

Use case: precise-object-edit. Image 1 is the exact edit target and finished artwork for a walkable 2D game background. Make only two tiny local edits. Keep the entire original wide 16:9 image, framing, camera, proportions and all other artwork unchanged.
1. Completely erase the walking man with satchel, the little orange cat and the ground shadows of both. Restore the continuous sunlit dirt path and subtle surrounding ground textures that were underneath them. Leave the entire central and lower courtyard clear, open and empty so the game can animate moving sprites there. Preserve the tree's own shadow.
2. Add exactly ONE new small adult female neighbor, in a muted blue apron, dark hair tied up, standing still just outside the left door jamb on the left edge of the front stone doorstep, turned slightly toward the courtyard, a welcoming expression, two relaxed hands at her sides. Place her feet roughly 42% from the left and 41% down from the top; her entire head-to-toe height is only 16–18% of image height. Keep her clear of the bicycle and leave the center of the door open. She is the only person anywhere. 
Use the original painterly gouache, warm pigment strokes and softly rounded storybook proportions. Keep the dappled tree light and the individual flecks in the ochre soil.
Do not move, replace or crop the tiled house, windows, open doors, green bicycle, flowering tree, fenced vegetable beds, rocks, dirt path, river, or wooden bridge. No reframing, no new props, no other people or animals, no cat, no text, no UI, no border.

### B

Use case: precise-object-edit. Image 1 is the exact edit target and finished artwork for a walkable 2D game background. Make only two tiny local edits. Keep the entire original wide 16:9 image, framing, camera, proportions and all other artwork unchanged.
1. Completely erase the walking man with satchel, the little orange cat and the ground shadows of both. Restore the continuous sunlit dirt path and subtle surrounding ground textures that were underneath them. Leave the entire central and lower courtyard clear, open and empty so the game can animate moving sprites there. Preserve the tree's own shadow.
2. Add exactly ONE new small adult female neighbor, in a muted blue apron, dark hair tied up, standing still just outside the left door jamb on the left edge of the front stone doorstep, turned slightly toward the courtyard, a welcoming expression, two relaxed hands at her sides. Place her feet roughly 45% from the left and 44% down from the top; her entire head-to-toe height is only 16–18% of image height. Keep her clear of the bicycle and leave the center of the door open. She is the only person anywhere. 
Use the original retro pixel art grid, crisp clustered square pixels, small chibi proportions, dark stepped outlines and discrete color ramps for every part of this edit. Do not smooth or anti-alias.
Do not move, replace or crop the tiled house, windows, open doors, green bicycle, flowering tree, fenced vegetable beds, rocks, dirt path, river, or wooden bridge. No reframing, no new props, no other people or animals, no cat, no text, no UI, no border.

### C

Use case: precise-object-edit. Image 1 is the exact edit target and finished artwork for a walkable 2D game background. Make only two tiny local edits. Keep the entire original wide 16:9 image, framing, camera, proportions and all other artwork unchanged.
1. Completely erase the walking man with satchel, the little orange cat and the ground shadows of both. Restore the continuous sunlit dirt path and subtle surrounding ground textures that were underneath them. Leave the entire central and lower courtyard clear, open and empty so the game can animate moving sprites there. Preserve the tree's own shadow.
2. Add exactly ONE new small adult female neighbor, in a muted blue apron, dark hair tied up, standing still just outside the left door jamb on the left edge of the front stone doorstep, turned slightly toward the courtyard, a welcoming expression, two relaxed hands at her sides. Place her feet roughly 42% from the left and 40% down from the top; her entire head-to-toe height is only 16–18% of image height. Keep her clear of the bicycle and leave the center of the door open. She is the only person anywhere. 
Use the original Chinese ink and light mineral watercolors on warm rice paper, graceful dark contour strokes and natural adult proportions. Match the faint fibers and pale dry-brush texture of the ground.
Do not move, replace or crop the tiled house, windows, open doors, green bicycle, flowering tree, fenced vegetable beds, rocks, dirt path, river, or wooden bridge. No reframing, no new props, no other people or animals, no cat, no text, no UI, no border.

### D

Use case: precise-object-edit. Image 1 is the exact edit target and finished artwork for a walkable 2D game background. Make only two tiny local edits. Keep the entire original wide 16:9 image, framing, camera, proportions and all other artwork unchanged.
1. Completely erase the walking man with satchel, the little orange cat and the ground shadows of both. Restore the continuous sunlit dirt path and subtle surrounding ground textures that were underneath them. Leave the entire central and lower courtyard clear, open and empty so the game can animate moving sprites there. Preserve the tree's own shadow.
2. Add exactly ONE new small adult female neighbor, in a muted blue apron, dark hair tied up, standing still just outside the left door jamb on the left edge of the front stone doorstep, turned slightly toward the courtyard, a welcoming expression, two relaxed hands at her sides. Place her feet roughly 46% from the left and 43% down from the top; her entire head-to-toe height is only 16–18% of image height. Keep her clear of the bicycle and leave the center of the door open. She is the only person anywhere. 
Use the original tactile layered paper cutout diorama with crafted paper edges and soft contact shadows. Match the torn paper grain of the grass, textured path, and the original whimsical rounded doll proportions.
Do not move, replace or crop the tiled house, windows, open doors, green bicycle, flowering tree, fenced vegetable beds, rocks, dirt path, river, or wooden bridge. No reframing, no new props, no other people or animals, no cat, no text, no UI, no border.
