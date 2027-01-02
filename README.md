# 材质图鉴 · RenrenMMO 3D 资源查看器

在浏览器里搜索本地素材、预览 GLB、混搭人物装备、播放角色动作，也可以[试听游戏音乐与音效](#音乐与音效预览)。前端使用 React 和 Three.js，Vite 中间件从服务器上的素材目录只读加载文件。网站默认从 `material-store/` 读取只读素材，从同级的 `material-store-extend/` 读取游戏预览、音频和缩略图。

[快速启动](#快速启动) · [素材下载](#人人大陆素材资源下载地址) · [浏览与搭配](#浏览与搭配) · [快速预览与云端串流](#快速预览与云端串流) · [游戏效果](#游戏效果预览) · [音乐试听](#音乐与音效预览) · [部署与排查](#部署与排查) · [服务接口](#服务接口) · [法师施法](#法师施法动画) · [双手持物](#双手持物动画) · [新增素材记录](新增素材记录.md) · [开发验证](#开发验证)

查找《人人大陆》中的装备、道具、人物、动作和场景，请看[游戏素材对照表](游戏素材对照表.md)或[可筛选的 Excel 表格](游戏素材对照表.xlsx)。已知素材文件名时，可直接[反查游戏名称](游戏素材对照表.md#素材反查)。

**基础包 `material-store/` 免费获取、免费使用。扩展包 `material-store-extend/` 付费获取授权。** 许可范围见 [LICENSE](LICENSE) 和[素材版权与商业使用许可协议](版权协议.md)。

## 快速启动

准备 Node.js、npm、支持 WebGL 的浏览器和可读取的素材目录。项目在 Node.js 24 上验证通过，锁定的 Vite 版本要求 Node.js `^20.19.0 || >=22.12.0`。

在项目根目录安装依赖。下面的命令会保留已有的 `.env`。

```bash
npm ci
test -f .env || cp .env.example .env
```

素材源只需配置 `MATERIAL_ROOT`。查看器、动作生成器、离线工具和测试共用这个目录。相对路径从项目根目录解析，系统环境变量优先于 `.env`。[配置示例](.env.example) 使用以下默认路径。

```dotenv
MATERIAL_ROOT=./material-store
```

首次使用可先[安装免费基础包](#人人大陆素材资源下载地址)并启动开发服务。需要完整预览时，再安装已获授权的扩展包。需要从其他格式首次建库时，参见[从原始素材建库](#从原始素材建库)。

```bash
npm run dev
```

打开 [http://localhost:4173](http://localhost:4173)。使用完整素材库时，可直接试播[释放火球](http://localhost:4173/?motion=Staff_Fireball&staff=crystal&loop=1)或[跳起竖劈](http://localhost:4173/?motion=Axe_2H_JumpChop&loop=1)。远程访问时，将链接中的 `http://localhost:4173` 换成部署地址，保留问号后的参数。

通过网络浏览大模型时，建议先在服务器或制作机上[生成快速预览包](#快速预览包)。安装后展台默认使用快速预览。客户端没有 WebGL 时，可由服务器开启[WebRTC 云端预览](#可选-webrtc-云端预览)，用带 `?render=cloud` 的链接直接进入视频模式。

## 人人大陆素材资源下载地址

| 资源包 | 获取方式与许可 |
| --- | --- |
| 基础包（只读原库） | [免费下载 material-store.zip](https://download.renrencodex.com/material-store.zip)。按各项素材的原许可免费使用，适用 CC0 的原版素材可免费商用。 |
| 扩展包 | 购买相应授权后，按订单或授权文件获取配套的 `material-store-extend.zip`。已有相应授权的无须重复购买。发行、上线运营和宣传用途须明确授权。 |

两个包中的第三方原作都保留原许可。在线预览、取得副本或运行生成脚本不自动授予项目专有内容的使用许可。素材来源及改动见[新增素材记录](新增素材记录.md)。

1. 准备基础包，完整预览还需配套的扩展包。将压缩包放在素材目录之外。普通本地预览无需游戏仓库、Blender、Python 或 Playwright 的 Chromium。
2. 解压到项目根目录，保留隐藏文件，避免重复嵌套同名目录。若使用自定义 `MATERIAL_ROOT`，只替换原库的路径。扩展目录固定在项目根目录，两者不能相互包含。
3. 核对目录结构，在项目根目录执行下方命令。`materials:verify` 校验原库。安装扩展包后，再用 `extend:verify` 校验扩展包与原库清单的对应关系和全部预览文件。

```text
material-store/
  .manifest.json
  .preview/
  动作/UAL1.glb
  …其他原库文件
material-store-extend/
  manifest.json
  game-preview/    132 个模型、85 张贴图和图标、equipment.json
  audio/           catalog.json 和 103 条 MP3、WAV
  thumbnails/      1,453 张 WebP
generated/         Git 维护的动作库、持盾数据和横移数据
```

```bash
npm ci
npm run materials:verify
if [ -d material-store-extend ]; then
  npm run extend:verify
fi
npm run build
npm start
```

只安装原库时仍可浏览素材、搭配原有服装和播放动作。完整扩展包提供[四职业预览](#四职业预览)、[游戏效果](#游戏效果预览)、[音乐与音效](#音乐与音效预览)和模型缩略图。原库清单不匹配时，服务停用扩展。单个文件损坏时，服务停用受影响的预览组或显示对应的缩略图占位图标。

### 制作和更新扩展包

以下步骤供制作和维护扩展包的人员使用。请在购买方下单前提供[素材版权与商业使用许可协议](版权协议.md)和交付清单，列明所授权的专有内容和用途。交付时请附上订单适用的协议版本。`manifest.json` 仅用于文件校验。

**从旧版迁移**时，旧包若缺少静态发型和烛台，先运行 `npm run generate:preview -- /游戏仓库绝对路径`，再在保留旧目录和原库的制作机执行 `npm run extend:prepare`。命令从 `generated/game-preview/`、`.material-work/audio/listen/` 和 `.material-work/thumbnails/` 补齐缺少的分组，保留旧文件和已安装的新分组。旧缩略图按当时的原库绝对路径和修改时间匹配，匹配不上时用下面的生成器重建。运行服务只读新目录。

**从头制作**时，先完成[游戏装备导出](#四职业预览)和[音频制作与同步](#七桥之声)。在图鉴根目录依次执行以下命令。单独更新一组时，只需执行对应的生成命令，再校验和打包。

```bash
npm run generate:preview -- /游戏仓库绝对路径
python scripts/audio/preview.py --game /游戏仓库绝对路径
npx playwright install chromium
npm run generate:thumbnails
npm run extend:verify
npm run extend:pack
```

各生成器更新自己分组的文件和 `manifest.json`。清单记录格式版本、原库 `.manifest.json` 的版本和 SHA-256、扩展文件的相对路径、字节数和 SHA-256。打包命令使用 Python 3 标准库，校验通过后生成 `.material-work/material-store-extend.zip`，压缩包顶层是 `material-store-extend/`。缺失、额外、链接或摘要不匹配的文件都会阻止打包。原库与扩展包分开发行。

导入时会核对 GLB 和 WebP 的文件头及数据长度，并逐项检查完整试听所需的曲目。分组更新和打包共用 `.material-work/extend.lock`，以免同时改写清单。若提示等待超时，先检查锁文件中记录的进程。仅在确认任务已经异常退出后移走残留的锁文件，运行 `npm run extend:verify` 检查上一次更新是否完整。

只更新预览成品时，完整替换扩展目录并重新扫描。更换不同版本的原库前，先移走旧扩展目录，再安装或制作匹配的新包。不要向 `public/`、`dist/` 或 Git 中复制资源包。`.material-work/` 保存制作缓存、中间产物和压缩包，服务无需这个目录。

## 素材目录

查看器使用 `MATERIAL_ROOT` 下的中文分类。每个 GLB 都内嵌了网格、材质以及它使用的贴图。不同造型可能同名，例如 `怪物/大型/Demon.glb` 和 `怪物/飞行/Demon.glb`。

| 分类 | 内容 | 文件数 |
| --- | --- | ---: |
| 人物 | 体型、发型和发型合集 | 58 |
| 服装 | 按性别和套系分组的部件、整套服装及合集 | 78 |
| 装备 | 中世纪装备、冒险物品和现代装备 | 185 |
| 道具 | 工具、容器、家具、书卷与药剂等 | 213 |
| 村庄 | 建筑模块、装饰和场景 | 306 |
| 自然 | 树木、花草、岩石和石径 | 116 |
| 动物、怪物 | 12 个动物和 50 个怪物 | 62 |
| 动作 | `动作/UAL1.glb`，含 120 个通用片段 | 1 |
| 碰撞体 | 与道具和村庄配套的简化碰撞网格 | 438 |
| 贴图 | 材质、预览图和粒子特效图片 | 431 |
| 资料 | 许可证、说明和更新记录 | 16 |

运行 `npm run materials:scan` 可统计当前素材目录，结果写入 `.material-work/scan.json`。运行 `npm run materials:verify` 可根据库内的 `.manifest.json` 校验文件。已经整理过的库执行 `materials:convert` 或 `materials:clean` 时只进行校验，保留来源记录和共享贴图预览。

已有按原始格式分目录的第一版 GLB 库时，运行 `npm run materials:clean` 可升级当前库。整理器根据内容散列合并复制品，在已识别的同一系列内选择一个导出版本，优先保留动作齐全、有绑定和贴图的模型。仅大小写不同且内容不同的模型会各自保留，重名文件会增加散列后缀。引擎适配版本、已核对的别名及共享许可证可在 `.manifest.json` 的 `entries` 中追溯。`originalOutput` 指向上版库中的文件，`output` 指向当前保留的文件。

## 从原始素材建库

仅首次导入外部原始工程时，临时为转换命令指定 `MATERIAL_ROOT`，保持 `.env` 指向日常使用的 GLB 库。以下示例使用独立的原始工程目录，完整转换后会发布到项目下的 `material-store/`。

```bash
MATERIAL_ROOT=/path/to/originals npm run materials:scan
MATERIAL_ROOT=/path/to/originals npm run materials:convert -- --sample
MATERIAL_ROOT=/path/to/originals npm run materials:convert
npm run materials:verify
```

- 转换需要 Python 3、Blender 和可写的项目目录。本项目使用 Blender 4.5.5 LTS 验证。将 Blender 加入 PATH，或通过环境变量 `BLENDER` 指向可执行文件。查看器运行、构建和动作生成均不需要 Blender。
- 转换器读取指定目录及 ZIP 中的独立模型和贴图，跳过隐藏目录、缓存、工程脚本与引擎专有数据。原始工程目录与发布目录须分开。
- `--sample` 只做分组试转。完整转换先在 `.material-work/next/` 中保存原目录结构的 GLB 和独立文件，再自动整理成上述分类。需要先检查结果时，给转换或整理命令添加 `-- --stage-only`，运行 `npm run materials:verify -- --stage-only` 检查 `.material-work/clean/`。去掉试运行参数再执行原命令即可发布。
- 转换的固定目标为项目下的 `material-store/`。整理后的参考库约占 11.4 GiB，完整转换中间文件约占 59 GiB。贴图会分别嵌入多个模型，转换时需为完整输出、临时文件和旧库预留空间。`.material-work/` 用于解压、Blender 缓存、进度记录和临时结果。失败时查看 `.material-work/errors.json` 和 `.material-work/blender/blender.log`，处理问题后重新执行转换。不要并行运行多个转换命令。
- 转换器逐个检查 GLB，核对输出数量、SHA-256、贴图路径和动画，再切换目录。已管理的旧库保存在 `.material-work/previous-时间戳/` 下，未受管理的非空目录不会被覆盖。转换后重启服务。`materials:verify` 可以仅凭新库重新检查全部文件，添加 `-- --resume` 可复用本机已回读且未变化的检查结果。
- 整理过程中断且尚未写入清单时，重新执行原命令会把未完成的副本保留在 `.material-work/clean-incomplete-时间戳/`，再重新整理。该副本仍会占用磁盘空间。
- 校验错误会阻止发布。清单的 `entries[].stats.warningCodes` 和 `warnings` 分别记录兼容性警告的类型和数量。移植到其他引擎时，可据此优先检查切线生成、蒙皮变换和图片解码。
- 部署时应复制完整的 `material-store/` 及隐藏文件。`.manifest.json` 记录来源、依赖、输出路径、校验值和模型统计。清单的 `report.unreferenced` 列出没有模型引用的二进制文件，其中 `duplicateOf` 标明与已嵌入内容相同的副本。`.preview/` 只用于换装预览，允许多个部件共用库内同一张贴图。两者都不单独编入公开索引。仓库通过 `.gitignore` 排除整个素材库和工作目录。

## 浏览与搭配

导航栏提供[人物搭配](http://localhost:4173/)、[职业装备](http://localhost:4173/?view=professions)、[素材浏览](http://localhost:4173/?view=assets)和[音乐与音效](http://localhost:4173/?view=audio)。桌面端可独立收起两侧面板。手机竖屏时，使用底部导航，在画布上方打开对应面板。拖动面板顶部调整高度，向下划动可收起。

同一标签页会记住各工作区的选择、筛选与播放偏好。打开分享链接时优先使用链接中的有效参数。音频始终需要手动开始试听。用「复制链接」分享搭配、单个素材或职业预览。链接只指向图鉴页面。

| 想做什么 | 在页面上操作 |
| --- | --- |
| 查找资源 | 在「素材浏览」输入游戏名、ID、文件名或多个空格分隔的关键词，例如「青铜剑 sword」「灰脊狼」「持杖奔跑」。搜索结果中可以跳转到关联动作、职业和音轨。默认模型列表隐藏碰撞体，搜索或选择「碰撞体」「全部」可查看。 |
| 切换预览 | 点搭配卡片试穿，点卡片角落的 ↗ 单独查看。在素材详情中可以复制文件名、路径，将兼容的模型加入搭配。 |
| 直接看 GLB | 选择「模型 → .GLB」，点击文件。带多个动画片段的模型可在预览区切换动作。 |
| 查看细节 | 拖动旋转，滚轮或双指缩放，右键平移。在「视角与显示设置」选择方向、网格和地表。双击画布或按 F 切换专注模式。图片可拖动、缩放、查看原寸或适应窗口。 |
| 调整画质 | 在「视角与显示设置」中选择「自动」「高清」或「流畅」。浏览器会记住选择，切换时保留镜头、装备和当前动作进度。 |
| 搭配角色 | 在「人物搭配」中选体型和服装套系，再更换上身、手臂、下装、鞋靴、头部、配饰、发型和左右手装备。少年体型会自动适配服装尺寸。 |
| 对比游戏材质 | 在「人物搭配」顶部切换「原始素材」和「游戏效果」。暂停动作再切换可从同一角度比较同一帧。详见[游戏效果预览](#游戏效果预览)。 |
| 预览动作 | 在「人物搭配 → 动作」按名称、ID、分类或最近记录选择。使用播放条拖动进度、逐帧查看、切换单次或循环、重播、以 0.25× 至 2× 调速。持续施法支持收势。 |
| 撤销搭配 | 在「已穿戴」更换或移除部件，支持清空和重置。最近 20 次搭配编辑可撤销，使用 Ctrl 或 ⌘ 加 Z，按住 Shift 可重做。 |
| 键盘操作 | 画布上按空格播放或暂停，R 重播，方向键左右切换，/ 聚焦搜索，Esc 收起弹层或退出专注。输入框、下拉框和按钮保留原生键盘操作。 |
| 更新目录 | 在同一目录中增删文件后，点击顶部的「重新扫描素材目录」。更改 `MATERIAL_ROOT` 后需重启服务。 |

当前参考素材库有 12 个分类、1,904 个公开文件。其中有 1,457 个 GLB、431 张图片和 16 份文档。GLB 中有 72 个自带动画。人物搭配支持标准男性、标准女性、少年、少女、健壮男性、健壮女性六种体型，以及骑士、游侠、法师、贵族、平民五个套系。完整配置下可选 **147 个动作**，其中包含 120 个通用动作、13 个双手动作、8 个单手持斧动作和 6 个法师动作。实际可用内容由素材索引和已生成的动作库决定。

「人物搭配」支持跨职业混搭。普通手持装备使用游戏成品和当前体型的挂点，弓会打开对应阶位的游侠预览。用「素材浏览 → 用途」区分可装配的原件与道具。药水、金币、材料等道具只能单独预览，矿镐只在持物动作里临时显示。旧链接里的无效穿戴路径会自动清除。

六种体型都使用各自的骨架。通用动作按绑定姿势重定向，除根骨和骨盆外保留身体的原始骨长。衣服、手套、鞋靴和配饰沿用各自的逆绑定矩阵，共同使用人物的骨骼。健壮体型和分件换装使用全身模型，只隐藏已穿戴部件覆盖的区域。清空服装后切换体型可直接对比身体细节。在左手选择中世纪装备的五款盾牌时，查看器会把盾背握把对准左手掌心，并同步手套和五指共 15 个关节。预览双手持物或法师施法时会临时收起原有装备。

原库有 5,165 个可独立读取的模型和 Blender 源文件。6 个 ZIP 中另有 1,086 个模型，其中 478 个与已收录的模型及依赖内容重复。整理前的 5,773 个 GLB 包括同一素材的多种格式和平台导出版本。压缩包内还有 47 个缺少模型描述且内容未重复的二进制文件。它们和引擎专有工程数据保留在原始压缩包中。

### 男女角色动作

在「人物搭配 → 动作 → 人物动作 250」中用中文或动作 ID 查找片段。可以直接打开[男性慢跑](http://127.0.0.1:4173/?motion=Human_Jog&body=Regular_Male&game=1)和[女性打招呼](http://127.0.0.1:4173/?motion=Human_Greeting&body=Regular_Female&game=1&loop=1)。这些片段保留原时间轴和根位移，ID 加上 `Human_` 前缀以区别于旧动作。切换身体时重新按该体型的骨长和绑定方向适配。

全部 250 段动作的搜索和试播都在图鉴中进行，保留原片段的完整位移。游戏保留五个动作分包，按实际玩法触发。

常规游戏行为自动调用其中 18 段。普通前跑与专用持械前跑分开，沿用原有步频与技能时长。另有三个采集片段用于提取腕高、髋高、胸椎旋转曲线。选择采集动作后，从右侧进入「职业装备」查看游戏中的双手握柄和工具落点，也可以直接打开[钢镐采矿](http://127.0.0.1:4173/?view=professions&kind=mail&skill=pickaxe_steel)、[伐木](http://127.0.0.1:4173/?view=professions&kind=mail&skill=logging_axe)和[木墩劈柴](http://127.0.0.1:4173/?view=professions&kind=mail&body=Regular_Female&skill=split_wood)。

原件由项目方单独提供。将 `男性人物动作.glb`、`女性人物动作.glb` 保存在同一个外部目录。仅重建或核对派生包时才需要它们。图鉴和游戏运行时均不加载原件。

```sh
npm run generate:human -- /存放两份原件的目录
npm run generate:human -- /存放两份原件的目录 --check
node --test test/profession-preview.test.js test/wardrobe.test.js
```

`scripts/bake-human.mjs` 从蒙皮逆绑定矩阵恢复男女绑定方向，对照两份原件的全部通道，关键帧不同时停止构建。它去除网格和 `head_leaf`，将 `head` 映射为 `Head`。中文名称在 `scripts/human-actions.json`，采集触碰帧和最高点在 `scripts/work-motion.mjs`。派生产物位于 `generated/animations/Human/` 和 `src/lib/workMotion.json`。服务使用固定的五个 GLB 路径，按需载入。`src/lib/retarget.ts` 提供两端共用的骨架适配逻辑。游戏从五个源包生成压缩分包，也单独导入 `player.glb` 的常用动作及采集曲线。

在游戏仓库运行 `node tools/models/import-human-actions.mjs` 生成五个压缩包和动作 ID 清单，同步骨架适配代码。用 `node tools/models/import-human-actions.mjs --check` 逐个比对文件。

常规动作或采集改变时，在游戏仓库运行 `node tools/models/build.mjs --complete --bodies-only`、`node tools/models/import-mining-pose.mjs` 和 `pnpm --filter @mmo/server exec tsx ../../tools/models/export-atlas.mts`。按下方游戏模型基准流程登记六个身体，再同步职业预览包并执行 `npm run generate:preview -- ../renrenmmo --check` 和 `npm run extend:verify`。

### 搜索索引与缩略图

- 原件名称、模型与服装节点的对应关系和动作中文名来自 `server/labels.json`。安装职业包后，图鉴按游戏当前穿戴的模型和节点反查防具名称、物品 ID 和职业。未安装时忽略链接和会话中保存的职业筛选，保留用途筛选。编辑对照表或维护职业映射后运行 `npm run generate:labels`，提交更新后的索引。用 `npm run generate:labels -- --check` 检查是否同步。搜索服务无需连接游戏仓库。
- 扩展包已包含缩略图。文件名由模型相对路径和原库清单里的 SHA-256 生成，换机器或重新解压后仍可复用。首次制作或补图时，在制作机执行以下命令，完成后重新扫描目录。

```bash
npx playwright install chromium
npm run generate:thumbnails
```

生成器使用独立浏览器渲染不超过 64 MiB 的 GLB，跳过动作库。已通过校验的图片会复用，成品位于 `material-store-extend/thumbnails/`。缩略图缺失的条目显示图标，仍可按原方式预览。不要将扩展目录映射为静态目录。需要重新渲染全部模型时可加 `-- --force`。

### 快速预览与云端串流

「人物搭配」和「素材浏览」的单模型展台支持两种方式。浏览和频繁换装时推荐先生成快速预览包。需要在低配置终端操作模型，或者希望只接收交互画面时，可以在服务器开启云端串流。职业装备和独立场景继续使用各自的查看器。

#### 快速预览包

在有第二版原库的制作机上运行以下命令。首次生成需要安装项目依赖和 Playwright Chromium，校验和日常本地查看无需启动 Chromium 服务。

```bash
npx playwright install chromium
npm run generate:lite
npm run lite:verify
```

- 输出到项目根目录的 `material-store-lite/`。它与原库、扩展包分别存放，受 Git 忽略。生成器在 `.material-work/` 中制作整包，校验索引后替换上一次生成结果。服务启动和「重新扫描素材目录」只读取已生成文件。更新原库、动作库或游戏预览后可以重新生成。更换包后重新扫描或重启服务。
- 在服务器部署时，复制整个快速预览目录和匹配的原库。不要把任何素材目录放进 `public/`、`dist/` 或映射为静态网站。缺包、原库清单不符或文件校验失败时，受影响的预览回退到已有共享预览或原模型。
- 模型几何、骨架、动画关键帧保持原精度。快速预览按原图摘要去重，默认电脑用长边最多 1024 像素的 WebP，手机或手动选择流畅时最多 512 像素。浏览器支持 Brotli 时，服务直接发送离线压缩好的 GLB。通用人物动作只加载所选片段，陪练只需待机和受击。单独查看动作库仍可查看全部片段。
- 有缩略图时先显示缩略图。点击「原始精度」按字节范围读取原模型的原始贴图，可能传输数十 MiB。切换精度保留镜头、装备和动作位置。「游戏效果」直接取已发布的游戏材质，精度按钮只影响其余原素材贴图。
- 当前查看器会合并重复请求、取消过期加载，并在内存中保留最多 96 MiB 的响应、按未压缩像素估算最多 48 MiB 的图片和最近 8 组动作。当前场景、GPU 资源和浏览器内部开销另计。离开查看器或重扫目录会清空缓存。
- 反向代理需保留 `Accept-Encoding`、`Vary`、`Range` 和 `Content-Range`，避免对已带 `Content-Encoding: br` 的响应再次压缩。原图请求使用 `206`，范围针对原始字节。

#### 可选 WebRTC 云端预览

云端功能默认关闭。预览服务器需要 Playwright Chromium、可用的 WebGL 和视频编码能力。可先用回环地址验证。

```bash
npx playwright install chromium
npm run build
ATLAS_CLOUD=1 npm start -- --host 127.0.0.1
```

打开[云端人物搭配](http://localhost:4173/?render=cloud)，或在展台点「云端预览」。携带 `render=cloud` 的链接可以跳过本地模型加载，例如 [云端药水摊](http://localhost:4173/?view=assets&render=cloud&path=道具/集市/Stall_Potions.glb)。同一标签页会记住选择。展台内切换会交接当前镜头和播放位置，刷新页面后可恢复同一预览的镜头和暂停帧。点「本地预览」或使用 `render=local` 切回本机。连接失败时可重试或手动返回本地。

服务器按会话打开独立的浏览器页面，从本机图鉴读取模型，在同一画布持续渲染。客户端接收最高 1280 × 720、30 帧/秒、目标码率上限 4 Mbps 的视频，通过数据通道传递镜头、搭配、播放和精度选择。实际帧率、时延和清晰度受服务器性能与网络影响。静止画面减少重绘，断开后释放页面，最后一个会话结束一分钟后关闭空闲浏览器。

| 启动时的环境变量 | 作用 |
| --- | --- |
| `ATLAS_CLOUD=1` | 启用同源会话协商和展台切换按钮。 |
| `ATLAS_CLOUD_LIMIT` | 每个服务进程同时开放 1 至 8 个会话，默认 2 个。单次会话最长 30 分钟，结束后可重新连接。 |
| `ATLAS_CLOUD_ICE` | 为渲染端设置 JSON 格式的 ICE 服务器数组，默认空数组。跨网段无法直连时配置自有 STUN 或 TURN，条目用 `urls`，认证信息用 `username` 和 `credential`，只放在服务端环境中。 |
| `ATLAS_CLOUD_SOFTWARE=1` | 供隔离测试机用 SwiftShader 验证流程，软件渲染的帧率可能很低。 |
| `ATLAS_CLOUD_ACCESS_FILE` | 渲染进程读取的随机访问码文件。仅接受 24 至 128 位英文字母、数字、下划线和短横线。应存于项目外，限制读取权限。重启渲染进程会使旧的登录凭据失效。 |
| `ATLAS_CLOUD_RELAY=1` | WebRTC 数据通道在 3 秒内未建立时，尝试用同源 WebSocket 继续串流。沿用原有席位、模型、镜头和控制协议。默认关闭。 |
| `ATLAS_CLOUD_PROXY_PORT` | 公网图鉴进程使用的本机渲染端口。仅转发云端授权、协商、关闭和客户端中继请求。与本进程的 `ATLAS_CLOUD=1` 互斥。 |

远程服务应由带访问控制的 HTTPS 入口转发，保留原始 Host 和 Origin，并确认 WebRTC 媒体通路或 TURN 中继可达。普通 HTTP 反向代理只处理页面和协商请求。云端模式下客户端仍会加载界面、索引和缩略图。启用云端功能会保留同源本地预览接口，涉及保密素材还需单独限制这些接口和授权范围。

#### 独立渲染服务与受限的公网入口

两个进程使用同一次构建、同一个只读素材库和相同的扩展包。示例在已安装 Playwright Chromium 的机器上运行。先在项目外生成随机访问码，例如 `(umask 077 && openssl rand -hex 16 > "$HOME/atlas-access")`，已有文件时直接沿用。由 systemd 托管时可以用 `LoadCredential` 让独立的渲染用户读取访问码，并用 `PLAYWRIGHT_BROWSERS_PATH` 指向该用户能读取的浏览器目录。

```bash
# 渲染端仅监听回环地址。使用同一构建启动第二个 Vite 实例。
ATLAS_CLOUD=1 ATLAS_CLOUD_LIMIT=1 ATLAS_CLOUD_RELAY=1 \
ATLAS_CLOUD_ACCESS_FILE="$HOME/atlas-access" \
./node_modules/.bin/vite preview --host 127.0.0.1 --port 4188 --strictPort --bypass-lock

# 另一终端启动图鉴入口，HTTPS 代理转发到 4173。
ATLAS_CLOUD_PROXY_PORT=4188 npm start -- --port 4173
```

打开 `/?render=cloud`，首次连接输入访问码。也可私下传递带 `#invite=访问码` 的专用链接。图鉴读取后会清除地址栏里的片段，通过同源请求换取仅限 HTTPS 的会话 Cookie。不要把访问码放在查询参数、公开文档、源代码或构建文件中。仅云端渲染需要访问码，首页仍使用本地快速预览。

公网代理须支持 `/api/cloud/relay` 的 WebSocket 升级。保留 `Origin`、`Host`、`Cookie` 和 `Set-Cookie`，不缓存会话接口。直连或使用 TURN 时，展台标为「云端串流 · WebRTC」。直连失败且启用中继时，展台标为「云端中继 · WebSocket」，传输 VP8 视频，缺少编解码能力时使用连续 JPEG 帧。中继通过 HTTPS 域名下的 WSS 连接工作，不提供通用 TURN 服务。两条通路都不向展台发送模型或原始贴图。

使用 `ATLAS_TEST_ACCESS_FILE=/本机访问码文件 npm run verify:preview -- https://自己的图鉴域名/ --cloud` 检查 WebRTC。改用 `--relay` 模拟不具备直连条件的客户端，核对中继、镜头、换装、逐帧和刷新恢复。仅对自己的可信入口传入访问码文件。

### 画质与材质

「自动」模式在电脑上优先高清，手机上优先流畅。检测到软件渲染时直接使用流畅画质，保留接触阴影，省去环境反射和主光阴影。电脑加载模型并完成预热后，若连续两秒低于 30 帧/秒，本次预览会自动切到流畅。自动降档不重复请求已加载的快速预览贴图。需要固定画质时可以手动选择。

| 画质 | 渲染像素比上限 | 主光阴影分辨率 | 各向异性过滤上限 |
| --- | ---: | ---: | ---: |
| 高清 | 2 | 2048 × 2048 | 8× |
| 流畅 | 1.25 | 1024 × 1024 | 4× |

两档都使用摄影棚光照和接触阴影。环境反射与纹理过滤受设备能力限制。查看器通过 ORM 贴图的红、绿、蓝通道分别读取环境遮蔽、粗糙度和金属度，优先保留 glTF 和 GLB 自带的遮蔽设置。加载原始 FBX 和 OBJ 或将其转成 GLB 时，系统会在同一素材包中查找与基础颜色贴图配套的物理材质贴图，匹配失败时保留原有材质。画质设置只影响实时预览，原模型的面数、贴图和动画文件保持不变。

### 游戏效果预览

「游戏效果」使用《人人大陆》发布的六种体型和四套服装贴图。骑士、游侠和法师服采用游戏基础阶的染色，平民服保留原色。贵族服和未收录部件沿用原材质。预览保留查看器的摄影棚环境和当前镜头，便于观察材质和动作。实际游戏场景的光照、角色肤色和各阶装备染色会影响最终观感。

| 档位 | 皮肤 | 服装 |
| --- | --- | --- |
| 高清 | 1024 基础色和 512 法线、粗糙度与环境遮蔽细节，遮蔽强度 0.55 | 1024 基础色、法线和 ORM |
| 流畅 | 1024 基础色 | 从游戏服装中提取的 512 基础色、法线和 ORM，关闭主光投影 |

在查看器根目录运行以下命令。参数指向游戏仓库，省略时默认使用 `../renrenmmo`。同步前请确认游戏已生成地表清单，并按[四职业预览](#四职业预览)导出当前装备表。

```bash
npm run generate:preview -- /root/workspace/default
```

命令会核对游戏 `packages/client/public/models/surfaces-v1/manifest.json` 中的素材散列，读取皮肤、服装与盾牌的发布文件。持盾姿势和握点保存在 `generated/shield-grips.json` 中，随前端一起构建。42 张角色和服装贴图及 6 张地表 WebP 写到本机的 `material-store-extend/game-preview/`，这个目录由 Git 忽略。预览服务无需访问游戏仓库。

- 首次升级或更新握点时运行 `npm run build` 并重启预览服务。仅更新贴图时，重新扫描并刷新页面即可。未安装完整贴图包时隐藏对比开关，仍可预览原素材与持盾动作。
- 需要重新校准盾牌时，先在游戏根目录执行 `node tools/models/build-weapons.mjs --shield-grips`，再回到查看器同步预览。
- 动作由查看器生成。修改动作后在这里运行 `npm run generate:axe` 和 `npm run generate:staff`，再到游戏根目录运行 `node tools/models/build-combat.mjs`。游戏直接读取两份清单与 12 份动作 GLB。以上流程都不会改写 `material-store/`。

### 地表和脚印预览

在「人物搭配 → 游戏效果」下，在「视角与显示设置」的展台下拉框中选择草地、林地、泥路、湿岸或石板。切换足部服装可比较裸足和靴底。以当前已挂载的鞋子为准，加载失败回退到全身模型时显示裸足印。查看器用固定的左右脚印展示深浅变化，石板上不留印。游戏中的跳跃脚印还要等角色到达服务器确认的终点。默认展台保持原样。地表包不完整时隐藏地表入口，已有的角色贴图包仍可用。

本库的 `scripts/ground.mjs` 从原始脚部和靴底网格采样压痕，并处理树叶透明通道。`src/lib/groundSurface.js` 统一维护着色器和脚印参数。游戏的 `tools/models/build-ground.mjs` 读取这些规则，提供已有的地面颜色底图并压缩产物。生成后在游戏根目录用 `node tools/models/build-ground.mjs --check` 核对，再回到本库运行 `npm run generate:preview -- /游戏仓库绝对路径`。附加 `--check` 只读比对本地预览与游戏产物。两个检查都会报告不一致的文件并返回非零状态。

### 格式与只读范围

- 默认库的模型均为可独立使用的 GLB。列表在分类名后显示上级目录，可用路径区分同名造型。独立贴图支持 PNG、JPG、JPEG 和 WebP。
- 如将 `MATERIAL_ROOT` 指回旧库，仍可预览 glTF、FBX 和 OBJ。选择 `.blend`、`.bin` 或 `.mtl` 时，查看器会查找对应的导出模型。匹配成功时，资源详情会标出预览所用的文件。
- 页面可读取不超过 1 MiB 的 TXT、MD、JSON、YAML 和 INI 文档。压缩包等其余类型可查看索引信息。

页面不提供下载入口。资源接口拒绝直接导航、带 `download` 参数的请求以及对 Blender 源文件和压缩包的读取。浏览器渲染必须接收模型数据，预览限制无法完全阻止提取这些数据。素材需要保密时，请在部署入口限制访问者范围。

## 部署与排查

生产环境首次部署时，先[下载、解压并校验素材库](#人人大陆素材资源下载地址)，再构建并启动预览服务。

```bash
npm run build
npm start
```

- 前端与服务端一起更新，构建完成后重启图鉴服务。检查 `/api/summary` 和 `/api/audio` 均返回 JSON 且 `apiVersion` 为 2。若服务返回 HTML 或旧版本，核对启动进程的工作目录与反向代理目标。
- `npm start` 运行 Vite Preview，使用 `dist/` 中的构建结果。部署时保留 `vite.config.js`、`server/`、`src/lib/professions.js`、`generated/animations/`、原库、扩展包和包含 Vite 在内的项目依赖。只发布 `dist/` 会缺少素材接口和人物配置。
- 开发和预览服务都监听 `0.0.0.0:4173`，端口被占用时会退出。需要并行调试可运行 `npm run dev -- --port 4187`。
- 使用反向代理时，将页面、`/api/` 和 `/asset/` 转发到同一服务。新域名出现 `Blocked request` 时，将实际主机名加入 [`vite.config.js`](vite.config.js) 的 `server.allowedHosts` 和 `preview.allowedHosts`，然后重启对应服务。

| 现象 | 排查方法 |
| --- | --- |
| 构建或启动时报目录不存在 | 插件加载时就会扫描素材。确认当前进程的 `MATERIAL_ROOT`、目录挂载和读取权限。 |
| 页面与服务版本不一致 | 更新服务端代码，重新构建，重启图鉴进程并检查接口版本。仅更新静态页面会使职业装备和试听接口无法使用。 |
| 有模型，人物、服装或通用动作缺失 | 检查 `人物/体型/`、`人物/发型/` 和 `服装/` 下的目录及文件名，通用动作读取 `动作/UAL1.glb`。 |
| 看不到双手持物或法师施法 | 检查对应的 `manifest.json`、体型 GLB 和道具是否齐全。根据下文生成所需动作库，再重新扫描并刷新页面。 |
| 没有「游戏效果」按钮 | 核对 `config.gamePreview`，补齐 `material-store-extend/game-preview/` 及扩展清单并重新扫描。首次升级需重新构建并重启预览服务。 |
| 音乐与音效页提示未安装或校验失败 | 检查[试听包](#音乐与音效预览)中的清单和音频是否来自同一次导出。补齐后点击「重新扫描」。 |
| 资源地址返回 403 | 直接打开资源地址会被拒绝。请从图鉴预览素材，并核对代理是否让资源请求与页面同源。 |

## 服务接口

服务启动时在内存中建立索引，跳过隐藏条目和 `node_modules`。生成的动作和扩展包单独注册，不计入原始素材数量。清单和资源目录均不提供静态访问。

| 方法与路径 | 用途 |
| --- | --- |
| [`GET /api/summary`](http://localhost:4173/api/summary) | 返回素材包、格式统计和 `config`。`gamePreview` 表示游戏贴图是否齐全。完整职业包提供 `config.equipment`，包含职业、套装、物品、体型和挂点。`animationLibrary`、`axeLibrary`、`staffLibrary` 分别对应三类动作。`materialMaps` 以小写的 BaseColor 贴图相对请求路径为键，提供配套的 `normal`、`orm` 或 `roughness` 贴图原始相对路径。 |
| [`GET /api/assets`](http://localhost:4173/api/assets?scope=model&format=.glb&page=1&pageSize=30) | 按 `scope`、`pack`、`format`、`q` 筛选。`usage` 可选 `equipment`（武器与服装）、`weapon`、`clothing`、`character`、`prop`。`profession` 使用游戏职业 ID。默认 `scope=model`，`scope=all` 可查全部。格式带点，如 `.glb`。页码 `page` 从 1 开始，`pageSize` 默认 36，上限 100。支持 `path` 精确定位、`sort=name` 或 `sort=size` 排序、`omitCollision=1` 隐藏默认列表碰撞体。`related` 提供匹配的跨工作区链接。 |
| [`GET /api/audio`](http://localhost:4173/api/audio) | 返回试听音轨、分类、游戏引用、波形和各版本的采样帧区间。试听包缺失或校验失败时返回空的 `tracks` 和中文提示。 |
| `GET /asset/@preview/<文件名>`、`HEAD /asset/@preview/<文件名>` | 仅开放已安装包的固定 GLB 和 WebP 文件，装配表和游戏仓库目录不对外开放。 |
| `GET /asset/<模型>?preview=lite` | 读取轻量 GLB，沿用原库索引与同源只读限制。仅 `动作/UAL1.glb` 可用 `clip` 参数选择原库已有的单段动作。 |
| `GET /asset/@lite/<摘要>.webp` | 仅提供有效轻量模型引用的贴图，`size` 可选 512 或 1024。模型和贴图都支持 `HEAD`。 |
| `POST /api/cloud/access` | 检查云端权限。配置访问码后需要授权，通过后设置同源会话 Cookie。 |
| `POST /api/cloud/offer` | 启用后仅接受同源的 WebRTC JSON 会话提议，最大 64 KiB。未授权返回 401，席位满时返回 429，未启用时返回 404。 |
| `POST /api/cloud/close` | 通过协商时返回的随机会话标识主动归还席位。重复关闭不会影响其他会话。 |
| `WebSocket /api/cloud/relay` | 经授权的同源客户端可凭已有席位切换传输。仅开放给启用了中继的服务。 |
| `GET /asset/@thumb/<索引名>`、`HEAD /asset/@thumb/<索引名>` | 只提供当前目录索引已匹配的 WebP 预览，需满足同源预览限制。 |
| `GET /asset/@audio/<文件名>`、`HEAD /asset/@audio/<文件名>` | 仅允许同源播放器读取已通过校验的 MP3 和 WAV，支持单个字节范围请求。 |
| `POST /api/reindex` | 重新扫描素材、动作和扩展包，更新内存索引并返回新摘要。原始文件保持不变。 |
| `GET /asset/<相对路径>`、`HEAD /asset/<相对路径>` | 供查看器按索引读取预览内容和依赖，支持单个字节范围请求。 |

## 法师施法动画

在「人物搭配 → 动作」选择「法师」，也可以从「装备 → 法杖」进入持杖待机。角色右手握杖，左手引导魔法。预览时可以暂停换杖、调整速度、重播、关闭魔法特效和隐藏目标。点击「恢复原装备」即可恢复原来的左右手装备。

用下表中的链接直接进入法师装扮。手动切换施法动作会保留当前服装。地址参数 `staff` 可选 `crystal`、`wood` 和 `metal`。加上 `&loop=1` 可循环播放火球和范围魔法，或让蓄力和引导一直持续。点击「收势」会在当前循环结束后回到持杖待机。

| 动作 | motion 参数 | 一次时长 | 预览流程 |
| --- | --- | --- | --- |
| [持杖待机](http://localhost:4173/?motion=Staff_Idle&staff=metal) | `Staff_Idle` | 3 秒 | 默认循环 |
| [持杖奔跑](http://localhost:4173/?motion=Staff_Run&staff=crystal) | `Staff_Run` | 约 0.93 秒 | 全身原地前跑，默认循环，单次播放后回到待机 |
| [举杖蓄力](http://localhost:4173/?motion=Staff_Charge&staff=wood&loop=1) | `Staff_Charge` | 1.4 秒 | 起手、蓄力、取消蓄力 |
| [释放火球](http://localhost:4173/?motion=Staff_Fireball&staff=crystal&loop=1) | `Staff_Fireball` | 1.1 秒 | 起手、发射火球、回位 |
| [持续引导](http://localhost:4173/?motion=Staff_Channel&staff=wood&loop=1) | `Staff_Channel` | 2.7 秒 | 起手、引导、光束脉冲两轮、收势 |
| [范围魔法](http://localhost:4173/?motion=Staff_Area&staff=metal&loop=1) | `Staff_Area` | 2 秒 | 起手、蓄力、举杖、法阵爆发、回位 |

### 游戏接入

`generated/animations/Staff/` 包含三款独立法杖 GLB、六份体型对应的动画 GLB 和 `manifest.json`。每份动画 GLB 包含 65 根骨骼、两个手部挂点和 10 段原地动画，人物和衣服网格由素材库提供。清单中 `actions[].sequence` 记录上表六个动作对应的片段顺序，`hold` 指定可持续循环的片段。施法动作从待机姿势出发并回到待机。

`Staff_Run` 包含完整的握姿、摆臂和步态。直接循环该片段即可前跑，由游戏控制角色位移。《人人大陆》每秒移动 6 米时按体型以 1.20 至 1.28 倍速播放持杖前跑。切换到侧移、倒退、转向或移动施法时，按当前跑步周期的完成比例衔接下一段步态。

1. 用 `GLTFLoader` 载入对应体型的动画 GLB，将 `animations` 中的片段交给目标人物的 `AnimationMixer`。其他骨架需要先做重定向。
2. 若目标人物缺少挂点，按 `rigs[体型].sockets` 的 `parent`、`position` 和 `rotation` 在 `hand_r` 下创建 `StaffSocket`，在 `hand_l` 下创建 `MagicHand_L`。位置和四元数均使用父节点局部坐标。
3. 将法杖 GLB 的 `scene` 挂到 `StaffSocket` 下，按 `rigs[体型].scale` 等比缩放。模型的 `StaffGrip` 位于握柄中心。`StaffTip` 标记杖头发射点，`MagicHand_L` 标记左手引导点。
4. 动画每秒采样 60 次。清单 `clips[].events` 和 GLB 的 `animations[].extras.events` 使用片段内的帧号，除以 `fps`（30）得到秒数。切换片段时要处理末帧事件，循环时要重新触发第 0 帧事件。火球在完整动作第 0.60 秒发出，第 0.90 秒命中。游戏可按实际距离重新计算飞行时间。

| GLB 片段 | 时长 | 片段内事件与帧号 |
| --- | --- | --- |
| `Staff_Idle` | 3 秒 | 循环 |
| `Staff_Run` | 28/30 秒 | 循环，左脚着地 `leftFoot` 2，右脚着地 `rightFoot` 16 |
| `Staff_Charge_Enter` | 0.4 秒 | `chargeStart` 0、`chargeReady` 12 |
| `Staff_Charge_Loop` | 0.6 秒 | 循环 |
| `Staff_Charge_Exit` | 0.4 秒 | `chargeEnd` 0 |
| `Staff_Fireball_Release` | 0.7 秒 | `fireballRelease` 6、`fireballImpact` 15 |
| `Staff_Channel_Enter` | 0.3 秒 | `channelStart` 6 |
| `Staff_Channel_Loop` | 0.8 秒 | 每轮 `channelPulse` 0 和 12 |
| `Staff_Channel_Exit` | 0.4 秒 | `channelStop` 0 |
| `Staff_Area_Release` | 1 秒 | `areaCast` 12、`areaImpact` 17 |

火球、光束、法阵和目标反应由查看器实时绘制。游戏可参考 `src/lib/staff.js` 和 `src/lib/magic.js`，按事件和挂点接入自己的特效。浏览器预览会读取素材库中的 Kenney 粒子贴图，缺少贴图时仍可显示着色器特效。

在 `scripts/staff/` 中修改模型、关键帧或骨骼约束后运行 `npm run generate:staff`。生成器会校验九份 GLB。部署时保留整个 `generated/animations/Staff/` 目录并重启服务。`/api/summary` 的 `config.staffLibrary` 提供当前可用的体型、法杖、片段、动作和粒子贴图路径。

## 双手持物动画

二十九段动画都以角色自身的右手为主手。清单和 GLB 动画的 `extras` 中均标记 `dominantHand` 为 `right`。清单中的 `palms` 按右手、左手排列。右手掌心对应 `AxeSocket` 局部坐标 `[0, spacing, 0]`，双手动作的左手掌心对应 `[0, 0, 0]`。单手动作仅约束右手，左臂沿用通用动作，暂停换道具时也只调整右手手指。

打开「人物搭配 → 动作 → 双手」即可循环预览[战斗双连斩](http://localhost:4173/?motion=Axe_2H_Combo)。在「已穿戴 → 持物」里可以切换 5 款斧头、3 款锤、1 款双手剑和 2 款矿镐。暂停后切换道具可在同一帧对比两个掌心的位置和手指开合。退出双手持物后恢复原有装备。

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
| [双手持斧前跑](http://localhost:4173/?motion=Axe_2H_Run) | `Axe_2H_Run` | 0.93 秒 | 循环 | — |
| [双手持斧向左转弯](http://localhost:4173/?motion=Axe_2H_RunLeanL) | `Axe_2H_RunLeanL` | 0.93 秒 | 循环 | — |
| [双手持斧向右转弯](http://localhost:4173/?motion=Axe_2H_RunLeanR) | `Axe_2H_RunLeanR` | 0.93 秒 | 循环 | — |
| [双手持斧左移](http://localhost:4173/?motion=Axe_2H_RunLeft) | `Axe_2H_RunLeft` | 0.93 秒 | 循环 | — |
| [双手持斧右移](http://localhost:4173/?motion=Axe_2H_RunRight) | `Axe_2H_RunRight` | 0.93 秒 | 循环 | — |
| [双手持斧后退](http://localhost:4173/?motion=Axe_2H_RunBack) | `Axe_2H_RunBack` | 0.93 秒 | 循环 | — |
| [单手持斧待机](http://localhost:4173/?motion=Axe_1H_Idle) | `Axe_1H_Idle` | 2.50 秒 | 循环 | — |
| [单手持斧跑动](http://localhost:4173/?motion=Axe_1H_Run) | `Axe_1H_Run` | 0.93 秒 | 循环 | — |
| [单手持斧左移](http://localhost:4173/?motion=Axe_1H_RunLeft) | `Axe_1H_RunLeft` | 0.93 秒 | 循环 | — |
| [单手持斧右移](http://localhost:4173/?motion=Axe_1H_RunRight) | `Axe_1H_RunRight` | 0.93 秒 | 循环 | — |
| [单手持斧后退](http://localhost:4173/?motion=Axe_1H_RunBack) | `Axe_1H_RunBack` | 0.93 秒 | 循环 | — |
| [单手提剑跑动](http://localhost:4173/?motion=Blade_1H_Run) | `Blade_1H_Run` | 0.93 秒 | 循环 | — |
| [单手提剑左移](http://localhost:4173/?motion=Blade_1H_RunLeft) | `Blade_1H_RunLeft` | 0.93 秒 | 循环 | — |
| [单手提剑右移](http://localhost:4173/?motion=Blade_1H_RunRight) | `Blade_1H_RunRight` | 0.93 秒 | 循环 | — |
| [单手提剑后退](http://localhost:4173/?motion=Blade_1H_RunBack) | `Blade_1H_RunBack` | 0.93 秒 | 循环 | — |
| [单手提锤跑动](http://localhost:4173/?motion=Hammer_1H_Run) | `Hammer_1H_Run` | 0.93 秒 | 循环 | — |
| [单手提锤左移](http://localhost:4173/?motion=Hammer_1H_RunLeft) | `Hammer_1H_RunLeft` | 0.93 秒 | 循环 | — |
| [单手提锤右移](http://localhost:4173/?motion=Hammer_1H_RunRight) | `Hammer_1H_RunRight` | 0.93 秒 | 循环 | — |
| [单手提锤后退](http://localhost:4173/?motion=Hammer_1H_RunBack) | `Hammer_1H_RunBack` | 0.93 秒 | 循环 | — |
| 单手持斧坐下 | `Axe_1H_Enter` | 2.50 秒 | 单次，接休息 | — |
| 单手持斧休息 | `Axe_1H_Rest` | 1.33 秒 | 循环 | — |
| 单手持斧起身 | `Axe_1H_Exit` | 2.17 秒 | 单次，接待机 | — |

六段双手持斧跑动沿用 `动作/UAL1.glb` 的 28 帧步态。前跑和转弯时，上身随脚落地轻微前倾，左右肩交替转动，肘部缓冲道具的起落。横移和后退的摆幅更小。用半速预览可检查掌心、握柄和抬膝之间的位置。游戏按 `axeGuard.json` 匹配步态，从 `spine_01` 起导入上身轨道。游戏在单手与双手动作混合时读取 `AxeSocket` 的 `extras.gripArc`，让右臂从腿甲外侧抬起。图鉴直接播放选中的完整循环。

十六段单手动作基于 `动作/UAL1.glb`，清单中 `source` 标明通用片段，`groundFrame` 标明各方向的落脚参考帧，`next` 指定坐下和起身后衔接的循环。前跑时右臂随左腿前摆，回摆时手肘仍保持微弯。左右横移和后退分别匹配原有步态，抬膝时柄尾移到腿甲外侧。单次播放坐下后显示「休息中」，起身后回到待机。游戏仅导入这些片段的右臂与挂点，复用各方向的原跑步动作。战士的双手剑和双手锤在非战斗跑动时由右手携带，停下后仍用双手握持。剑尖随手臂后摆向下，提锤时屈肘更明显，锤头转向比手腕稍晚。游戏按 `weaponCarry.json` 匹配四向步态，转弯时沿用前跑的右臂轨道。三种武器都在交战时双手戒备，最后一次交战满 6 秒后恢复单手跑姿。

### 生成与复用

六份动作库和 `manifest.json` 位于 `generated/animations/TwoHandAxe/`，部署时应将此目录与服务端代码一起保留。文件名对应 `Regular_Male`、`Regular_Female`、`Teen_Male`、`Teen_Female`、`Superhero_Male` 和 `Superhero_Female`。每份 GLB 包含 65 根骨骼、道具节点和二十九段动画。根节点保持原地，游戏可以独立控制角色移动。人物、衣服和道具网格由素材库单独提供。

战斗片段以每秒 60 次采样，待机、伐木、双手持斧跑动和单手携行动作以每秒 30 次采样。清单和 GLB 的 `animations[].extras` 都使用 30 帧/秒的事件时间轴。用 `impactFrames` 中的帧号除以 `fps` 得到片段内的秒数。`sampleRate` 仅描述采样密度。对手、受击反应和光效由查看器按时间轴播放，游戏接入时可根据事件自行触发音效、特效或战斗判定。

跳起竖劈的腾空位移已经烘焙进骨盆和道具轨迹。第 10 帧起跳（`takeoffFrame`），第 27 帧触发命中事件，第 28 帧首次着地（`landingFrame`），随后屈膝缓冲并回位。预览地址附加 `&loop=1` 可以循环播放，不影响 GLB 中的默认单次播放设置。

1. 使用 `GLTFLoader` 加载与体型匹配的 GLB，按名称读取 `animations`。将名为 `AxeSocket` 的空节点添加到目标角色的 `root` 骨骼的父节点下，再用 `AnimationMixer` 播放。道具挂在此节点上。其他骨架需先重定向。
2. 清单的 `rigs` 记录各体型的比例、双手间距和掌心偏移。`variants` 按完整素材路径记录每款道具的握持中心 `origin`、轴向 `axis` 和左右手对应的半径 `radii`。用 `src/lib/axe.js` 的 `fitAxe(object, variant, rig.scale)` 对齐模型，再把返回的对象添加到 `AxeSocket` 上。
3. GLB 包含全身动作和基础手型。要在游戏中保留各款道具的手指适配，调用 `fitGrip(clip, variant)`，把返回的片段传给 `mixer.clipAction`。每次都传入原始片段，避免重复叠加手指修正。查看器会按道具和片段缓存结果。
4. 在 `scripts/axe/poses.mjs` 编辑动作关键帧，在 `scripts/axe/rig.mjs` 调整骨骼约束，在 `scripts/axe/props.mjs` 注册新道具。准备好基础人物和道具素材后，运行 `npm run generate:axe`。命令会测量道具在两个掌心处的截面，重新生成清单并校验六份 GLB。重启服务并刷新页面可载入新版本。

`/api/summary` 的 `config.axeLibrary` 列出已匹配的角色、动作和道具。项目生成的动画与原素材索引分开管理。缺少匹配资源时，相应的预览选项会隐藏。

## 人物跑步预览

选择人物和跑步动作，切换「原始素材」与「游戏效果」对比。游戏效果按正常移速每秒 6 米匹配体型、方向和持杖前跑的步频，播放速度选择器在此基础上调速。左右横移使用 `generated/side-steps.json` 中对应体型的双腿旋转，持斧动作沿用同一修正，保留各自的上身和握姿。在「游戏效果」中选择跑步动作，使用「原步向」「左偏 45°」「右偏 45°」对比锁敌斜跑。下身随步向偏转，单手持斧时右臂向外避开腿甲。暂停后也能切换角度，切回原始素材恢复原姿势。游戏内负重、减速等引起的动态变速不在展台模拟。

## 音乐与音效预览

从顶部「音乐与音效」进入[七桥之声试听页](http://localhost:4173/?view=audio)。可以按分类浏览，也可以用名称、素材 ID、文件名或游戏场景搜索。用空格分隔多个关键词可缩小范围。切换到试听页不会加载 3D 场景。

- 点击曲名只选中音轨，点击播放按钮开始试听。连续点击短音效的播放按钮会从头重播。拖动底部波形定位。空格键可播放或暂停，焦点在输入框和按钮上时保留控件原有操作。默认连续播放相邻的音乐，音效播完停止。「播放全部」按当前筛选结果循环，也可在播放器中切换单曲循环或列表循环。
- 在「素材详情」查看游戏引用、制作来源和采样许可。多版本音效在选中行内可顺序试听或单独播放，详情分别列出当前版本与完整时长。手机上点击底部曲名打开详情，点击顶部菜单按职业、场景或分类筛选。
- 点击详情右上角的链接图标分享当前选择。例如[草地脚步声第 2 版](http://localhost:4173/?view=audio&track=stepGrass&variant=2)会定位到对应音效，打开后点击播放才会出声。省略 `variant` 表示试听全部版本。

### 部署试听包

1. 使用现成扩展包时，按[部署与排查](#部署与排查)启动服务，代理需保留 `Range` 请求头。服务校验文件名、字节数、SHA-256 和片段边界。缺少试听包仍可使用 3D 图鉴。
2. 制作机按[七桥之声](#七桥之声)生成音频并同步游戏。执行 `python scripts/audio/preview.py --game /游戏仓库绝对路径` 会包含四种凿击、弓弦回响、四种原版近战声和金币入袋声，并将 `catalog.json` 与其中 `tracks[].file` 列出的音频写入 `material-store-extend/audio/`。已有完整离线试听成品时，可用 `npm run extend:prepare -- --audio` 单独更新这一组。
3. 按[制作和更新扩展包](#制作和更新扩展包)校验并打包。音频更新后一起部署扩展清单，点击「重新扫描素材目录」。不带 `--game` 的导出只用于本机离线试听。原始采样、分段、离线 HTML 和离线试听 ZIP 均留在 `.material-work/audio/`。

## 七桥之声

《人人大陆》v0.30.0 的音乐和音效通过[离线制作工具](scripts/audio/)生成。准备用于制作的 Python 3.14 环境后，在本仓库根目录执行以下命令。

```bash
python3 -m venv .material-work/audio/venv
source .material-work/audio/venv/bin/activate
python -m pip install -r scripts/audio/requirements.txt
python scripts/audio/sources.py
OPENBLAS_NUM_THREADS=1 python scripts/audio/build.py
python scripts/audio/verify.py
python scripts/audio/preview.py
```

- 用浏览器直接打开 `.material-work/audio/listen/index.html`，可以切换六首原声、两种战鼓、六段短曲、七段环境声和各类游戏音效。连续跑步选段包含赤足与靴底、草地、木桥和石板。备选音效选段保留分层挥击供对比。旁边的 `highlights.mp3` 是 90 秒选段，`seven-bridges.zip` 是离线试听包。离线试听无需启动图鉴服务。
- **来源**。[采样清单](scripts/audio/sources.json)记录 84 个输入文件及 SHA-256，来自 [VSCO 2 CE](https://github.com/sgossner/VSCO-2-CE)、Kenney 的 [RPG Audio](https://kenney.nl/assets/rpg-audio)、[Impact Sounds](https://kenney.nl/assets/impact-sounds)、[Interface Sounds](https://kenney.nl/assets/interface-sounds) 和 Thimras 的 [Park Ambiences](https://opengameart.org/content/park-ambiences)。第三方采样适用 CC0 1.0。三条长录音只取各自开头 12 MiB，其余输入校验完整文件。首次获取需要联网，验证后缓存在 `.material-work/audio/raw/`，不写进只读 3D 原库。
- **编辑**。[总谱](scripts/audio/score.py)编排旋律、和声、配器、打击乐和事件短曲。[音效](scripts/audio/effects.py)处理动作、怪物、环境和界面反馈。[混音](scripts/audio/studio.py)负责乐器、变调、空间混响和编码。已有完整成品时可以用 `build.py --effects` 快速重建短音、短曲和环境声，或用 `build.py --music` 重建长曲和战鼓。共享采样或工具变动后要完整重建。
- **同步**。执行 `verify.py` 检查采样格式、时长、分段衔接、峰值和图集保护区。在游戏仓库运行 `node tools/models/build-audio.mjs` 同步 `.material-work/audio/release/`，再运行 `node tools/models/build-audio.mjs --check` 核对。游戏只依赖提交的 MP3、时间表与指纹，未配置离线工具的玩家也能正常使用。
- **单独校验成品**。保留 `.material-work/audio/release/` 及其上一级目录中的 MP3 长曲与选段，即可执行 `python scripts/audio/verify.py`。仅校验时无需 `raw/`。用 `python -B test/test_audio_verify.py` 在隔离目录复测，原始录音留在制作机原处。
- [原版合成声与脚步](scripts/audio/foley.json)保存四种原版打击声、金币入袋声的配方与混音，以及跑步增益，由制作脚本写入 `cues.json`。游戏已执行 `pnpm install` 并同步音效后，可在本库运行 `python scripts/audio/preview.py --game /游戏仓库绝对路径`，由游戏的 `synth.ts` 合成 48 kHz 原声并加入试听包。游戏运行时按设备采样率合成。金币声的两次碰响合在 `coin.wav` 中，采样版仅保留在备选音效选段里。
- [倒地音效](scripts/audio/falls.py)按体型和材质制作。七种普通怪物和其他玩家各有三个版本，巨龙有两个版本，共 26 段。玩家的衣料声提前 0.10 秒开始，重音对准两种倒地动作的触地帧。混音与动作时刻在 `foley.json` 的 `falls` 中维护。试听包内的 `falls.mp3` 收录全部版本，`fallsCompare.mp3` 逐类对比八种怪物的旧版和新版。游戏短音图集共 64 种采样音效、109 段，试听选段单独存放。

## 游戏网页字体

图鉴的 [scripts/fonts](scripts/fonts/) 维护思源宋体 SC、思源黑体 SC 和六个 Noto 标记的来源、SHA-256、子集生成及离线预览。三组字体均使用 SIL Open Font License 1.1。固定版本与上游授权地址见 [sources.json](scripts/fonts/sources.json)。游戏仓库维护角色界面、剧情、地图等用字，以及发布后的加载方式。

在图鉴根目录运行 `python3 -m venv .material-work/fonts/venv` 和 `.material-work/fonts/venv/bin/python3 -m pip install -r scripts/fonts/requirements.txt`，再到游戏根目录执行 `pnpm fonts:build`。游戏工具把分组字符传给 `build.py`。首次运行按清单下载并校验原件和许可证，缓存于 `.material-work/fonts/sources/`，之后可以断网重建。生成器核对 WOFF2 回读字符表和字重范围，在 `.material-work/fonts/release/` 输出改名后的字体、CSS、清单、授权及 `index.html`。可在本机浏览器打开离线预览，或在该目录启动 `python3 -m http.server 8794 --bind 127.0.0.1`。

由游戏执行 `pnpm fonts:verify` 重新生成，再与游戏的发布文件逐字节比对。调整制作规则时，两个仓库一起核对。原始字库和本地预览留在工作目录中，基础库、扩展包与图鉴服务的公开路径保持不变。

## 素材同步与验收

**本库与《人人大陆》共用的素材必须在同一任务内同步。** 无论修改始于哪一边，都要保留原始素材，让游戏使用的改进版能重建、能预览。只调整界面或游戏数值且不影响素材的改动无需同步。

| 修改从哪里开始 | 应完成的操作 |
| --- | --- |
| 音乐、环境与动作音效 | 按[七桥之声](#七桥之声)重建和试听，在游戏侧核对文件、分段和场景切换 |
| 素材库修改模型、骨骼或动作 | 更新源数据或生成规则、对应的 GLB、清单和预览，再在游戏仓库重建受影响的资源。双手持物和施法动作的生成顺序见[游戏效果预览](#游戏效果预览) |
| 游戏修改皮肤、服装贴图、装备挂点或手型 | 按[四职业预览](#四职业预览)导出游戏装备快照，再在图鉴根目录运行 `npm run generate:preview -- /游戏仓库绝对路径`。核对 `generated/shield-grips.json`、职业预览包和本地贴图，检查「游戏效果」预览 |
| 人物步频、横移和斜跑 | 修改 `src/lib/runGaits.json`、`src/lib/stridePose.ts` 或 `scripts/bake-gaits.mjs`，运行 `npm run generate:gaits` 和 `npm run generate:gaits -- --check`。在游戏运行 `node tools/models/build.mjs --complete --bodies-only`，比对两边的步频表、斜跑姿势代码与六种体型的落脚 |
| 怪物移动动画 | 在 `src/lib/creatureGait.ts` 维护原始走跑切换和播放倍率。游戏运行 `node tools/models/import-creature-gait.mjs` 和同命令的 `--check`，再在图鉴用 `npm run generate:preview -- /游戏仓库绝对路径 --check` 比对。素材浏览中选择狼、蛮牛、恶魔、菇怪或软泥的 `Walk`、`Gallop` 或 `Run`，在画布设置对比原始步频与游戏移速 60%、100% 时所选片段的播放倍率。软泥和小菇的 `Walk` 在游戏中对应 `Move`，只播放原有弹跳。展台固定所选片段，游戏根据实际移动切换动作 |
| 二代北二桥器械 | 调整[攻防器械](#北二桥攻防器械)的模型和动作，导入二代，比对两岸阵位、弹道、铭牌高度和撞击动作 |
| 水流和铁心洲场景 | 修改下方[铁心洲组合预览](#铁心洲组合预览)的共用规则，在游戏导入后同步预览，在图鉴和游戏比较可采与枯竭状态 |
| 地表和脚印 | 按[地表和脚印预览](#地表和脚印预览)重建并核对游戏产物和预览包。检查裸足、着靴、湿岸和石板，切回原始素材时恢复展台 |
| 游戏修改其他素材或改变生成参数 | 把可复用的修正同步到本库的制作规则或导入流程，补齐预览和测试，再重建游戏资源。移除或替换素材时同步清理旧引用 |

当前由开发者按表执行，两个仓库没有自动联动。后续自动化需分别提供同步命令和只读的一致性检查命令。检查发现缺失、过期或不匹配的文件时，应列出具体路径并返回非零退出码。

`npm run materials:verify` 检查原库与其清单，`npm run extend:verify` 检查本地扩展包，`config.gamePreview` 与 `config.groundPreview` 分别表示角色和地表预览包齐全。确认两边使用同一版素材还需完成以下检查。

1. 按完整路径和清单核对来源。完全相同的文件比较 SHA-256。动作经过游戏裁剪和压缩后，分别用游戏 `packages/client/combat-manifest.json` 的 `sourceSha256` 和 `sha256` 核对本库源动作与游戏导出文件。
2. 在本库执行 `npm test` 和 `npm run build`，在游戏仓库执行 `pnpm typecheck`、`pnpm test` 和 `pnpm build`。涉及原始素材时另运行 `npm run materials:verify`。在两边使用相同体型、装备、动作和画质核对受影响的效果，重点检查挂点、动作时序和材质细节。
3. 每次新增、修改、替换或删除素材，都在[新增素材记录](新增素材记录.md)中按日期倒序登记。区分第三方原版、原创素材、修改素材和独创性汇编，注明来源及[版权协议](版权协议.md)适用范围。记录两仓同步情况、验证命令和结果，未完成的检查标为待验证。提交时两仓分别包含对应源码、受跟踪的生成物、清单和文档，原始素材和本地预览贴图继续由 Git 忽略。

### 北二桥攻防器械

从「素材浏览」进入「北二桥 · 攻防器械」，或打开 `?preview=siege`。选择西岸或东岸，查看防御塔、路障、弩车、投石车和攻城锤。拖动旋转，滚轮或双指缩放。选择「演示弹道」可检查塔箭、弩弦、箭槽和投臂，选择「演示撞击」可看车架推进、摆锤击中拒马和车轮回撤。路障是静态模型。

几何尺寸、阵营配色、可动部件、投射物轨迹和铭牌高度由 `src/lib/siegeModels.ts` 生成。模型在浏览器中按需构造，静态部分合并绘制，不需要新增 GLB 或预览包。修改后运行 `node --test test/siege.test.js`，在二代游戏根目录运行 `node tools/models/import-siege.mjs`、`node tools/models/import-siege.mjs --check`。回到本库运行 `npm run generate:preview -- /root/workspace/renrenmmo2 --check` 逐字节核对共用文件。只有包含 `packages/shared/src/siege.ts` 的游戏版本才检查器械。二代用 `PREVIEW_SIEGE=1 pnpm preview` 核对实战效果。

### 铁心洲组合预览

从「素材浏览」选择「铁心洲 · 组合预览」，或打开 `?preview=iron-isle`。可切换中央矿场、两岸矿脉、河湾、废弃营地、碎石林、林间浅滩、伐木与劈柴、村屋灯火，拖动旋转，滚轮或双指缩放。转屏时，`src/lib/isleCamera.js` 按画幅调整距离，保留手动旋转、平移和相对缩放。新画幅的镜头若触及 3 米或 66 米的限位，转回原画幅时可恢复之前的距离。竖屏也能同时对照两座矿床或观察村屋和铁匠摊。「两岸矿脉」同时展示普通铁矿和带宝石的富铁矿。岩盘后收，近侧留出镐尖落点。「显示采尽状态」收起顶部矿簇，近侧矿晶下沉变暗，岩盘和碎石保留。矿脉和树木状态分别切换。河湾使用固定的水域样本，完整双支流的走向、桥面和碰撞由游戏按地图种子生成。

- `src/lib/isleSurface.ts` 维护两条流线、岸线平滑、湿生植物、河石、尾流纹理和水面着色器。`src/lib/isleOre.ts` 用已发布的 `item_refined_iron.glb` 组合银蓝色矿簇。`src/lib/isleScenery.ts` 维护矿点与岩盘、遮挡岩石、采场颜色、散石和矿车道具。
- [草地花卉清单](src/lib/meadowFlowers.json)按地图选取顺序列出五款单株和两款花丛。「村屋灯火」右窗下展示游戏成品中的浅杏和淡紫花丛。更换花型时在原位置更新名称，在游戏依次运行 `node tools/models/import-isle.mjs` 和 `node tools/models/build-nature.mjs`，按[游戏模型基准](#游戏模型基准)核实差异、登记并更新预览。预览生成器会核对游戏清单和植被包中的花卉节点顺序。
- 在游戏仓库执行 `node tools/models/import-isle.mjs`，再回图鉴执行 `npm run generate:preview -- /游戏仓库绝对路径`。两条命令均可在末尾追加 `--check` 只读核对。河谷预览使用自然模型、营地与核心道具包、木料、工具、地表、铁矿石、宝石原石、精铁矿成品、村屋外观、铁匠和集市道具及两张火光粒子。文件须符合游戏基准和扩展清单；只有预览资源齐全时才显示组合入口。
- 检查 `npm test`、`npm run build`、`npm run extend:verify` 和游戏侧地形与通路测试。核对八个视角、四种天色、采尽、倒树和点火切换，确认改动未写入原始素材目录。来源见[新增素材记录](新增素材记录.md)。

### 村屋灯火与昼夜

组合预览的「黎明」「白昼」「黄昏」「夜晚」按钮固定到同一轮中的第 2.5、22.5、42.5、52.5 分钟。切到「村屋灯火」查看铁匠壁灯、门前的光斑和发光玻璃，再切到「河湾」核对水面天空。游戏由服务器入场时刻驱动，跨时段连续过渡。试听页的「夜风与虫鸣」使用十秒循环。

- `src/lib/valleyClock.ts` 维护四个时段、过渡曲线和日月方向。`valleyLight.ts` 维护日月光、半球光、雾色、水面反射与村窗玻璃。`campEffects.ts` 为营火、村屋和铁匠铺共用一盏无阴影的近距离点光。跨越照明范围和切换时段时保持灯光节点可见，无照明时强度归零，避免改变 Three.js 着色器的光源数量。流畅画质关闭局部照明，保留外窗与火焰的发光效果。
- `scripts/village.mjs` 选用敞开宽窗板和木框玻璃窗。修改后在游戏运行 `node tools/models/build-village.mjs` 和 `node tools/models/import-isle.mjs`。按[游戏模型基准](#游戏模型基准)重新核对和登记，再导入预览。预览包新增村屋外观、铁匠摊位和集市道具。墙体玻璃与铁匠壁灯都复用游戏已加工的模型。
- 两份素材对照表登记每个构件及其反查。运行 `python3 scripts/verify-reference.py /游戏仓库绝对路径`，再运行 `npm run generate:labels` 和 `node scripts/labels.mjs --check`。

### 林木、木料与野外营火

两手分别扣住弯斧柄的两个截面中心，前臂随挥斧方向转动。伐木从右肩斜劈，木墩劈柴从上方落斧。劈柴预览使用游戏里的木墩和木段，单独记忆镜头位置。拖动时间轴到 0.54 秒看举斧，0.82 秒看刃尖命中木段顶面，0.86 秒看木段受击晃动。动作同步命令见下方「采矿素材与双手挥镐」。

「伐木与劈柴」视角可切换倒树、树桩和点火。职业装备中使用 [挥斧伐木](?view=professions&kind=bow&skill=logging_axe) 和 [木墩劈柴](?view=professions&kind=bow&skill=split_wood) 查看六种体型的侧劈、下劈动作。三种工具都由 `miningPose.ts` 驱动，两手与工具一起移动。`forestScene.ts` 维护松树与白桦下段树皮、斧刃接触点、木段和树桩尺寸、支护木、矿镐摆放及倒树。木段从 `道具/工具/Anvil_Log.glb` 分离木材表面，保留 UV 和法线，不修改原件。

`campEffects.ts` 维护营火、火星和局部光。`server/preview-files.js` 只接收两份已登记摘要的 Kenney CC0 成品 `flame_01.png` 和 `spark_04.png`，源文件信息见游戏 `public/effects/manifest.json`。运行下一节的采集导入和上一节的场景同步，再重建并核对预览。伐木、劈柴和倒树声按[七桥之声](#七桥之声)重建。

### 采矿素材与双手挥镐

青铜镐、钢镐和伐木斧按原尺寸的 90% 显示。切换采矿、伐木和木墩劈柴，以半速从侧面看肩胯先发力、膝盖弯曲、双脚保持原位的过程。伐木时留意横砍前的转肩与收肘。劈柴时看斧刃从上方落到木料顶面。三种动作都在每秒的 0.82 秒触碰目标，随后略微回弹。

将时间轴拖到 0.54 秒看提镐、0.69 秒看转肩下挥、0.82 秒看触矿。左手扣住柄尾，右手靠近镐头，两腕随前臂转动。只改握姿和轨迹时，将 `MATERIAL_ROOT` 指向本库的 `material-store`，在游戏根目录执行 `node tools/models/import-mining-pose.mjs`，再加 `--check` 核对动作与清单。模型配方有改动时仍需完整重建。

`src/lib/isleOre.ts` 取近侧矿晶最高点，`miningPose.ts` 在第 820 毫秒将两把镐的刃尖对准同一接触点。`harvestFx.ts` 复用碎片、石粉与火星。到 `?preview=iron-isle` 旋转查看中央矿脉凿击和采空两种状态。四种声音随 `scripts/audio/foley.json` 重建，在音乐与音效页可试听。

「职业装备」中四职业都能切换「青铜镐采矿」和「钢镐采矿」。可用 `?view=professions&kind=bow&skill=pickaxe_steel` 直接预览。采矿时临时隐藏主副手与箭袋，切回原动作后按当前选择恢复。缺少两把镐的成品时隐藏采矿动作。素材浏览可在相应源模型详情打开游戏参照，同源多种配色默认展示配方中的第一种。

`scripts/mining.mjs` 维护原件路径和变体，`src/lib/miningPose.ts` 维护六种身体共用的挥镐和握点。在游戏根目录运行 `node tools/models/build-mining.mjs`，按下节复核基准后执行 `npm run generate:preview -- /游戏仓库` 和 `npm run extend:verify`。游戏的 `models/mining-manifest.json` 记录每个模型、图标、动作与配方的摘要。

### 游戏模型基准

`generated/game-baseline.json` 按游戏相对路径记录当前使用的 312 份 GLB 和 10 份旧路径兼容 GLB。前者包含 12 份本地持械动作。兼容模型仅查摘要。32 份静态发型、黄铜烛台和 27 份采集相关成品由扩展包提供，进入「素材浏览」打开相应素材的「详情」，切换「原始素材」和「游戏成品」。没有对应成品时保留原素材预览。五个盾牌的完整精度握点保存在 `generated/shield-grips.json`。

在图鉴根目录执行日常核对。需要基础库、游戏的持械动作包、职业装配快照和对应的图鉴扩展包。先在游戏仓库根目录用 `npm --prefix tools/models install --no-package-lock` 安装模型工具依赖。最后一步在原始工程齐全的制作机执行，重建当前使用的全部游戏模型并逐字节比对。

请指向可信的游戏仓库。`--check` 与 `--record` 都会调用该仓库的 `tools/models/build-items.mjs`，在游戏的 `test/` 下创建临时目录，从只读基础库的 Pro 版原件独立生成烛台参照，完成后清理。日常核对会重新计算法线差异，即使不传参照文件也能查出校准记录缺失或错误。

```bash
GAME=/root/workspace/default
npm run baseline -- "$GAME" --check
npm run generate:preview -- "$GAME" --check
python3 scripts/verify-reference.py "$GAME"
npm run generate:labels -- --check
(cd "$GAME" && MATERIAL_ORIGINALS=/root/workspace/material-archive-20261213 node tools/models/check-baseline.mjs)
```

**更新基准**会把游戏当前文件的摘要登记为新标准。先检查差异并在两仓同步来源和制作规则，确认需要接受这组游戏成品后再执行。发型有意变更时，先按游戏 README 的「试做和采用新发型」从原始工程生成并预览候选，用 `--accept-hair` 复核并采用。模型变化涉及装备或图标时，先完成[四职业预览](#四职业预览)中的游戏导出。

登记时必须传入未校准的 Pro 版烛台，禁止直接传入游戏成品。脚本逐字节核对传入文件和本次独立生成的参照，随后只提取参照与游戏成品之间的顶点法线差异。参照不一致、模型结构或其他通道不同都会中止，旧基准保持不变。

```bash
GAME=/root/workspace/default
mkdir -p "$GAME/test"
WORK=$(mktemp -d "$GAME/test/baseline.XXXXXXXX")
node "$GAME/tools/models/build-items.mjs" "$PWD/material-store" "$WORK" --candle-reference
npm run baseline -- "$GAME" --record "$WORK/candle-reference.glb"
npm run generate:preview -- "$GAME"
npm run extend:verify
npm run extend:pack
```

重新执行日常核对。同步更新[游戏素材对照表](游戏素材对照表.md)和 [Excel](游戏素材对照表.xlsx)，执行 `npm run generate:labels` 生成搜索索引。`verify-reference.py` 只用 Python 3 标准库，不带参数时比对两份表的目录、数据、筛选范围和跳转目标，传入游戏目录时还会核对装备快照中的名称、男女款模型、服装节点和反查关系。

## 开发验证

项目代码位置和按模块运行测试的方法见 [AGENTS.md](AGENTS.md)。首次使用已附带的动画库时可直接预览。修改动画源码后，按需运行对应生成器。命令会覆盖各自目录的 GLB 和清单。

| 命令 | 输入与输出 |
| --- | --- |
| `npm run extend:verify` | 检查扩展清单和三组文件，详见[制作和更新扩展包](#制作和更新扩展包)。 |
| `npm run lite:verify` | 检查快速预览清单、原件摘要、拆图与动作片段、glTF 结构和 Brotli 解压后的字节。 |
| `npm run verify:preview` | 在已生成快速包的服务上，用 Chromium 限速到 10 Mbps 检查首屏传输、贴图切换、卸装、六种体型与单个模型。传入服务地址可换端口。另用 `npm run verify:preview -- http://127.0.0.1:4173/ --cloud` 验证视频、镜头、时间轴、换装和本地切换。 |
| `npm run verify:ui` | 需要完整预览包和 Playwright Chromium。在运行中的 4173 服务上检查护肩和腰带的独立穿脱与搜索、切换职业系列和军装时试穿七件、动作、职业切换、手机布局、音频和控制台。手机横屏先检查场景入口，再将素材网格首行滚到顶部，核对三行卡片完整可见。可用 `npm run verify:ui -- http://127.0.0.1:4187/` 指定测试服务。 |
| `npm run generate:staff` | 根据六种体型的骨架、施法关键帧和法杖几何，生成 [Staff](generated/animations/Staff/) 下的六份动作 GLB、三款法杖和清单。 |
| `npm run generate:axe` | 读取六种体型和素材库中的配套道具，生成 [TwoHandAxe](generated/animations/TwoHandAxe/) 下的六份动作 GLB 和清单。 |
| `npm run generate:preview -- /游戏仓库绝对路径` | 从游戏导入职业装配表、成品模型、图标、挂点和预览贴图。导出顺序见[四职业预览](#四职业预览)。 |
| `npm test` | 检查索引、搜索、预览权限、GLB 合规性、握持与落脚、服装同步、动作衔接和特效时机。 |
| `npm run build` | 构建浏览器端应用，输出到 `dist/`。 |

完整测试依赖参考素材库和两套生成文件。`npm test` 会读取 `.env` 中的 `MATERIAL_ROOT`，也可以在运行命令时通过同名环境变量临时指定目录。

## 四职业预览

### 对照人物远景网格

在「职业装备」打开「视角与显示设置」，点「远景网格」可查看身体与护甲简化前后的面数。暂停动作后切换可以对照同一姿势，换装、换武器或切换体型仍会按当前装配重新计算。图鉴手动开启便于放大检查，游戏中只有流畅档和自动降档下的非重点远景玩家会自动切换。量化防具在图鉴逐件简化，在游戏合批后仍按同样的分件边界简化。合并网格超过 65,535 个顶点时，游戏保留 32 位索引。大师版防具在各自的量化框中简化，头盔相对误差上限为 0.003，其余六件为 0.004。识别时保留 `Outfit_head` 等七个部位名称。简化后若有受保护的蒙皮点丢失，先锁定邻接顶点重试。仍有缺失时，该件保留游戏档原网格。游戏近看和图鉴默认预览都使用游戏档。

`src/lib/professionLod.js` 按游戏顺序合并已补齐接缝的可见皮肤分区，和服装共用 `src/lib/playerLod.ts`、`playerLodWorker.ts`、`playerLodSimplify.ts`。后台使用 meshoptimizer 1.1.1，许可见 [meshoptimizer](public/licenses/meshoptimizer.txt)。只计算新的三角形索引，保留原顶点、关节、材质、动作和装备挂点。原始模型、成品 GLB 与扩展清单格式保持不变。

修改规则时在游戏仓库运行 `node tools/models/import-player-lod.mjs`，再次加 `--check` 复核。基础库单独存放时设置 `MATERIAL_ROOT` 为基础库路径、`MATERIAL_VIEWER` 为图鉴仓库路径。图鉴运行 `npm run generate:preview -- /游戏仓库绝对路径 --check` 与 `node --test test/profession-preview.test.js`。同步版本的游戏客户端和图鉴应锁定相同版本的 meshoptimizer。

### 男女职业装和军装

进入「职业装备」，展开「六档职业散件」或直接选择军衔套装。可在常规和健壮体型间切换，分别查看成年男款与女款。在「换装」中选中「肩部」或「腰带」后可单独卸下。部分冠饰保留发型，封闭盔面会隐藏脸部。选择「少年」时沿用基础库的原版分件。

| 职业 | 职业装 | 军装 | 女靴跟高 |
| --- | --- | --- | --- |
| 战士 | CW1 至 CW6 | MW1 至 MW7 | 4 厘米 |
| 骑士 | CK1 至 CK6 | MK1 至 MK7 | 5 厘米 |
| 法师 | CM1 至 CM6 | MM1 至 MM7 | 6 厘米 |
| 游侠 | CR1 至 CR6 | MR1 至 MR7 | 3 厘米 |

本地服务启动后，可直接试穿[霜语女款](http://localhost:4173/?view=professions&kind=staff&body=Regular_Female&head=frostwhisper_head&chest=frostwhisper_chest&shoulders=frostwhisper_shoulders&hands=frostwhisper_hands&belt=frostwhisper_belt&legs=frostwhisper_legs&feet=frostwhisper_feet)和[大元帅·逐日女款](http://localhost:4173/?view=professions&kind=bow&body=Regular_Female&head=mil_archer_7_head&chest=mil_archer_7_chest&shoulders=mil_archer_7_shoulders&hands=mil_archer_7_hands&belt=mil_archer_7_belt&legs=mil_archer_7_legs&feet=mil_archer_7_feet)。

[按 ID 查 364 件防具](游戏素材对照表.md#成年防具)或[打开 Excel 筛选表](游戏素材对照表.xlsx)。每个款号对应男、女两份制作文件，后缀分别为 `M` 和 `F`。例如 `scripts/armor/plans/CM2F.json` 记录霜语女款的原画位置、摘要、颜色、剪裁、模型节点和物品对应关系。头盔、胸甲、护肩、手套、腰带、腿甲和靴子各有独立蒙皮。原图和 `.blend` 工程单独归档。

在图鉴「职业装备」的「视角与显示设置」中选「头部特写」可跟随动作看盔体，仍可旋转、平移和缩放。关闭特写会回到进入前的全身视角。可试穿[大元帅·圣裁](http://localhost:4173/?view=professions&kind=shield&body=Regular_Female&head=mil_knight_7_head&chest=mil_knight_7_chest&shoulders=mil_knight_7_shoulders&hands=mil_knight_7_hands&belt=mil_knight_7_belt&legs=mil_knight_7_legs&feet=mil_knight_7_feet)。游戏的背包和军衔套装窗口也可选「近看」。

大师版归档有两个入口。在「打开防具图录.html」选择套装，按 H 看头肩，按 V 比较前后版本，按 1 到 7 检查各部位。打开「打开3D试穿.html」可旋转模型、播放动作、切换精度和逐件穿脱。对照游戏时请选择「游戏」档。每款在 `GLB/` 下另有近景、试穿和远景三个档位。模型在 `Blender/` 按职业、系列和款号归档。

`head.py` 与职业脚本生成头盔和冠饰，`nape.py` 负责后颈。大师版增加龙首护颊、天秤肩饰、霜晶吊坠和兜帽折层等立体结构。面罩闭合时隐藏五官、眉毛与发型，开口款按版型选择露出五官或保留发型。颜料、鎏金与浮雕细节随七个装备节点装卸。工作工程的第二层 UV `UniqueBake` 用于 4096 × 4096 遮蔽图和部位分区图，客户端按游戏档读取颜色、线性材质与法线，避免重复叠加遮蔽。

**背包待机**　在「职业装备」选择标准女性或健壮女性，卸下主手武器，选择「背包环顾」或「背包低头」。可拖动时间轴对照双腿与普通待机的轮廓。`src/lib/armorMotion.ts` 让骨盆和双腿继续循环原站姿，只替换 `spine_01` 及其子骨骼的动作。游戏从同一文件导入规则，只在背包自动待机时启用。按下方防具同步命令导出，再用 `node --test test/profession-preview.test.js` 检查跨循环、拖动和重播。

**成年女性身体**　「职业装备」和游戏内成年女玩家使用同一对适配模型。标准女性按「女性角色-模特比例-腿长修正版.png」拟合正面宽度和垂直比例，健壮女性保留肩背和四肢的体量差异。侧面与背面沿用基础角色的纵深并局部修形。无头饰时，图鉴将游戏默认发型装在 `Hair_female` 上。戴盔后由头饰决定面部与发型的可见性。

- `scripts/armor/figure-sculpt.mjs` 以毫米记录截面变化。先按原始位置建立邻接关系，再对躯干和四肢局部细分。分区共用顶点流，纹理接缝两侧共用几何边。`figure-detail.mjs` 为面部、耳廓和手足补充局部细分，按关节位置塑造脊背和膝部。
- `runway-v3` 延续垂臂站姿下的肩部修形，对齐颈根、肩峰与三角肌外缘，分别给两种体型的腋下留出活动空间。离线采样挥剑、翻滚、换弹等姿势和镜像，按变形后各三角面的有向面积调整上臂、锁骨与上胸权重。接缝两侧使用同一组权重，每点最多受四根骨骼影响。游戏和图鉴直接加载结果。
- 成年女性手型以掌心握点为中心收拢，食指至小指指根间距从 72.54 收至 64.93 毫米。制作时分别调整静止曲面、指骨与逆绑定，保留皮肤贴图和武器挂点。`gloveFit` 仅用于装配手套。`src/lib/armorMotion.ts` 限制空手待机时的弯指幅度，另为持杖右手适配杖柄。游戏端通过 `tools/models/build-armor.mjs` 同步此文件并生成对应摘要。
- 女款护肩在 `src/lib/armorMotion.ts` 中按标准、健壮和少女三种体型及实际网格贴合。少女仍穿按材质选取的普通护肩。`dressProfession` 与游戏共用 `femaleShoulderFit`，只调整穿戴实例的肩部绑定。试穿[少女圆肩甲](http://localhost:4173/?view=professions&kind=shield&body=Teen_Female&shoulders=plate_shoulders_1&chest=plate_chest_1&hands=plate_hands_1)时，可分别摘下胸甲和手甲检查单穿及叠穿。改动后从游戏仓库运行 `node tools/models/build-armor.mjs` 和 `node tools/models/build-armor.mjs --check`，并在这里运行 `node --test test/profession-preview.test.js`。
- `scripts/armor/figure-portrait.mjs` 生成眼球、眉弓、分束睫毛和对应的颜色纹理。两只眼共用虹膜图，眉睫与头发仍可染色。`figure-surface.mjs` 使用游戏 `tools/models` 里的 sharp，根据三维位置将面部颜色、指甲和内衬滚边写入 2048 × 2048 的共用贴图。两款身体含眉眼分别有 50,614 和 51,242 个三角面。
- 成年女性披肩发 `hair/long.glb` 用 `scripts/long-hair.mjs` 细分发束、加十缕细发并生成发丝纹理。沿用 `Hair_female` 挂点。修改后按游戏 `--hair-candidate` 和 `--accept-hair` 流程复核，再更新基准与预览。单独重建身体不会生成发型。
- `scripts/armor/fit-body.mjs` 从游戏的 `characters-v2/human_female_regular.glb` 与 `characters-v2/human_female.glb` 生成身体，重算逆绑定矩阵。每段动作沿用原时长，以每秒 60 个时间间隔为下限，在接地点切换处追加采样。只替换骨盆平移曲线，外部持械动作由 `armorMotion.ts` 适配。
- 已有完整的 `.material-work/armor-v1/` 时，使用 `npm run generate:armor -- --game "$GAME" --bodies-only` 只重建女体并比对既有登记。确认采用新体型时才追加 `--record`。该入口核对基础人物、旧防具、图标、法线和其他制作规则，拒绝同时接受防具变更。随后在游戏执行下文的导出命令和 `export-atlas.mts`，按「游戏模型基准」核对变化，再同步游戏预览。原始人物库保持只读。

在图鉴仓库根目录执行下列命令。初次构建需要完整的「人人大陆·全52套男女防具」目录、大师版归档的「装备图标」目录、Blender 5.3.1、基础库和游戏现有的常规及健壮女性身体。原图根目录的两级分类为职业装或军装、职业，下一层为套名。无需将画稿复制到素材库。

```bash
VIEWER="$PWD"
GAME=/path/to/renrenmmo
ART=/path/to/人人大陆·全52套男女防具
BOOK=/path/to/人人大陆·防具大师版
export BLENDER_BIN=/path/to/blender
npm run generate:armor -- --game "$GAME" --art "$ART" --icons "$BOOK/装备图标"
npm run generate:armor -- --game "$GAME" --art "$ART" --check
(cd "$GAME" && MATERIAL_VIEWER="$VIEWER" node tools/models/build-armor.mjs)
(cd "$GAME" && MATERIAL_VIEWER="$VIEWER" node tools/models/build-armor.mjs --check)
(cd "$GAME" && MATERIAL_VIEWER="$VIEWER" node tools/models/import-player-lod.mjs)
(cd "$GAME" && MATERIAL_VIEWER="$VIEWER" node tools/models/import-player-lod.mjs --check)
```

生成器在 `.material-work/armor-v1/` 按 SHA-256 保存 104 个制作源 GLB、两款成年女体、共用法线和 364 张共用图标。单款源保留 65 骨绑定、两张原画、2304 × 2304 纹样与 1152 × 1152 线性材质。游戏的 `tools/models/armor-master.cjs` 负责分档压缩。图鉴仅通过 `server/armor-files.js` 和 `server/preview-files.js` 的白名单读取游戏预览成品。工作库、原画和 Blender 工程不通过素材接口提供。

日常重建核对 `generated/armor-v1.json` 中的 `master-v3` 登记。已同步的游戏库也可提供图标，此时可省略 `--icons`。无原画时可用 `--game "$GAME" --check` 核对配方、基础人物和工作库。更改原图、版型或骨架后，先在制作机核对七部位的正侧背面及动作，再用完整输入和 `--record` 显式登记。登记时必须指定 `--icons`。重新生成游戏包后按[游戏模型基准](#游戏模型基准)和[素材同步与验收](#素材同步与验收)刷新基准、预览与索引。

可在独立目录重做某一件工程。下例生成霜语女款，目录应为空。

```bash
"$BLENDER_BIN" --background --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/armor/forge.py -- "$ART" /path/to/blend-output /path/to/raw-output CM2F
```

以下命令在隔离的 Blender 后台进程中回读已保存的单款工程，复核骨架、七件网格、蒙皮和打包贴图。工具用 `scripts/armor/from-blend.py` 重建制作源，再逐字节核对归档的近景档、游戏档、客户端文件和共用图标。

```bash
(cd "$GAME" && MATERIAL_VIEWER="$VIEWER" node tools/models/armor-from-blend.mjs --check --archive "$BOOK")
```

用 `--key CM2F --blend /path/to/试改副本.blend --output /path/to/新目录` 替代 `--check --archive "$BOOK"` 可试改本版单款。导出的「试穿」目录使用近景精度，「客户端」目录使用游戏精度。可在离线试穿的「试改对照」中载入对应 GLB。改变轮廓后须在制作工程中更新独占 UV 和烘焙贴图。正式采用前，将修改写回制作规则并重新验收。

### 装配与同步

在[游侠跑射](http://localhost:4173/?view=professions&kind=bow&skill=runShot)中选择站立、前跑、后退、左移或右移射击。点击「松弦帧」暂停并定位到发射点，疾风连射可反复点击查看三次松弦。可用 0.25 倍速或逐帧按钮检查。预览使用原地步态和近距离示意目标，拖动播放进度时仍从对应松弦帧的握点画出弹道。

`src/lib/professionPose.ts` 提供手持副本挂点 `BowRelease`、各动作松弦时刻及飞行时长，随职业动作同步到游戏。修改后按照下文重建、导入预览并核对摘要。

[职业装备](http://localhost:4173/?view=professions)按职业独立记住体型、装备、动作、播放进度与视角。首次进入穿一阶职业散件并拿上初始装备。选择军衔套装或职业散件系列可以一次试穿七件防具，保留原有主手和副手。护肩和腰带也能独立更换或卸下。右侧「换装」按物品 ID 展示图标、名称、品质、等级和军衔要求。图鉴可自由预览任意军衔。选择其他武器后，动作列表会随之更新。

| 职业 | 游戏 ID | 初始搭配 | 可试穿 |
| --- | --- | --- | ---: |
| [战士](http://localhost:4173/?view=professions&kind=mail) | `adventurer` | 拓荒者锁甲、巡路短剑 | 154 |
| [骑士](http://localhost:4173/?view=professions&kind=shield) | `knight` | 见习骑士板甲、见习佩剑、橡木圆盾 | 147 |
| [法师](http://localhost:4173/?view=professions&kind=staff) | `mage` | 初星布甲、初星法杖 | 132 |
| [游侠](http://localhost:4173/?view=professions&kind=bow) | `archer` | 林地猎人皮甲、白蜡短弓、箭袋 | 147 |

[试穿女法师护肩与腰带](http://localhost:4173/?view=professions&kind=staff&body=Regular_Female&shoulders=cloth_shoulders_4&belt=cloth_belt_4)。每种材质提供 1、5、15、20、25、30 级常规款，还有六阶职业散件、七档军装和[巨龙传奇款](http://localhost:4173/?view=professions&kind=staff&body=Regular_Female&shoulders=dragon_cloth_shoulders&belt=dragon_cloth_belt)。使用原版分件时，布甲借用游侠肩甲，女法师使用按体型适配的男款腰带。皮甲和布甲按原始节点拆分衣身与腰带，锁甲按内衬连通片分出腰带和扣环，板甲腰带取自同一内衬并调整尺寸。

`scripts/outfit-catalog.json` 维护来源、款式及染色，`scripts/outfit-parts.mjs` 维护拆分与贴合，锁甲来源见 `scripts/professions.mjs`。在游戏中按顺序运行 `build-outfits.mjs`、`build-professions.mjs`、`build-wolf-guard.mjs` 和 `build-armor.mjs`，再按下文导出装配表并导入。原件可能在同一款式下生成胸部和腰带两个节点，搜索索引须保留完整的节点列表。刷新对照表后运行 `npm run generate:labels`，再用 `node --test test/outfit-parts.test.js test/profession-preview.test.js test/material-api.test.js` 核对。

[试穿银狼卫](http://localhost:4173/?view=professions&kind=mail&body=Regular_Male&head=wolf_guard_head&shoulders=wolf_guard_shoulders&chest=wolf_guard_chest&hands=wolf_guard_hands&belt=wolf_guard_belt&legs=wolf_guard_legs&feet=wolf_guard_feet)。选择战士，点击「银狼卫 · 七件战士锁甲 · 15 级」替换七个防具位，保留当前武器。点右侧部位可单换或卸下。游戏内从 15–19 级怪物获取，最高伤害贡献者为战士时，普通怪有 2% 几率掉一件，精锐为 5%。七个部位各自掉落。胸甲保留披风，W03 左右肩甲合为一个护肩，W05 腰带单独装备。每件都不计入军装效果。

确认稿在 `generated/wolf-guard/male_wolf_guard.glb`。`scripts/wolf-guard.mjs` 统一调整战盔、护颏和全身甲片的贴合度，并生成披风形态键。[提剑跑动时](http://127.0.0.1:4173/?view=professions&kind=mail&body=Regular_Male&head=wolf_guard_head&shoulders=wolf_guard_shoulders&chest=wolf_guard_chest&hands=wolf_guard_hands&belt=wolf_guard_belt&legs=wolf_guard_legs&feet=wolf_guard_feet&mainHand=blade_4&skill=Blade_1H_Run)，`src/lib/wolfMantle.ts` 按步态控制披风的后扬、波纹和左右摆动。[双手斧跳起竖劈](http://127.0.0.1:4173/?view=professions&kind=mail&body=Regular_Male&head=wolf_guard_head&shoulders=wolf_guard_shoulders&chest=wolf_guard_chest&hands=wolf_guard_hands&belt=wolf_guard_belt&legs=wolf_guard_legs&feet=wolf_guard_feet&mainHand=axe_4&skill=Axe_2H_JumpChop)时，披风在起跳前开始向后展开，收腿时让开后靴，下劈后逐渐收回。可暂停并拖动时间轴到 0.60 至 0.70 秒，从侧面观察。游戏的普通跳跃沿用同一脚本，按起跳、腾空和落地三段播放。运行 `npm run generate:wolf-guard` 在 `.material-work/wolf-guard/parts/` 写出七件全精度模型，使用 `-- --check` 逐件核对。游戏通过 `tools/models/build-wolf-guard.mjs` 复用同一分件规则，压缩网格、贴图并从模型生成七枚图标。游戏导出图鉴清单后按下文更新预览包。详见[新增素材记录](新增素材记录.md)。

每个职业可试穿六种体型、六阶职业散件和七套军装。四职业共用五件拾荒者防具，去重后共 565 件装备，含四职业的 20、25、30 级普通护肩与腰带和巨龙专属传奇款。[军用钢锭](游戏素材对照表.md#背包道具)可以单独开关，不占用装备位。复制的链接包含当前职业、体型、动作和各槽位的物品 ID。原有的性别、弓阶位和技能参数仍可用，例如[女游侠使用裂隙追风弓连射](http://localhost:4173/?view=professions&kind=bow&sex=female&tier=7&skill=flurry)。旧版战士持物示例对应游戏同类装备，原始动作道具仍在人物搭配里预览。关联音效打开后需手动试听。

游戏离线导出使用已安装的 pnpm 工作区依赖和 `tools/models` 依赖。装备快照由游戏的物品、职业、套装、图标和穿戴逻辑生成。图鉴核对发布文件摘要，按固定白名单核对装配表中的 171 个模型与 422 张图标。连同静态发型和其他场景预览，共将 239 项模型与参照、472 张图片和 `equipment.json` 写入本机 `material-store-extend/game-preview/`。预览服务不挂载游戏目录。缺少完整包时仍可自由搭配原始人物与服装，普通手持只提供有挂点数据的装备。

成年男女军装保留画稿配色和专用图标，材质仍携带光效所需的军衔档位。基础款军装的底色、镶边、图标滤镜和钢锭颜色由 `src/lib/militaryStyles.ts` 维护。`militaryFabric.ts` 按部位在蒙皮前生成织纹与肩章，图鉴按游戏导出的 `countsForSet` 标记只计算头、胸、手、腿、足，`militaryGlow.ts` 按这五个部位中的第二高军装档位展示边缘、粒子与光环。七档依次为铁灰、青铜、银蓝、紫银、赤金、白金、黑金。大元帅的五个计件部位穿齐后可见金粒和双环，单独换掉护肩或腰带仍保留原有光效。

设置 `GAME` 为游戏仓库的绝对路径。在图鉴根目录执行下列步骤。修改军装先导入共用材料代码，修改模型或接缝先重建职业素材。仅改物品数值时可从导出装备快照开始。预览包替换后，已运行的本地服务需重新扫描目录或重启，避免沿用旧文件索引。

```bash
VIEWER="$PWD"
(cd "$GAME" && MATERIAL_VIEWER="$VIEWER" node tools/models/import-military.mjs)
(cd "$GAME" && MATERIAL_VIEWER="$VIEWER" node tools/models/import-military.mjs --check)
(cd "$GAME" && MATERIAL_VIEWER="$VIEWER" node tools/models/build-professions.mjs)
(cd "$GAME" && MATERIAL_VIEWER="$VIEWER" node tools/models/build-professions.mjs --check)
(cd "$GAME" && MATERIAL_VIEWER="$VIEWER" node tools/models/build-armor.mjs --check)
(cd "$GAME" && pnpm --filter @mmo/server exec tsx ../../tools/models/export-atlas.mts)
(cd "$GAME" && pnpm --filter @mmo/server exec tsx ../../tools/models/export-atlas.mts --check)
npm run generate:preview -- "$GAME"
npm run generate:preview -- "$GAME" --check
node --test test/profession-preview.test.js test/material-api.test.js test/character-fit.test.js
```

若还更新了音效，请按音频章节准备首次构建和 Python 依赖，再执行以下命令。

```bash
python3 scripts/audio/build.py --foley
(cd "$GAME" && node tools/models/build-audio.mjs)
python3 scripts/audio/verify.py
python3 scripts/audio/preview.py --game "$GAME"
(cd "$GAME" && node tools/models/build-audio.mjs --check)
```

重新扫描或重启图鉴服务后，从音乐与音效页搜索「弓弦回响」。试听包来自游戏的同一合成器。当前目录包含 103 条试听轨。动作及声音核验范围见[新增素材记录](新增素材记录.md)。

### 自然世界预览

打开 `?preview=iron-isle` 选择「林间浅滩」。树种、湿度、树冠、风与近水倒影由 `src/lib/ecology.ts` 和 `isleSurface.ts` 维护。游戏执行 `node tools/models/import-isle.mjs` 同步，再加 `--check` 核对。运行 `npm run generate:preview -- /游戏仓库绝对路径` 导入经过基准校验的自然树木，追加 `--check` 检查。固定河湾为预览用地形，预览不写入原始素材。
