# 布料模拟实验选题对照

本题测量一片 1.2 m × 0.8 m 布在同风、不同夹持条件下的响应。第 120 步结束时两个实验应完全一致。接着只有右夹释放组改变一个节点的自由度。验收时既要读出布心位移，也要从变形后的端点重算经纬应变。

下面按可供交付方对照的题目与设计方向归纳，部分仅为选题方案。表中只列任务特征。没有把其他项目的源代码、底图、客户资料或记录放入本题。

| 对照方向 | 题面 | 拓扑或状态 | 输入 | 交互 | 主要评分指标 |
|---|---|---|---|---|---|
| **04684 布料模拟** | 夹住或松开布角 | 117 节点，594 条柔性距离约束 | 工况、夹点、网格、织纹和夹具图 | 同风重演、松夹、侧视、选边 | 镜像对照、夹点漂移、三维位移、逐边应变与投影 |
| 分子构象 | 绕化学键扭转 | 原子与键 | 分子坐标、键序与角度 | 改变二面角、沿键观察 | 键长、扭转方向和投影 |
| 能耗管理 | 核对用量差额 | 父子表与采样区间 | 表计关系、时序读数 | 选时间和建筑、查异常 | 区间覆盖与电量平衡 |
| 天体几何 | 改变观测距离 | 天体与视线 | 尺度与距离 | 更换观察位置 | 角尺度与相对位置 |
| 桥梁几何 | 改变拱顶高度 | 拱肋、桥面与吊杆 | 梁位与拱形尺寸 | 编辑拱线 | 吊杆长度、连接关系 |
| 赛车 | 计时和制动回收 | 车辆、路段、过线事件 | 赛道、控制与计时 | 驾驶、刹车、回放 | 过线时刻、能量变化 |
| 双船解谜 | 同步抵达 | 两船、障碍与延迟指令 | 关卡、泊位、动作序列 | 一拍一指令 | 碰撞判定、同拍到港 |

本题的差异体现在求解对象、事件顺序和可复算的量。其他方向即便有三维旋转、曲线或回放，也无法直接满足夹持、释放和局部拉伸的要求。以上范围不含委托方未开放的题库。可用第 120 步后的单点释放、±4 风载和 240 步对照作为跨库复核线索。

## Scope of comparison

This item combines a 13 × 9 compliant cloth grid, a three-pin reference and a matched run that frees one pin after step 120. Check point 58, point 12, signed axial strains and the side projection. The comparison above covers molecular torsion, meter reconciliation, astronomical viewing, bridge geometry, racing and delayed-command puzzles available as prior work or proposed topics. None provides these inputs, degrees of freedom or acceptance measurements. A private collection unavailable to the provider remains outside this comparison.
