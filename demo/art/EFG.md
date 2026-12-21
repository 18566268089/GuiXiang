# 街巷可玩小样 · E、F、G 场景底图

三张图分别使用内置 image_gen 编辑，输入为本项目的概念图。成图按原始 PNG 直接复制，逐张核对 SHA-256 与生成文件一致。概念图均为 1672 × 941，成图保留原横向构图。E 输出宽度少 1 像素，未重新采样或裁切。画面适合由小样按统一 16∶9 视口显示。

| 底图 | 编辑目标 | 输出尺寸 | 目视核对 |
| --- | --- | --- | --- |
| [E.png](E.png) | [雨后街巷](../../docs/design/美术选型/E-lane.png) | 1671 × 941 | 右侧送菜人、菜筐和脚下投影已移除。店主、刮水器、电动车和积水保留。 |
| [F.png](F.png) | [菜市场](../../docs/design/美术选型/F-market.png) | 1672 × 941 | 已移除最右侧黄包顾客，补出遮挡处的摊桌右角与桌腿。菜贩、秤、骑车人和母鸡保留。 |
| [G.png](G.png) | [河埠](../../docs/design/美术选型/G-quay.png) | 1672 × 941 | 送菜人、手中黄筐和长投影已移除。三轮车上的两个黄筐、门口店主和窗内三位食客保留。 |

## 最终提示词

### E

Use case: precise-object-edit. Image 1 is the actual edit target. Produce a seamless opaque clean plate of this exact 16:9 wide game illustration at the same full framing. The ONLY change is to erase the solitary walking young man on the RIGHT side of the otherwise empty gray street (near 79% across, 59% down), his blue vegetable crate, its contents, yellow shoulder bag and strap, and the small shadow at his feet. Fill only his silhouette and shadow with matching mottled gray concrete, continuing the faint existing cracks. Nothing else should move or change. The shopkeeper woman on the left remains exactly where she stands scraping water from the floor with her squeegee. Keep all puddles, reflected stripes, shop furniture, table and red stools, covered green electric scooter, walls, air conditioners, alley, lower-right roof tiles, and lower-left canal untouched. Same muted linework, textures, rainy light, perspective and colors. Do not replace the man with anything. No new people, no added objects, no lettering, do not crop, zoom, reframe, recolor or change style.

### F

Use case: precise-object-edit. Image 1 is the actual edit target. Make a seamless opaque 16:9 wide clean plate preserving this exact original drawing and all four edges. Erase ONLY the customer at the FAR RIGHT who leans toward the stall, at 92% across and 46% down in dark clothing, including his yellow shoulder bag with orange motif, its strap, shoes and foot marks. Reconstruct the tiny obscured bit of stall tabletop, edge and legs and otherwise leave the original warm cream paper with its subtle grain exposed. No replacement figure. Preserve two other people exactly as they are: the smiling checked-apron vendor holding the giant cabbage above the scale, and the tricycle rider at upper left. Keep the scale, green umbrella and pole, every crate and vegetable, loose fruit, the hen and orange at lower left, houses, faucet and lower-right orange awning untouched. Preserve original bold hand-inked lines, off-white negative space, palette, texture, composition, resolution and camera. No additions, no lettering, no redesign, no crop or resizing.

### G

Use case: precise-object-edit. Image 1 is the actual edit target. Create an opaque 16:9 wide clean plate of this exact low-poly game illustration. Remove ONLY the pedestrian delivery man walking between the tricycle and doorway (63% across, 55% down), including the yellow crate he is holding, his mustard-yellow shoulder satchel and strap, and his full long angular dark-purple shadow projecting up and to the RIGHT from his feet. Fill his entire silhouette and shadow with the plain, continuous warm concrete pavement and continue the faint wall-base strip behind him. Nothing else may change. Leave exactly two yellow crates on the blue utility tricycle. Preserve the blue vehicle and its own dark shadow, all three diners in the windows, the woman standing in the shop doorway, bowl, tables, steps, tiled walls, striped blue canopy, moored boat, river, green tree and its angular foreground shadow. Keep all original edges, angles, scale, restrained flat polygon shading, colors and camera, no crop or zoom, no new characters or props and no text.
