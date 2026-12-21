# 归乡 · 工程约定

这是面向 PC 和移动浏览器的中文 2D 乡镇经营游戏。玩家自由探索、务农、结识村民和进镇。当前开发主线是新版回村篇。Web 4.4.0 为历史版本，边界见[版本说明](docs/版本说明.md)。

## 入口与工具

- 技术基线为 Node.js 24.19.0、npm 11.17.0、Python 3.14.0。使用 ES 模块、Canvas 2D、DOM、Web Audio。esbuild 0.28.2、sharp 0.35.6、playwright-core 1.66.1 由 [package-lock.json](package-lock.json) 锁定。无后端和远程配置中心。
- 安装、开发、导表、打包和检查命令统一见 [README](README.md)。默认命令指向新版，旧版用带 legacy 的启动与构建命令。Web 试玩要求标准版和手机版可单文件离线运行。
- 遵循[版本管理规则](docs/spec/版本管理规则.md)。每次变更游戏版本，必须在同一提交更新 [版本迭代记录](docs/release/版本迭代记录.md) 中的版本号、日期、状态和具体更新内容，并同步包清单与锁文件。同版续改补充原条目，交付时登记实际 Build 号。执行 `npm run version:check`，未经制作人确认不得标为已发布。
- 中文沟通。结论用 `相对路径:行号`、`表键.字段 + ID`、实际测试输出或提交号支撑。无法核实的判断标【待确认】并列明核对来源。

## 代码与数据

| 位置 | 责任 |
| --- | --- |
| src/index.html、src/main.mjs | 入口、操作分发、主循环和表现协调 |
| src/core、src/systems | 游戏状态、命令、规则和剧情。不能调用浏览器、动画和音效 |
| src/data | 只读配置索引和领域数据。不得反向引用 UI 或玩法 |
| src/world、src/render | 地图与移动、场景和人物绘制。地理数据不引入渲染器 |
| src/ui、src/input、src/audio、src/shared | 页面、操作、声音和可复用的绘制能力 |
| src/save、src/platform、src/debug | 校验与迁移、Web 存储适配、独立 GM |
| config、tools/config | [配置表规范](docs/spec/正式版配置表规范.md)和导表实现 |
| art-source、assets/atlas | 美术原稿和运行时图集 |
| tools、tests、tests/browser | 构建与开发工具、单元测试、浏览器回归 |
| legacy、demo | 独立的旧版和风格样例。新版禁止依赖它们 |
| docs/design、docs/adr、docs/spec | 设计、技术决策和规范 |
| dist、qa、backups | 发布包、临时检查结果与本机备份 |

- 已接入的功能只修改 `config/excel` 下的工作簿。结构变化同步维护清单和迁移，生成物不手改。不要从 outputs 或 qa 读取生产配置。
- 保持普通档与 GM 隔离，老档先在内存中校验和转换。新增内容遵守既有版本边界。禁止修改旧版备份。
- 先做针对性测试，再跑与影响面相符的回归。不得弱化断言或用自述代替验收。说明实际命令、结果、未覆盖范围和可复现步骤。
- 重要技术选择在 docs/adr 追加独立记录，链接相关版本与回退办法。历史结论保留。参照[本次重构](docs/adr/0026-project-layout.md)。
