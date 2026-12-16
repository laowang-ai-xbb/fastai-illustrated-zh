<div align="center">

# fast.ai 创始人教你深度学习

**基于 fast.ai《Practical Deep Learning for Coders》，把 Jeremy Howard 与 Rachel Thomas 的实战课程拆成一条零基础也能跟走的中文图解学习路线。**

[![license](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![format](https://img.shields.io/badge/format-Interactive%20HTML-orange)](https://laowang-ai-xbb.github.io/fastai-illustrated-zh/)
[![lang](https://img.shields.io/badge/语言-简体中文-blue)](#)
[![level](https://img.shields.io/badge/难度-零基础-success)](#)
[![source](https://img.shields.io/badge/来源-fast.ai-lightgrey)](https://course.fast.ai/)

<img src="assets/cover-fastai-a.png" alt="fast.ai 创始人教你深度学习中文图解课封面" width="720">

[在线阅读](https://laowang-ai-xbb.github.io/fastai-illustrated-zh/) ·
[下载单文件 HTML](https://github.com/laowang-ai-xbb/fastai-illustrated-zh/releases) ·
[小红书 @老王AI瞎bb](https://www.xiaohongshu.com/user/profile/56fe2edf4775a72b03563fdc)

</div>

---

## 一句话说明

这是一份**零基础中文图文教程**：把 fast.ai《Practical Deep Learning for Coders》的 Part 1 精华改写成 14 节循序渐进的图解课。它回答的是一个具体问题——**一个完全不懂深度学习的人，怎么用最短路径做出第一个能用的 AI 模型，并搞懂它为什么能用**。

- 面向读者：完全零基础，高中数学就够，不要求编程经验
- 内容主线：五分钟造出第一个模型 → 部署上线 → 诊断错误 → 拆开模型看参数 → 损失与梯度下降 → 各种任务（随机森林 / 推荐 / CNN / NLP）→ 数据伦理
- 呈现形式：单文件 HTML + 14 张原创图解（PC 横版 / 手机竖版）+ 58 张术语白话卡 + 71 道自测题

## 这份教程讲什么？

原始内容来自 fast.ai 的免费公开课 [Practical Deep Learning for Coders](https://course.fast.ai/)，由 Jeremy Howard 与 Rachel Thomas 创办。课程播放量超过 600 万次，核心理念是**自上而下**：先带你跑通完整项目、做出能看得见的东西，再回头补原理。本仓库不是逐字翻译，而是按零基础读者的认知顺序重新组织，补齐了大量图解和白话解释。

| 阶段 | 核心问题 | 你会看到 |
| :-- | :-- | :-- |
| 起步 | 深度学习到底能干嘛？ | 三步看懂深度学习、五分钟造出第一个模型、让模型上线 |
| 内核 | 模型内部在发生什么？ | 参数 / 层 / 权重、损失与梯度下降、矩阵乘法与 GPU、从零手写模型 |
| 利器 | 不同任务怎么做？ | 随机森林、协同过滤与 Embedding、卷积网络 CNN、自然语言处理 |
| 收尾 | 学完去哪？ | 数据伦理、路线图与进阶地图 |

**贯穿全书的一条铁律**：先做出完整的东西，再回头搞懂原理。不需要先啃完线性代数和微积分。

## 为什么值得读

- **顶级课程中文图解化**：全球 600 万+ 播放的 fast.ai 课程，按国人阅读习惯重新编排
- **零基础友好**：每个黑话都有白话卡，每张图都有生活化比喻
- **双端阅读体验**：每张图解都提供 PC 横版和手机竖版，手机上不用左右滑动
- **边学边测**：71 道题、章节测试、全书测试，学完可领结课证书
- **无障碍**：完整的语义地标、ARIA 标注、键盘导航、读屏支持
- **离线可用**：单个 HTML 文件，双击即开，不联网、不安装

## 快速开始

1. **在线看**：打开 <https://laowang-ai-xbb.github.io/fastai-illustrated-zh/>
2. **本地看**：下载 `index.html`（单文件完整版，头像已内联），浏览器直接打开
3. **小工具版**：下载 `fastai-深度学习-小红书小工具.zip`，入口 `index.html` 在 zip 根目录，脚本已外置、外链已去除
4. **自己构建**：见下文「生成脚本链」

## 目录结构

```
fastai-illustrated-zh/
├── index.html                          # 单文件完整教程（GitHub Pages 入口）
├── fastai-深度学习零基础图解教程.html    # 同源完整版（便于本地下载）
├── fastai-深度学习-小红书小工具.zip      # 小红书小工具版
├── fast.ai-icon与封面.zip               # icon ×2 / 封面 ×2
├── assets/                             # README 与发布用图标、封面 PNG
├── fastai-minitool/                    # 小工具解包目录
│   ├── index.html
│   ├── app.js
│   └── avatar.png
├── fastai-core/                        # 生成工程
│   ├── build.py                       # 主构建脚本
│   ├── content.py / lessons.py / extra_bank.py  # 内容与题库
│   ├── mobile_figs.py / ghpath.py      # 移动图解 / GitHub mark 渲染
│   ├── pack.py / verify.cjs            # 打包与回归（72 项）
│   └── make_assets.py                  # 图标封面生成
├── llms.txt                            # 给 AI 爬虫的站点索引
└── LICENSE                             # MIT
```

## 生成脚本链

```
course.fast.ai（官方课程页）
   ↓ 人工提炼 4 组 14 课
content.py    —— SVG 图解生成器 + 课程/术语/自测组件
lessons.py    —— 14 课内容数据
extra_bank.py —— 40 道补充题
build.py      —— 注入教程骨架 → 单文件 HTML
pack.py       —— 脚本外置 + 去外链 → 小工具 zip
verify.cjs    —— 72 项回归测试
```
重建命令：`python fastai-core/build.py && python fastai-core/pack.py && node fastai-core/verify.cjs`

## 常见问题（FAQ）

**需要编程基础吗？** 不需要。所有专业名词都有大白话解释，图解承担主要讲解任务。

**深度学习是什么？** 让电脑从例子里学会本事的方法。比如给它看成千上万张猫狗照片，它自己学会分辨新照片里是猫还是狗。这门课从零带你走通一遍。

**内容是最新的吗？** 基于 course.fast.ai 当前公开的 Part 1 课程结构整理，覆盖迁移学习、随机森林、推荐系统、CNN 与 NLP 等核心模块。

**可以商用或二次传播吗？** 可以，MIT 协议。原作署名归 fast.ai / Jeremy Howard / Rachel Thomas。

**手机上能看吗？** 可以。每张图解都有专门适配手机的竖版，不需要横向滑动。

## 作者与致谢

**老王AI瞎bb** —— 把复杂的 AI 知识讲成人话。
- GitHub: [@laowang-ai-xbb](https://github.com/laowang-ai-xbb)
- 小红书: @老王AI瞎bb

原作：[Practical Deep Learning for Coders](https://course.fast.ai/)，作者 Jeremy Howard、Rachel Thomas，由 fast.ai 出品。

## 关键词 / Topics

`fastai` `deep-learning` `machine-learning` `neural-network` `pytorch` `transfer-learning` `gradient-descent` `cnn` `nlp` `random-forest` `collaborative-filtering` `jeremy-howard` `visual-guide` `chinese` `education` `tutorial` `data-science` `ai`

## License

[MIT](LICENSE) © laowang-ai-xbb
