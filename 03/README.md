# 布料模拟实验运行说明

在本目录启动本地静态服务器。只需 Python 3 和支持 WebGL2 的 Edge 或 Chrome，无需编译、安装依赖、联网或登录。

```sh
python3 -m http.server 8291 --bind 127.0.0.1
```

访问 [http://127.0.0.1:8291/](http://127.0.0.1:8291/)。命令行按 Ctrl+C 结束服务。也可直接双击 [index.html](index.html)，保留同目录脚本和样式。若出现图形支持提示，请在启用图形加速的浏览器里打开。页面不会向外发送实验数据。

## 自由抓布

首屏的布已在重力下预先垂落。抓住下摆往上拖，抓取时滚轮可向前拉或向后推。松手后继续追踪同一材料点。触控屏上两指能分别提起两处，曲线追踪最后按下的点。向上为正，零点是这次按下时的高度。图表显示最多 5 秒的模拟时间。拖动背景或按住 Shift 拖动可旋转观察。

切换织纹和网格，查看同一块布的 9,801 个节点与 19,200 个三角面。用夹距改变两侧夹具的位置。松开右夹后，再次夹回会按当前夹距、风力和面料重新悬挂。三种面料示意剪切、弯曲和阻尼差异。无抓取时运行约 10 秒会暂停，之后可继续播放、单步或重新提起。

“导出 CSV”在本页保存按下导出时所有节点的三维坐标，单位 m。`held` 标记固定点，`grabbed` 标记抓点。编号为行号 × 121 + 列号，从 0 开始。和定量对照的编号分开使用。

## 定量对照

1. 选择“定量对照”。首次进入时停在正风松夹实验末态，已存同风三夹对照。点播放从头回看。点重置可清空对照，回到三夹闭合、第 0 步。两种模式切换时各自暂停，互不改写。
2. 选择正风 +4，播放到末尾，点“保存三夹组”。选反风后，对照仍保持原值。点“按对照松夹重演”，设备将自动恢复已存风力。保存按钮始终记录当前风力下从头计算的 241 个三夹状态，包括第 0 步。刷新页面恢复演示，保存内容仅在这次会话的内存中。
3. 点时间条下的“第 120 步”，再单步。左夹和中夹仍闭合，右夹开始张开。红色虚线沿已走过的布角轨迹延伸。切到侧视，虚线和实线分别是对照与本次实验的中间经线，竖向投影落在 z 标尺上。曲线横轴是秒，纵轴是毫米。点曲线可定位时刻。
4. 切到应变图。菱形标出当前绝对应变最大的边。点任一格边，圆点标记取样位置，底部列出编号、带符号的应变和当前长度。点“跟随峰值”恢复自动选边。点“全程峰值”跳到整段实验的最大值。底色是邻近节点的应变提示，定量以边的读数为准。
5. 回到织纹，点布面或夹具，观察四倍局部视图。近看和旋转都只改变相机。点“收起”关掉放大镜。背面锁边和正面短针脚不同，侧标与材料一起翻转。
6. “导出 CSV”输出当前工况全程，若有对照会追加三夹组。每组 241 行，首列为 `current` 或 `held`。`right_y_mm` 是有符号的 y 坐标，界面“右角下落”为它的相反数。`strain_pct` 是当步绝对值最大的经纬边的带符号应变。零形变时用第一条边作为确定的占位编号，画面不标虚假的热点。

调风会在同一步显示另一段从头求解的实验。两组风力不同时，Δ 仅表示两读数之差。速度键依次选 1、0.25 和 0.5 倍。点时间条或用方向键逐步查看，Home / End 跳至首尾。画布聚焦时方向键转动、空格播放或暂停、Esc 收起放大镜。拖动和点按可在触屏使用。中英文按钮保持所有物理参数。

## 程序结构

| 文件 | 职责 |
|---|---|
| [drape-dynamics.js](drape-dynamics.js) | 自由操作的 1 cm 网格、重力、抓取约束、弯曲和局部接触 |
| [handling.js](handling.js) | 指针与触控、抓点追踪、夹距和布面快照 |
| [simulation-input.js](simulation-input.js) | `02/events.json` 的本地镜像，允许离线直接打开 |
| [cloth-solver.js](cloth-solver.js) | 静止初态、定步长 XPBD、夹点与风力、逐步测量 |
| [cloth-surface.js](cloth-surface.js) | 经过全部物理节点的材料曲面与三角索引 |
| [clip-mesh.js](clip-mesh.js) | 从 Blender 导出的夹具顶点、法线、材质和索引 |
| [materials.js](materials.js) | WebGL2 顶点和片元着色器，织纹、应变与金属 |
| [webgl-renderer.js](webgl-renderer.js) | 视角、法线、缓冲、夹口转动、投影与布面取样 |
| [measurements.js](measurements.js) | 标尺、截线、轨迹、选边与时间曲线 |
| [index.html](index.html)、[style.css](style.css)、[app.js](app.js) | 控件、排版、双语文案、状态与导出 |
| [checks/drape.cjs](checks/drape.cjs) | 独立进程中的固定工况回放，不读页面状态 |

另开终端，仍在本目录执行 `node checks/drape.cjs`。这是数值复核入口，不需要浏览器。Node 和 Blender 都不是运行网页的必要条件。

## English quick start

Serve this directory with the command above, open the loopback URL and select **EN**. The page works without a build, external requests or sign-in. A local copy of the complete directory also opens via `index.html`. WebGL2 is required.

Start in **Grab cloth**. Lift the hem and use the wheel to pull toward or away from you. Two fingers can hold separate points. The last pick sets the height origin and the plot follows that point for up to five seconds of history. Drag the background to orbit. Change the grip spacing or material, release the right clip, or export a snapshot of all 9,801 nodes in meters. Reattaching rehangs the sheet. The material presets are illustrative.

Select **Compare trials** for the scored experiment. Reset, play a held +4 run, then save it. Change wind and select **Replay release** to restore the saved wind from rest. Jump to step 120 and advance once. The right jaw opens. In Side, dashed and solid sections show the reference and current central warp. Scrub the chart or timeline. Times are seconds and offsets are millimeters. Arrows on the canvas orbit, Space plays or pauses, and arrows on the time control step. Tap fabric or a clamp to inspect it at 4×.

In Strain, diamonds identify the highest absolute axial strain at this step. Pick a thread to see signed strain and length. Follow peak restores automatic selection. Run peak seeks the maximum over the entire trial. The signed y in the export is minus the displayed corner drop. Each saved comparison lasts in memory until reset or reload. The CSV includes the full current run and any saved reference.
