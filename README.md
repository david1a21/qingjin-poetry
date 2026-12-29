# 青衿诗卷 · Qingjin Poetry Scroll

> 戴在手腕上的高中古诗文随身册 —— **小米手环 / Redmi Watch（Vela 快应用）+ Android 手机联动 App**  
> 61 篇统编高中古诗文 · 1,149 条逐句分析 · 译文 / 注释 / 赏析齐全 · 正式包仅 **195.1 KB**

[![License: MIT](https://img.shields.io/badge/Code%20License-MIT-blue.svg)](LICENSE)
[![Content: CC BY-NC-SA 4.0](https://img.shields.io/badge/Content-CC%20BY--NC--SA%204.0-lightgrey.svg)](CONTENT-LICENSE.md)
[![Platform: Vela + Android](https://img.shields.io/badge/Platform-Vela%20%2B%20Android-orange.svg)](#技术架构)
[![RPK Size](https://img.shields.io/badge/RPK-195.1%20KB-brightgreen.svg)](#-性能与体积优化)

<p align="center">
  <img src="docs/screenshots/open-poem.png" width="300" alt="从文言文列表打开《师说》" />
</p>

---

## ✨ 项目亮点

- **内容全**：收录 44 篇高中古诗词 + 17 篇统编高中文言文，共 **61 篇**；每篇包含原文、译文、注释、赏析、逐句分析五大板块，逐句分析共 **1,149 条**（古诗词 606 + 文言文 543）。
- **分析真**：逐句分析不止翻译复述，而是点明句意后补充 **手法 / 修辞 / 句式、关键词效果、情感态度、结构作用**。17 篇文言文 543 条分析全部按此标准重写。
- **为小屏重做**：针对 Redmi Watch 5 的 **432×514 圆角方屏** 精细调校，原文 28px、其余正文 24px，五个大标签 76×56，按钮最大 400×60，避开圆角与边缘误触区。
- **多设备自适应**：通过 `device.getInfo()` 读取实际屏幕宽高与 DPR，运行时计算宽屏 / 中屏手环 / 胶囊手环三档布局并用内联样式下发（**不依赖部分手环不支持的 CSS media query**），覆盖小米手环 8 Pro / 9 / 9 Pro / 10、Redmi Watch 4 等常见 Vela 手环。
- **为流畅重做**：首页列表宽 / 中 / 窄屏每页 12 / 10 / 8 篇；详情页拆成 4 个分卷 + 按屏分页渲染，单页节点极少，长文如《孔雀东南飞》也能顺滑翻阅。
- **体积小**：完整内容 + 全部代码打进一个 **199,827 字节（≈195.1 KB）** 的 RPK，经 zopfli 重压缩 + 官方重签；多设备适配新增代码通过把布局 / 数据层上移到 `app.ux` 共享抵消了大部分体积增长。
- **可扩展**：配套 Android 手机 App，可新建 / 编辑 / 导入 `.txt`、`.json`、`.qj` 自定义篇目，通过小米穿戴 SDK 互联通道下发到手表，离线可用。
- **零联网依赖**：所有内容内置在包内，无需网络即可阅读。

## 📸 界面预览

| 首页（61 篇 + 今日一读） | 分类面板（11 类） | 文言文 17 篇 |
| :---: | :---: | :---: |
| ![首页](docs/screenshots/home.png) | ![分类面板](docs/screenshots/category-sheet.png) | ![文言文列表](docs/screenshots/wen-list.png) |

| 详情页五大标签 | 译文（大字号） | 逐句分析（新版） |
| :---: | :---: | :---: |
| ![详情页](docs/screenshots/detail-tabs.png) | ![译文](docs/screenshots/translation.png) | ![句析](docs/screenshots/sentence-analysis.png) |

| 逐句分析（翻页） | 手机端 · 我的篇目 | 手机端 · 新建 / 编辑 |
| :---: | :---: | :---: |
| ![句析分页](docs/screenshots/sentence-analysis-page2.png) | ![手机篇目](docs/screenshots/phone-library.png) | ![手机编辑](docs/screenshots/phone-editor.png) |

<p align="center">
  <img src="docs/screenshots/phone-analysis.png" width="280" alt="手机端句析预览" />
</p>

## 📚 收录内容

| 类别 | 数量 | 说明 |
| --- | :---: | --- |
| 高中古诗词 | 44 篇 | 统编教材 + 课标推荐篇目 |
| 高中文言文 | 17 篇 | 劝学、师说、赤壁赋、登泰山记、谏太宗十思疏、答司马谏议书、阿房宫赋、六国论、烛之武退秦师、兰亭集序、陈情表、归去来兮辞并序、项脊轩志、种树郭橐驼传、石钟山记、过秦论、伶官传序 |
| 逐句分析 | 1,149 条 | 古诗词 606 条 + 文言文 543 条，逐句对应原文分句 |

每篇统一包含 5 个板块：**原文**（可标记已背）· **译文** · **注释** · **赏析** · **句析**。

### 逐句分析示例（《石钟山记》）

| 只翻译（旧版，已弃用） | 真正的分析（1.2.0） |
| --- | --- |
| 提出中心论点：学习不能停止。 | 借“君子曰”立论，用“不可以已”双重否定斩钉截铁地提出中心论点，统摄全文。 |

## 📦 下载与安装

前往 **[GitHub Releases](https://github.com/david1a21/qingjin-poetry/releases/latest)** 下载最新构建：

| 文件 | 版本 | 大小 | 安装方式 |
| --- | --- | ---: | --- |
| `qingjin-poetry-watch-1.3.0.rpk` | 1.3.0（versionCode 5） | 199,827 字节（≈195.1 KB） | 通过 AstroBox / 小米运动健康快应用安装器安装到 Vela 手表 / 手环 |
| `qingjin-poetry-phone-1.1.0.apk` | 1.1.0（versionCode 2） | 58,050 字节（≈56.7 KB） | 安装到 Android 手机（minSdk 23 / targetSdk 34） |

### 手表 / 手环型号支持（1.3.0 新增）

| 设备 | 屏幕 | DPR | 逻辑宽度 | 布局档位 | 说明 |
| --- | --- | ---: | ---: | --- | --- |
| Redmi Watch 5 | 432×514 | 2.0 | 216 dp | 宽屏（原版） | 主力适配与模拟器验证 |
| 小米手环 8 Pro / 9 Pro | 336×480 | 2.1 | 160 dp | 中屏 | 字号、行高、可点区域按比例放大，5 标签单行 |
| Redmi Watch 4 | 390×450 | 2.0 | 195 dp | 中屏 | 同上，按屏幕尺寸自适应 |
| 小米手环 9 | 192×490 | 2.0 | 96 dp | 窄屏（胶囊） | 5 标签改为两行，首页列表每页 8 篇 |
| 小米手环 10 | 212×520 | 2.0 | 106 dp | 窄屏（胶囊） | 同上 |

- 1.3.0 起**不再使用 CSS `@media`**（小米手环 8 Pro、Redmi Watch 4 不支持媒体查询，且部分 Vela 运行时会拒绝该语法），改为 JS 读取 `screenWidth / screenHeight / screenDensity` 后生成内联尺寸；缺少 `screenDensity` 的旧接口按物理宽度兜底分档。
- 已在 Redmi Watch 5 模拟器验证宽屏正式包，并在同一模拟器上强制切换中屏 / 窄屏参数做等比布局检查；**手环 8 Pro / 9 / 9 Pro / 10 与 Redmi Watch 4 尚未在真机逐一验证**，如遇显示问题请附机型与截图反馈。
- 圆形表盘手表（如 Watch S 系列）未做圆形安全区适配，暂不在支持范围内。
- 手机端安装后，如提示“未安装小米运动健康 / 穿戴服务”，请先安装并登录 **小米运动健康**，允许后台保活。
- 手机 App 与手表 RPK 的包名均为 `com.zhu.qingjin`，**若要使用互联下发功能，两端必须使用同一张签名证书重新构建/签名**（Release 中的正式包已使用同一张项目证书签名，可直接配对使用）。

## 🔗 手机 ↔ 手表联动

手机端可以新建、编辑、导入自定义篇目，并批量同步到手表端离线阅读；手表端可独立查看「我的」篇目，也可在手机端删除。

**前置条件**：手机 APK 与手表 RPK 包名一致（`com.zhu.qingjin`）且签名证书相同；手机与手表保持蓝牙连接，小米运动健康在后台运行。

消息体均为 JSON 字符串：

| 方向 | `type` | 说明 |
| --- | --- | --- |
| 手机 → 手表 | `qingjin/state` / `qingjin/list` | 请求手表状态 / 自定义篇目列表，ACK 返回 `custom:[{id,t,a}]` |
| 手机 → 手表 | `qingjin/import` | 下发单篇自定义篇目：`{type, reqId, poem}` |
| 手机 → 手表 | `qingjin/delete` | 删除自定义篇目：`{type, reqId, id}` |
| 手机 → 手表 | `qingjin/ping` / `qingjin/hello` | 心跳 / 握手，ACK `action:'pong'` |
| 手表 → 手机 | `qingjin/hello` | 手表端互联打开时主动上报：`{type, v, device, custom, total, learned, version}` |
| 手表 → 手机 | `qingjin/ack` | 统一应答：`{type, reqId, action, ok, error, id, title, count, total, learned, version, replaced?, custom?}` |

`action` 取值 `import / delete / list / pong`；`ok:true` 表示成功；`error` 为失败原因；`count` 为手表自定义篇目数。

### 自定义篇目文件格式

手机端支持两种导入格式，后缀为 `.txt`、`.json` 或 `.qj`：

**1）纯文本 `.txt` / `.qj`（推荐手写）** —— 每行一个「栏目名：内容」，逐句分析每行一条，按原文 `。！？；` 切分顺序对应：

```text
标题：登鹳雀楼
作者：王之涣
朝代：唐代
体裁：五言绝句
原文：
白日依山尽，黄河入海流。
欲穷千里目，更上一层楼。
译文：
夕阳依傍着西山慢慢沉没，黄河朝着大海汹涌奔流。
若想把千里的风光景物看够，那就要登上更高的一层城楼。
注释：
白日：太阳。
依：依傍。
赏析：
主旨：诗人登上鹳雀楼极目远眺，以壮阔景象写出昂扬向上的进取精神。
逐句：
前两句写登楼所见：夕阳依山而尽，黄河奔流入海，一静一动，气象壮阔。
后两句由景入理：想要看尽千里风光，就要再上一层楼，点明站得高才看得远的哲理。
```

支持中文/英文冒号、`#` 标题、`【栏目】`、`**栏目**`；栏目别名：`标题/题目/诗名`、`朝代/年代`、`体裁/类型`、`原文/正文`、`译文/翻译`、`注释/注`、`赏析/鉴赏`、`逐句/逐句分析/句析/逐句解析`。没有栏目标题时，首行作标题、其余作原文。

**2）JSON `.json` / `.qj`（可批量）** —— 顶层支持单个对象、对象数组、`{ "poems": [...] }` 或 `{ "poem": {...} }`：

```json
{
  "t": "登鹳雀楼",
  "a": "王之涣",
  "dy": "唐代",
  "g": "五言绝句",
  "o": ["白日依山尽，黄河入海流。", "欲穷千里目，更上一层楼。"],
  "r": ["夕阳依傍着西山慢慢沉没，黄河朝着大海汹涌奔流。", "若想把千里的风光景物看够，那就要登上更高的一层城楼。"],
  "n": [["白日", "太阳。"], ["依", "依傍。"]],
  "s": [["主旨", "诗人登上鹳雀楼极目远眺，以壮阔景象写出昂扬向上的进取精神。"]],
  "j": ["前两句写登楼所见：夕阳依山而尽，黄河奔流入海，一静一动，气象壮阔。", "后两句由景入理：想要看尽千里风光，就要再上一层楼，点明站得高才看得远的哲理。"]
}
```

| 字段 | 含义 | 限制 |
| --- | --- | --- |
| `t` | 标题 | 必填，≤30 字 |
| `a` / `dy` / `g` | 作者 / 朝代 / 体裁 | 可选，默认「佚名 / 自定义 / 自定义篇目」 |
| `o` | 原文 | 字符串数组（或换行字符串），≤80 段 / 4200 字 |
| `r` | 译文 | 字符串数组 |
| `n` | 注释 | `[["词语","解释"], ...]` 或每行「词语：解释」 |
| `s` | 赏析 | `[["小标题","内容"], ...]` 或每行「小标题：内容」 |
| `j` | 逐句分析 | 字符串数组，≤240 条；与原文分句数一致时最佳 |
| `id` | 篇目 id | 省略自动生成 `u_...`；同 id 再次下发会覆盖旧版 |

> `.qj` 是通用文本/JSON 后缀；手机端导出的备份为 `{v:1, app:'qingjin', poems:[...]}`，可再次导入。

## 🏗️ 技术架构

```text
┌──────────────────────── 手表 / 手环端（Vela 快应用 · 多尺寸自适应）────────────────────────┐
│ app.ux          共享 layout（设备识别 + 三档样式）/ store / sync / splitSentences            │
│ common/layout.js 读取 device.getInfo，生成宽/中/窄三档尺寸与内联样式                         │
│ index/index.ux  首页：今日一读 + 分类面板 + 每页 12/10/8 篇分页列表                          │
│ detail1..4/*.ux 4 个分卷详情页（五标签 + 按屏分页；窄屏标签分两行）                          │
│ common/packed1..4.js 数据分卷（元组存储，按字节均衡拆分）+ route.js 篇目→分卷路由           │
│ common/sync.js   interconnect 互联协议（hello / import / delete / list / ack）              │
└──────────────────────────────────────────────────────────────────────────────────────────┘
                                  ▲ 小米穿戴 SDK interconnect（JSON）
┌──────────────────────────── 手机端 Android（原生壳 + WebView）─────────────────────────────┐
│ MainActivity.java  原生 WebView 容器 + 文件选择器                                         │
│ WatchBridge.java   @JavascriptInterface 桥接小米穿戴 SDK 互联收发                          │
│ assets/www/        index.html + style.css + app.js：篇目管理、解析 .txt/.json、编辑器、备份   │
└──────────────────────────────────────────────────────────────────────────────────────────┘
```

### 数据构建流水线

```text
watch-app/tools/ 原始篇目数据（含 j-src.json / wen-j.json 等）
        │  node tools/build-data.mjs
        ▼
common/packed1..4.js（每卷约 79–86 KB，元组压缩数据结构）
        │  node tools/gen-detail-pages.mjs
        ▼
detail1..4/detail1..4.ux（各带一卷数据，编译后单页 JS 约 107–116 KB）
        │  aiot release
        ▼
watch-app/dist/com.zhu.qingjin.release.1.3.0.rpk
        │  node tools/repack-zopfli.js 1.3.0
        ▼
最终包（199,827 字节 ≈ 195.1 KB）
```

## ⚡ 性能与体积优化

| 优化 | 做法 | 效果 |
| --- | --- | --- |
| 详情页分卷 | 61 篇按字节均衡拆到 `detail1..4` 四个页面，每个页面只打包自己那一卷 | 单页 JS 从 342 KB 降到约 107–116 KB，解决真机/模拟器“点不进详情” |
| 公共模块上移 | `layout / store / sync / splitSentences` 放进 `app.ux` 通过 `this.$app.$def` 共享，各页不再重复打包（`layout.js` 由 5 份变 1 份） | 多设备适配后仍把常规包从 232,169 B 压到 217,494 B，重压缩后 199,827 B |
| 无媒体查询自适应 | JS 读取屏幕信息 → 三档内联样式；避免在小米手环 8 Pro / Redmi Watch 4 等不支持 media query 的设备上失效 | 同一套代码适配 432×514、336×480、390×450、192×490、212×520 |
| 首页分页 | 列表每页只渲染 12 张卡片，底部翻页 | 不同时创建 61 张卡片（约 250 个节点） |
| 详情按屏分页 | 原文约 7 行/页、其余约 9 行/页，按约 330px 高度预算切页 | 单页仅十来个文本节点，最长篇《孔雀东南飞》163 句拆成约 50 页仍流畅 |
| zopfli 重压缩 | 对 RPK 内各条目用 zopfli 重新压缩，再用官方 `SignUtil` 重签 | 217,494 → **199,827 字节**，再省 17,667 字节 |
| 元组数据结构 | 数据以紧凑元组数组存储，不引入运行时 LZ 解压 | 启动不卡顿，数据与代码都在 200 KB 内 |

## 📁 仓库结构

```text
qingjin-poetry/
├── README.md
├── LICENSE                     # 代码 MIT
├── CONTENT-LICENSE.md          # 译文/注释/赏析/句析内容 CC BY-NC-SA 4.0
├── docs/screenshots/           # README 展示截图
├── watch-app/                  # 手表快应用工程（Vela Quick App）
│   ├── package.json
│   ├── src/
│   │   ├── manifest.json       # 包名 com.zhu.qingjin，v1.3.0 / versionCode 5
│   │   ├── index/              # 首页（今日一读、分类面板、分页列表）
│   │   ├── detail/             # 详情页模板
│   │   ├── detail1..4/         # 4 个分卷详情页
│   │   ├── common/             # layout（多设备三档布局）、packed1..4、meta、route、decode、store、sync、format、poem、图标
│   │   └── sign/               # 若本地签名则在此放自己的证书（已被 .gitignore 忽略）
│   └── tools/                  # 数据构建 / 句析校验 / 分卷生成 / zopfli 重压缩脚本
└── phone-app/                  # Android 手机联动端
    ├── AndroidManifest.xml
    ├── build-apk.sh            # 纯命令行构建（aapt2 + javac + d8 + apksigner）
    ├── assets/www/             # WebView 前端：篇目管理、导入解析、编辑器、同步
    ├── java/com/zhu/qingjin/   # MainActivity、WatchBridge
    ├── res/                    # 图标与主题资源
    └── libs/README.md          # 说明需自备小米穿戴 SDK jar（不随仓库分发）
```

## 🛠️ 从源码构建

### 手表 / 手环端（Vela 快应用）

**环境要求**

- 已安装 Vela 快应用工具链（`aiot` CLI，来自 AIoT-IDE / `@aiot-toolkit`），且 `aiot build` / `aiot release` 可用
- Python 3 + `zopfli`（`pip install zopfli`），仅体积优化后处理需要
- 自己的发布证书：将 `private.pem`、`certificate.pem` 放到 `watch-app/sign/release/`（该目录已被忽略，**请勿提交私钥**）

```bash
cd watch-app

# （可选）修改内容后重新生成数据分卷与详情页
node tools/build-data.mjs
node tools/gen-detail-pages.mjs

# 构建常规 release 包 → watch-app/dist/com.zhu.qingjin.release.1.3.0.rpk
aiot release

# （可选）zopfli 重压缩 + 官方重签 → dist/*.small.rpk
# 若工具链不在 ~/vela-tool，可设置 VELA_TOOLKIT 指向 @aiot-toolkit/aiotpack 的 utils 目录
# 若证书不在 watch-app/sign/release，可设置 VELA_SIGN_DIR
node tools/repack-zopfli.js 1.3.0
```

> `repack-zopfli.js` 依赖 `@aiot-toolkit/aiotpack` 内部模块与官方打包条目顺序，工具链大版本升级后如条目列表变化，请同步调整脚本中的 `order` 数组。

### 手机端（Android APK）

**环境要求**

- Android SDK Platform 34、Build-Tools 34.0.0
- JDK 17
- 小米穿戴 SDK：`xms-wearable-lib_1.4_release.jar`，从合法渠道获取后放入 `phone-app/libs/`（仓库不分发）
- 签名 keystore：与手表 RPK 使用**同一张证书**，否则互联鉴权会失败

```bash
cd phone-app
export ANDROID_SDK="$HOME/android-sdk"
export JAVA_HOME="$HOME/jdk17"
export KEYSTORE=/path/to/your.keystore
export KEY_ALIAS=your_alias
export KEYSTORE_PASS=your_password
./build-apk.sh          # 输出 dist/青衿诗卷-手机端-1.1.0.apk
```

手表端若用同一张证书，请把对应 `private.pem` / `certificate.pem` 放到 `watch-app/sign/release/` 后再执行 `aiot release` 与重压缩脚本。

## ✅ 验证记录与已知限制

**已验证（Vela RW5 模拟器，432×514）**

- 1.3.0 正式包（199,827 字节，zopfli 重压缩+重签）安装启动正常，首页显示「高中古诗文 · 61 篇」、今日一读与「分类 · 全部」大按钮；详情页五标签与原文排版正常。
- 在 RW5 模拟器上强制切换中屏 / 窄屏参数做等比检查：中屏 5 标签单行、窄屏标签两行与 3+2 布局、标题 / 分类 / 翻页器均未溢出；中屏 / 窄屏未在对应真机实测。
- 1.2.0 正式包（196,550 字节）历史验证记录：首页显示「高中古诗文 · 61 篇」、今日一读与「分类 · 全部」大按钮。
- 分类面板 11 个 2 列大按钮完整可见，进入「文言文」17 篇列表后点开《师说》等篇目正常。
- 详情页五标签切换正常；原文 28px、其余 24px 可读；《石钟山记》句析第 1 条 →「下页」显示第 2 条（新版分析），分页状态正确。
- 数据校验：61 篇 / 1,149 条句析，17 篇文言文与 `tools/wen-j.json` 逐篇 `splitSentences` 对齐（0 不匹配）。

**已知限制**

- 手机 ↔ 手表真机互联依赖小米穿戴 SDK 与系统权限，模拟器无法完整覆盖；首次真机联调若失败，请检查：小米运动健康后台保活、手表快应用在前台、两端包名与签名证书一致、通知/设备互联权限已授予。
- 手环 8 Pro / 9 / 9 Pro / 10 与 Redmi Watch 4 的三档布局按官方屏幕尺寸与 DPR 计算并做等比预览，尚未逐款真机验证；实际系统若上报异常 DPI，可能回退到相邻档位。
- 圆形表盘与超高分辨率手表未专门适配圆角安全区。
- 译文、注释、赏析与逐句分析由项目作者整理撰写，欢迎通过 Issue 指出疏漏；正式学习请以统编教材与老师讲解为准。
- 本项目与小米、Redmi 官方无关联。

## 🤝 贡献与许可

- 欢迎提交 Issue 指正内容错误（请注明篇目、板块与句子）或改进建议；提交 PR 前请尽量在模拟器/真机验证首页、分类面板与对应分卷详情页。
- **代码**：MIT License，详见 [LICENSE](LICENSE)。
- **古诗文译文 / 注释 / 赏析 / 逐句分析等内容**：CC BY-NC-SA 4.0，详见 [CONTENT-LICENSE.md](CONTENT-LICENSE.md)；仅供个人学习与教学交流，不得商用。
- 小米穿戴 SDK 等第三方组件不包含在本仓库中，版权归其各自所有者。

---

<p align="center"><sub>青衿之志，履践致远。愿每一位在腕间翻书的高中生，都能把古诗文背得更轻松一点。</sub></p>
