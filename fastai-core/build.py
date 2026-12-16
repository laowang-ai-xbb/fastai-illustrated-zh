# -*- coding: utf-8 -*-
"""把 fast.ai《Practical Deep Learning for Coders》组装成单文件中文图解 HTML。
   复用既有教程的交互骨架，内容、配色、图解与品牌符号均切换为 fast.ai 独立版本。"""
import io, os, re, json, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.join(os.path.dirname(ROOT), 'AI智能体零基础学习教程.html')
OUT = os.path.join(os.path.dirname(ROOT), 'fastai-深度学习零基础图解教程.html')
sys.path.insert(0, ROOT)
from lessons import LESSONS
from content import ANSWERS
from extra_bank import CH1, CH2, CH3
from mobile_figs import make_mobile_figure

TITLE = 'fast.ai 创始人教你深度学习｜零基础图解教程'
SHORT = 'fast.ai 创始人教你深度学习'
DESC = ('fast.ai《Practical Deep Learning for Coders》中文零基础图解版：'
        '从 5 分钟造出第一个模型，到梯度下降、迁移学习、随机森林、推荐系统、CNN 与 NLP，'
        '把 Part 1 的精华拆成 14 课，不需要编程基础。')
SRC_URL = 'https://course.fast.ai/'

s = io.open(BASE, encoding='utf-8').read()
orig = len(s)

# ---------- 1. head 元信息 ----------
s = re.sub(r'<title>.*?</title>', '<title>' + TITLE + '</title>', s, count=1)
s = re.sub(r'<meta name="description" content="[^"]*"',
           '<meta name="description" content="' + DESC + '"', s, count=1)
s = re.sub(r'<meta name="keywords" content="[^"]*"',
           '<meta name="keywords" content="fast.ai,深度学习,Practical Deep Learning,Jeremy Howard,迁移学习,梯度下降,CNN,神经网络,零基础图解教程"',
           s, count=1)
s = re.sub(r'<meta property="og:title" content="[^"]*"',
           '<meta property="og:title" content="' + SHORT + '"', s, count=1)
s = re.sub(r'<meta property="og:description" content="[^"]*"',
           '<meta property="og:description" content="14 节中文图解课，把 fast.ai 深度学习实战课讲成零基础也能懂的入门指南。"', s, count=1)

# ---------- 2. JSON-LD ----------
ld_start = s.index('<script type="application/ld+json">')
ld_end = s.index('</script>', ld_start) + len('</script>')
chapters = []
for i, lv in enumerate(LESSONS):
    m = re.search(r'<h2>(.*?)<span class="lesson-tag"', lv)
    name = re.sub('<[^>]+>', '', m.group(1)).strip() if m else '第 %d 课' % i
    chapters.append({'@type': 'Chapter', 'name': '第 %d 课 %s' % (i, name), 'position': i + 1})
chapters.append({'@type': 'Chapter', 'name': '术语速查表', 'position': 15})
ld = {
    '@context': 'https://schema.org', '@type': 'LearningResource',
    'name': TITLE, 'description': DESC, 'inLanguage': 'zh-CN',
    'learningResourceType': 'tutorial', 'educationalLevel': 'beginner',
    'teaches': ['迁移学习', '损失函数与梯度下降', '学习率', '卷积神经网络', '随机森林',
                '协同过滤与 Embedding', '自然语言处理', '数据伦理', '模型部署'],
    'license': 'https://creativecommons.org/licenses/by/4.0/', 'isAccessibleForFree': True,
    'author': [
        {'@type': 'Organization', 'name': 'fast.ai（原文《Practical Deep Learning for Coders》）'},
        {'@type': 'Person', 'name': '老王AI瞎bb（中文图解版）', 'url': 'https://github.com/laowang-ai-xbb'}
    ],
    'citation': SRC_URL, 'hasPart': chapters
}
s = s[:ld_start] + '<script type="application/ld+json">\n' + json.dumps(ld, ensure_ascii=False, indent=2) + '\n</script>' + s[ld_end:]

# ---------- 3. 侧边栏目录 ----------
nav_groups = [
    ('起步 · 从零上手', [(0, '深度学习是什么'), (1, '第一个模型'), (2, '让模型上线'), (3, '看清错误')]),
    ('内核 · 原理与动手', [(4, '拆开模型看参数'), (5, '损失与梯度下降'), (6, '矩阵乘法GPU'), (7, '从零写模型')]),
    ('利器 · 各种任务', [(8, '随机森林'), (9, '推荐系统'), (10, '卷积网络CNN'), (11, '自然语言处理')]),
    ('收尾 · 责任与路线', [(12, '数据伦理'), (13, '学习路线图')]),
]
nav = '<aside class="sidebar" aria-label="课程目录">\n'
nav += ('  <div class="brand">\n    <div class="brand-top">\n      <div class="logo"><span class="dot">✦</span><span class="logo-text">' + SHORT + '</span></div>\n'
        '      <button class="drawer-close" data-act="close" aria-label="关闭目录">×</button>\n    </div>\n'
        '    <p>fast.ai 深度学习中文图解版<br>重组为 14 课 + 1 张术语表</p>\n  </div>\n  <nav>\n')
for gt, items in nav_groups:
    nav += '    <div class="nav-group">\n      <div class="gt">' + gt + '</div>\n'
    for n, label in items:
        nav += '      <a href="#c%d"><span class="n">%d</span><span class="lbl">%s</span></a>\n' % (n, n, label)
    nav += '    </div>\n'
nav += ('    <div class="nav-group">\n      <div class="gt">附录 · 查与练</div>\n'
        '      <a href="#gloss"><span class="n">★</span><span class="lbl">术语速查表</span></a>\n'
        '      <a href="#exams"><span class="n">✎</span><span class="lbl">章节测试</span></a>\n'
        '      <a href="#finalexam"><span class="n">🏁</span><span class="lbl">全书测试</span></a>\n'
        '    </div>\n  </nav>\n</aside>')
a = s.index('<aside class="sidebar"')
b = s.index('</aside>', a) + len('</aside>')
s = s[:a] + nav + s[b:]

# ---------- 4. hero 区 ----------
s = re.sub(r'<b>\d+</b><span>节课程</span>', '<b>14</b><span>节课程</span>', s, count=1)
s = re.sub(r'<b>\d+</b><span>张原创图解</span>', '<b>14</b><span>张原创图解</span>', s, count=1)
s = re.sub(r'<b>\d+</b><span>张术语卡</span>', '<b>58</b><span>张术语卡</span>', s, count=1)
s = re.sub(r'<p class="lead">.*?</p>',
           '<p class="lead">把 fast.ai 创始人 Jeremy Howard 的深度学习实战经验拆成一条零基础学习路线：'
           '五分钟造出第一个模型、看懂梯度下降、玩转迁移学习。全球 600 万+ 播放的免费课程，'
           '从「是什么」讲到「怎么用」，不需要编程基础。</p>',
           s, count=1, flags=re.S)
s = re.sub(r'目标 · [^<]*', '目标 · 从 0 到看懂深度学习怎么落地', s, count=1)
s = re.sub(r'(<h1[^>]*>).*?(</h1>)', r'\1' + SHORT + r'\2', s, count=1, flags=re.S)
# hero 签名/reads
s = s.replace('硅谷大牛教你做 AI Evals', SHORT)
s = s.replace('Hamel 教你做 AI Evals', SHORT)

# ---------- 5. 课程正文 ----------
a = s.index('<section class="lesson" id="c0">')
b = s.index('<section class="lesson" id="exams">')
body = '\n<!-- ==================== 正文：fast.ai 深度学习 ==================== -->\n'
body += '\n\n'.join(LESSONS) + '\n\n'
s = s[:a] + body + s[b:]
# 课内自测的权威答案随 DOM 输出
if len(LESSONS) != len(ANSWERS):
    raise RuntimeError('LESSONS 与 ANSWERS 数量不一致')
for _qi, _answer in enumerate(ANSWERS):
    _old = '<div class="quiz" data-quiz="%d">' % _qi
    _new = '<div class="quiz" data-quiz="%d" data-correct="%d">' % (_qi, _answer)
    if s.count(_old) != 1:
        raise RuntimeError('课内自测序号异常: %d' % _qi)
    s = s.replace(_old, _new, 1)

# ---------- 6. 术语表 ----------
GLOSS = [
 ('深度学习','Deep Learning','让电脑从例子里学会本事的方法。'),
 ('fast.ai','fast.ai','免费教深度学习、出品 fastai 软件库的机构。'),
 ('迁移学习','Transfer Learning','借预训练模型的能力，只微调自己任务的部分。'),
 ('预训练模型','Pretrained Model','已在海量数据训好、可复用的模型。'),
 ('DataLoaders','DataLoaders','把数据分批打包送进模型的搬运工。'),
 ('微调','Fine-tuning','在大模型基础上用自己的数据做小幅调整。'),
 ('数据增强','Data Augmentation','训练时随机变换图片，防止死记硬背。'),
 ('混淆矩阵','Confusion Matrix','看清谁被认成谁的一张表。'),
 ('top losses','Top Losses','损失最大的样本，通常错得最离谱。'),
 ('损失函数','Loss Function','给模型错误打分的尺子。'),
 ('均方误差','MSE','猜的值与真值差的平方的平均。'),
 ('梯度','Gradient','参数该往哪个方向调的方向指示。'),
 ('梯度下降','Gradient Descent','朝损失变小的方向反复微调参数。'),
 ('学习率','Learning Rate','每次调参数迈的步子大小。'),
 ('反向传播','Backpropagation','高效计算每层梯度的算法。'),
 ('ReLU','Rectified Linear Unit','负数变0、正数不变的简单激活函数。'),
 ('激活函数','Activation','给网络加入非线性的函数。'),
 ('拟合','Fitting','调参数让函数曲线贴合数据。'),
 ('过拟合','Overfitting','死记训练数据，遇到新数据就拉胯。'),
 ('欠拟合','Underfitting','模型太简单，连训练数据都学不好。'),
 ('权重衰减','Weight Decay','惩罚过大参数、防止过拟合的手段。'),
 ('正则化','Regularization','防止过拟合、提升泛化的方法。'),
 ('校验集','Validation Set','调参时用来检验效果的一小部分数据。'),
 ('测试集','Test Set','最终评估用的、从没见过的数据。'),
 ('张量','Tensor','可有多维的数字表，数据通用格式。'),
 ('矩阵乘法','Matrix Multiplication','一次算完一大批乘加的核心运算。'),
 ('广播','Broadcasting','小张量自动对齐大张量做运算。'),
 ('归一化','Normalization','把各列数值调到相近范围。'),
 ('众数','Mode','一列里出现次数最多的值。'),
 ('隐藏层','Hidden Layer','输入输出之间的中间层。'),
 ('参数 / 权重','Parameters / Weights','模型里可被训练调整的数字。'),
 ('决策树','Decision Tree','用一连串是/否问题判断的树形流程图。'),
 ('随机森林','Random Forest','很多棵不同决策树一起投票。'),
 ('bagging','Bagging','多模型各自看部分数据再综合的方法。'),
 ('特征重要性','Feature Importance','衡量每列对预测贡献多大的指标。'),
 ('基尼','Gini','衡量决策树某次切分好坏的指标。'),
 ('协作过滤','Collaborative Filtering','用相似用户的喜好做推荐。'),
 ('潜因子','Latent Factors','隐藏的、描述用户口味/电影特点的数字。'),
 ('Embedding','Embedding','按编号查表得到一个数字向量。'),
 ('点积','Dot Product','向量对应相乘求和，衡量方向是否一致。'),
 ('偏差','Bias','加给用户/物品的调整值，如有人爱打高分。'),
 ('PCA','Principal Component Analysis','把高维数据压到低维以便可视化。'),
 ('卷积','Convolution','用小滤镜扫过图片提取特征。'),
 ('滤镜 / 卷积核','Filter / Kernel','在图片上滑动找边缘的小数字格子。'),
 ('池化','Pooling','缩小特征图、减少计算量。'),
 ('Dropout','Dropout','随机丢弃神经元防过拟合。'),
 ('CNN','Convolutional Neural Network','用卷积处理图像的神经网络。'),
 ('NLP','Natural Language Processing','让电脑处理理解人类语言。'),
 ('词嵌入','Word Embedding','把词变成意思相近则相近的向量。'),
 ('Transformer','Transformer','现代 NLP 主流架构，如 BERT。'),
 ('Hugging Face','Hugging Face','提供大量预训练模型和工具的平台。'),
 ('Gradio','Gradio','几行代码为模型做网页界面的工具。'),
 ('HF Spaces','Hugging Face Spaces','免费托管 AI 网页应用的地方。'),
 ('部署','Deployment','把模型放到网上让别人能用。'),
 ('数据偏见','Data Bias','数据里的不公平被模型学走放大。'),
 ('数据伦理','Data Ethics','思考 AI 该不该做、对谁好的学问。'),
 ('数据最小化','Data Minimization','只收集真正需要的数据。'),
 ('自上而下','Top-down','先做完整东西再挖原理的学习法。'),
]
rows = '\n'.join('        <tr><td>%s</td><td>%s</td><td>%s</td></tr>' % r for r in GLOSS)
gloss_new = ('<section class="lesson" id="gloss">\n  <div class="lesson-head">\n'
             '    <span class="lesson-num">附录</span>\n'
             '    <div><h2>术语速查表：一张表看懂所有黑话<span class="lesson-tag">收藏</span></h2>'
             '<p class="lesson-sub">忘了哪个词，回来查。</p></div>\n  </div>\n\n'
             '  <div class="tbl-wrap">\n    <table>\n      <thead><tr><th>中文</th><th>英文</th><th>大白话</th></tr></thead>\n'
             '      <tbody>\n' + rows + '\n      </tbody>\n    </table>\n  </div>\n'
             '</section>')
a = s.index('<section class="lesson" id="gloss">')
b = s.index('</section>', a) + len('</section>')
s = s[:a] + gloss_new + s[b:]

# ---------- 7. 题库 ----------
quiz_items = []
for i, lv in enumerate(LESSONS):
    m = re.search(r'<div class="quiz" data-quiz="\d+">(.*?)</div><!-- src:', lv, re.S)
    if not m:
        continue
    chunk = m.group(1)
    qm = re.search(r'<div class="quiz-q"><span class="quiz-n">[^<]*</span>(.*?)</div>', chunk, re.S)
    opts = re.findall(r'data-i="\d+">[A-D]\. ([^<]*)</button>', chunk)
    exp = re.search(r'<div class="quiz-exp"[^>]*>(.*?)</div>', chunk, re.S)
    srcm = re.search(r'<!-- src:([^ ]+) -->', lv)
    if not (qm and len(opts) == 4 and exp):
        print('WARN quiz parse fail at', i)
        continue
    qq = re.sub('<[^>]+>', '', qm.group(1)).strip()
    e = re.sub('<[^>]+>', '', exp.group(1)).strip()
    quiz_items.append({'q': qq, 'o': opts, 'a': ANSWERS[i % len(ANSWERS)],
                       'e': e, 's': (srcm.group(1) if srcm else '课程自测')})

boards2 = {}
for i, item in enumerate(quiz_items):
    key = 'board%d' % (i // 5 + 1)
    boards2.setdefault(key, {'chapters': [], 'items': []})
    boards2[key]['chapters'].append(i)
    boards2[key]['items'].append(item)
boards = {}
for bname, items in [('board1', CH1), ('board2', CH2), ('board3', CH3)]:
    boards.setdefault(bname, {'chapters': [], 'items': []})
    boards[bname]['items'].extend(items)
extra_mix = CH1[:5] + CH2[:6] + CH3[:6]
boards.setdefault('board4', {'chapters': [], 'items': []})['items'].extend(extra_mix)
for k, v in boards2.items():
    v['chapters'] = sorted(set(v['chapters']))
    if k in boards:
        boards[k]['chapters'] = v['chapters'] + boards[k]['chapters']
        boards[k]['items'] = v['items'] + boards[k]['items']
    else:
        boards[k] = v

# 重排补充题选项，让整体答案分布均匀
_target = [1, 2, 0, 3, 2, 0, 3, 1, 0, 3, 1, 2, 3, 1, 2, 0]
for _bi, (_bk, _bv) in enumerate(sorted(boards.items())):
    for _ii, _q in enumerate(_bv['items']):
        if _ii < 5:
            continue
        _want = _target[(_bi * 5 + _ii) % len(_target)]
        if _q['a'] == _want:
            continue
        _corr = _q['o'][_q['a']]
        _rest = [o for j, o in enumerate(_q['o']) if j != _q['a']]
        _new, _ri = [], 0
        for _j in range(4):
            if _j == _want: _new.append(_corr)
            else: _new.append(_rest[_ri]); _ri += 1
        _q['o'] = _new
        _q['a'] = _want

bank = 'var QUIZ_BANK=' + json.dumps(boards, ensure_ascii=False, separators=(',', ':')) + ';'
s = re.sub(r'var QUIZ_BANK=\{.*?\};\n', lambda m: bank + '\n', s, count=1, flags=re.S)

# ---------- 8. 品牌口径（清理共享骨架里前作的所有品牌痕迹）----------
brand_repl = {
 'Anthropic 教你造 AI Agent': SHORT,
 'Anthropic FDE教你在大厂落地 AI 智能体': SHORT,
 'Anthropic 工程师教你落地 AI Agent': SHORT,
 'Anthropic FDE 团队实战手册中文图解版': 'fast.ai 深度学习中文图解版',
 'Anthropic 教你<br>': 'fast.ai 教你<br>',
 '造 AI Agent': '学深度学习',
 '看懂大厂落地 AI': '看懂深度学习',
 '大厂怎么落地 AI': '深度学习怎么落地',
 'FDE 预备役': '深度学习入门',
 'Agent 架构师预备役': '深度学习入门',
 'FDE 预备役': '深度学习入门',
 '满分！你已经摸到 FDE 的门了': '满分！你已经摸到深度学习的门了',
 '满分！你已经摸到 Agent 架构师的门了': '满分！你已经摸到深度学习的门了',
 '段位：FDE 预备役': '段位：深度学习入门',
 '段位：Agent 架构师预备役': '段位：深度学习入门',
 '我看到你在读《Anthropic FDE教你在大厂落地 AI 智能体》': '我看到你在读《fast.ai 创始人教你深度学习》',
 '我看到你在读《Anthropic 教你造 AI Agent》': '我看到你在读《fast.ai 创始人教你深度学习》',
 '我看到你在读《Anthropic大企业AI落地指南》': '我看到你在读《fast.ai 创始人教你深度学习》',
 '我看到你在读《硅谷大牛教你做 AI Evals》': '我看到你在读《fast.ai 创始人教你深度学习》',
 "'Anthropic FDE 团队'": "'fast.ai'",
 "'Anthropic'": "'fast.ai'",
 '你距离Anthropic团队更近了': '你离深度学习入门更近了',
 '你离 Agent 架构师更近了': '你离深度学习入门更近了',
 '你离 Evals 内行更近了': '你离深度学习入门更近了',
 'class="wm" aria-hidden="true">Anthropic FDE · 大厂落地 AI 智能体': 'class="wm" aria-hidden="true">fast.ai · 深度学习',
 'class="wm" aria-hidden="true">Anthropic · Building Effective Agents': 'class="wm" aria-hidden="true">fast.ai · 深度学习',
 'class="wm" aria-hidden="true">Hamel · AI Evals FAQ': 'class="wm" aria-hidden="true">fast.ai · 深度学习',
 '内容原作：Anthropic FDE 团队《How Anthropic\'s engineers turn ideas into AI agents》': '内容原作：fast.ai《Practical Deep Learning for Coders》',
 '内容原作：Anthropic《Building Effective Agents》（Erik S. & Barry Zhang）': '内容原作：fast.ai《Practical Deep Learning for Coders》',
 '内容原作：Hamel Husain & Shreya Shankar《AI Evals: Everything You Need to Know》': '内容原作：fast.ai《Practical Deep Learning for Coders》',
 'https://github.com/laowang-ai-xbb/anthropic-fde-agent-field-guide': 'https://github.com/laowang-ai-xbb/fastai-illustrated-zh',
 'https://github.com/laowang-ai-xbb/effective-agents-illustrated': 'https://github.com/laowang-ai-xbb/fastai-illustrated-zh',
 'https://github.com/laowang-ai-xbb/evals-illustrated': 'https://github.com/laowang-ai-xbb/fastai-illustrated-zh',
 'AI Agent,Building Effective Agents,Anthropic,工作流,提示词链,路由,并行,调度者,评估循环,ACI,工具设计,零基础图解教程':
     'fast.ai,深度学习,Practical Deep Learning,Jeremy Howard,迁移学习,梯度下降,CNN,零基础图解教程',
 'AI Evals,Evals,LLM judge,错误分析,错误分析四步法,二元评估,标注,trace,失败清单,CI 评估,护栏,零基础图解教程':
     'fast.ai,深度学习,Practical Deep Learning,Jeremy Howard,迁移学习,梯度下降,CNN,零基础图解教程',
 'AI Evals FAQ 中文图解版': 'fast.ai 深度学习中文图解版',
 'AI Evals 图解课': 'fast.ai 图解课',
 'Evals 内行': '深度学习入门',
 '造 AI Agent': '学深度学习',
 '看懂 AI Evals': '看懂深度学习',
 '我看懂了 AI Evals': '我看懂了深度学习',
 '· AI Evals 图解课': '· fast.ai 图解课',
 '· Anthropic 造 Agent 图解课': '· fast.ai 图解课',
}
for _old, _new in brand_repl.items():
    s = s.replace(_old, _new)

# ---------- 8a. 共享骨架里的 Google/Gemini/Agent 残留：全量清洗 ----------
# BASE 是最早的 Google 版教程，交互 JS / 证书 / 分享文案里仍有大量旧品牌字符串。
# 之前四套教程是逐级继承（Google→Anthropic→Agents→Evals），各自只清洗上一层；
# fast.ai 直接继承 Google 版，必须在这里一次性清干净。
s = re.sub(r'\s*<details><summary>原作参考资料（8 个视频来源）</summary>.*?</details>',
           '', s, count=1, flags=re.S)
s = s.replace('内容原作：Google Gemini 团队《Building Reliable AI Agents with Gemini Neon 4》。本页为中文零基础图解改写版，按学习逻辑重新编排、补充白话解释与原创示意图，非逐字翻译。',
              '内容原作：fast.ai《Practical Deep Learning for Coders》（Jeremy Howard & Rachel Thomas）。本页为中文零基础图解改写版，按学习逻辑重新编排、补充白话解释与原创示意图，非逐字翻译。')
# h1 innerHTML 彩蛋（注意：原文是普通双引号 class="grad"，旧正则多转义了一层导致从未命中）
s = re.sub(r"h1\.innerHTML='[^']*<br><span class=\"grad\">[^']*</span>';",
           "h1.innerHTML='fast.ai 创始人教你<br><span class=\"grad\">零基础深度学习</span>';", s, count=1)
_google_copy = [
 ('Google Gemini 团队教你造AI智能体', SHORT),
 ('教你造AI智能体', '学深度学习'),
 ('造AI智能体', '学深度学习'),
 ('🎯 目标：从 0 到能设计可靠智能体', '🎯 目标：从 0 到看懂深度学习怎么落地'),
 ('🏆 优秀！你已经掌握了可靠智能体的核心框架。', '🏆 优秀！你已经掌握了深度学习的核心框架。'),
 ("title:'我的 AI 智能体学习笔记'", "title:'我的深度学习学习笔记'"),
 ("title:'教你造AI智能体 · '+courseName(id)", "title:'学深度学习 · '+courseName(id)"),
 ('/* ===== 段位证书：Canvas 绘制（Google 设计语言）+ 三出口 ===== */',
  '/* ===== 段位证书：Canvas 绘制（fast.ai 课堂风格）+ 三出口 ===== */'),
 ('/* 顶部 Google 四色条 */', '/* 顶部 fast.ai 琥珀金条 */'),
 ("ctx.fillText('Google Gemini 团队',W/2,235);", "ctx.fillText('fast.ai 图解课',W/2,235);"),
 ("ctx.fillText('教你造AI智能体',W/2,305);", "ctx.fillText('零基础深度学习',W/2,305);"),
 ("ctx.fillText('AI 智能体',W/2,580);", "ctx.fillText('深度学习',W/2,580);"),
 ("title:'我学会造了 AI 智能体'", "title:'我学会了深度学习'"),
 ('学会造 AI 智能体', '学会深度学习'),
 ('满分 19/19！', '满分 14/14！'),
 ('满分！可以去应聘 Google 了 😎', '满分！你已经摸到深度学习的门了 🎓'),
 ('/* Google 品牌四色 + Gemini 渐变（产品身份色） */', '/* fast.ai 琥珀金 + 深墨蓝（品牌色） */'),
 ('（中性 Google 蓝）', '（中性墨蓝）'),
 ('/* 认证卡（Google 风） */', '/* 认证卡（fast.ai 风） */'),
 ("{min:0, name:'入门学徒', sub:'Agent Novice'}", "{min:0, name:'深度学习入门', sub:'DL Beginner'}"),
 ("{min:12, name:'架构学徒', sub:'Agent Apprentice'}", "{min:8, name:'模型调参手', sub:'Model Tuner'}"),
 ("{min:16, name:'可靠智能体工程师', sub:'Reliable Agent Engineer'}", "{min:11, name:'深度学习实践者', sub:'DL Practitioner'}"),
 ("{min:19, name:'Google 预备役', sub:'Google Ready'}", "{min:14, name:'fast.ai 毕业生', sub:'fast.ai Graduate'}"),
]
for _og, _ng in _google_copy:
    s = s.replace(_og, _ng)

# var TERMS：换成 fast.ai 专用术语词典（与正文术语表同源）
_fast_terms = {}
for _zh, _en, _df in GLOSS:
    _fast_terms[_zh] = {'en': _en, 'df': _df}
_terms_js = 'var TERMS=' + json.dumps(_fast_terms, ensure_ascii=False, separators=(',', ':')) + ';'
s = re.sub(r'var TERMS=\{.*?\};\n', lambda m: _terms_js + '\n', s, count=1, flags=re.S)
# 证书署名与画布署名
s = s.replace("ctx.fillText('Anthropic 工程师',W/2,235);", "ctx.fillText('fast.ai 图解课',W/2,235);")
s = s.replace("ctx.fillText('AI Evals 图解课',W/2,235);", "ctx.fillText('fast.ai 图解课',W/2,235);")
s = s.replace("ctx.fillText('Gemini 团队实战手册中文图解版 · 已在 GitHub 开源',W/2+25,", "ctx.fillText('fast.ai 深度学习中文图解版 · 已在 GitHub 开源',W/2+25,")
s = s.replace('造 AI Agent', '学深度学习').replace('大厂怎么落地 AI', '深度学习怎么落地')
s = s.replace('做 AI Evals', '学深度学习')
# 品牌标记 svg：换成一个「闪电学习」标记
_FAST_MARK = ('<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" focusable="false">'
              '<path d="M13 2 4 14h6l-1 8 9-12h-6l1-8z" fill="currentColor"/></svg>')
s = s.replace('<span class="dot">✦</span>', '<span class="dot">' + _FAST_MARK + '</span>')
s = s.replace('<a href="#gloss"><span class="n">★</span>', '<a href="#gloss"><span class="n">Aa</span>')
s = s.replace('<a href="#exams"><span class="n">✎</span>', '<a href="#exams"><span class="n">?</span>')
s = s.replace('<div class="cert-star" aria-hidden="true">✦</div>', '<div class="cert-star" aria-hidden="true">F</div>')
s = s.replace('<div class="cert-star" aria-hidden="true">A</div>', '<div class="cert-star" aria-hidden="true">F</div>')
s = s.replace('<div class="cert-star" aria-hidden="true">E</div>', '<div class="cert-star" aria-hidden="true">F</div>')
s = s.replace('✦ 满分 · 金卡 ✦', '满分 · 金卡')
s = s.replace('段位：我学会造了 AI 智能体', '段位：深度学习入门')

# ---------- 8b. 配色：琥珀金 + 深墨蓝，与电光蓝/暖陶土彻底分离 ----------
_THEME_COLORS = {
    '#D97757': '#E8A317', '#B85C3C': '#A66D05', '#C8643F': '#E8A317',
    '#E08A6B': '#F5C451', '#A8556B': '#E5484D', '#B9382E': '#93222A',
    '#D9A441': '#F5B301', '#5E8C6A': '#22A06B', '#F0EEE6': '#F7F9FC',
    '#191919': '#101828', '#5C5A55': '#475467', '#8A8780': '#667085',
    '#E3DFD5': '#D6E0EE', '#F7EDE6': '#FFF7E3', '#FBEDE6': '#FFF7E3',
    '#8B3E20': '#7A4E00', '#B9B2A4': '#98A2B3', '#6B675F': '#56607F',
    '#4A4841': '#33415C', '#DCD7CB': '#E6E9F0', '#F7F5F0': '#F7F9FC',
    '#F2EFE7': '#EDF3FC', '#1F1E1B': '#0B1220', '#282622': '#131B2E',
    '#B8B4AA': '#B5C0D4', '#3A3731': '#2A3750', '#3A2B24': '#16294A',
    '#F0D9CC': '#FFF0C2', '#174ea6': '#0B7D70', '#f5f9ff': '#FFFCF0',
    '#FAF8F3': '#F7F9FC', '#FBF2DE': '#FFFAEB', '#FAF2DE': '#FFFAEB',
    '#EEF3EC': '#E8F8EF', '#A04335': '#93222A', '#C25B4B': '#E5484D',
    '#F9EAE6': '#FDECEC', '#7C3227': '#7A4E00', '#A97A22': '#B54708',
    '#C99A3C': '#F5B301', '#77591A': '#93370D', '#6F8F79': '#12B76A',
    '#4E6E58': '#027A48', '#3C5944': '#05603A', '#B08A5A': '#0FB5A0',
    '#8A6A3F': '#0E7490', '#6B4F2E': '#155E75', '#F5F0E6': '#ECFEFF',
    '#B07C6E': '#7A5AF8', '#8F5C50': '#6941C6', '#F7EBE7': '#F4F3FF',
    '#704237': '#5925DC', '#A9A297': '#98A2B3', '#777169': '#667085',
    '#F2F0EA': '#F2F4F7',
    # Evals 电光蓝系（若 BASE 含残留）
    '#155EEF': '#E8A317', '#0E7490': '#A66D05', '#84ADFF': '#F5C451',
    '#06B6D4': '#0FB5A0', '#D92D20': '#E5484D', '#F79009': '#F5B301',
    '#039855': '#22A06B', '#ECFEFF': '#E8F8EF', '#EAF1FF': '#FFF7E3',
    '#101828': '#101828', '#0B4A6F': '#7A4E00',
    # Google 证书/按钮遗留色（大写十六进制、四色条、网格线）——证书 Canvas 不受 CSS 覆盖
    '#174EA6': '#A66D05', '#4285F4': '#E8A317', '#9B72CB': '#F5B301',
    '#EA4335': '#E5484D', '#FBBC04': '#F5B301', '#34A853': '#22A06B',
    '#202124': '#101828', '#5f6368': '#475467', '#dadce0': '#D6E0EE',
    '#1e8e3e': '#22A06B', '#81c995': '#0FB5A0',
}
for _old_color, _new_color in _THEME_COLORS.items():
    s = s.replace(_old_color, _new_color)
s = s.replace('217,119,87', '232,163,23')
s = s.replace('21,94,239', '232,163,23')
s = s.replace('66,133,244', '232,163,23')
s = s.replace('rgba(240,238,230,.96)', 'rgba(247,249,252,.96)')
s = s.replace('rgba(243,246,251,.96)', 'rgba(247,249,252,.96)')
s = s.replace('rgba(31,30,27,.96)', 'rgba(11,18,32,.96)')
s = s.replace('暖陶土', '琥珀金').replace('电光蓝', '琥珀金').replace('AI 质量实验室', 'fast.ai 课堂')
s = s.replace('质量实验室色系', 'fast.ai 课堂色系')

_FAST_CSS = '''
/* ---------- fast.ai 课堂：暖金点缀、深墨蓝墨迹、课堂笔记本质感 ---------- */
body{
  background-image:radial-gradient(rgba(232,163,23,.06) 1px,transparent 1px);
  background-size:26px 26px;
}
html[data-theme="dark"] body{
  background-image:radial-gradient(rgba(245,196,81,.07) 1px,transparent 1px);
}
.brand .logo .dot{border-radius:9px;background:var(--gemini)}
.hero .tag,.hero .meta span{border-radius:9px;letter-spacing:.02em}
.hero-stats b{font-family:ui-monospace,"Cascadia Mono","SFMono-Regular",Consolas,monospace!important}
.hero-stats>*,.readme .card,.oneline{border-radius:13px}
.hero-sign{border-radius:14px}
html[data-theme="dark"] .cert-card h3{color:var(--ink)}
'''
_labs = s.rindex('</style>')
s = s[:_labs] + '\n' + _FAST_CSS + '\n' + s[_labs:]

# ---------- 8c. 移动端竖版图解 ----------
import re as _re2
s = _re2.sub(r'\n?<figure class="mobile-only".*?</figure>', '', s, flags=_re2.S)
_figs = _re2.findall(r'<figure aria-label=.*?</figure>', s, _re2.S)
print('mobile figures generated:', len(_figs))
for _i, _fig in enumerate(_figs, 1):
    _mf = make_mobile_figure(_fig, _i)
    if _mf:
        s = s.replace(_fig, _fig + '\n' + _mf, 1)

_MOBILE_CSS = '''
/* ---------- 图解双版本：PC 横版 / 手机竖版 ---------- */
figure.mobile-only{display:none}
@media (max-width:640px){
  figure:not(.mobile-only){display:none}
  figure.mobile-only{display:block}
  .diagram{overflow:visible!important}
  .diagram .wm+svg{min-width:0!important;width:100%!important;height:auto!important}
  .diagram svg{width:100%!important;height:auto!important;max-width:100%!important}
}
'''
_l2 = s.rindex('</style>')
s = s[:_l2] + '\n' + _MOBILE_CSS + '\n' + s[_l2:]

# ---------- 9. 无障碍课程地图 ----------
s = re.sub(r'(<nav data-a11y-map[^>]*>).*?(</nav>)',
           lambda m: m.group(1) + ''.join('<a href="#c%d">第%d课</a>' % (i, i) for i in range(14)) +
           '<a href="#gloss">术语表</a><a href="#exams">章节测试</a><a href="#finalexam">全书测试</a>' + m.group(2),
           s, count=1, flags=re.S)

# ---------- 10. 证书画布口径 ----------
s = s.replace("ctx.fillText('学深度学习',W/2,305)", "ctx.fillText('深度学习',W/2,305)")
s = s.replace("ctx.fillText('做 AI Evals',W/2,305)", "ctx.fillText('深度学习',W/2,305)")

# ---------- 11. 头像内嵌 + 遗留符号 / 旧仓库链接 ----------
import base64
_av = os.path.join(os.path.dirname(ROOT), 'avatar.png')
with open(_av, 'rb') as _f:
    _avb64 = 'data:image/png;base64,' + base64.b64encode(_f.read()).decode('ascii')
s = s.replace('src="./avatar.png"', 'src="' + _avb64 + '"')
s = s.replace('https://github.com/laowang-ai-xbb/ai-agent-visual-playbook',
              'https://github.com/laowang-ai-xbb/fastai-illustrated-zh')
s = s.replace('✦', '◆').replace('★', '♥').replace('☆', '♡')

io.open(OUT, 'w', encoding='utf-8').write(s)
print('OUT:', OUT)
print('size:', len(s), 'bytes (was', orig, ')')
print('lessons:', len(LESSONS), 'quiz items:', len(quiz_items), 'gloss:', len(GLOSS))
print('boards:', {k: len(v['items']) for k, v in boards.items()})
