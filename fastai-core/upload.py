# -*- coding: utf-8 -*-
"""创建并部署 laowang-ai-xbb/fastai-illustrated-zh。

使用本机 git credential 获取 GitHub token；Contents API 自动处理已存在文件的 sha。
完成上传后设置仓库简介、topics 与 GitHub Pages。不会输出 token。
"""
import base64
import http.client
import json
import os
import subprocess
import time
import urllib.error
import urllib.parse
import urllib.request


def gh_token():
    out = subprocess.run(
        ["git", "credential", "fill"],
        input="protocol=https\nhost=github.com\n\n", capture_output=True, text=True,
        check=True, timeout=15
    ).stdout
    for line in out.splitlines():
        if line.startswith("password="):
            return line.split("=", 1)[1]
    raise RuntimeError("no github token via credential fill")


TOKEN = gh_token()
REPO = "laowang-ai-xbb/fastai-illustrated-zh"
REPO_API = "https://api.github.com/repos/" + REPO
API = REPO_API + "/contents"
WS = os.path.dirname(os.path.abspath(__file__))
DESCRIPTION = ("fast.ai 创始人教你深度学习｜Practical Deep Learning for Coders 中文零基础图解教程："
               "14 课、28 张双端图解、58 张术语卡、71 道自测，单文件 HTML 离线可读。")
HOMEPAGE = "https://laowang-ai-xbb.github.io/fastai-illustrated-zh/"
TOPICS = [
    "fastai", "deep-learning", "machine-learning", "neural-network", "pytorch",
    "transfer-learning", "gradient-descent", "cnn", "nlp", "random-forest",
    "collaborative-filtering", "jeremy-howard", "visual-guide", "chinese",
    "education", "tutorial", "data-science", "ai",
]


def _decode(raw):
    text = raw.decode("utf-8", errors="replace")
    if not text:
        return {}
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        return {"message": text[:500]}


def api(url, method="GET", data=None):
    body = json.dumps(data, ensure_ascii=False).encode("utf-8") if data is not None else None
    for attempt in range(3):
        req = urllib.request.Request(url, data=body, method=method)
        req.add_header("Authorization", "token " + TOKEN)
        req.add_header("Accept", "application/vnd.github+json")
        req.add_header("User-Agent", "WorkBuddy-Evals-Deploy")
        req.add_header("X-GitHub-Api-Version", "2022-11-28")
        if data is not None:
            req.add_header("Content-Type", "application/json")
        try:
            with urllib.request.urlopen(req, timeout=60) as response:
                return response.status, _decode(response.read())
        except urllib.error.HTTPError as exc:
            return exc.code, _decode(exc.read())
        except (http.client.IncompleteRead, ConnectionError, TimeoutError,
                urllib.error.URLError) as exc:
            if attempt == 2:
                return 502, {"message": "network retries exhausted: %s" % exc}
            time.sleep(1 + attempt)
    return 502, {"message": "network retries exhausted"}


def ensure_repo():
    status, response = api(REPO_API)
    if status == 200:
        print("REPO exists:", REPO)
        return
    if status != 404:
        raise RuntimeError("repo lookup failed: %s %s" % (status, response))
    status, response = api("https://api.github.com/user/repos", "POST", {
        "name": "fastai-illustrated-zh",
        "description": DESCRIPTION,
        "homepage": HOMEPAGE,
        "private": False,
        "has_issues": True,
        "has_wiki": False,
        "auto_init": True,
        "default_branch": "main",
    })
    if status != 201:
        raise RuntimeError("repo create failed: %s %s" % (status, response))
    print("REPO created:", response.get("html_url", REPO))


def upload(local, remote, message):
    remote_q = urllib.parse.quote(remote)
    sha = None
    status, current = api(API + "/" + remote_q)
    if status == 200:
        sha = current.get("sha")
    with open(os.path.join(WS, local), "rb") as file:
        content = base64.b64encode(file.read()).decode("ascii")
    data = {"message": message, "content": content, "branch": "main"}
    if sha:
        data["sha"] = sha
    status, response = api(API + "/" + remote_q, "PUT", data)
    ok = status in (200, 201)
    print(("%s [%s] %s" % ("OK " if ok else "ERR", status, remote)), flush=True)
    if not ok:
        print("   ", json.dumps(response, ensure_ascii=False)[:400], flush=True)
    return status, remote


def configure_repo():
    status, response = api(REPO_API, "PATCH", {
        "description": DESCRIPTION, "homepage": HOMEPAGE, "has_wiki": False,
    })
    print("REPO metadata:", status, flush=True)
    status, response = api(REPO_API + "/topics", "PUT", {"names": TOPICS})
    print("TOPICS:", status, len(TOPICS), flush=True)
    status, response = api(REPO_API + "/pages", "POST", {
        "source": {"branch": "main", "path": "/"},
    })
    if status == 409:
        status, response = api(REPO_API + "/pages", "PUT", {
            "source": {"branch": "main", "path": "/"},
        })
    if status not in (200, 201, 204, 409):
        raise RuntimeError("pages setup failed: %s %s" % (status, response))
    print("PAGES:", status, HOMEPAGE, flush=True)


if __name__ == "__main__":
    ensure_repo()
    jobs = [
        ("../fastai-深度学习零基础图解教程.html", "fastai-深度学习零基础图解教程.html", "docs: 完整版 HTML"),
        ("../fastai-深度学习零基础图解教程.html", "index.html", "docs: GitHub Pages 入口"),
        ("../fastai-深度学习-小红书小工具.zip", "fastai-深度学习-小红书小工具.zip", "docs: 小红书小工具 zip"),
        ("../fast.ai-icon与封面.zip", "fast.ai-icon与封面.zip", "docs: 图标封面 zip"),
        ("repo_readme.md", "README.md", "docs: README"),
        ("llms.txt", "llms.txt", "docs: llms.txt AI 爬虫索引"),
        ("../deploy-stage/LICENSE", "LICENSE", "chore: MIT license"),
        ("../fastai-minitool/index.html", "fastai-minitool/index.html", "chore: 小工具入口"),
        ("../fastai-minitool/app.js", "fastai-minitool/app.js", "chore: 小工具脚本"),
        ("../fastai-minitool/avatar.png", "fastai-minitool/avatar.png", "chore: 小工具头像"),
        ("build.py", "fastai-core/build.py", "chore: 生成工程 build"),
        ("content.py", "fastai-core/content.py", "chore: 生成工程 content"),
        ("lessons.py", "fastai-core/lessons.py", "chore: 生成工程 lessons"),
        ("extra_bank.py", "fastai-core/extra_bank.py", "chore: 题库 40 题"),
        ("mobile_figs.py", "fastai-core/mobile_figs.py", "chore: 移动图解"),
        ("ghpath.py", "fastai-core/ghpath.py", "chore: GitHub mark 渲染器"),
        ("gh-mark-official.png", "fastai-core/gh-mark-official.png", "chore: 官方 GitHub mark 缓存"),
        ("make_assets.py", "fastai-core/make_assets.py", "chore: 图标封面生成"),
        ("pack.py", "fastai-core/pack.py", "chore: 打包脚本"),
        ("verify.cjs", "fastai-core/verify.cjs", "chore: 回归测试"),
        ("upload.py", "fastai-core/upload.py", "chore: 上传器超时重试与失败退出"),
        ("图标-fastai-闪电-深色.png", "assets/icon-fastai-dark.png", "docs: 闪电图标深色版"),
        ("图标-fastai-闪电-金色.png", "assets/icon-fastai-gold.png", "docs: 闪电图标金色版"),
        ("封面-fastai-A-创始人亲授.png", "assets/cover-fastai-a.png", "docs: 封面创始人亲授版"),
        ("封面-fastai-B-零基础也能学.png", "assets/cover-fastai-b.png", "docs: 封面零基础也能学版"),
    ]
    failures = []
    for local, remote, message in jobs:
        status, name = upload(local, remote, message)
        if status not in (200, 201):
            failures.append((name, status))
    if failures:
        raise RuntimeError("upload failures: %s" % failures)
    configure_repo()
    print("done:", len(jobs), "files", flush=True)
