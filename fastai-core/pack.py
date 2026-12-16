# -*- coding: utf-8 -*-
"""把 fast.ai 深度学习教程转成小红书小工具：脚本外置、去外链、打包 zip。

沿用已通过平台 JS-MEDIA-001 检测的相册写入手势写法（源文件内为 click 回调内联调用）。"""
import io, os, re, shutil, zipfile

ROOT = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.dirname(ROOT)
SRC = os.path.join(BASE, 'fastai-深度学习零基础图解教程.html')
MINI = os.path.join(BASE, 'fastai-minitool')
ZIP = os.path.join(BASE, 'fastai-深度学习-小红书小工具.zip')

s = io.open(SRC, encoding='utf-8').read()

# 小工具视口规范：锁缩放
s = s.replace('width=device-width, initial-scale=1.0, viewport-fit=cover',
              'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover')

# 去掉圆形回顶按钮
s, n1 = re.subn(r'<button class="to-top" id="toTop"[^>]*>[^<]*</button>\s*', '', s)

# 容器禁止跳转站外：去掉外链 href，保留可见文字
s, n2 = re.subn(r' href="https://[^"]+"', '', s)

# 脚本外置：合并全部普通 script（保留 ld+json 内联）
blocks = []
pat = re.compile(r'<script(?![^>]*\btype=)[^>]*>(.*?)</script>', re.S)
def collect(m):
    blocks.append(m.group(1).strip())
    return ''
s = pat.sub(collect, s)
script = '\n;\n'.join(b for b in blocks if b)
s = s.replace('</head>', '<script defer src="./app.js"></script>\n</head>', 1)

if not os.path.isdir(MINI):
    os.makedirs(MINI)
io.open(os.path.join(MINI, 'index.html'), 'w', encoding='utf-8').write(s)
io.open(os.path.join(MINI, 'app.js'), 'w', encoding='utf-8').write(script.strip() + '\n')
if not os.path.exists(os.path.join(MINI, 'avatar.png')):
    shutil.copyfile(os.path.join(BASE, 'avatar.png'), os.path.join(MINI, 'avatar.png'))

with zipfile.ZipFile(ZIP, 'w', zipfile.ZIP_DEFLATED) as z:
    for name in ['index.html', 'app.js', 'avatar.png']:
        z.write(os.path.join(MINI, name), name)

print('toTop removed:', n1, '| external href removed:', n2)
print('script blocks:', len(blocks), '| app.js:', len(script), 'bytes')
print('zip:', ZIP, os.path.getsize(ZIP), 'bytes')
