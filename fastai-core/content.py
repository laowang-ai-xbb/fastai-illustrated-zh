# -*- coding: utf-8 -*-
"""fast.ai《Practical Deep Learning for Coders》—— 课程内容 + 图解生成器。
   知识源：course.fast.ai（Jeremy Howard & Rachel Thomas, Practical Deep Learning）
   把 Part 1 的 9 课 + 数据伦理 + Part 2 概览重组为零基础中文 14 课。"""

BRAND = 'fast.ai 创始人教你深度学习'
WM = "fast.ai · Practical Deep Learning"

# fast.ai 课堂配色：琥珀金 / 松石青 / 薄荷绿 / 靛紫 / 珊瑚红 / 石墨灰
# 键名保留旧名以兼容课程数据，视觉与 Anthropic 暖陶土、Evals 电光蓝完全分离
C = {
    'orange': ('#E8A317', '#A66D05', '#FFF7E3', '#7A4E00'),  # 主色·琥珀金
    'blue':   ('#0FB5A0', '#0B7D70', '#E4FAF6', '#0B5F56'),  # 松石青
    'green':  ('#22A06B', '#0E7048', '#E8F8EF', '#0B5C3A'),  # 薄荷绿
    'amber':  ('#F5B301', '#B07D00', '#FFF8E1', '#7A5600'),  # 蜂蜜黄
    'purple': ('#6D5BD0', '#4A3AA8', '#F0EEFF', '#372A80'),  # 靛紫
    'red':    ('#E5484D', '#B4232A', '#FDECEC', '#93222A'),  # 珊瑚红
    'gray':   ('#98A2B3', '#667085', '#F2F4F7', '#344054'),  # 石墨灰
}
SUBTLE = '#56607F'   # 次级说明文字（深浅背景通用）
INK_SOFT = '#33415C' # 卡片内正文

class SVGInner(str):
    """带结构化卡片元数据的 SVG 字符串。移动端图解直接读它，不再从 SVG 反推。"""
    def __new__(cls, text, cards, kind):
        obj = super().__new__(cls, text)
        obj.cards = cards
        obj.kind = kind
        return obj

def _box(x, y, w, h, color, title, sub='', fs=14, ss=11):
    main, deep, soft, txt = C[color]
    lines = [f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="10" fill="{soft}" stroke="{main}" stroke-width="1.5"/>']
    if sub:
        lines.append(f'<text x="{x+w/2}" y="{y+h/2-5}" font-size="{fs}" fill="{txt}" font-weight="700" text-anchor="middle">{title}</text>')
        lines.append(f'<text x="{x+w/2}" y="{y+h/2+15}" font-size="{ss}" fill="{SUBTLE}" text-anchor="middle">{sub}</text>')
    else:
        lines.append(f'<text x="{x+w/2}" y="{y+h/2+5}" font-size="{fs}" fill="{txt}" font-weight="700" text-anchor="middle">{title}</text>')
    return ''.join(lines)

def _ar(x1, y1, x2, y2, color='#98A2B3'):
    return (f'<defs><marker id="a{abs(hash((x1,y1,x2,y2)))%100000}" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">'
            f'<path d="M0,0 L7,3 L0,6 Z" fill="{color}"/></marker></defs>'
            f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{color}" stroke-width="2" '
            f'marker-end="url(#a{abs(hash((x1,y1,x2,y2)))%100000})"/>')

def _note(text, y=392):
    return f'<text x="380" y="{y}" font-size="12" fill="{SUBTLE}" text-anchor="middle" font-weight="600">{text}</text>'

def svg_flow(steps, note=''):
    n = len(steps)
    w = 132 if n >= 4 else 150
    gap = (700 - n * w) / (n + 1)
    s = ''
    for i, (t, sub, col) in enumerate(steps):
        x = gap + i * (w + gap)
        s += _box(x, 150, w, 96, col, t, sub, 13, 10.5)
        if i < n - 1:
            s += _ar(x + w + 4, 198, x + w + gap - 6, 198)
    cards = [{'t': t, 's': sub, 'c': col} for t, sub, col in steps]
    return SVGInner(s + _note(note), cards, 'flow')

def svg_stack(items, note=''):
    n = len(items)
    h = 50 if n >= 5 else 60
    gap = 12
    top = 100 - (n - 4) * 5
    s = ''
    for i, (t, sub, col) in enumerate(items):
        y = top + i * (h + gap)
        s += _box(150, y, 460, h, col, t, sub, 13, 10.5)
        if i < n - 1:
            s += _ar(380, y + h + 2, 380, y + h + gap - 2)
    cards = [{'t': t, 's': sub, 'c': col} for t, sub, col in items]
    return SVGInner(s + _note(note), cards, 'stack')

def svg_quad(quads, note=''):
    s = ''
    pos = [(56, 90), (400, 90), (56, 225), (400, 225)]
    for (t, sub, col), (x, y) in zip(quads, pos):
        s += _box(x, y, 304, 120, col, t, sub, 14, 11)
    s += '<line x1="380" y1="80" x2="380" y2="355" stroke="#D6E0EE" stroke-width="1.5" stroke-dasharray="4 4"/>'
    s += '<line x1="45" y1="217" x2="715" y2="217" stroke="#D6E0EE" stroke-width="1.5" stroke-dasharray="4 4"/>'
    cards = [{'t': t, 's': sub, 'c': col} for t, sub, col in quads]
    return SVGInner(s + _note(note), cards, 'quad')

def svg_compare(left, right, note=''):
    s = ''
    for x, (t, subs, col) in [(52, left), (398, right)]:
        main, deep, soft, txt = C[col]
        s += f'<rect x="{x}" y="96" width="310" height="270" rx="12" fill="{soft}" stroke="{main}" stroke-width="1.5"/>'
        s += f'<text x="{x+155}" y="128" font-size="16" fill="{txt}" font-weight="800" text-anchor="middle">{t}</text>'
        for i, sub in enumerate(subs):
            s += f'<circle cx="{x+28}" cy="{166+i*46}" r="4.5" fill="{main}"/>'
            s += f'<text x="{x+42}" y="{171+i*46}" font-size="12.5" fill="{INK_SOFT}">{sub}</text>'
    s += '<text x="380" y="238" font-size="28" fill="#98A2B3" text-anchor="middle">VS</text>'
    cards = [{'t': t, 's': ' · '.join(subs), 'c': col} for t, subs, col in (left, right)]
    return SVGInner(s + _note(note), cards, 'compare')

def svg_cycle(steps, note=''):
    import math
    n = len(steps)
    cx, cy, r = 380, 210, 132
    s = ''
    for i, (t, sub, col) in enumerate(steps):
        ang = -math.pi/2 + i * 2 * math.pi / n
        x = cx + r * math.cos(ang) - 62
        y = cy + r * math.sin(ang) - 32
        s += _box(x, y, 124, 64, col, t, sub, 12, 9.5)
        x1 = cx + (r + 5) * math.cos(ang + 2*math.pi/(2*n))
        y1 = cy + (r + 5) * math.sin(ang + 2*math.pi/(2*n))
        x2 = cx + (r + 5) * math.cos(ang + 2*math.pi/n - 0.14)
        y2 = cy + (r + 5) * math.sin(ang + 2*math.pi/n - 0.14)
        s += f'<path d="M{x1},{y1} A{r+5},{r+5} 0 0 1 {x2},{y2}" fill="none" stroke="#98A2B3" stroke-width="2" marker-end="url(#cyc)"/>'
    s = '<defs><marker id="cyc" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto"><path d="M0,0 L7,3 L0,6 Z" fill="#98A2B3"/></marker></defs>' + s
    s += f'<circle cx="{cx}" cy="{cy}" r="42" fill="#FFF7E3" stroke="#E8A317" stroke-width="2"/>'
    s += f'<text x="{cx}" y="{cy+5}" font-size="14" fill="#7A4E00" font-weight="800" text-anchor="middle">循环</text>'
    cards = [{'t': t, 's': sub, 'c': col} for t, sub, col in steps]
    return SVGInner(s + _note(note), cards, 'cycle')

def svg_grid_cards(items, note=''):
    n = len(items)
    cols = 3 if n >= 6 else 2
    rows = (n + cols - 1) // cols
    w = 216 if cols == 3 else 300
    gap = 20
    total_w = cols * w + (cols - 1) * gap
    x0 = (760 - total_w) / 2
    h = 68 if rows >= 4 else 84
    y0 = 96 - (rows - 3) * 10
    s = ''
    for i, (t, sub, col) in enumerate(items):
        r, c = divmod(i, cols)
        s += _box(x0 + c*(w+gap), y0 + r*(h+10), w, h, col, t, sub, 12.5, 10)
    cards = [{'t': t, 's': sub, 'c': col} for t, sub, col in items]
    return SVGInner(s + _note(note), cards, 'grid')

def svg_router(inputs, routes, note=''):
    s = ''
    s += _box(60, 160, 170, 92, inputs[0][2], inputs[0][0], inputs[0][1], 13, 10)
    ys = [96, 196, 296] if len(routes) == 3 else [110, 280]
    for (t, sub, col), y in zip(routes, ys):
        s += _box(430, y - 30, 250, 72, col, t, sub, 12.5, 10)
        s += _ar(232, 206, 428, y + 6)
    cards = [{'t': inputs[0][0], 's': inputs[0][1], 'c': inputs[0][2]}] + \
            [{'t': t, 's': sub, 'c': col} for t, sub, col in routes]
    return SVGInner(s + _note(note), cards, 'router')

def svg_orchestrator(workers, note=''):
    import math
    cx, cy, r = 380, 210, 128
    s = ''
    s += f'<circle cx="{cx}" cy="{cy}" r="52" fill="#FFF7E3" stroke="#E8A317" stroke-width="2"/>'
    s += f'<text x="{cx}" y="{cy - 4}" font-size="14" fill="#7A4E00" font-weight="800" text-anchor="middle">模型</text>'
    s += f'<text x="{cx}" y="{cy + 14}" font-size="10" fill="{SUBTLE}" text-anchor="middle">统一处理</text>'
    n = len(workers)
    for i, (t, sub, col) in enumerate(workers):
        ang = -math.pi / 2 + i * 2 * math.pi / n
        x = cx + r * math.cos(ang) - 66
        y = cy + r * math.sin(ang) - 27
        s += _box(x, y, 132, 54, col, t, sub, 12, 9.5)
        mx = cx + (r - 40) * math.cos(ang + 2 * math.pi / (2 * n))
        my = cy + (r - 40) * math.sin(ang + 2 * math.pi / (2 * n))
        s += f'<circle cx="{mx:.0f}" cy="{my:.0f}" r="4" fill="#98A2B3"/>'
    cards = [{'t': t, 's': sub, 'c': col} for t, sub, col in workers]
    return SVGInner(s + _note(note), cards, 'orchestrator')

def svg_evalloop(gen, eva, note=''):
    s = ''
    for x, (t, subs, col) in [(70, gen), (470, eva)]:
        main, deep, soft, txt = C[col]
        s += f'<rect x="{x}" y="120" width="220" height="180" rx="12" fill="{soft}" stroke="{main}" stroke-width="1.5"/>'
        s += f'<text x="{x + 110}" y="152" font-size="15" fill="{txt}" font-weight="800" text-anchor="middle">{t}</text>'
        for i, sub in enumerate(subs):
            s += f'<text x="{x + 110}" y="{182 + i * 24}" font-size="11.5" fill="{INK_SOFT}" text-anchor="middle">{sub}</text>'
    s += _ar(292, 175, 468, 175, '#98A2B3')
    s += '<text x="380" y="163" font-size="11" fill="#56607F" text-anchor="middle">初稿</text>'
    s += _ar(468, 245, 292, 245, '#98A2B3')
    s += '<text x="380" y="233" font-size="11" fill="#56607F" text-anchor="middle">反馈</text>'
    s += _ar(210, 302, 210, 352, '#98A2B3')
    s += _ar(550, 302, 550, 352, '#98A2B3')
    s += '<line x1="210" y1="352" x2="550" y2="352" stroke="#98A2B3" stroke-width="2"/>'
    s += _ar(550, 352, 630, 352, '#E8A317')
    s += '<text x="672" y="357" font-size="12.5" fill="#7A4E00" font-weight="800" text-anchor="middle">定稿</text>'
    s += '<text x="380" y="374" font-size="12" fill="#56607F" text-anchor="middle" font-weight="600">反复拉锯，直到达标</text>'
    cards = [{'t': gen[0], 's': ' · '.join(gen[1]), 'c': gen[2]},
             {'t': eva[0], 's': ' · '.join(eva[1]), 'c': eva[2]}]
    return SVGInner(s, cards, 'evalloop')

def fig(idx, inner, caption, label):
    import json as _json, html as _html
    cards = getattr(inner, 'cards', [])
    kind = getattr(inner, 'kind', 'flow')
    data = _html.escape(_json.dumps({'kind': kind, 'cards': cards}, ensure_ascii=False), quote=True)
    return (f'<figure aria-label="{label}" data-fig-cards="{data}">\n'
            f'  <div class="diagram" data-fig="{idx}"><span class="wm" aria-hidden="true">{WM}</span>\n'
            f'    <svg role="img" aria-label="图解：{label}" viewBox="0 0 760 420" xmlns="http://www.w3.org/2000/svg">'
            f'{inner}</svg>\n  </div>\n'
            f'  <figcaption class="cap">{caption}</figcaption>'
            f'<button type="button" class="fig-share" data-figshare="{idx}" aria-label="分享这张图解">'
            f'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C6.48 2 2 6.48 2 12c0 4.1 2.47 7.61 6 9.16-.08-.78-.16-1.97.03-2.82.17-.72 1.1-4.6 1.1-4.6s-.28-.56-.28-1.39c0-1.3.76-2.28 1.7-2.28.8 0 1.19.6 1.19 1.32 0 .8-.51 2.01-.78 3.13-.22.94.47 1.7 1.39 1.7 1.67 0 2.95-1.76 2.95-4.3 0-2.25-1.61-3.82-3.92-3.82-2.67 0-4.23 2-4.23 4.07 0 .8.31 1.67.7 2.14.08.09.09.18.07.27-.07.31-.24.98-.27 1.11-.04.18-.14.22-.33.13-1.25-.58-2.03-2.4-2.03-3.86 0-3.14 2.28-6.03 6.58-6.03 3.45 0 6.14 2.46 6.14 5.76 0 3.43-2.17 6.2-5.17 6.2-1.01 0-1.96-.53-2.29-1.15l-.62 2.37c-.22.87-.83 1.96-1.24 2.62.93.29 1.92.45 2.94.45 5.52 0 10-4.48 10-10S17.52 2 12 2z"/></svg>分享</button>\n</figure>')

def terms(*items):
    s = '<div class="terms">\n'
    for zh, en, df in items:
        s += f'    <div class="term"><div class="nm">{zh}<span class="en">{en}</span></div><div class="df">{df}</div></div>\n'
    return s + '  </div>'

ANSWERS = [1, 2, 0, 3, 1, 2, 0, 3, 2, 0, 3, 1, 2, 0]

def quiz(num, q, opts, ans, exp, src):
    target = ANSWERS[num % len(ANSWERS)]
    correct = opts[ans]
    others = [o for i, o in enumerate(opts) if i != ans]
    reordered, oi = [], 0
    for i in range(4):
        if i == target:
            reordered.append(correct)
        else:
            reordered.append(others[oi]); oi += 1
    s = f'<div class="quiz" data-quiz="{num}"><div class="quiz-q"><span class="quiz-n">自测 {num+1}</span>{q}</div><div class="quiz-opts">'
    for i, o in enumerate(reordered):
        s += f'<button type="button" class="q-opt" data-q="{num}" data-i="{i}">{chr(65+i)}. {o}</button>'
    return s + f'</div><div class="quiz-exp" data-exp="{num}" hidden>{exp}</div></div><!-- src:{src} -->'

def lesson(i, title, tag, sub, oneline, plain, sections, figure, term_cards, q):
    nxt = i + 1
    foot = (f'<a class="r" href="#c{nxt}">下一课：{sections[0][0]} →</a>' if nxt < 14
            else '<a class="r" href="#gloss">最后一站：术语速查表 →</a>')
    s = f'<section class="lesson" id="c{i}">\n  <div class="lesson-head">\n'
    s += f'    <span class="lesson-num">第 {i} 课</span>\n'
    s += f'    <div><h2>{title}<span class="lesson-tag">{tag}</span></h2><p class="lesson-sub">{sub}</p></div>\n  </div>\n\n'
    s += f'  <div class="oneline"><span class="k">一句话：</span>{oneline}</div>\n\n'
    s += f'  <div class="plain"><b>生活比喻：</b>{plain}</div>\n\n'
    for h, body in sections:
        s += f'  <h3 class="sec">{h}</h3>\n  {body}\n\n'
    s += '  ' + figure + '\n\n'
    s += '  ' + term_cards + '\n\n'
    s += '  <h3 class="sec">学完自测</h3>\n\n' + quiz(i, *q) + '\n'
    s += f'<div class="lesson-foot"><span></span>{foot}</div>\n</section>'
    return s
