# 悬挂布料交互网页开发记录

本题取材于交付方实际开发、试用并返修的悬挂布料交互网页。2026 年 12 月 28 日，项目负责人确定了试用标准并审阅首版。OpenAI Codex 负责前端实现、仿真、图稿和复验。下表按本项目留存的程序、试用意见与运行记录整理。省去人员、账号、往来原文和内部文件路径。

## 从数值样片到可抓取的布

| 阶段 | 现场问题与取舍 | 可供核验的原件 |
|---|---|---|
| 数值样片 | 制作网页前先验证指定步长下三夹、反风和松夹的结果。用节点号确定布心和右角，避免转动相机后读到别的位置。 | [前期 Node 程序](evidence/original-study.cjs) |
| 第一版网页 | 同风下可重演松右夹，切换正反面、检查应变和侧面标尺。三次插值经过 117 个求解点，能对照读数。局部形变受制于 10 cm 的求解间距，鼠标按布面只会放大。 | [首版实机截图](evidence/prototype.png) |
| 试用返修 | 项目负责人认为布料显得生硬，希望用手提起一处，直接检验褶皱和回落，并提出增加实际参与计算的节点。决定保留定量样片，另在同一网页加入 1 cm 网格。 | [新版同一松夹时刻](evidence/desktop-release.png) · [直接提起](evidence/desktop-pinch.png) · [两点抓取](evidence/touch-two-points.png) |
| 交互复查 | 两个抓点往相反方向走时，局部节点跟不上目标，折回的布层曾出现穿插。改为根据抓点滞后量减速，按材料距离分散拉力，在更新前后处理贴近的布层。 | [操作轨迹](hand-path.cjs) · [相交检查](evidence/handling.txt) · [浏览器记录](evidence/browser.txt) |

## 沿用与改编

- [两轮题面](../01/commission.md)把实际项目中的材料点读数、夹持事件和同风重演，整理成展板的两轮开发需求。科学馆、讲解员、学生和试讲情节是教学设定。没有以某家展馆名义出具委托，也没有使用展馆数据。
- 自由抓布来自本项目的实际试用反馈。跟踪时先取当前画面最靠前的材料三角形，再固定材料点编号。抓点每帧的位移以按下时为零。两次实验需要从相同状态复算，所以手部动作只影响这一块独立的交互网格。
- 早期提问把“哪条线最先绷紧”和“松夹后哪条线应变最大”混在一起。抽查 [120 和 121 两行](samples.csv)可见，6–19 在松夹之前已有拉伸。题面改成比较松夹后第一步和全程峰值的端点编号。

## 重跑早期样片

从仓库根目录执行以下命令。早期程序使用自己的初态与参数，无需加载成品网页。

```sh
node 04/evidence/original-study.cjs
```

输出首行为 117 个节点和 594 条约束。`left`、`right`、`unclip` 各行依次记录布心 z、右角 y、右角 z、下沿中点 z 和经纬最大绝对应变。前四列单位 m，最后一列为无量纲比值。将 `unclip` 的第二个数 −0.3408859 乘以 −1,000，得到右角下落约 340.886 mm，可用[现版记录](evidence/solver.txt)和[独立复算](evidence/independent.txt)交叉核对。

## Project record

This task was adapted from the provider's working browser project for suspended cloth. The project lead reviewed the first build and requested denser physical sampling and direct lifting. OpenAI Codex developed the interface, geometry, solver and validation. The museum and classroom dialogue are teaching devices. No institutional commission or laboratory measurement is claimed.

The table links the original numerical study, a screenshot from the first build, the equivalent view after revision, two manipulation tests and their checks. Run the original study above and compare the second value in `unclip` with the recorded corner drop. The added live sheet and the original wind trial share a renderer and stay independent in the solver.
