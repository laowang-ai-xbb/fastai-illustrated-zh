# -*- coding: utf-8 -*-
"""GitHub octicon mark 官方 path → PNG。skia-python 渲染（144.1）。
官方 path data 下载自 primalskill 素材库（mark-github-24）。"""
import io
import os

from PIL import Image

D = os.path.dirname(os.path.abspath(__file__))

# 官方 mark-github-24 path data（24x24 视箱，viewBox 0 0 24 24）
GH_D24 = (
    "M12.5.75C6.146.75 1 5.896 1 12.25c0 5.089 3.292 9.387 7.863 10.91.575.101.79-.244.79-.546 "
    "0-.273-.014-1.178-.014-2.142-2.889.532-3.636-.704-3.866-1.35-.13-.331-.69-1.352-1.18-1.625"
    "-.402-.216-.977-.748-.014-.762.906-.014 1.553.834 1.769 1.179 1.035 1.74 2.688 1.25 3.349.948"
    ".1-.747.402-1.25.733-1.538-2.559-.287-5.232-1.289-5.232-5.678 0-1.25.445-2.285 1.178-3.09"
    "-.115-.288-.517-1.467.115-3.048 0 0 .963-.302 3.163 1.17.92-.259 1.897-.388 2.875-.388"
    ".977 0 1.955.13 2.875.388 2.2-1.495 3.162-1.179 3.163-1.17.633 1.581.23 2.76.115 3.048"
    ".733.805 1.179 1.825 1.179 3.09 0 4.413-2.688 5.39-5.247 5.678.417.36.776 1.05.776 2.128 "
    "0 1.538-.014 2.774-.014 3.162 0 .302.216.662.79.547C20.709 21.637 24 17.324 24 12.25 "
    "24 5.896 18.854.75 12.5.75Z"
)


def github_mark(size=560, color=(25, 25, 25)):
    """官方 octicon path → RGBA PNG（任意目标色 + 透明背景）。"""
    import skia

    svg = ('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">'
           f'<path d="{GH_D24}" fill="#{color[0]:02x}{color[1]:02x}{color[2]:02x}"/></svg>')
    stream = skia.MemoryStream(svg.encode('utf-8'))
    svgdom = skia.SVGDOM.MakeFromStream(stream)
    dim = svgdom.containerSize()
    big = max(dim.width(), dim.height()) or 24.0
    scale = size / big
    surface = skia.Surface(size, size)
    with surface as c:
        c.clear(skia.ColorTRANSPARENT)
        c.scale(scale, scale)
        svgdom.render(c)
    img = surface.makeImageSnapshot()
    data = img.encodeToData()
    return Image.open(io.BytesIO(bytes(data))).convert('RGBA')


if __name__ == '__main__':
    here = D
    gh = github_mark(560)
    gh.save(os.path.join(here, 'gh-mark-official.png'), 'PNG', optimize=True)
    print('saved gh-mark-official.png, bbox:', gh.getbbox())
    gh.save(os.path.join(here, '_gh_preview.png'), 'PNG', optimize=True)
