# 布料模拟实验

风载与三点夹持 · 04684 · Visual Coding · 物理与工程仿真 · 专家级

按住这块 1.2 m × 0.8 m 格纹布的下摆，往左上方提。沿着格线看，哪些地方开始聚拢，哪些地方被拉直了？松开后，曲线会继续追踪你刚才捏住的那一点。

[34 秒操作演示](04/evidence/operation-demo.mp4) · [启动与操作](03/README.md) · [验收表](04/rubric.md) · [复现记录](04/reproduce.md)

![手动提起下摆后，织物沿抓取点形成褶皱](04/evidence/desktop-pinch.png)

## 打开实验

下载并解压完整目录。用支持 WebGL2 的 Edge 或 Chrome 打开 [03/index.html](03/index.html)，保留同目录资源。也可在仓库根目录执行以下命令，在浏览器访问 [本机 8291 端口](http://127.0.0.1:8291/)。网页无需构建、联网或登录。

```sh
cd 03
python3 -m http.server 8291 --bind 127.0.0.1
```

**自由抓布**　鼠标按住布面拖动，滚轮调节前后距离。触屏可用两指分别捏住两处。121 × 81 个节点直接组成可抓取的布面。试试松右夹或改变夹距，再打开网格看折痕。

**定量对照**　选择顶部的“定量对照”进入评分实验。先看同风、不同夹持条件下的两条布心曲线。点“第 120 步”再点一次“单步”，观察右角。切到“应变”，记下菱形标记的边号。再点“全程峰值”，它还在同一条线上吗？

![松开右夹后的布面、布角轨迹与同风对照](04/evidence/desktop-release.png)

为逐点复算，定量对照单独使用 13 × 9 个节点、594 条约束和 1/120 s 步长。两种操作共用夹具、织纹和视角。自由操作不会改写对照数据。

## 资料分发

同一题提供中英文两种表述。发题时只给作答者 01 和 02，保留 03 与 04 供评审使用。根目录含参考画面，请一并留在评审侧。

| 部分 | 打开位置 | 内容 |
|---|---|---|
| 01 原始需求 | [委托书](01/commission.md) · [English](01/commission.en.md) | 科学馆两轮需求，含 R1 至 R10 的初态与观察点 |
| 02 输入资料 | [图纸与数据字典](02/README.md) | 展板示意、夹具尺寸、织纹、网格、夹点与工况 |
| 03 参考成品 | [运行说明](03/README.md) · [网页入口](03/index.html) | 本地源码、三维渲染、求解、测量、实验导出 |
| 04 验收材料 | [评分表](04/rubric.md) · [English](04/rubric.en.md) | 视觉 25 分、功能 30 分、定量 45 分，附复算程序与实测证据 |

参见[项目沿革与试用记录](04/project-history.md)、[来源清单](sources.csv)、[使用授权](RIGHTS.md)和[选题差异](04/comparison.md)。科学馆情境为教学改编。输入为合成数据，风力按世界坐标下的均匀加速度处理，结果不用于面料选型或安全评估。

## Cloth Simulation

Wind and three-point support · Expert · 04684

One museum exhibit explores the difference between displacement and strain. Save a run with three clips, repeat it under the same load and release the right clip after one second. Compare the center traces, select an edge and measure its length. At the first free step and the run maximum, which edges carry the highest absolute strain?

Download the complete folder, use the launch commands above and open the local address in a WebGL2 browser. Select **EN**. Use **Grab cloth** to lift the hem with a mouse or two fingertips on a 9,801-node sheet. Select **Compare trials** for the scored 117-node experiment. The [recording](04/evidence/operation-demo.mp4) starts with direct manipulation, switches to matched trials at 12 s and shows the slow release at 20 s and a side replay at 26 s.

Give participants only the [commission](01/commission.en.md) and [inputs](02/README.md). Keep this preview, the [reference](03/README.md), [rubric](04/rubric.en.md) and [review records](04/reproduce.md) for evaluators. The two languages describe one task. See [permissions](RIGHTS.md) and the [register](sources.csv) for permitted uses and per-file attribution.
