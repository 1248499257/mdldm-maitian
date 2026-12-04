# 阿罗的 AI 实验室 · 麦田使用说明

本分支处理小红书、抖音的视频草稿。每个账号使用一个本地实例；首号为 `harold`。首号的网页草稿与手机可见性分别验收，两项均通过后再接第二个号。

## 安装和运行

在本分支仓库根目录，使用 Node 22.22.2（本次测试版本）、Python 3 和 Google Chrome。以下前两条命令用于新机器。本机已经固定插件并创建实例。

```sh
python3 scripts/pin-plugin.py
python3 scripts/instance.py harold 阿罗的AI实验室 --chrome-port 9333 --web-port 8787
export MAITIAN_HOME="$HOME/maitian-accounts/harold"
node src/hub.mjs login --only xhs,douyin
```

在专用 Chrome 分别登录，然后从两个创作者后台核实当前账号名所在的唯一可见元素。将实际页面的 CSS 选择器分别写入实例的 `config.json` 中的 `accountSelectors.xhs` 和 `accountSelectors.douyin`。账号名与 `accountNames` 精确匹配后才能上传。本机首号已核实。小红书取上传页的用户栏，抖音上传页不显示昵称，程序在同一专用 Chrome 的创作者首页读取昵称。端口被其他 Chrome 占用、账号同名无法可靠区分或控件位置不确定时停下核对。

`node src/hub.mjs web` 启动本地看板，地址为 `http://127.0.0.1:8787`。口令保存在实例配置。飞书、隧道、NAS 和课程站默认关闭。实例目录内有独立的配置、数据、Chrome 登录目录、发布工程目录和可选 launchd 描述文件。需要自启时可用 `launchctl bootstrap "gui/$(id -u)" "$MAITIAN_HOME/com.maitian.harold.daemon.plist"` 加载。本机尚未启用自启。

## 固定和升级填写引擎

本次从 Chrome 官方商店下载 **0.7.1**，解包在 `~/maitian-plugin/0.7.1/`。上游支持 `store`（取专用 Chrome 内最新版本）和 `local`（指定插件目录）。本分支的 direct 驱动从版本锁选择目录，在 Node 里加载该目录的适配器，经 CDP 操作专用 Chrome。这个工作流无需在浏览器侧安装商店扩展或启用侧边栏。版本目录去除了自动更新地址，版本锁记录每个文件的 SHA-256。

手动运行 `python3 scripts/pin-plugin.py` 会下载官方 CRX、输出新旧版本及文件增删改摘要、保留旧目录并切换版本锁。可用 `python3 scripts/pin-plugin.py /路径/官方旧版.crx` 恢复旧版本。更新后重启正在运行的麦田进程，再做首号草稿验收。

## 素材与存稿

将工程放在实例的 `projects/` 下。主视频名为 `成片.mp4`，横屏 16:9 与竖屏 9:16 均按原片传入。小红书可准备 `封面/cover-3x4.png`，抖音可另放 `封面/cover-4x3.png`。素材头部和平台小节示例：

```markdown
# 两个画幅的同一场实验
> 账号：harold
> AI标识：是

## 小红书
**标题：**
同一镜头的两种画幅
**正文：**
把同一段街景分别做成横屏和竖屏，看人物在画面中的位置怎么变。
#画幅 #街景 #镜头 #视频创作 #实验记录

## 抖音
**标题：**
横竖屏各看一遍
**正文：**
先看街景，再看人物。
#镜头 #街景
```

每个平台有独立的 `finish`。默认 `page` 表示核实 AI 声明后停在编辑页。首轮草稿验收在实例配置中将两项设为 `"finish": {"xhs":"draft","douyin":"draft"}`。素材省略 AI 字段时按“是”处理，显式关闭会导致校验失败。小红书标题上限 20 字、话题 5–6 个，抖音最多 5 个话题。生成工程和运行前都会校验。

```sh
project="$MAITIAN_HOME/projects/本期工程名"
node src/make-publish.mjs "$project/发布素材.md" "$project"
node src/validate.mjs "$project"
node src/hub.mjs run "$project" --only xhs,douyin
node src/hub.mjs status 本期工程名 --logs
```

草稿模式在插件填好后查找声明、核实选中状态、保存截图，随后点击唯一匹配的暂存控件并核对草稿箱内的标题。网页核实成功后记录 `drafted`。截图按时间保存在工程的 `发布档案/`。手机能否看到这份草稿要由本人打开 App 核验。

## 故障处理

- 账号控件、声明、选中状态、草稿入口或标题无法唯一核实时，查看失败原因和截图，暂停该平台。如果页面已经关闭或尚未创建，日志会记录无法截图的原因。
- 同一实例按平台和视频内容摘要防重。即使断线或存草稿失败，上传前写入的记录仍然保留。先看原标签和草稿箱，避免再次上传。旧工程的已到位状态也会阻止强制重传。
- 名称或按钮改版时先核实新页面。日志中的网页成功状态不代表手机端同步成功。
- 上游 demo 使用独立假数据：`node src/demo.mjs`。运行全量回归：`node --test tests/*.test.mjs`。demo 可以验看板，平台登录和存稿需要实机验证。

## 多实例与后续图文

已选择多实例。共享后台预计涉及 10–16 个模块，包括账号路由、联合主键、迁移和并发调度；多实例预计涉及 4–7 个核心模块，主要是配置、端口、登录目录、数据库、服务启动及素材账号校验。下一账号沿用实例创建命令，换 ID、名称和两个端口。它有独立的看板与任务记录；同一台机器上的实例共享手动维护的插件版本。

图文调研与后续方案见 [图文发布](HAROLD-PHOTO.md)。
