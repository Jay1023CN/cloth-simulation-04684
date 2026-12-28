# 布料模拟实验材料来源与使用授权

## 来源与范围

04684 来自交付方实际开发的悬挂布料交互网页。项目负责人试用首版，提出加密网格和用手提拉的修改要求。OpenAI Codex 按交付方指示完成设计、文档、程序、图稿、合成数据与复验。[项目沿革](04/project-history.md)附原始计算程序、初版画面和修改依据。两轮简报将开发任务改编成科学馆教学情境。未使用真实展馆档案、科研测量原始数据、生产系统导出、买方私有资料、个人信息或登录凭证。

- 交付方为此题绘制展板、夹具和织纹矢量图。布面和缝线使用本项目的几何与着色程序。夹具由本项目的 Blender 脚本构建并导出三角形。
- 样件网格、工况、预期表、原生网页、着色器、脚本及评分表均为本题制作。程序沿用交付方专为本题编写的竞标期数值样例。截图和操作录像来自本题实际运行，录像无配乐。
- 方法参考 Macklin、Müller、Chentanez 的 [XPBD 论文](https://mmacklin.com/xpbd.pdf)。仅引用方法和出处。未随附论文、第三方实现、购买模型、字体文件、贴图、音视频素材或软件包。
- 唯一外部文献链接为上述论文。`http://127.0.0.1:8291/` 指向使用者本机的可选静态服务。`http://www.w3.org/2000/svg` 为 SVG 命名空间。网页没有外部资源请求。系统字体、浏览器、Python、Node.js、Blender、Playwright 与录制环境均独立提供，各自适用原有许可。

## 交付授权

依本单约定完成交付与付款后，在交付方有权许可的范围内，委托方及其为本项目授权的执行方可将本包自制材料用于 **AI 模型训练、微调、评测、数据集制作、基准测试与复验**，可复制、翻译、修改、改写、加工、组合、适配及制作衍生题目与材料。范围覆盖题面、输入、图稿、程序、模型数据、参考成品、评分表及运行证据。权属按适用订单条款处理。为核验而公开读取不另行授予公众通用许可。

[逐文件清单](sources.csv)列出相对路径、用途、作者、制作方法、许可主体、训练、评测、改写加工、工具或依赖、声明及 SHA-256。除清单自身留空以避免自引用外，摘要按文件原始字节计算。清单内授权范围以本文为准。

## Origin and permissions

This programming task draws on the provider’s interactive cloth project, including a review and a working revision. The [development record](04/project-history.md) links original artifacts. The provider directed OpenAI Codex to produce the brief, synthetic inputs, implementation, geometry, artwork and verification. The museum setting is an educational adaptation. The numerical prototype was written for this same item. Captures and the silent movie show the resulting application. No production exports, private client materials, personal details or credentials are included.

The XPBD paper linked above is a method reference only. No external code, models, textures, font files, recordings, purchased assets or libraries are bundled. System fonts and the separately supplied browser, Python, Node.js, Playwright, Blender and capture tools remain subject to their respective terms. The loopback URL is for local use. The SVG namespace is an identifier.

Upon delivery and payment under the applicable order, to the extent of the provider’s rights, the commissioning party and its authorized operators for this project may use all original materials in the package for **AI model training, fine-tuning, evaluation, dataset preparation, benchmarking and verification**. Permission includes copying, translation, modification, rewriting, processing, combination, adaptation and creation of derivative tasks and materials. It covers the briefs, inputs, designs, source, mesh data, reference work, rubric and recorded evidence. Ownership follows the order terms. Public access for verification conveys no separate general license to the public.

The [register](sources.csv) records paths, purpose, authorship, method, licensing party, permitted use, dependencies, notices and SHA-256 digests. Its own hash cell is empty to avoid self-reference.
