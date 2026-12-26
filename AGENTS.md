# 仓库开发指南

本仓库是「材质图鉴」，用 React、Three.js 和 Vite 实现素材只读预览、角色搭配和动作播放。面向用户的界面与文档使用简体中文。安装、部署和游戏接入示例见 [README.md](README.md)。

## 按任务查找代码

| 任务 | 入口 | 需要一起检查的内容 |
| --- | --- | --- |
| 建库、转换和验证 | `scripts/materials/store.mjs` | `clean.mjs`、`catalog.mjs`、`glb.mjs`、`legacy.mjs`、`blender.py`、`verify.mjs` |
| 扩展包迁移、生成和校验 | `scripts/extend.mjs`、`scripts/extension-output.mjs` | `server/extension.js`、`server/thumbnails.js`、`server/audio-preview.js`、`scripts/pack-extension.py`、`test/extension.test.js` |
| 素材扫描、筛选、访问控制 | `server/material-api.js` | `vite.config.js`、`test/material-api.test.js` |
| 人物搭配、动作选择、链接参数 | `src/App.jsx` | `src/lib/assets.js`、`src/styles.css` |
| 模型加载、镜头、播放和资源释放 | `src/ViewerStage.jsx` | `src/lib/costume.js` 同步衣服与身体骨骼 |
| 二代北二桥器械 | `src/lib/siegeModels.ts` | `src/SiegePreview.jsx`、`src/siege.css`、`scripts/import-preview.mjs`、`test/siege.test.js` |
| 铁心洲与水流 | `src/lib/isleSurface.ts`、`isleOre.ts`、`harvestFx.ts`、`miningPose.ts`、`forestScene.ts`、`campEffects.ts`、`isleScenery.ts` | `src/IslePreview.jsx`、`src/lib/isleCamera.js`、`test/isle.test.js` |
| 游戏效果、皮肤与持盾 | `scripts/import-preview.mjs`、`src/lib/gamePreview.js`、`src/lib/characterFit.js` | `server/characters.js`、`server/preview-files.js`、`generated/shield-grips.json` |
| 游戏字体 | `scripts/fonts/` | 来源、OFL 授权和字形裁剪规则，游戏传入用字，图鉴在 `.material-work/fonts/` 缓存并生成预览 |
| 离线音乐与音效 | `scripts/audio/` | `sources.json`、总谱、音效生成、试听和游戏的 `build-audio.mjs` |
| 地表与脚印 | `scripts/ground.mjs`、`src/lib/groundSurface.js`、`src/lib/groundPreview.js` | 游戏侧 `build-ground.mjs` 导出后再同步预览，两个脚本都支持只读的 `--check` |
| 跑步节奏、横移和斜跑 | `src/lib/runGaits.json`、`src/lib/stridePose.ts`、`scripts/bake-gaits.mjs` | `generated/side-steps.json`、`src/lib/gameGait.js`、游戏身体导出 |
| 怪物移动动画 | `src/lib/creatureGait.ts`、`src/ViewerStage.jsx` | `test/creature-gait.test.js`、游戏 `node tools/models/import-creature-gait.mjs` 和 `entityAnimation.test.ts` 的实物走跑、停包与弹跳检查 |
| 双手持物 | `scripts/axe/`、`scripts/bake-axe.mjs` | `src/lib/axe.js`、`src/lib/combat.js`、`src/lib/stump.js` |
| 法师施法 | `scripts/staff/`、`scripts/bake-staff.mjs` | `src/lib/staff.js`、`src/lib/magic.js` |
| 共用骨架、插值和 GLB 编码 | `scripts/rig.mjs`、`scripts/animation.mjs` | 两套动作的生成结果与对应测试 |

沿用仓库的 ES 模块和 React 函数组件写法。浏览器代码放在 `src/`，文件系统操作留在 `server/` 或 `scripts/`。沿用 npm 和 `package-lock.json`。

## 素材与预览

- `MATERIAL_ROOT` 是唯一的素材源配置，默认路径为项目下的 `material-store/`。服务、动作生成器、离线工具和测试都通过 `server/material-paths.js` 的 `getMaterialRoot()` 解析路径。将素材视为只读输入，不要在服务启动时执行转换。不要把素材复制到 `public/`、`dist/` 或 Git 中。
- `npm run materials:scan` 和 `npm run materials:verify` 分别扫描和校验当前库。已整理的库执行转换和整理命令时只校验。首次从外部工程建库时，单次命令通过 `MATERIAL_ROOT=/path/to/originals npm run materials:convert` 指定独立的原始输入，输出到项目下的 `material-store/`。第一版 GLB 库可用 `npm run materials:clean` 升级。调整目录映射时同步检查 `scripts/materials/clean.mjs`、搭配配置和共享贴图引用。
- `material-store-extend/` 固定在项目根目录，与原库分开。只收录 `game-preview/`、`audio/`、`thumbnails/` 和 `manifest.json`，由 Git 忽略。生成器按组更新摘要，缩略图用原库相对路径和模型 SHA-256 命名。旧目录仅供 `npm run extend:prepare` 迁移。扩展清单不能扩大预览白名单，缺包时保留原素材模式。动作 GLB、持盾和横移数据继续在 Git 的 `generated/` 维护。
- `vite.config.js` 在导入服务插件前加载环境变量。`server/material-api.js` 在模块初始化时扫描目录，开发、构建、预览和测试都需要能读取该目录。修改根路径后重启服务。`.manifest.json`、`.preview/`、`.material-work/`、`material-store-extend/` 和资源压缩包不对外提供静态访问。目录内容变化可用「重新扫描素材目录」更新索引。
- 前端使用 `assetUrl(path)` 逐段编码目录相对路径。新增格式时一起检查服务端分类、预览映射、MIME、前端筛选和加载器。保留索引匹配、路径边界检查、只读方法和预览限制，不添加下载入口。
- 项目生成的 GLB 通过 `config.axeLibrary` 和 `config.staffLibrary` 公布。保持 `@animations/` 路径的文件允许列表，避免把整个生成目录作为静态目录暴露。保持 Vite 开发和预览服务的域名配置一致。
- `npm run generate:preview -- /游戏仓库绝对路径` 仅离线读取《人人大陆》发布的衍生数据。持盾手型和五款盾牌的握点由游戏模型导入，维护生成的 JSON，勿在查看器手调坐标。42 张角色贴图和 6 张地表贴图由 Git 忽略，服务分别通过 `config.gamePreview`、`config.groundPreview` 和 `@preview/` 白名单开放完整包。保留缺包时的原材质预览，不能将游戏仓库挂载到服务。
- 生境遮罩、林下色彩、植被和风的维护源为 `src/lib/ecology.ts`，草地花卉顺序由 `src/lib/meadowFlowers.json` 维护。铁心洲预览使用同一份规则。新增场景规则需同时登记游戏导入和预览校验。
- 林场的斧头、原木和木柴来自 `scripts/mining.mjs`。游戏 `build-mining.mjs` 导入工具和姿势，`import-isle.mjs` 导入树木、木料、火光和粒子。图鉴火光贴图只接收 `campParticles` 的两个文件名及摘要。核对六种体型的侧劈与下劈、树皮与木墩落点、点火与熄灭和图鉴的林场预览。
- `src/lib/valleyClock.ts`、`valleyLight.ts` 维护昼夜曲线、光色和外墙玻璃，`campEffects.ts` 维护村屋、摊位和火塘的局部光。游戏用 `import-isle.mjs` 同步，图鉴按同一规则展示四个时段。村窗构件统一在 `scripts/village.mjs` 定义。改动后从游戏重建村屋、更新模型基准与预览，核对素材对照表、建筑清单和双向索引，检查夜景、入屋及流畅画质。试听「夜风与虫鸣」使用 `scripts/audio/effects.py` 中的独立随机序列。
- 二代防御塔、路障、弩车、投石车和攻城锤的模型、动作和弹道在 `src/lib/siegeModels.ts` 维护。二代运行 `node tools/models/import-siege.mjs` 导入，再加 `--check` 核对。图鉴 `?preview=siege` 和二代 `PREVIEW_SIEGE=1 pnpm preview` 同步检查两岸配色、弹道与活动部件。保留一代和旧版二代的预览校验入口。
- 铁心洲的河岸、尾流、矿石造型、散石和道具布点在本库维护。两岸岩盘与顶部矿晶共用 `isleOre.ts` 的 `veinBed`，预览同时验证普通铁矿和富铁矿的近侧矿层。游戏用 `node tools/models/import-isle.mjs` 导入，`--check` 核对。图鉴 `?preview=iron-isle` 仅读取扩展包白名单中的预览模型和地表，入口受 `config.islePreview` 控制。
- 切换材质保持镜头和动作帧，卸装或切换画质时取消过期贴图并释放副本。健壮体型没有独立头部，保留自己的全身骨架。只剔除已穿戴部件覆盖的三角形。持盾仅覆盖左手手指，动画更新后同步衣服骨骼。
- [游戏模型基准](README.md#游戏模型基准)的日常核对使用 `npm run baseline -- /游戏仓库 --check`。核对和登记都会执行所指游戏仓库的 `build-items.mjs` 独立生成烛台参照。仅在已确认游戏成品变更并同步可重建来源后显式 `--record`，传入的未校准参照须与独立生成结果一致。
- 发型变更先在游戏仓库用 `--hair-candidate` 试做，确认后用 `--accept-hair` 复核并采用，再更新图鉴基准和预览。游戏发型和烛台预览随扩展包分发，不能替换只读原件。更新两份对照表后核对 `python3 scripts/verify-reference.py /游戏仓库` 并重建搜索索引。

## 与《人人大陆》同步的强制约定

- 每次新增、修改、替换或删除素材，都在根目录的[新增素材记录](新增素材记录.md)中按日期倒序登记来源、改动内容、产物路径、重建方式和预览入口。按[版权协议](版权协议.md)区分第三方原版、原创素材、修改素材和独创性汇编。写明两仓同步与验收结果，未核实项标记为待同步或待验证。
- 凡游戏需求导致音乐、音效、模型、骨骼、动作、材质、贴图、装备挂点或握姿新增、替换、修改或移除，都必须在同一任务中同步本仓库和游戏仓库。修改本库中游戏已使用的素材时也要同步游戏。仅修改查看器界面或游戏玩法、数值且不影响素材时免同步。
- 原始素材保留在只读的 `material-store/`。在本仓库维护改进版的可重建数据、生成规则和预览。游戏负责运行时适配、压缩和加载。游戏侧先行的修正必须回写，已有导入工具不支持时补齐对应流程与验证，不能只在游戏里留一份修正或靠手调两份参数维持一致。
- 提交前按[素材同步与验收](README.md#素材同步与验收)核对两个仓库的输入、产物与实际画面。交付时说明两边变更、生成和验证结果。缺少另一仓库、检查被跳过或仍有不一致时，列出待同步、待验证项，不能把该素材改动标记为已完成或可发布。

## 音乐与音效制作

调整在线试听曲目时，同步检查 `scripts/extension-output.mjs` 中的必备曲目。游戏合成声从 `foley.json` 的 `layers` 读取，导出和打包都要核对文件名。

[七桥之声](README.md#七桥之声)的外部音频输入按 `scripts/audio/sources.json` 获取并校验。缓存、分段与离线试听包只写入 `.material-work/audio/`。带 `--game` 的导出另将 `catalog.json` 及登记的 MP3、WAV 发布到 `material-store-extend/audio/`。不改 3D 原库，不经静态服务公开工作目录。在本库维护总谱、音色和试听页，游戏侧只同步发布文件，不能手改 MP3 或偏移表。原版近战与金币配方、脚步混音以 `scripts/audio/foley.json` 为准，不要把同名近战或金币采样打入游戏图集。`layers.coin` 的两次碰响由游戏的 `clink` 展开。同步后运行 `python scripts/audio/preview.py --game /游戏仓库绝对路径` 核对合成声与跑步试听。验收时区分自动指标、浏览器实际播放记录和主观听感。

倒地声用 `scripts/audio/falls.py` 的独立随机序列制作，七类普通怪物和其他玩家各三段，巨龙两段。其他玩家使用 `otherPlayerDeath`，本人保留游戏合成的 `playerDeath`。增益、触地时间、提前量、胜利短曲延迟和备用音色在 `foley.json` 的 `falls` 中维护。改动后核对 `verify.py` 的时长、波形、触地重音和游戏侧动作测试，重新生成两条试听选段。校验成品不能加载会打开原始采样包的制作代码。修改音频制作依赖后用 `python -B test/test_audio_verify.py` 核对无原始采样时的校验流程。

## 动作开发

- 在 `poses.mjs` 修改关键帧、循环和事件，在对应的 `rig.mjs` 调整姿势约束。双手道具映射在 `scripts/axe/props.mjs`，法杖几何在 `scripts/staff/models.mjs`。新增法杖时同步检查服务端接受的文件名。
- 修改生成逻辑后运行对应的 `npm run generate:axe` 或 `npm run generate:staff`。共用骨架或编码逻辑变化时检查两套输出。生成器会覆盖 `generated/animations/` 下对应子目录的 GLB 和 `manifest.json`，将受影响的生成物与源码一起维护。
- 体型清单由 `server/characters.js` 统一提供。保持六种体型的骨骼名称、挂点和片段名称与播放器一致。事件秒数用帧号除以 `fps`，采样密度由 `sampleRate` 描述。法师预览按 `actions[].sequence` 组合片段，检查循环首尾、跨段事件和收势衔接。
- 单手持斧 `Axe_1H_*` 复用 `动作/UAL1.glb`，每段独立从绑定姿势计算比例。右掌保持双手动作的同一接触点，左臂与手指保留原动作。游戏只提取右臂和挂点轨道，不能在两边重复调整手型。跑动关键帧按侧向偏移、摆角、屈肘角和道具俯仰角编排，烘焙时按实际臂长计算腕高。横移、后退按各自步态生成右臂轨道，清单的 `source` 对应游戏的 `axeCarry.json`，`groundFrame` 用于校准脚掌落地。坐下、起身分别对齐坐姿、待机循环，不能标为攻击事件。检查手掌、柄尾与腿甲的间隙。
- 双手持斧跑动 `Axe_2H_Run*` 和游戏 `axeGuard.json` 对应，前跑、左转、右转、左移、右移、后退各用自己的 `Jog_*` 步态。保留骨盆和腿部，双掌沿用双手握点。验证肩背随落地起伏、左右换肩、握柄及双腿间隙。换握时抬肘的局部旋转在 `scripts/axe/poses.mjs` 维护，由生成器写入 `AxeSocket` 的 `extras.gripArc`，游戏混合时读取。
- 锁敌斜跑姿势由 `src/lib/stridePose.ts` 维护，游戏导入身体时同步。预览只在「游戏效果」跑步片段渲染时偏转下身，同步服装，随后恢复原姿势。单手持斧斜跑时右臂略向外展，查看器根节点上的握点要跟随右手。检查暂停切换、握点、腿甲间隙和还原。
- `Staff_Run` 独立播放全身跑步循环。调整时检查左右脚着地事件、脚掌支撑阶段的速度、前跑与移动施法的步伐衔接。首帧处于腾空阶段，预览按着地帧校准地面高度。
- 播放、服装同步、目标反应和特效使用同一时间轴。暂停换道具时保留当前姿势，退出自定义动作后恢复原装备。切换模型时忽略过期的异步加载结果，释放几何体、材质和已无引用的贴图。

## 验证改动

在仓库根目录使用 Node.js 24 和 `npm ci` 可复现当前开发环境。按改动范围选择检查。

| 范围 | 命令 |
| --- | --- |
| 游戏字体 | 在游戏仓库运行 `pnpm fonts:build` 和 `pnpm fonts:verify`，核对离线预览及授权。见 [游戏网页字体](README.md#游戏网页字体) |
| 音频制作 | `python scripts/audio/verify.py`、`python scripts/audio/preview.py`，再在游戏侧运行 `node tools/models/build-audio.mjs --check` |
| 素材库完整性 | `npm run materials:verify` |
| 扩展包完整性 | `npm run extend:verify`，打包用 `npm run extend:pack` |
| 目录索引与预览权限 | `node --test test/material-api.test.js test/extension.test.js test/audio-preview.test.js` |
| 跑步节奏、横移和斜跑 | `npm run generate:gaits -- --check`、`node --test test/game-gait.test.js test/axe-animation.test.js` |
| 双手持物 | `node --test test/axe-animation.test.js` |
| 法师施法 | `node --test test/staff-animation.test.js` |
| 持盾、分件换装和游戏材质 | `node --test test/character-fit.test.js test/game-preview.test.js` |
| 全部回归测试 | `npm test` |
| 前端构建 | `npm run build` |

测试依赖完整的参考素材库和已生成的 GLB。`npm test` 自动读取 `.env` 的 `MATERIAL_ROOT`，系统环境变量优先。若缺少素材，说明受影响的检查，保留已有断言。

涉及画面或交互时，在浏览器检查实际渲染。默认端口为 4173，已有预览服务运行时可用 `npm run dev -- --port 4187` 单独调试。根据改动检查 GLB 加载、换装、暂停换道具、重播、切回通用动作，以及浏览器控制台和失败请求。Node 测试覆盖骨骼和时间轴，着色器显示与镜头取景需在浏览器确认。

### 四职业装配

- 九个装备位中，肩部和腰带独立，军装与职业系列覆盖七件防具。计件与光效读取游戏导出的 `countsForSet`，只看头、胸、手、腿、足。游戏的 `outfitCatalog.json` 由图鉴 `scripts/outfit-catalog.json` 导入。普通服装拆分与贴合维护在 `scripts/outfit-parts.mjs`，银狼卫维护在 `scripts/wolf-guard.mjs`。同一原件可能同时提供胸甲与腰带，更新搜索索引时保留每款的全部节点。用 `node --test test/outfit-parts.test.js test/wolf-guard.test.js test/profession-preview.test.js` 检查分件、蒙皮与六种体型。

- 人物远景的共享规则在 `src/lib/playerLod*.ts`，游戏通过 `node tools/models/import-player-lod.mjs` 导入。保留穿戴边界、关节和原顶点，Worker 返回的结果只供当前装配选取。用 `node --test test/profession-preview.test.js` 和职业装备「远景网格」开关核对暂停、切换及卸载。更换 meshoptimizer 时同步两仓的依赖和许可说明。

- `src/lib/militaryStyles.ts`、`militaryFabric.ts` 和 `militaryGlow.ts` 统一维护军装与钢锭表现。修改后在游戏根目录运行 `node tools/models/import-military.mjs` 和 `--check`，按 README 导出第 2 版装配表后重新导入预览。六阶职业散件不触发荣誉光效，七档军装以同职业五个计件部位中的第二高档位决定光效，拾荒者单独处理。

职业预览的文件白名单在 `server/preview-files.js`。导入时核对 `scripts/professions.mjs`、`src/lib/professionPose.ts`、原素材和游戏发布包的摘要。不要让模型清单控制下载路径。动作在素材库维护，由游戏的 `build-professions.mjs` 导入。新增本地合成声需同步 `foley.json`、校验和试听索引，执行 [四职业预览](README.md#四职业预览) 的双向校验。
