# 布料模拟实验复验记录

实测系统为 macOS 27.3，Python 3.9.6、Node.js 20.20.2、Microsoft Edge 159.0.4402.72。自动交互使用 Playwright 1.62.1。夹具构建与相交检查使用 Blender 5.2.2 LTS。只体验网页时，按[运行说明](../03/README.md)使用 WebGL2 浏览器即可。

## 1　从静止初态复算

下列代码块分别从交付目录根部开始。第一组命令只用 Node 和 Python 标准库。保持 Python 断言开启。命令不写入交付物。

```sh
(cd 03 && node checks/drape.cjs)
python3 04/independent.py --download 04/evidence/measurements.csv
```

[Node 原始输出](evidence/solver.txt)来自网页求解器在独立进程中的五次定步长重演。[Python 原始输出](evidence/independent.txt)来自另一份从 02 的节点、夹点、拓扑和工况重新实现的求解。后者不调用 JavaScript。两者覆盖 [1,205 行逐步采样](samples.csv)。另按第 0、120、121、180、229、240 步记录五个实验的 [3,510 组节点坐标](node-positions.csv)。Python 还在内存里分别把释放掩码延迟一步、把布心写成零、改坏峰值端点，确认三种错误都被拒绝。

| 正风 +4，右夹释放组 | 夹持 | 布心 z（mm） | 右角 y（mm） | 峰值边 | 有符号应变 |
|---|---|---:|---:|---|---:|
| 120 步 | 111 | 200.221389 | 0.000000 | 6–19 | +0.406753% |
| 121 步 | 110 | 197.813999 | −1.011787 | 6–19 | +0.465091% |
| 229 步 | 110 | 221.749069 | −261.514353 | 19–20 | +2.293315% |
| 240 步 | 110 | 242.404510 | −340.885919 | 19–20 | +2.283684% |

第 120 步，6–19 已略有伸长。第一步松夹后的最大绝对应变仍在这条经线上。全程峰值转移到纬线 19–20。比较的是两个时刻的最大值。第 240 步三夹对照的布心 z 为 +166.961846 mm，相减得到 +75.442664 mm。右角的垂直下落为 340.885919 mm，三维位移大小为 428.349039 mm。

## 2　实际操作与下载

终端 A 启动只绑定本机的静态服务，用 Ctrl+C 结束。

```sh
cd 03
python3 -m http.server 8291 --bind 127.0.0.1
```

用 Edge 或 Chrome 访问 [本地实验](http://127.0.0.1:8291/)。点“定量对照”，按[评分表](rubric.md)逐行操作。首次进入定量对照后直接“导出 CSV”，应有两组各 241 行的记录。另有[实际下载样本](evidence/measurements.csv)。

如需重复自动采集，在能解析 `require('playwright')` 并已安装 Edge 的环境另开终端 B。Playwright 只用于复验。输出路径须为尚不存在的目录，示例写入仓库同级。也可改用自行指定的新目录。

```sh
node 04/browser-check.cjs ../fresh-captures
python3 04/independent.py --download ../fresh-captures/measurements.csv
```

[浏览器原始输出](evidence/browser.txt)覆盖 1280 × 800 鼠标环境和 390 × 844 触控模拟，设备像素比分别为 1 和 2。后者是桌面浏览器的触屏模拟。复验阻止外部请求，分别检查两次自由抓布下载，并比较两份定量对照下载。自由抓布逐点读回 9,801 个顶点，与对应求解位置比对，另查坐标导出的舍入误差。定量对照在桌面和窄屏各读取 17 组画面，每组从 WebGL2 的当前顶点缓冲取 117 个材料点，与独立坐标相比，最大误差 0.000040 mm。按实际相机矩阵的基向量重投影节点 58，桌面和窄屏的最大屏幕误差分别为 0.292 和 0.251 CSS px。取样时检查放大、换风、播放、单步、相机、图表、语言、应变选边和重置。字体与抗锯齿随平台变化，按测量值和可见性评分。

[操作录像](evidence/operation-demo.mp4)为 Edge 实际操作录屏，1280 × 800，约 34 秒，无声。先提起下摆，随后换到网格再次提起，松手后改用帆布并松右夹。约第 12 秒进入定量对照，播放三夹组、保存、同风重演。约第 20 秒以 0.25 倍观察松夹，约第 26 秒以 0.5 倍观察侧面截线，末段切到应变并定位全程峰值。录像时间和界面物理时间分开读取。

## 3　几何与接触

可选复核需让 Node 和 Blender 在命令搜索路径中可用。也可以用 Blender 可执行文件的完整路径替代 `blender`。

```sh
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python 04/check-mesh.py -- --range
```

[几何记录](evidence/geometry.txt)由 [Node 网格流](mesh-stream.cjs)与 [Blender 检查](check-mesh.py)产生。沿两个材料方向作三次 Hermite 插值，每个原始格边分为四段，形成 49 × 33 个展示点和 3,072 个三角形。每次采样都核对原有 117 个位置，随后以单精度传送细分网格。每帧法线由当前三角形重建。

- 5 个基准工况，另加整数风力 −6 至 +6 中未覆盖的 11 个松夹工况。16 × 241 = 3,856 个整步样本。
- 右夹在 120 至 125 步之间张开。对 13 个松夹工况，每个物理步再取 1/4、1/2、3/4 三个插值位置，同步转动夹板，共增加 195 个样本。
- 用包围体层次结构核查没有公共顶点的布面三角形，以及三只夹具的六片夹板与布面。仅闭合胶垫尖端与对应固定点的共同接触可排除，还要存在经过接触点的平面，让两个三角形的其余顶点分居严格相反的两侧。
- 4,051 个被测姿态中，非邻接面相交为 0，无法排除的夹板相交为 0。此项不检查每一个连续时刻，也没有在运行时实现自碰撞或摩擦求解。

### 自由抓布的三条动作

```sh
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python 04/check-hand.py
```

[动作定义](hand-path.cjs)从默认夹距 1.01 m 的棉布起步。先以 215 个小步消除初始下垂的大部分振动，初速度归零。单点提起 8200 号点，双点提起 8200 和 7318 号点，反向拉扯 9500 和 9422 号点。三条路径都包括松手、松右夹和施加风力。目标位移按半余弦逐步给出，实际抓点受布片可达距离约束。后两条路径在开夹时换用帆布。

[检查脚本](check-hand.py)逐步对 19,200 个三角面做包围体相交复核，同时检查夹板和宽衬垫。闭合时允许上沿与对应的五个固定点接触，其余顶点须在夹口下方。[实测记录](evidence/handling.txt)覆盖 1,261 + 961 + 961 = 3,183 个时刻，非相邻三角形相交和未解释的夹口相交均为零。该结论限于所列输入和离散时刻。

自由抓布的步长为 1/240 s。节点间距 1 cm。与定量样片分开求解，用按质量归一化的距离投影、二阶差分弯曲、重力和速度阻尼更新布面。拉动时局部节点按到指尖的材料距离加权，布面落后于指尖时降低目标移动速度。用邻域表近似分隔折回的布层。投影、阻尼与距离限制为交互手感选定，不能据此反推真实纱线常数。定量样片仍只按下述参数计算。

## 4　计算方法与素材再生成

[XPBD 原论文](https://mmacklin.com/xpbd.pdf)给出柔性约束的乘子更新。本样件固定步长 h = 1/120 s，采用 0.992 的位移保留系数、重力和沿世界 z 轴的均匀加速度。每步将乘子清零，按输入顺序做 16 轮。令 C 为当前端点距离减去原长，a 为柔度除以 h²，w 为逆质量。每条距离约束的乘子增量为 `Δλ = (−C − aλ) / (wᵢ + wⱼ + a)`，两端按各自逆质量沿相反的距离梯度修正。夹持令 w 为零，松夹时恢复自由值。隔点距离用于近似抗弯。只有 212 条经纬边参与局部应变排行。

下列命令会覆盖派生材料，限在另存的工作副本执行。正常体验和评分均可跳过。

```sh
python3 04/build-inputs.py
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python 04/build-clip-mesh.py
(cd 03 && node checks/drape.cjs --write-samples)
python3 04/independent.py --write-points
```

它们依次重建 02 的 CSV 与 03 的工况镜像、夹具顶点与索引、五组采样和关键步坐标。Blender 版本可能影响三角形排列。来源表的散列值对应原始交付版本。

## Reproduction in English

Start each block from the repository root. Section 1 runs the five trials using Node and independently reconstructs them in standard Python with assertions enabled. It checks the 1,205-row trace, 3,510 key positions and a real 482-row browser download. In the table, columns are step, material pin mask, center z, corner y, peak edge and signed strain. Compare at equal wind and step.

Section 2 starts the local server in one terminal. Open the loopback link, choose EN and select Compare trials for the scored experiment. The optional commands in a second terminal use Playwright and installed Edge to record into a new sibling directory. Use a fresh path on each run. The 390 × 844 touch profile is emulated. Both profiles compare actual WebGL buffers to independent positions and the screen projection of point 58 to its indicator.

Section 3 runs Blender with Node on PATH. It samples 3,856 integer states plus 195 interpolated poses during opening. It checks nonadjacent cloth triangles and both jaws at each clip. Intended point contact must pass a strict separating-plane test. The additional check-hand.py command tests all 3,183 discrete states of three prescribed paths on the 9,801-node interactive mesh. It checks jaws, liners and nonadjacent fabric triangles. The 1/240 s interactive solver uses distance limits, bending, damping and approximate local contact. These are sampled diagnostics, without a continuous collision guarantee. Section 4 describes the compliant distance update. The final, optional command block rewrites generated files. Use it only in a separate copy.
