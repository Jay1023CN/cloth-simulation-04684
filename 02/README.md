# 布料、夹具与工况输入

这些资料只定义输入。先读[展教需求](../01/commission.md)，再按下表取用。图中尺寸优先于示意比例。

| 文件 | 用途 |
|---|---|
| [exhibit-layout.svg](exhibit-layout.svg) | 展板信息层级与屏幕布局参考。曲线区域留空 |
| [clips.svg](clips.svg) | 横杆、夹口、铰轴和理想接触点的标注尺寸 |
| [weave.svg](weave.svg) | 正反面、经纬方向、缝边和织纹色样 |
| [events.json](events.json) | 网格、质量、柔度、风力、定时事件与试验编号 |
| [pins.csv](pins.csv) | 夹具与节点映射，闭合及松开后的逆质量 |
| [nodes.csv](nodes.csv) | 每个节点的列、行、初始三维坐标与质量 |
| [constraints.csv](constraints.csv) | 依次处理的距离约束及其静长和柔度 |
| [triangles.csv](triangles.csv) | 原始网格各三角面的三个顶点编号 |

## 坐标与单位

观察正面时 x 向右，y 向上，z 指向观众。以布上沿中点为原点，初始布面为 z = 0。裁片宽 1.2 m，高 0.8 m。节点按从上到下、从左到右编号，编号为行号 × 13 + 列号，行列均从 0 算起。布心取 58 号材料点，不随包围盒或相机变化。逆质量的单位是 kg⁻¹，静长以 m 计，每个节点的质量是 0.002 kg。夹具尺寸图用 mm。

- 每条经线沿行号增加的方向，纬线沿列号增加的方向。每段静长 0.1 m。材质格线与节点对应，红边在初始 x 正侧，背面换用折线缝边。换视角时辨认同一条边。
- `axial` 含经、纬两类最近邻，`diagonal` 连接单元格两种对角，`skip` 连接同轴上相隔两个网格间距的点。柔度列 `compliance_m_per_N` 使用 m/N。隔点距离只是抗弯近似。
- 夹子 L、M、R 分别固定节点 0、6、12。夹持掩码从左到右按材料定义，1 表示固定，0 表示自由，背面观察也不反序。右角下落读初始 y 减当前 y。应变用 (当前端点距离 ÷ 静长 − 1) × 100%，正为伸长，负为缩短。只在经纬边中比较绝对值，同时给出符号。

## 时间、风与事件

第 0 步的节点静止。每个物理步为 1/120 s，走 240 步。重力加速度沿 y，值为 −9.81 m/s²。风是沿世界 z 的恒定外加速度，方向与初始平面垂直。即便布已经倾斜，风也不跟着布面或视角转动。风速、风压与加速度不能混用。

`at0` 在初态设定风和夹持。`after120` 在第 120 步完成后生效，改变的是第 121 步起的自由度。没有该字段就保持固定。`still`、`front`、`reverse` 为零风、正风、反风三夹组。`open`、`mirror` 是各自匹配的正、反风松夹组。档位改变后重算整个实验，曲线与 CSV 都使用一致的新条件。

采用 XPBD 距离约束。每步先保留上一步位移的 0.992，再施加加速度项。每步开始将每条约束的乘子清零，按 CSV 行序进行 16 轮原地更新。每个夹持点的逆质量为零。松夹时恢复其自由逆质量，保留上一位置与当前位置。颜色显示范围可限幅，计算时不能对形变值限幅。

## English field guide

The links above supply a layout reference, annotated hardware, two fabric faces, a timed trial file, pin weights, nodes, ordered links and triangles. All CSVs use UTF-8 and a header row. Indices start at zero. The flat swatch is 1.2 × 0.8 m with the origin at its top center. Viewed from the front, +x goes right, +y up and +z towards the visitor. The printed edge is on the original +x side. Diagram dimensions use mm. Simulation units are m, kg, s and N.

Read row-major IDs as 13 × row + column. Probe material point 58. Warp goes down rows, weft across columns. Axial edges are 100 mm at rest. Compute signed strain as 100 × (current chord / rest − 1). Rank axial links by absolute value and keep the sign. Corner drop is initial y minus current y. Masks are L/M/R in material order even from behind, with 1 for a fixed point. Pins have zero inverse mass when closed.

Apply `at0` at rest and any `after120` change before advancing step 121. Keep both position samples when changing the weight. Gravity is −9.81 along y. Wind is acceleration on world z throughout each run, independent of cloth orientation. On changing wind, recompute from step 0. For each 1/120 s step, retain 0.992 of the last displacement, add acceleration times the squared step and solve compliant distances in file order for 16 sweeps. Reset multipliers once per step. Skip links are a bending approximation. Do not clamp numerical values to the color range.
