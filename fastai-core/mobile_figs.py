# -*- coding: utf-8 -*-
"""移动端竖版图解。

数据来自 content.py 在生成宽版 SVG 时同时写入的 data-fig-cards 结构化元数据，
不再从 SVG 文本反推卡片——这样对比图、四象限、环形图都不会丢项或错位。
PC 横版 / 手机竖版都嵌进同一份 HTML，用 CSS media query 切换，手机端不横滑。
"""
import re, json, html

from content import C, WM

W = 420
PAD = 20
CARD_W = W - PAD * 2


def _esc(s):
    return html.escape(s or '', quote=True)


def _units(s):
    """CJK 算 1 个单位，ASCII 算 0.55，用于 SVG 文本换行估算。"""
    n = 0.0
    for ch in s:
        n += 0.55 if ord(ch) < 128 else 1.0
    return n


def _wrap(text, max_units):
    if not text:
        return []
    lines, cur, used = [], '', 0.0
    for ch in text:
        u = 0.55 if ord(ch) < 128 else 1.0
        if used + u > max_units and cur:
            lines.append(cur)
            cur, used = '', 0.0
        cur += ch
        used += u
    if cur:
        lines.append(cur)
    return lines


def _card(x, y, color, title, sub):
    main, deep, soft, txt = C.get(color, C['gray'])
    ts, ss = 15, 11.5
    tlines = _wrap(title, (CARD_W - 72) / ts) or ['']
    slines = _wrap(sub, (CARD_W - 72) / ss) if sub else []
    h = 16 + len(tlines) * 20 + (5 + len(slines) * 16 if slines else 0) + 15
    h = max(52, h)
    s = [f'<rect x="{x}" y="{y}" width="{CARD_W}" height="{h}" rx="10" fill="#FFFFFF" '
         f'stroke="#D6E0EE" stroke-width="1.2"/>']
    s.append(f'<circle cx="{x+20}" cy="{y+25}" r="3.2" fill="{main}"/>')
    ty = y + 27
    for line in tlines:
        s.append(f'<text x="{x+32}" y="{ty}" font-size="{ts}" fill="#101828" font-weight="700">{_esc(line)}</text>')
        ty += 20
    if slines:
        ty += 4
        for line in slines:
            s.append(f'<text x="{x+32}" y="{ty}" font-size="{ss}" fill="#475467">{_esc(line)}</text>')
            ty += 16
    return ''.join(s), h


def _arrow(x, y1, y2):
    return (f'<path d="M{x},{y1} L{x},{y2-5}" stroke="#98A2B3" stroke-width="1.4" fill="none"/>'
            f'<path d="M{x-4},{y2-5} L{x},{y2} L{x+4},{y2-5} Z" fill="#98A2B3"/>')


def parse_wide(figure_html):
    """读结构化元数据；老版本 figure 没有元数据时返回空列表。"""
    cap = re.search(r'<figcaption class="cap">(.*?)</figcaption>', figure_html, re.S)
    caption = re.sub('<[^>]+>', '', cap.group(1)).strip() if cap else ''
    lm = re.search(r'aria-label="图解：(.*?)"', figure_html, re.S)
    label = lm.group(1) if lm else ''
    dm = re.search(r'data-fig-cards="([^"]*)"', figure_html, re.S)
    if not dm:
        return [], caption, label, 'flow'
    try:
        data = json.loads(html.unescape(dm.group(1)))
        return data.get('cards', []), caption, label, data.get('kind', 'flow')
    except Exception:
        return [], caption, label, 'flow'


def build_mobile_svg(cards, caption, label, kind='flow'):
    """纵向排卡片，高度按内容自适应；流程类才有连接箭头。"""
    cards = [c for c in cards if c and c.get('t')]
    if not cards:
        return '', 0
    top, bottom = 22, 20
    gap = 12 if kind in ('flow', 'stack', 'cycle') else 10
    blocks, ys = [], []
    y = top
    for card in cards:
        body, h = _card(PAD, y, card.get('c', 'gray'), card.get('t', ''), card.get('s', ''))
        blocks.append(body)
        ys.append((y, h))
        y += h + gap
    HH = int(y - gap + bottom)
    s = [f'<rect x="0" y="0" width="{W}" height="{HH}" rx="12" fill="#F7F9FC"/>']
    cx = W / 2
    for i, body in enumerate(blocks):
        s.append(body)
        if i < len(blocks) - 1 and kind in ('flow', 'stack', 'cycle'):
            cy, ch = ys[i]
            s.append(_arrow(cx, cy + ch + 1, cy + ch + gap - 1))
    if kind == 'cycle':
        s.append(f'<text x="{cx}" y="{HH-6}" font-size="10.5" fill="#667085" text-anchor="middle">循环往复 · 持续改进</text>')
    return ''.join(s), HH


def make_mobile_figure(figure_html, idx):
    cards, caption, label, kind = parse_wide(figure_html)
    inner, HH = build_mobile_svg(cards, caption, label, kind)
    if not inner:
        return ''
    cap = caption or ('图解：' + label if label else '')
    return (f'<figure class="mobile-only" data-fig-mobile="{idx}" aria-label="{_esc(label)}">\n'
            f'  <div class="diagram"><span class="wm" aria-hidden="true">{WM}</span>\n'
            f'    <svg role="img" aria-label="图解：{_esc(label)}" viewBox="0 0 {W} {HH}" '
            f'preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">{inner}</svg>\n'
            f'  </div>\n'
            f'  <figcaption class="cap">{cap}</figcaption>\n</figure>')
