# 材质图鉴

基于 Three.js 的本地 3D 素材查看器，读取 `/root/workspace/material` 中的素材，不复制 3.5 GB 原文件。

## 启动

```bash
npm install
npm run dev
```

在浏览器打开 `http://localhost:4173`。生产模式可运行 `npm run build && npm start`。

素材目录在项目根目录的 `.env` 中配置：

```dotenv
MATERIAL_ROOT=/root/workspace/material
```

修改后重启服务。系统环境变量 `MATERIAL_ROOT` 的优先级高于 `.env`；新部署可复制 `.env.example` 为 `.env` 再修改路径。

## 功能

- 浏览与搜索 12 个素材包中的全部公开文件，按素材包、格式和类型筛选。
- 三维预览 glTF、GLB、FBX、OBJ；查看图片和文本。Blender 源文件有同名导出模型时自动使用导出模型预览。页面不提供下载入口，服务拒绝源文件、压缩包和直接导航请求。
- 将基础人物与骑士、游侠、法师、贵族、平民服装混搭；分别选择上身、手臂、下装、鞋靴、头部、配饰、发型、右手物品和左手盾牌。少年人物会按骨骼位置适配服装尺寸。
- 轨道视角、缩放、自动旋转、网格开关和模型自带动画播放。当前人物动作包括 120 个通用动作和 7 个双手持物动作，切换服装时保留所选动作。
- `npm test` 检查目录索引、搜索、预览权限、GLB 兼容性、掌心接触、手腕连续性、落脚、换装和道具切换。

## 双手持物动画

七段动画都以角色自身的右手为主手。清单和 GLB 动画的 `extras` 中均标记 `dominantHand` 为 `right`。清单中的 `palms` 按右手、左手排列。右手掌心对应 `AxeSocket` 局部坐标 `[0, spacing, 0]`，左手掌心对应 `[0, 0, 0]`。

打开「人物搭配 → 动作预览 → 双手持物」即可循环预览[战斗双连斩](http://localhost:4173/?motion=Axe_2H_Combo)。在「双手道具」里可以切换 5 款斧头、3 款锤和 2 款矿镐。暂停后切换道具可在同一帧对比两个掌心的位置和手指开合。退出双手持物后恢复原有装备。

战斗动作可单独开关「显示对手」和「挥击光效」，[连续伐木](http://localhost:4173/?motion=Axe_2H_Woodcut)可开关木桩。支持单次或循环、暂停、重播和 0.5× 至 2× 播放。

| 动作 | GLB 片段名（也可用作 motion 参数） | 时长 | 默认播放 | 命中事件时间 |
| --- | --- | --- | --- | --- |
| 战斗双连斩 | `Axe_2H_Combo` | 1.67 秒 | 循环 | 0.40、0.97 秒 |
| 双手斜斩 | `Axe_2H_Chop` | 1.00 秒 | 单次 | 0.40 秒 |
| 双手横扫 | `Axe_2H_Swing` | 1.17 秒 | 单次 | 0.57 秒 |
| 蓄力重斩 | `Axe_2H_Heavy` | 1.67 秒 | 单次 | 0.87 秒 |
| [跳起竖劈](http://localhost:4173/?motion=Axe_2H_JumpChop&loop=1) | `Axe_2H_JumpChop` | 1.67 秒 | 单次 | 0.90 秒 |
| 持斧待机 | `Axe_2H_Idle` | 3.0 秒 | 循环 | — |
| 连续伐木 | `Axe_2H_Woodcut` | 1.6 秒 | 循环 | — |

### 生成与复用

四份动作库和 `manifest.json` 位于 `generated/animations/TwoHandAxe/`，部署时应将此目录与服务端代码一起保留。文件名对应 `Regular_Male`、`Regular_Female`、`Teen_Male` 和 `Teen_Female`。每份 GLB 包含 65 根骨骼、道具节点和七段动画。根节点保持原地，游戏可以独立控制角色移动。人物、衣服和道具网格由素材库单独提供。

战斗片段以每秒 60 次采样，待机和伐木以每秒 30 次采样。清单和 GLB 的 `animations[].extras` 都使用 30 帧/秒的事件时间轴。用 `impactFrames` 中的帧号除以 `fps` 得到片段内的秒数。`sampleRate` 仅描述采样密度。对手、受击反应和光效由查看器按时间轴播放，游戏接入时可根据事件自行触发音效、特效或战斗判定。

跳起竖劈的腾空位移已经烘焙进骨盆和道具轨迹。第 10 帧起跳（`takeoffFrame`），第 27 帧触发命中事件，第 28 帧首次着地（`landingFrame`），随后屈膝缓冲并回位。预览地址附加 `&loop=1` 可以循环播放，不影响 GLB 中的默认单次播放设置。

1. 使用 `GLTFLoader` 加载与体型匹配的 GLB，按名称读取 `animations`。将名为 `AxeSocket` 的空节点添加到目标角色的 `root` 骨骼的父节点下，再用 `AnimationMixer` 播放。道具挂在此节点上。其他骨架需先重定向。
2. 清单的 `rigs` 记录各体型的比例、双手间距和掌心偏移。`variants` 按完整素材路径记录每款道具的握持中心 `origin`、轴向 `axis` 和左右手对应的半径 `radii`。用 `src/lib/axe.js` 的 `fitAxe(object, variant, rig.scale)` 对齐模型，再把返回的对象添加到 `AxeSocket` 上。
3. GLB 包含全身动作和基础手型。要在游戏中保留各款道具的手指适配，调用 `fitGrip(clip, variant)`，把返回的片段传给 `mixer.clipAction`。每次都传入原始片段，避免重复叠加手指修正。查看器会按道具和片段缓存结果。
4. 在 `scripts/axe/poses.mjs` 编辑动作关键帧，在 `scripts/axe/rig.mjs` 调整骨骼约束，在 `scripts/axe/props.mjs` 注册新道具。准备好基础人物和道具素材后，运行 `npm run generate:axe`。命令会测量道具在两个掌心处的截面，重新生成清单并校验四份 GLB。重启服务并刷新页面可载入新版本。

`/api/summary` 的 `config.axeLibrary` 列出已匹配的角色、动作和道具。项目生成的动画与原素材索引分开管理。缺少匹配资源时，相应的预览选项会隐藏。

素材包仍由原目录管理；本项目不修改素材文件。请使用支持 WebGL 的浏览器。若在远程环境运行，需要将服务监听的 4173 端口开放给浏览器。

浏览器端三维渲染必须接收模型数据。因此，这些限制能阻止页面下载操作及直接打开资源地址，但无法保证素材不会被有技术能力的访问者从浏览器内存或网络请求中提取。
