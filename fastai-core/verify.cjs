/* fast.ai 深度学习图解教程回归：node fastai-core/verify.cjs */
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('C:/Users/user1/AppData/Local/Temp/regtest/node_modules/jsdom');

const ROOT = path.join(__dirname, '..');
const HTML = fs.readFileSync(path.join(ROOT, 'fastai-深度学习零基础图解教程.html'), 'utf8');
let pass = 0, fail = 0;
const t = (name, ok, extra) => {
  if (ok) { pass++; console.log('  ✓ ' + name); }
  else { fail++; console.log('  ✗ ' + name + (extra !== undefined ? '  → ' + JSON.stringify(extra) : '')); }
};

/* ---------- 静态结构 ---------- */
console.log('\n[1] 静态结构');
t('文件存在且非空', HTML.length > 200000, HTML.length);
t('14 节课', (HTML.match(/<section class="lesson" id="c\d+">/g) || []).length === 14);
t('14 张宽版图解 + 14 张移动版', (HTML.match(/<figure aria-label=/g) || []).length === 14 &&
  (HTML.match(/<figure class="mobile-only"/g) || []).length === 14,
  [(HTML.match(/<figure aria-label=/g) || []).length, (HTML.match(/<figure class="mobile-only"/g) || []).length]);
t('图解都有 role=img + aria-label', (HTML.match(/<svg role="img" aria-label="图解：/g) || []).length >= 28);
t('术语表 58 行', (HTML.match(/<tr><td>/g) || []).length === 58);
t('含 JSON-LD LearningResource', /"@type": "LearningResource"/.test(HTML));
t('JSON-LD 指向 fast.ai 官网', /course\.fast\.ai/.test(HTML));
t('标题与 lead 新文案', HTML.includes('fast.ai 创始人教你深度学习') &&
  HTML.includes('五分钟造出第一个模型') && !HTML.includes('Hamel 教你做 AI Evals'));
t('无障碍课程地图', /data-a11y-map/.test(HTML));
t('键盘跳转链接', /skip-link/.test(HTML));
t('aria-live 播报区', /id="a11yLive"/.test(HTML));
t('头像已内嵌 base64', /data:image\/png;base64,iVBOR/.test(HTML) && !/src="\.\/avatar\.png"/.test(HTML));
t('琥珀金主题已注入', /#E8A317/.test(HTML) && /#0FB5A0/.test(HTML));
t('无旧品牌配色残留', !/#D97757|#155EEF|217,119,87|21,94,239/i.test(HTML));
t('移动端双版本 CSS', /figure\.mobile-only\{display:none\}/.test(HTML) && /@media \(max-width:640px\)/.test(HTML));

/* ---------- 品牌口径 ---------- */
console.log('\n[1b] 品牌口径');
t('无 Anthropic 残留', !/Anthropic/.test(HTML));
t('无 Evals 残留', !/Evals/.test(HTML));
t('无 Hamel / Shreya 残留', !/Hamel|Shreya/.test(HTML));
t('无 硅谷大牛 残留', !/硅谷大牛/.test(HTML));
t('无 FDE / Agent / 智能体 残留', !/FDE|Agent|智能体/.test(HTML.replace(/#[0-9A-Fa-f]{6}\b/g, '')));
t('无旧仓库名', !/anthropic-fde-agent-field-guide|effective-agents-illustrated|evals-illustrated/.test(HTML));
t('无 Gemini / Neon 残留', !/Gemini|Neon/.test(HTML));
t('无 8 个视频来源残留', !/youtu\.be/.test(HTML));
t('无 ✦/★ 装饰', !HTML.includes('✦') && !HTML.includes('★'));
t('证书使用 fast.ai F 标记', !/cert-star[^>]*>A</.test(HTML) && !/cert-star[^>]*>E</.test(HTML) && /cert-star[^>]*>F</.test(HTML));
t('新仓库名', HTML.includes('fastai-illustrated-zh'));
t('水印统一 fast.ai 品牌', /fast\.ai · (?:深度学习|Practical Deep Learning)/.test(HTML));

/* ---------- 内容对齐 fast.ai 原文 ---------- */
console.log('\n[2] 内容对齐原文');
const zhPoints = [
  ['Practical Deep Learning', 'Practical Deep Learning'],
  ['Jeremy Howard', 'Jeremy Howard'],
  ['Rachel Thomas', 'Rachel Thomas'],
  ['迁移学习', '迁移学习'],
  ['top losses', 'top losses'],
  ['混淆矩阵', '混淆矩阵'],
  ['学习率', '学习率'],
  ['梯度下降', '梯度下降'],
  ['随机森林', '随机森林'],
  ['Embedding', 'Embedding'],
  ['卷积', '卷积'],
  ['CNN', 'CNN'],
  ['NLP', 'NLP'],
  ['Gradio', 'Gradio'],
  ['数据伦理', '数据伦理'],
  ['自上而下', '自上而下'],
  ['数据增强', '数据增强'],
  ['预训练模型', '预训练模型'],
  ['GPU', 'GPU'],
  ['kaggle', 'Kaggle'],
];
zhPoints.forEach(([en, zh]) => t('覆盖要点 ' + en + ' → ' + zh, HTML.includes(zh)));

/* ---------- 题库 ---------- */
console.log('\n[3] 题库');
const bm = HTML.match(/var QUIZ_BANK=(\{.*?\});/s);
t('QUIZ_BANK 存在', !!bm);
if (bm) {
  const bank = JSON.parse(bm[1]);
  const keys = Object.keys(bank);
  t('4 个板块', keys.length === 4, keys);
  const items = keys.flatMap(k => bank[k].items);
  t('题目总数 >= 60', items.length >= 60, items.length);
  t('每题 4 个选项', items.every(q => q.o && q.o.length === 4));
  t('答案索引 0-3', items.every(q => Number.isInteger(q.a) && q.a >= 0 && q.a <= 3));
  t('每题都有讲解和出处', items.every(q => q.e && q.e.length > 5 && q.s));
  const dist = [0, 0, 0, 0]; items.forEach(q => dist[q.a]++);
  t('答案分布不极端（每档至少 10 题）', dist.every(n => n >= 10), dist);
  const courseItems = keys.slice(0, 3).flatMap(k => bank[k].items.slice(0, 5));
  const cd = [0, 0, 0, 0]; courseItems.slice(0, 14).forEach(q => cd[q.a]++);
  t('14 道课内自测覆盖全部四档', cd.every(n => n >= 2), cd);
}

/* ---------- 术语词典 ---------- */
console.log('\n[3b] 术语词典');
const tm = HTML.match(/var TERMS=(\{.*?\});/s);
t('TERMS 存在', !!tm);
if (tm) {
  const terms = JSON.parse(tm[1]);
  const names = Object.keys(terms);
  t('术语数 >= 50', names.length >= 50, names.length);
  t('深度学习术语在内', !!terms['深度学习'] && !!terms['迁移学习'] && !!terms['梯度下降']);
  t('无旧版智能体术语', !names.includes('智能体') && !names.includes('护栏'));
  t('释义完整', names.every(n => terms[n].en && terms[n].df && terms[n].df.length > 4));
}

/* ---------- DOM / 交互 ---------- */
console.log('\n[4] DOM 与交互');
(async () => {
  const dom = new JSDOM(HTML, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://fastai.test/' });
  const w = dom.window, d = w.document;
  const errors = [];
  w.addEventListener('error', e => errors.push(e.message || String(e.error)));
  w.AudioContext = function () {
    return { state: 'running', currentTime: 0, destination: {},
      createOscillator: () => ({ type: '', frequency: { value: 0 }, connect() {}, start() {}, stop() {} }),
      createGain: () => ({ gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }) };
  };
  await new Promise(r => setTimeout(r, 900));
  t('无致命脚本错误', errors.length === 0, errors);
  const lessons = d.querySelectorAll('.lesson[id^="c"]');
  t('DOM 中 14 节课', lessons.length === 14, lessons.length);
  t('DOM 中 14 个自测题', d.querySelectorAll('.quiz').length === 14, d.querySelectorAll('.quiz').length);
  t('DOM 中 56 个自测选项', d.querySelectorAll('.q-opt').length === 56, d.querySelectorAll('.q-opt').length);
  t('每节课都有下一段链接', [...lessons].every(l => l.querySelector('.lesson-foot')));
  t('术语表可查', d.querySelectorAll('#gloss tbody tr').length === 58);
  t('考试区存在', !!d.getElementById('exams') && !!d.getElementById('finalexam'));
  t('证书区存在', !!d.getElementById('certActions'));
  t('晒成绩单在非小红书隐藏', d.getElementById('caNote').hidden === true);
  const opt = d.querySelector('.q-opt');
  if (opt) {
    opt.click();
    await new Promise(r => setTimeout(r, 60));
    const exp = d.querySelector('.quiz-exp');
    t('自测点击后有反馈', exp && exp.hidden === false);
  }
  // 相册写入安全（小红书 JS-MEDIA-001）
  const scripts = (HTML.match(/<script(?![^>]*type=)[^>]*>([\s\S]*?)<\/script>/g) || []).join('\n');
  const saves = [...scripts.matchAll(/saveImageToPhotosAlbum\s*\(/g)];
  const gestureOk = saves.every(m => {
    const binds = [...scripts.slice(0, m.index).matchAll(/addEventListener\('(click|tap)'/g)];
    return binds.length && (m.index - binds[binds.length - 1].index) < 1200;
  });
  t('相册写入位于 click/tap 回调内', saves.length >= 2 && !/function\s+saveAlbum\s*\(/.test(scripts) && gestureOk);
  t('无静态相册写入坏模式', !/saveImageToPhotosAlbum\s*\(\s*\{\s*filePath\s*:\s*r\.filePath\s*\}\s*\)/.test(scripts) &&
    !/saveImageToPhotosAlbum\s*\(\s*\{\s*filePath\s*:\s*url\s*\}\s*\)/.test(scripts));
  console.log('\n结果: ' + pass + ' 通过 / ' + fail + ' 失败  (' + (pass + fail) + ' 项)\n');
  process.exit(fail ? 1 : 0);
})();
