# -*- coding: utf-8 -*-
"""fast.ai 中文图解教程独立视觉：图标 x2 / 封面 x2 / 资产 zip。

设计概念：fast.ai 课堂——琥珀金 + 深墨蓝 + 松石青，
主符号为「闪电」（与教程内品牌标记一致）+ 课程便签卡片。
刻意避开 Evals 的扫描镜/放大镜、Anthropic 的陶土色与阶梯、Google 的四色条。
封面事实来源：course.fast.ai 官方课程页（2026-12 查询）。
"""
import os
import zipfile
from PIL import Image, ImageDraw, ImageFont

D = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(D)

INK = (16, 24, 40)
INK_2 = (26, 39, 66)
INK_3 = (42, 59, 92)
GOLD = (232, 163, 23)
GOLD_D = (166, 109, 5)
GOLD_L = (245, 196, 81)
TEAL = (15, 181, 160)
TEAL_D = (11, 125, 112)
GREEN = (34, 160, 107)
CREAM = (255, 252, 240)
PAPER = (247, 249, 252)
WHITE = (255, 255, 255)
SUB = (71, 84, 103)
MUTED = (102, 112, 133)
PALE = (181, 192, 212)
LINE = (214, 224, 238)
RED = (229, 72, 77)

TITLE_FONT = "C:/Windows/Fonts/Noto Sans SC Medium (TrueType).otf"
SANS_CN = "C:/Windows/Fonts/Noto Sans SC (TrueType).otf"
SANS_MD = "C:/Windows/Fonts/Noto Sans SC Medium (TrueType).otf"
MONO = "C:/Windows/Fonts/consola.ttf"
GH_REPO = "github.com/laowang-ai-xbb/fastai-illustrated-zh"


def font(path, size):
    try:
        return ImageFont.truetype(path, int(size))
    except Exception:
        return ImageFont.truetype("C:/Windows/Fonts/msyh.ttc", int(size))


def text_width(d, text, f):
    box = d.textbbox((0, 0), text, font=f)
    return box[2] - box[0]


def pill(d, x, y, text, fg, bg, outline=None, size=30, pad_x=24, h=58, mono=False):
    f = font(MONO if mono else SANS_MD, size)
    w = text_width(d, text, f) + pad_x * 2
    d.rounded_rectangle((x, y, x + w, y + h), radius=h // 2, fill=bg,
                        outline=outline, width=2 if outline else 1)
    d.text((x + w / 2, y + h / 2 - 1), text, font=f, fill=fg, anchor="mm")
    return w


def rich_line(d, x, y, runs, f):
    """在同一基线上绘制多色文字。runs=[(文字, 颜色)]。"""
    cursor = x
    for value, color in runs:
        d.text((cursor, y), value, font=f, fill=color)
        cursor += text_width(d, value, f)


def dark_grid(d, W, H):
    for x in range(0, W, 96):
        d.line((x, 0, x, H), fill=(23, 33, 54), width=1)
    for y in range(0, H, 96):
        d.line((0, y, W, y), fill=(23, 33, 54), width=1)
    for x in range(48, W, 192):
        for y in range(48, H, 192):
            d.ellipse((x - 2, y - 2, x + 2, y + 2), fill=(45, 61, 94))


def light_grid(d, W, H):
    for x in range(34, W, 96):
        d.line((x, 0, x, H), fill=(235, 239, 246), width=1)
    for y in range(0, H, 96):
        d.line((34, y, W, y), fill=(235, 239, 246), width=1)


def bolt(d, cx, cy, h, color):
    """与 HTML 品牌标记同源的闪电符号。"""
    w = h * 0.58
    pts = [
        (cx + w * 0.10, cy - h * 0.50),
        (cx - w * 0.40, cy + h * 0.06),
        (cx - w * 0.02, cy + h * 0.06),
        (cx - w * 0.18, cy + h * 0.50),
        (cx + w * 0.42, cy - h * 0.10),
        (cx + w * 0.04, cy - h * 0.10),
    ]
    d.polygon(pts, fill=color)


def stack_mark(d, cx, cy, w, h, colors):
    """三层堆叠卡片，象征「模型由层组成」。"""
    for i, col in enumerate(colors):
        y = cy - h / 2 + i * h * 0.32
        inset = i * w * 0.06
        d.rounded_rectangle((cx - w / 2 + inset, y, cx + w / 2 - inset, y + h * 0.26),
                            radius=h * 0.06, fill=col)


def gh_mark(im, cx, cy, size, fill):
    """使用已渲染的官方 octicon 缓存重新着色，避免资产生成依赖 skia。"""
    source = Image.open(os.path.join(D, "gh-mark-official.png")).convert("RGBA")
    mark = Image.new("RGBA", source.size, tuple(fill) + (0,))
    mark.putalpha(source.getchannel("A"))
    mark = mark.resize((size, size), Image.LANCZOS)
    im.paste(mark, (int(cx - size / 2), int(cy - size / 2)), mark)


def paste_avatar(im, x, y, size):
    av = Image.open(os.path.join(ROOT, "avatar.png")).convert("RGB").resize((size, size), Image.LANCZOS)
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, size - 1, size - 1), fill=255)
    im.paste(av, (x, y), mask)


def footer(im, dark=True):
    """与画面同色的整合式页脚。"""
    W, H = im.size
    d = ImageDraw.Draw(im)
    fg = WHITE if dark else INK
    sub = PALE if dark else MUTED
    line = INK_3 if dark else LINE
    y = H - 176
    d.line((96, y, W - 96, y), fill=line, width=2)
    d.ellipse((92, H - 140, 180, H - 52), fill=GOLD if dark else TEAL)
    paste_avatar(im, 96, H - 136, 80)
    d.text((204, H - 136), "老王AI瞎bb", font=font(SANS_MD, 38), fill=fg)
    d.text((204, H - 84), "小红书 · 零基础图解", font=font(SANS_CN, 27), fill=sub)
    gh_mark(im, W - 112, H - 108, 42, fg)
    label = "GitHub 开源"
    lf = font(SANS_MD, 29)
    lw = text_width(d, label, lf)
    d.text((W - 142 - lw, H - 125), label, font=lf, fill=sub)
    rf = font(MONO, 20)
    rw = text_width(d, GH_REPO, rf)
    d.text((W - 96 - rw, H - 73), GH_REPO, font=rf, fill=sub)


def icon_a():
    S = 1024
    im = Image.new("RGB", (S, S), CREAM)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((72, 72, 952, 952), radius=210, fill=INK)
    # 课堂便签的两枚角标
    d.line((154, 290, 154, 154, 290, 154), fill=GOLD, width=14)
    d.line((734, 870, 870, 870, 870, 734), fill=TEAL, width=14)
    bolt(d, 480, 490, 520, GOLD)
    d.ellipse((744, 250, 828, 334), fill=TEAL)
    out = os.path.join(D, "图标-fastai-闪电-深色.png")
    im.save(out, "PNG", optimize=True)
    print("saved", out)
    return out


def icon_b():
    S = 1024
    im = Image.new("RGB", (S, S), CREAM)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((72, 72, 952, 952), radius=210, fill=GOLD)
    d.rounded_rectangle((116, 116, 908, 908), radius=174, outline=GOLD_L, width=4)
    bolt(d, 512, 500, 520, INK)
    d.ellipse((250, 760, 310, 820), fill=TEAL)
    d.ellipse((714, 214, 774, 274), fill=INK_2)
    out = os.path.join(D, "图标-fastai-闪电-金色.png")
    im.save(out, "PNG", optimize=True)
    print("saved", out)
    return out


def project_panel(d):
    """封面 A 主视觉：五分钟造出第一个模型的四步流。"""
    x, y, w, h = 96, 1000, 1344, 520
    d.rounded_rectangle((x, y, x + w, y + h), radius=30, fill=INK_2, outline=INK_3, width=3)
    d.text((x + 38, y + 34), "FIRST MODEL / 先做出来再说", font=font(MONO, 25), fill=GOLD_L)
    d.text((x + w - 38, y + 34), "5 MIN", font=font(MONO, 25), fill=TEAL, anchor="ra")
    d.line((x + 34, y + 84, x + w - 34, y + 84), fill=INK_3, width=2)
    steps = [
        ("01", "装好库", "pip install fastai", TEAL),
        ("02", "跑起模型", "几行代码训练", GOLD),
        ("03", "看它错哪", "混淆矩阵 + top losses", RED),
        ("04", "放上线", "Gradio 生成网页", GREEN),
    ]
    for i, (no, title, sub, color) in enumerate(steps):
        sx = x + 40 + i * 326
        d.rounded_rectangle((sx, y + 128, sx + 296, y + 430), radius=22,
                            fill=INK, outline=color, width=3)
        d.text((sx + 24, y + 150), no, font=font(MONO, 28), fill=color)
        d.text((sx + 24, y + 214), title, font=font(TITLE_FONT, 40), fill=WHITE)
        d.text((sx + 24, y + 292), sub, font=font(SANS_CN, 24), fill=PALE)
        if i < 3:
            d.polygon([(sx + 306, y + 270), (sx + 322, y + 280), (sx + 306, y + 290)], fill=GOLD)
    d.text((x + 40, y + 466), "先跑通完整流程，再回头补原理——这就是 fast.ai 的自上而下学习法",
           font=font(SANS_CN, 27), fill=PALE)


def cover_a():
    W, H = 1536, 2048
    im = Image.new("RGB", (W, H), INK)
    d = ImageDraw.Draw(im)
    dark_grid(d, W, H)
    d.text((96, 68), "FAST.AI / FIELD NOTES", font=font(MONO, 27), fill=GOLD_L)
    d.text((W - 96, 68), "01 / DEEP LEARNING", font=font(MONO, 27), fill=PALE, anchor="ra")

    pill(d, 96, 142, "JEREMY HOWARD × RACHEL THOMAS · FAST.AI 创始人", GOLD_L,
         INK_2, INK_3, 27, 25, 60)
    d.text((92, 268), "fast.ai 创始人", font=font(TITLE_FONT, 116), fill=WHITE)
    d.text((88, 420), "教你深度学习", font=font(TITLE_FONT, 152), fill=GOLD)
    d.text((96, 636), "Practical Deep Learning for Coders", font=font(SANS_MD, 42), fill=PALE)
    d.text((96, 716), "14 节中文图解 · 零基础也能跟", font=font(SANS_CN, 36), fill=WHITE)
    # 大标题旁的取景框
    d.line((1310, 300, 1416, 300, 1416, 406), fill=TEAL, width=7)
    d.line((1416, 574, 1416, 680, 1310, 680), fill=TEAL, width=7)

    project_panel(d)

    facts = [("600 万+", "课程播放"), ("100%", "免费开放"), ("高中数学", "就够用")]
    xx = 96
    for big, small in facts:
        fw = 440
        d.rounded_rectangle((xx, 1580, xx + fw, 1706), radius=20, fill=INK_2, outline=INK_3, width=2)
        d.text((xx + 26, 1602), big, font=font(TITLE_FONT, 46), fill=GOLD_L)
        d.text((xx + 26, 1660), small, font=font(SANS_CN, 25), fill=PALE)
        xx += fw + 18
    d.text((96, 1750), "先做出一个能用的 AI，再慢慢搞懂它为什么能用", font=font(TITLE_FONT, 45), fill=WHITE)
    footer(im, dark=True)
    out = os.path.join(D, "封面-fastai-A-创始人亲授.png")
    im.save(out, "PNG", optimize=True)
    print("saved", out)
    return out


def path_panel(d):
    """封面 B 主视觉：自上而下的三段学习路径。"""
    y, h = 1010, 500
    cards = [
        ("01", "先做出来", "5 分钟跑通第一个模型，先有成就感", TEAL),
        ("02", "再拆开看", "参数、损失、梯度下降，原理慢慢懂", GOLD),
        ("03", "回头补数学", "矩阵乘法和 GPU，只学用得上的部分", GREEN),
    ]
    for i, (no, title, sub, color) in enumerate(cards):
        cx = 96 + i * 462
        d.rounded_rectangle((cx, y, cx + 424, y + h), radius=26, fill=WHITE, outline=LINE, width=3)
        d.rounded_rectangle((cx + 28, y + 28, cx + 112, y + 90), radius=14, fill=color)
        d.text((cx + 70, y + 60), no, font=font(MONO, 28), fill=WHITE, anchor="mm")
        d.text((cx + 28, y + 130), title, font=font(TITLE_FONT, 52), fill=INK)
        d.text((cx + 28, y + 226), sub, font=font(SANS_CN, 26), fill=SUB)
        # 小示意：层 / 流程线
        for j in range(3):
            d.rounded_rectangle((cx + 28 + j * 120, y + 350, cx + 128 + j * 120, y + 424),
                                radius=12, fill=(239, 244, 251) if j != 1 else color)
        if i < 2:
            d.polygon([(cx + 432, y + 244), (cx + 456, y + 262), (cx + 432, y + 280)], fill=GOLD)


def cover_b():
    W, H = 1536, 2048
    im = Image.new("RGB", (W, H), CREAM)
    d = ImageDraw.Draw(im)
    light_grid(d, W, H)
    d.rectangle((0, 0, 34, H), fill=INK)
    d.rectangle((34, 0, 44, H), fill=GOLD)
    d.text((96, 68), "DEEP LEARNING / ZERO TO ONE", font=font(MONO, 27), fill=GOLD_D)
    d.text((W - 96, 68), "02 / PRACTICAL", font=font(MONO, 27), fill=MUTED, anchor="ra")

    pill(d, 96, 142, "零基础也能学会的深度学习课", GOLD_D, (255, 244, 214), GOLD_L, 30, 25, 60)
    d.text((92, 264), "不用先学完数学", font=font(TITLE_FONT, 108), fill=INK)
    d.text((88, 404), "再来学深度学习", font=font(TITLE_FONT, 126), fill=GOLD_D)
    d.text((96, 592), "把 fast.ai 的实战课，拆成零基础能懂的 14 张图解", font=font(SANS_CN, 36), fill=SUB)
    d.text((96, 660), "Jeremy Howard & Rachel Thomas 出品 · 中文图解改写版", font=font(SANS_MD, 32), fill=MUTED)

    badges = [("14 课", "完整路线"), ("58 张", "术语卡"), ("150+ 道", "自测题")]
    bx = 96
    for i, (big, small) in enumerate(badges):
        bw = 440
        d.rounded_rectangle((bx, 762, bx + bw, 908), radius=22, fill=WHITE, outline=LINE, width=2)
        d.text((bx + 28, 784), big, font=font(TITLE_FONT, 50), fill=TEAL_D if i != 1 else GOLD_D)
        d.text((bx + 28, 858), small, font=font(SANS_CN, 26), fill=MUTED)
        bx += bw + 18

    path_panel(d)

    d.text((96, 1580), "自上而下：先有作品，再懂原理", font=font(TITLE_FONT, 56), fill=INK)
    d.text((96, 1672), "迁移学习 · 梯度下降 · 随机森林 · 推荐系统 · CNN · NLP · 数据伦理",
           font=font(SANS_CN, 29), fill=SUB)
    d.text((96, 1742), "无需编程基础 · 免费开源 · 一张表看懂所有黑话", font=font(SANS_CN, 28), fill=MUTED)
    footer(im, dark=False)
    out = os.path.join(D, "封面-fastai-B-零基础也能学.png")
    im.save(out, "PNG", optimize=True)
    print("saved", out)
    return out


def pack_assets(paths):
    out = os.path.join(ROOT, "fast.ai-icon与封面.zip")
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        for p in paths:
            z.write(p, os.path.basename(p))
    print("zip:", out, os.path.getsize(out), "bytes")
    return out


if __name__ == "__main__":
    assets = [icon_a(), icon_b(), cover_a(), cover_b()]
    pack_assets(assets)
