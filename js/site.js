'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[char]);
const pad = number => String(number).padStart(2, '0');
const chapterOf = new Map(chapters.flatMap(ch => ch.sections.map(section => [section.id, ch])));
const topics = new Map(chapters.flatMap(ch => ch.sections.map(section => [section.id, section])));
for (const ch of chapters) {
  for (const topic of ch.sections) {
    for (const [type,title,id] of topic.blocks) {
      if (type !== 'sub') continue;
      chapterOf.set(id,ch);
      topics.set(id,{id,title,num:id.slice(2).replaceAll('-','.')});
    }
  }
}
const chapterStages = {'-checkpoint':'达标自测','-summary':'考前小结'};
const questionsByChapter = new Map(chapters.map(ch => [ch.id, checks.filter(q => chapterOf.get(q.point) === ch)]));

const storagePrefix = 'mechanical-manual:' + (location.protocol === 'file:' ? location.pathname : new URL('.', location.href).pathname);
const storageKey = storagePrefix + ':v2';
const legacyKey = storagePrefix + ':v1';
let canSave = true;
let storageNotice = '';
const blankState = () => ({done:[], reading:null, answers:{}, history:{}, marks:[]});

function restore() {
  try {
    const latest = localStorage.getItem(storageKey);
    const source = latest ?? localStorage.getItem(legacyKey);
    if (source === null) return blankState();
    const raw = JSON.parse(source);
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.done) || !raw.answers ||
        Array.isArray(raw.answers) || typeof raw.answers !== 'object' || !Array.isArray(raw.marks)) {
      throw new Error('Unrecognized progress record');
    }
    const validAnswer = item => typeof item?.correct === 'boolean' && typeof item.value === 'string';
    const answers = Object.fromEntries(checks.filter(q => validAnswer(raw.answers[q.id])).map(q=>[q.id,raw.answers[q.id]]));
    const reading = latest === null ? {chapter:raw.last, anchor:raw.last} : raw.reading;
    const chapter = chapters.find(ch => ch.id === reading?.chapter);
    const anchor = chapter && (chapterOf.get(reading.anchor) === chapter || Object.keys(chapterStages).some(stage=>reading.anchor === chapter.id + stage))
      ? reading.anchor : chapter?.id;
    return {
      done:[...new Set(raw.done.filter(id => chapters.some(ch => ch.id === id)))],
      reading:chapter ? {chapter:chapter.id, anchor} : null,
      answers,
      history:Object.fromEntries(Object.entries(answers).map(([id, answer]) => [id,
        Array.isArray(raw.history?.[id]) ? raw.history[id].filter(validAnswer) : [answer]])),
      marks:[...new Set(raw.marks.filter(id => checks.some(q => q.id === id)))]
    };
  } catch {
    storageNotice = '旧学习记录无法读取，原记录已保留。本次可继续复习，但进度暂不覆盖原记录。';
    return blankState();
  }
}
let state = restore();
try { localStorage.getItem(storageKey); } catch { canSave = false; }
function save() {
  try { if (!storageNotice) localStorage.setItem(storageKey, JSON.stringify(state)); }
  catch { canSave = false; }
  updateProgress();
}

const symbols = {Ld:'L|d',d0:'d|0',d1:'d|1',T回:'T|回',T始:'T|始',T终:'T|终',Rm:'R|m',Re:'R|e',Fm:'F|m',Fe:'F|e',Fb:'F|b',S0:'S|0',S1:'S|1',L0:'L|0',L1:'L|1',Ac1:'A|c1',Ac3:'A|c3',
  Accm:'A|ccm',AC1:'A|C1',AC3:'A|C3',ACcm:'A|Ccm',T1:'T|1',Tm:'T|m',Ak:'A|k',αk:'α|k',VK:'V|K',Fe3C:'Fe|3|C',
  'Rr0.2':'R|r0.2','σb':'σ|b','σs':'σ|s','σe':'σ|e','v形核':'v|形核','v长大':'v|长大','T再':'T|再','T熔':'T|熔','Cₗ':'C|左','Cᵣ':'C|右','fₗ':'f|左'};
const typographyTokens = /Ld|d[01]|T[回始终]|Fe3C|σ[bse]|v形核|v长大|T再|T熔|Cₗ|Cᵣ|fₗ|(?<![A-Za-z0-9])(?:Rr0\.2|Accm|ACcm|AC[13]|Ac[13]|R[me]|F[mb]|Fe(?=\s*[/／=＝]|$)|[SL][01]|T[1m]|Ak|αk|VK)(?![A-Za-z0-9])|[−-]?\d+(?:\.\d+)?(?:\s*[~～–−-]\s*\d+(?:\.\d+)?\s*)?(?:\s*(?:℃|°C|MPa|HRC|HBW|HBS|HB|mm²|mm|μm|J\/cm²|J\/m²|K|N|%C?))|\d+(?:\.\d+)?\s*[~～–]\s*\d+(?:\.\d+)?/g;
function technical(value) {
  const source = String(value);
  let result = '', end = 0;
  for (const match of source.matchAll(typographyTokens)) {
    result += escapeHtml(source.slice(end,match.index));
    const [base, sub, tail = ''] = (symbols[match[0]] || '').split('|');
    result += sub ? `<span class="numeric-run">${base}<sub>${sub}</sub>${tail}</span>` :
      `<span class="numeric-run">${escapeHtml(match[0])}</span>`;
    end = match.index + match[0].length;
  }
  return result + escapeHtml(source.slice(end));
}
function topicLink(id, text) {
  const topic = topics.get(id);
  return `<a href="#${id}">${escapeHtml(text || topic.num + ' ' + topic.title)}</a>`;
}
function table(headers, rows, referenceId = '') {
  const label = head => head.split(' / ')[0];
  return `<div class="table-scroll ${headers.length >= 3 ? 'stack-table' : ''}"><table role="table" aria-label="${escapeHtml(headers.map(label).join('、'))}"><thead role="rowgroup"><tr role="row">
    ${headers.map(head => `<th role="columnheader" scope="col"><span>${escapeHtml(label(head))}</span>${head.includes(' / ') ? `<small class="print-only" lang="en">${escapeHtml(head.split(' / ')[1])}</small>` : ''}</th>`).join('')}</tr></thead><tbody role="rowgroup">
    ${rows.map((row, index) => {
      const cells = referenceId ? row.slice(0,-1) : row;
      return `<tr role="row"${referenceId ? ` id="${referenceId}-row-${index}" tabindex="-1"` : ''}><th role="rowheader" scope="row">${referenceId ? topicLink(row.at(-1), cells[0]) : technical(cells[0])}</th>
        ${cells.slice(1).map((cell, i) => `<td role="cell"><span class="mobile-cell-label" aria-hidden="true">${escapeHtml(label(headers[i+1]))}</span><span>${technical(cell)}</span></td>`).join('')}</tr>`;
    }).join('')}</tbody></table></div>`;
}
const imageZoom = '<button type="button" class="image-zoom screen-only" data-image-zoom aria-haspopup="dialog">放大看图</button>';
function figure(file, width, height, caption, plain = false, showCaption = !plain) {
  return `<figure class="source-figure" data-figure-preview><img src="./assets/source/${file}" width="${width}" height="${height}" loading="lazy" alt="${escapeHtml(caption)}">
    <figcaption${plain ? ' class="screen-only"' : ''}>${showCaption ? escapeHtml(caption) : ''} ${imageZoom}
</figcaption></figure>`;
}
function renderTopic(topic, prefix = '') {
  const core = [], images = [], comparisons = [];
  let group = '';
  for (const [kind, value, ...args] of topic.blocks) {
    if (kind === 'sub') {
      group = value;
      core.push(`<h4 id="${prefix}${args[0]}" tabindex="-1">${escapeHtml(value)}</h4>`);
    } else if (kind === 'figure') {
      images.push(figure(value,...args));
    } else if (kind === 'compare') {
      comparisons.push(table(value,args));
    } else if (kind === 'table') {
      comparisons.push((group ? `<h4>${escapeHtml(group)}</h4>` : '') + table(value,args));
    } else {
      const key = value.match(/^.{1,23}?(?=：|——|（| = )/)?.[0] || '';
      core.push(`<p>${key ? '<strong>'+technical(key)+'</strong>' : ''}${technical(value.slice(key.length))}</p>`);
    }
  }
  return `<section class="topic exam" id="${prefix}${topic.id}" tabindex="-1">
    <h2><span class="point-number">${topic.num}</span> ${escapeHtml(topic.title)}</h2>
    <h3>核心定义与结论</h3>${core.join('')}
    <h3>PPT 原图导读</h3>${images.length ? '<div class="figure-grid">'+images.join('')+'</div>' : '<p class="meta">本节无配图</p>'}
    <h3>考场速记 / 对比表</h3><p class="study-note"><strong>${technical(topic.tip)}</strong></p>
    ${comparisons.join('')}
  </section>`;
}
function pageTitle(id, title, en, intro, extra = '') {
  return `<div class="view-heading"><p class="breadcrumb screen-only"><a href="#home">知识地图</a> <span aria-hidden="true">/</span> ${title}</p>
    <p class="eyebrow en" lang="en">${en}</p><h1 tabindex="-1" id="${id}-heading">${title}</h1><p class="lede">${intro}</p>${extra}</div>`;
}
function firstTopic(topic) { return topic; }
function sectionOptions(ch) {
  return ch.sections.map(item => `<option value="${item.id}">${item.num} ${escapeHtml(item.title)}</option>`).join('');
}
function sectionOutline(ch) {
  return ch.sections.filter(t => t.num.split('.').length === 2).map(topic => {
    const children = ch.sections.filter(item => item.num.startsWith(topic.num + '.'));
    const link = item => topicLink(item.id, item.num + ' ' + item.title.split('（')[0]);
    return `<li>${link(topic)}${children.length ? `<ol>${children.map(item=>`<li>${link(item)}</li>`).join('')}</ol>` : ''}</li>`;
  }).join('');
}
function renderChapter(ch, index) {
  const next = chapters[index + 1], prev = chapters[index - 1];
  const chapterPractice = practice.filter(item => chapterOf.get(item.point) === ch);

  const select = `<label class="chapter-jump">切换章节 <select data-chapter-jump>${chapters.map((item,i) => `<option value="${item.id}" ${item===ch?'selected':''}>${pad(i+1)} ${item.title}</option>`).join('')}</select></label>`;
  return `<article class="view chapter" id="${ch.id}" aria-labelledby="${ch.id}-heading" hidden>
    ${pageTitle(ch.id, ch.title, '<span lang="zh-CN">第 ' + (index+1) + ' 章</span><span class="print-only"> / ' + ch.en + '</span>', ch.intro)}
    <div class="chapter-index screen-only">${select}<div class="chapter-mobile"><label>章内目录<select data-section-jump aria-label="跳到章内知识点">
      <option value="${ch.id}">章节考点</option>${sectionOptions(ch)}
      <option value="${ch.id}-checkpoint">达标自测</option><option value="${ch.id}-summary">考前小结</option>
      </select></label><a class="button" href="#quiz-${ch.id}">本章自测</a></div></div>
    <div class="chapter-layout"><div>
      ${ch.sections.map(t => renderTopic(t)).join('')}
      <section class="chapter-stage" id="${ch.id}-checkpoint" tabindex="-1"><h2>达标自测</h2>
        <p>本章 ${questionsByChapter.get(ch.id).length} 题全部作答且每题最后一次均正确，即为已达标。</p>
        <p class="chapter-stats" data-chapter-stats="${ch.id}" aria-live="polite"></p>
        <div class="guide-nav screen-only"><a class="button primary" href="#quiz-${ch.id}">开始本章自测</a><a href="#wrong-${ch.id}">重练本章错题</a></div></section>
      <section class="chapter-summary" id="${ch.id}-summary" tabindex="-1"><h2>考前小结 <span class="en print-only" lang="en">Chapter review</span></h2><p>${technical(ch.summary)}</p><p lang="en" class="print-only">${ch.summaryEn}</p></section>
      <div class="chapter-end screen-only">
        <button class="chapter-done" type="button" data-done="${ch.id}" aria-pressed="false">标记本章已读</button>
        <a href="#home">回首页继续复习 ↗</a>
      </div>
      <nav class="siblings screen-only" aria-label="相邻章节">${prev ? `<a href="#${prev.id}">← ${prev.title}</a>` : '<a href="#home">← 知识地图</a>'}${next ? `<a href="#${next.id}">${next.title} →</a>` : '<a href="#quiz">自测练习 →</a>'}</nav>
    </div><aside class="chapter-tools screen-only">
      <nav aria-label="章内目录"><h2>章内目录</h2><ol class="chapter-outline"><li><a href="#${ch.id}">章节考点</a></li>${sectionOutline(ch)}
        <li><a href="#${ch.id}-checkpoint">达标自测</a></li><li><a href="#${ch.id}-summary">考前小结</a></li></ol></nav>
      <a href="#quiz-${ch.id}">本章自测 ↗</a>
      ${chapterPractice.length ? `<a href="#${chapterPractice[0].id}">关联课后原题 ↗</a>` : ''}
      <a href="#reference">公式与速查 ↗</a>
      <a href="#sources">课程与参考资料 ↗</a>
    </aside></div>
  </article>`;
}
function renderBook() {
  const book = $('#book');
  if (book.childElementCount) return;
  book.innerHTML = pageTitle('book','全书通读','FULL REVIEW','11 章连续阅读 · 正文、原图、速记与考前小结') +
    `<nav class="book-nav screen-only" aria-label="通读目录">
      <select aria-label="跳到指定章节" data-section-jump>
        ${chapters.map((ch,i)=>`<option value="book-${ch.id}">第 ${i+1} 章　${escapeHtml(ch.title)}</option>`).join('')}
      </select><a href="#book">回到顶部 ↑</a>
    </nav>` +
    chapters.map((ch,i)=>`<article class="book-part" id="book-${ch.id}" tabindex="-1">
      <h2><span class="eyebrow">第 ${i+1} 章</span> ${escapeHtml(ch.title)}</h2>
      ${ch.sections.map(t => renderTopic(t,'book-')).join('')}
      <section class="chapter-summary"><h2>考前小结</h2><p>${technical(ch.summary)}</p></section>
    </article>`).join('');
}

function syncBookChapter() {
  const nav = $('.book-nav');
  const limit = nav.getBoundingClientRect().bottom + 32;
  const part = $$('.book-part').filter(el => el.getBoundingClientRect().top <= limit).at(-1);
  $('select',nav).value = part?.id || 'book-ch-1';
}

function renderReference() {
  return `<section class="view" id="reference" hidden>
    ${pageTitle('reference','公式与速查','REFERENCE','按公式、相图、温度与工艺条件检索。点击首列可返回出处知识点。')}
    <nav class="section-tabs screen-only" aria-label="速查分组">${references.map(item => `<a href="#${item.id}">${item.title}</a>`).join('')}</nav>
    ${references.map(item => `<section class="topic" id="${item.id}" tabindex="-1"><h2>${item.title} <span class="en print-only" lang="en">${item.en}</span></h2>

      ${table(item.headers, item.rows, item.id)}</section>`).join('')}
  </section>`;
}
function renderDemo(item) {
  return `<article class="demo" id="demo-${item.id}" tabindex="-1">
    <h2>${item.title} <span class="en print-only" lang="en">${item.en}</span></h2>
    <p class="source-line">${topicLink(item.point)}</p>
    ${item.modes.length?`<div class="lab-modes screen-only">${item.modes.map((m,i)=>`<button type="button" data-mode="${i}">${m}</button>`).join('')}</div>`:''}
    <div class="demo-layout">
      <div class="lab-figure" data-figure-preview>
        <div class="drawing-surface demo-frame"></div><div class="lab-tip screen-only" hidden></div>
        <input class="lab-time screen-only" type="range" data-time min="0" max="${item.steps.length-1}" step=".001" value="0" aria-label="${item.title}进度">
        ${imageZoom}<p class="meta">${technical(item.note)}</p>
      </div>
      <div class="step-info">
        <ol class="steps screen-only" aria-label="演示步骤">${item.steps.map(([name],i) => `<li><button type="button" data-step="${i}"><span>${pad(i+1)}</span> ${name}</button></li>`).join('')}</ol>
        <p class="step-status screen-only" aria-live="polite"></p>
        <ol class="print-only print-steps">${item.steps.map(([name, body]) => `<li><strong>${name}</strong>　${technical(Array.isArray(body)?body.join(" "):body)}</li>`).join('')}</ol>
      </div>
    </div>
    <div class="demo-controls screen-only">
      <button type="button" class="primary" data-demo-control="play">播放</button>
      <button type="button" data-demo-control="prev">上一步</button>
      <button type="button" data-demo-control="next">下一步</button>
      <button type="button" data-demo-control="reset">重置</button>
      <label>速度 <select data-speed><option value="1">1×</option><option value="0.5">0.5×</option><option value="1.5">1.5×</option></select></label>
    </div>
  </article>`;
}
function renderLab() {
  return `<section class="view" id="lab" hidden>
    ${pageTitle('lab','工艺演示','PROCESS LAB','观察工艺先后顺序、运动方向和关键对象。可连续播放，也可逐步检查。')}
    <nav class="section-tabs screen-only" aria-label="选择演示">${demonstrations.map(item => `<a href="#demo-${item.id}">${item.title}</a>`).join('')}</nav>
    ${demonstrations.map(renderDemo).join('')}
  </section>`;
}
function checkAnswer(q) {
  return q.choices ? q.choices[q.answer] : q.value + ' ' + q.unit;
}
function renderCheck(q, index) {
  const fields = q.choices ? q.choices.map((choice,i) => `<label class="choice"><input type="radio" name="answer" value="${i}" required><span>${technical(choice)}</span></label>`).join('')
    : `<label class="numeric">数值 <input inputmode="decimal" type="number" step="any" name="answer" required> <span>${q.unit}</span></label>`;
  return `<article class="question" id="${q.id}" tabindex="-1">
    <p class="question-meta"><span>${pad(index+1)} / ${q.type}</span> ${topicLink(q.point)} <span class="previous-result screen-only"></span></p>
    <form data-question="${q.id}">
      <fieldset><legend>${technical(q.prompt)}</legend>
        ${fields}
      </fieldset>
      <div class="question-actions screen-only"><button class="primary" type="submit">核对答案</button><button type="button" data-retry="${q.id}">重新作答</button><button type="button" data-mark="${q.id}" aria-pressed="false">标为错题</button></div>
    </form>
    <div class="feedback qa-answer" hidden><p class="result screen-only" aria-live="polite"></p>
      <p><strong>答案 <span class="print-only" lang="en">/ Answer</span></strong>　${technical(checkAnswer(q))}</p>
      <p><strong>速记 <span class="print-only" lang="en">/ Explanation</span></strong>　${technical(q.expl)}${q.from ? ` <a class="screen-only" href="#${q.from}">课后原题 ↗</a>` : ''}</p>
    </div>
  </article>`;
}
function renderQuiz() {
  return `<section class="view" id="quiz" hidden>
    ${pageTitle('quiz','自测练习','SELF-ASSESSMENT','每题只有一个正确答案，提交后查看本节速记。')}
    <div class="quiz-toolbar screen-only"><nav class="section-tabs" aria-label="练习范围"><a href="#quiz" data-quiz-nav="all">全部自测</a><a href="#wrong" data-quiz-nav="wrong">错题回顾</a><a href="#practice">课后原题</a></nav>
      <label>筛选章节 <select id="quiz-filter"><option value="">全部章节</option>${chapters.map((ch,i) => `<option value="${ch.id}">${pad(i+1)} ${ch.title}</option>`).join('')}</select></label></div>
    <p id="quiz-status" class="meta screen-only" aria-live="polite"></p>
    <div id="quiz-round-tools" class="guide-nav screen-only"><button id="reset-round" type="button">重开本轮</button><a id="quiz-wrong-link" href="#wrong">重练错题</a></div>
    <p id="quiz-empty" class="empty-state screen-only" hidden></p>
    <div class="question-list">${checks.map(renderCheck).join('')}</div>
  </section>`;
}
function renderPractice() {
  return `<section class="view" id="practice" hidden>
    ${pageTitle('practice','课后原题','SOURCE EXERCISES','先独立作答，再展开答案，比较自己的得分点。')}
    <nav class="section-tabs screen-only" aria-label="练习章号">${practice.filter(item => item.id.endsWith('-1')).map(item=>`<a href="#${item.id}">练习第 ${item.id.split('-')[1]} 章</a>`).join('')}</nav>
    <div class="question-list">${practice.map(item => `<article class="question original" id="${item.id}" tabindex="-1">
      <p class="question-meta"><span>练习 ${item.id.slice(2).replace('-','·')}</span> ${topicLink(item.point)}</p>
      <h2>${technical(item.prompt)}</h2>
      ${item.images.length ? `<div class="figure-grid practice-images">${item.images.map(img => figure(...img.slice(0,3),'磨损形貌对照图',true)).join('')}</div>` : ''}
      <details class="practice-answer qa-answer"><summary>展开答案</summary>
        <div>${item.answer.map(line => `<p>${technical(line)}</p>`).join('')}${item.images.length ? `<p>从左到右 · ${item.images.map(img => escapeHtml(img[3])).join('；')}</p>` : ''}
        <p class="screen-only">${topicLink(item.point,'复习知识点 ↗')}</p></div>
      </details></article>`).join('')}</div>
  </section>`;
}
function renderSources() {
  return `<section class="view" id="sources" hidden>
    ${pageTitle('sources','课程与参考资料','SOURCES','《机械制造基础-复习资料-净化版.docx》')}
    <div class="prose">
      <h2>课程材料</h2>
      <ul><li>《机械制造基础》复习资料 · 11 章</li><li>《机械制造基础》课后练习 · 36 道题</li></ul>
      <h2>学习记录 <span class="en" lang="en">Learning records</span></h2>
      <p>进度仅保存在当前浏览器和站点路径下。更换浏览器、域名、项目路径或本地端口时，记录各自独立。</p>
    </div>
  </section>`;
}
function renderPaths() {
  $('#chapter-count').textContent = `${chapters.length} 章 · ${learningPaths.length} 个单元`;
  $('#paths').innerHTML = learningPaths.map(path => `<section class="path-group">
    <div class="path-label"><span class="en" lang="en">${path.en}</span><h3>${path.title}</h3><p>${path.detail}</p></div>
    <ol class="path-list">${path.chapters.map(n => {
      const ch = chapters[n-1];
      return `<li><a href="#${ch.id}"><span class="chapter-no">${pad(n)}</span><span><strong>${ch.title}</strong><small>${ch.intro}</small></span><span class="path-state" data-status="${ch.id}">→</span></a></li>`;
    }).join('')}</ol>
  </section>`).join('');
  $('#task-paths').innerHTML = taskRoutes.map(task => `<section class="task-route"><h3>${task.title}</h3><p>${task.result}</p>
    <ol>${task.steps.map(([id,label])=>`<li><a href="#${id}">${label}</a></li>`).join('')}</ol></section>`).join('');
}

$('#views').innerHTML = '<section class="view" id="book" hidden></section>' + chapters.map(renderChapter).join('') + renderReference() + renderLab() + renderQuiz() + renderPractice() + renderSources();
const imageDialog = $('#image-dialog');
const imagePan = $('.image-pan',imageDialog);
let imageTrigger;
$('#main').addEventListener('click', event => {
  const button = event.target.closest('[data-image-zoom]');
  if (!button) return;
  const source = button.closest('[data-figure-preview]').querySelector('img, svg');
  const copy = source.cloneNode(true);
  const previewTitle = source.getAttribute('alt') || source.querySelector('title')?.textContent;
  if (source instanceof SVGElement) {
    for (const item of $$('[id]',copy)) {
      const id = item.id;
      item.id += '-preview';
      for (const node of [copy,...$$('*',copy)]) {
        for (const attr of [...node.attributes]) {
          if (attr.value === id || attr.value === `url(#${id})`) node.setAttribute(attr.name,attr.value.replace(id,item.id));
        }
      }
    }
  } else {
    copy.loading = 'eager';
    copy.style.width = Math.max(Number(source.getAttribute('width')),640) + 'px';
  }
  $('#image-title').textContent = previewTitle || '放大看图';
  imagePan.replaceChildren(copy);
  imageTrigger = button;
  imageDialog.showModal();
  imagePan.scrollTo(0,0);
});
imageDialog.addEventListener('close', () => {
  imagePan.replaceChildren();
  imageTrigger?.focus({preventScroll:true});
});
$('#feature-svg').innerHTML = heatDrawing();
renderPaths();
const views = $$('.view');
const quizById = new Map(checks.map(q => [q.id,q]));
const pauseDemos = [];
let activeView = 'home';
let activeRoute = 'home';
let quizScope = '';
const roundAnswers = new Map();
const reviewedWrong = new Set();
let quizVisible = [];

function isWrong(id) {
  return state.marks.includes(id);
}
function summarize(questions) {
  const submitted = questions.filter(q => state.answers[q.id]);
  const correct = submitted.filter(q => state.answers[q.id].correct).length;
  return {
    answered:submitted.length,
    correct,
    accuracy:submitted.length ? Math.round(100 * correct / submitted.length) + '%' : '—',
    mastered:questions.length > 0 && correct === questions.length
  };
}
function chapterStats(chapter) {
  const questions = questionsByChapter.get(chapter);
  const summary = summarize(questions);
  const status = summary.mastered ? '已达标' : summary.answered ? '待达标' : '还未自测';
  return `已答 ${summary.answered}/${questions.length} · 正确率 ${summary.accuracy} · ${status}`;
}
function nextUnread() {
  const last = chapters.findIndex(ch => ch.id === state.reading?.chapter);
  const start = last >= 0 && state.done.includes(chapters[last].id) ? last + 1 : Math.max(last,0);
  return [...chapters.slice(start),...chapters.slice(0,start)].find(ch => !state.done.includes(ch.id));
}
function updateProgress() {
  $('#done-count').textContent = state.done.length;
  $('#done-total').textContent = ' / ' + chapters.length + ' 章已读';
  $('#progress-meter').max = chapters.length;
  $('#progress-meter').value = state.done.length;
  const all = summarize(checks);
  $('#answered-count').textContent = `${all.answered}/${checks.length}`;
  $('#accuracy-count').textContent = all.accuracy;
  $('#mastered-count').textContent = [...questionsByChapter.values()].filter(qs=>summarize(qs).mastered).length;
  $('#wrong-count').textContent = checks.filter(q => isWrong(q.id)).length;
  const next = nextUnread();
  const last = state.reading;
  const resume = $('#resume');
  resume.href = '#' + (next ? last?.chapter === next.id ? last.anchor : next.id : state.marks.length ? 'wrong' : 'quiz');
  resume.innerHTML = (next ? last || state.done.length ? '继续复习' : '开始复习' : state.marks.length ? '重练错题' : '综合复习') + ' <span aria-hidden="true">→</span>';
  $('#next-reading').textContent = next ? '续学 · ' + next.title : '全部章节已读';
  const point = topics.get(last?.anchor);
  const lastTitle = last && (point ? point.num + ' ' + point.title :
    [chapters.find(ch=>ch.id===last.chapter).title, chapterStages[last.anchor.slice(last.chapter.length)]].filter(Boolean).join(' · '));
  $('#last-reading').innerHTML = last ? `上次阅读 · <a href="#${last.anchor}">${escapeHtml(lastTitle)}</a>` : '';
  $$('.chapter-done').forEach(button => {
    const done = state.done.includes(button.dataset.done);
    button.setAttribute('aria-pressed', done);
    button.textContent = done ? '已读 · 撤销标记' : '标记本章已读';
  });
  $$('[data-status]').forEach(label => {
    const done = state.done.includes(label.dataset.status);
    label.textContent = done ? '✓' : '→';
    if (done) label.setAttribute('aria-label','已读');
    else label.removeAttribute('aria-label');
  });
  $$('[data-chapter-stats]').forEach(label => {label.textContent = chapterStats(label.dataset.chapterStats);});
  $('#storage-status').textContent = !canSave ? '浏览器存储不可用，记录仅在本次打开期间有效。' : storageNotice || '记录保存在本机浏览器';
}
function syncQuestion(q) {
  const card = document.getElementById(q.id);
  const stored = state.answers[q.id];
  const attempt = roundAnswers.get(q.id);
  const mark = $('[data-mark]',card);
  const marked = isWrong(q.id);
  mark.setAttribute('aria-pressed',marked);
  mark.textContent = marked ? '移出错题' : '标为错题';
  const feedback = $('.feedback',card);
  feedback.hidden = !attempt;
  const history = state.history[q.id] || [];
  const previous = attempt ? history.at(-2) : stored;
  $('.previous-result',card).textContent = previous ? `上次${previous.correct ? '正确' : '答错'} · 累计 ${history.length} 次` : history.length ? '首次作答' : '';
  $('button[type=submit]',card).disabled = Boolean(attempt);
  $$('input[name=answer]',card).forEach(control => {control.disabled = Boolean(attempt);});
  if (attempt) {
    $('.result',card).textContent = attempt.correct ? reviewedWrong.has(q.id) ? '本轮正确，已移出错题。' : '本轮正确。' : '本轮答错，已加入错题。';
    feedback.classList.toggle('incorrect', !attempt.correct);
  }
}
function resetQuestion(q) {
  roundAnswers.delete(q.id);
  $('form',document.getElementById(q.id)).reset();
  syncQuestion(q);
}
function resetRound() {
  reviewedWrong.clear();
  checks.forEach(resetQuestion);
}
function applyQuizFilter() {
  const chapter = $('#quiz-filter').value;
  quizVisible = [];
  for (const q of checks) {
    const show = (!chapter || chapterOf.get(q.point).id === chapter) && (quizScope !== 'wrong' || isWrong(q.id) || reviewedWrong.has(q.id));
    document.getElementById(q.id).hidden = !show;
    if (show) quizVisible.push(q.id);
  }
  $('#quiz-status').textContent = `本轮 ${quizVisible.filter(id=>roundAnswers.has(id)).length}/${quizVisible.length} 题 · ${chapter ? chapterStats(chapter) : '全站 ' + checks.length + ' 道自测'}`;
  const empty = $('#quiz-empty');
  empty.hidden = quizVisible.length !== 0;
  empty.textContent = quizScope === 'wrong' ? '当前范围没有错题。可以切换章节，或做全部自测。' : '这个范围没有自测题。';
  $('#quiz-wrong-link').hidden = quizScope === 'wrong';
  $('#quiz-wrong-link').href = chapter ? '#wrong-' + chapter : '#wrong';
  $('#reset-round').disabled = !quizVisible.length;
  $$('[data-quiz-nav]').forEach(link => {
    if (link.dataset.quizNav === (quizScope === 'wrong' ? 'wrong' : 'all')) link.setAttribute('aria-current','true');
    else link.removeAttribute('aria-current');
  });
}
function route(moveFocus = true) {
  const raw = location.hash.slice(1);
  if (raw === 'main') return;
  if (raw === 'book' || raw.startsWith('book-')) renderBook();
  const topic = topics.get(raw);
  const target = document.getElementById(topic ? firstTopic(topic).id : raw);
  const filter = /^(quiz|wrong)-(ch-\d+)$/.exec(raw);
  const chapterFilter = filter && questionsByChapter.has(filter[2]) ? filter[2] : '';
  const wrong = raw === 'wrong' || Boolean(chapterFilter && filter[1] === 'wrong');
  const destination = target?.closest('.view') || (chapterFilter || wrong ? $('#quiz') : $('#home'));
  if (destination.id !== 'lab') pauseDemos.forEach(pause => pause());
  if (destination.id === 'quiz' && (activeView !== 'quiz' || activeRoute !== raw)) resetRound();
  views.forEach(view => {view.hidden = view !== destination;});
  activeView = destination.id;
  if (activeView === 'book') requestAnimationFrame(syncBookChapter);
  activeRoute = raw || 'home';
  if (activeView === 'quiz') {
    quizScope = wrong ? 'wrong' : '';
    $('#quiz-filter').value = chapterFilter;
    applyQuizFilter();
    const chapterIndex = chapters.findIndex(ch => ch.id === chapterFilter);
    $('#quiz-heading').textContent = (chapterIndex >= 0 ? '第 ' + (chapterIndex + 1) + ' 章' : '') + (wrong ? '错题重练' : '自测练习');
  }
  const nav = activeView.startsWith('ch-') ? 'home' : activeView === 'practice' ? 'quiz' : activeView;
  $$('[data-nav]').forEach(link => {
    if (link.dataset.nav === nav) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
  document.title = activeView === 'home' ? '机械制造基础｜复习手册' : `${$('h1',destination).textContent}｜机械制造基础`;
  const anchor = target && target !== destination && target.closest('.view') === destination ? target : null;
  if (destination.classList.contains('chapter')) setReadingPlace(destination, anchor?.closest('.topic, .chapter-stage, .chapter-summary')?.id || destination.id);
  if (moveFocus || anchor) {
    const landmark = anchor || $('h1',destination);
    if (moveFocus) {
      landmark.classList.add('route-focus');
      landmark.addEventListener('blur', () => landmark.classList.remove('route-focus'), {once:true});
      landmark.focus({preventScroll:true});
    }
    if (anchor) anchor.scrollIntoView();
    else window.scrollTo(0,0);
  }
}
function setReadingPlace(chapter, id) {
  const select = $('[data-section-jump]',chapter);
  select.value = id;
  $$('.chapter-outline a',chapter).forEach(link => {
    if (link.hash === '#' + id) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
  if (state.reading?.chapter !== chapter.id || state.reading.anchor !== id) {
    state.reading = {chapter:chapter.id,anchor:id};
    save();
  }
}
let scrollFrame;
new ResizeObserver(([header]) => {
  document.documentElement.style.setProperty('--top-height', Math.ceil(header.target.getBoundingClientRect().height) + 'px');
}).observe($('.top'));
window.addEventListener('scroll', () => {
  if (activeView === 'book') return syncBookChapter();
  if (scrollFrame || !activeView.startsWith('ch-')) return;
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = undefined;
    if (!activeView.startsWith('ch-')) return;
    const chapter = document.getElementById(activeView);
    const threshold = Math.max($('.top').getBoundingClientRect().bottom,$('.chapter-index',chapter).getBoundingClientRect().bottom) + 26;
    const sections = $$('.topic, .chapter-stage, .chapter-summary', chapter);
    const current = sections.filter(section => section.getBoundingClientRect().top <= threshold).at(-1);
    setReadingPlace(chapter,current?.id || chapter.id);
  });
}, {passive:true});
function go(hash) {
  if (location.hash === '#' + hash) route();
  else location.hash = hash;
}
window.addEventListener('hashchange', () => route());
$('#main').addEventListener('change', event => {
  if (event.target.matches('[data-chapter-jump], [data-section-jump]')) go(event.target.value);
  if (event.target.id === 'quiz-filter') {
    const filter = event.target.value;
    const base = quizScope === 'wrong' ? 'wrong' : 'quiz';
    go(filter ? base + '-' + filter : base);
  }
});
$('#main').addEventListener('click', event => {
  const done = event.target.closest('[data-done]');
  const mark = event.target.closest('[data-mark]');
  const retry = event.target.closest('[data-retry]');
  if (done) {
    const id = done.dataset.done;
    state.done = state.done.includes(id) ? state.done.filter(item => item !== id) : [...state.done,id];
    save();
  }
  if (mark) {
    const id = mark.dataset.mark;
    if (isWrong(id)) {
      state.marks = state.marks.filter(item => item !== id);
    } else state.marks.push(id);
    save();
    syncQuestion(quizById.get(id));
    if (quizScope === 'wrong') {
      applyQuizFilter();
      if (document.getElementById(id).hidden) $('#quiz-filter').focus();
    }
  }
  if (retry) {
    const q = quizById.get(retry.dataset.retry);
    resetQuestion(q);
    applyQuizFilter();
    $('input[name=answer]',document.getElementById(q.id)).focus();
  }
});
$('#reset-round').addEventListener('click', () => {
  resetRound();
  applyQuizFilter();
});
$('#quiz').addEventListener('submit', event => {
  event.preventDefault();
  const q = quizById.get(event.target.dataset.question);
  if (!q || roundAnswers.has(q.id)) return;
  const value = String(new FormData(event.target).get('answer') ?? '');
  if (!value) return;
  const correct = q.choices ? Number(value) === q.answer : Math.abs(Number(value) - q.value) <= q.tolerance;
  const record = {correct,value};
  roundAnswers.set(q.id, record);
  (state.history[q.id] ??= []).push(record);
  state.answers[q.id] = record;
  if (correct && quizScope === 'wrong') reviewedWrong.add(q.id);
  if (correct) state.marks = state.marks.filter(id => id !== q.id);
  else if (!isWrong(q.id)) state.marks.push(q.id);
  save();
  syncQuestion(q);
  applyQuizFilter();
});
$('#reset-progress').addEventListener('click', () => {
  const dialog = $('#clear-dialog');
  dialog.returnValue = '';
  dialog.showModal();
});
$('#clear-dialog').addEventListener('close', event => {
  if (event.target.returnValue !== 'clear') return;
  state = blankState();
  storageNotice = '';
  try { localStorage.removeItem(storageKey); localStorage.removeItem(legacyKey); } catch { canSave = false; }
  resetRound();
  updateProgress();
  $('#storage-status').textContent = '学习记录已清除';
  go('home');
});


demonstrations.forEach(connectDemo);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseDemos.forEach(pause => pause());
});

const search = $('#search-dialog');
const input = $('#search-input');
const searchIndex = [
  ...chapters.flatMap(ch => ch.sections.filter(t=>firstTopic(t)===t).map(t => ({
    id:t.id, title:t.num + ' ' + t.title, type:ch.title, priority:20,
    parts:[
      t.tip,
      ...t.blocks
        .flatMap(([type,...parts]) => type === 'figure' ? [parts[3]] : parts.flat(Infinity)).filter(v => typeof v === 'string'),
    ]
  }))),
  ...references.flatMap(r => r.rows.map((row,index) => ({id:r.id+'-row-'+index,title:row[0],type:r.title,priority:10,parts:[row[1],row[2]]}))),
  ...demonstrations.map(item => ({id:'demo-'+item.id,title:item.title,type:'工艺演示',priority:10,parts:item.steps.flat(Infinity)})),
  ...checks.map(q => ({id:q.id,title:q.prompt,type:'自测 · '+q.type,priority:0,parts:[topics.get(q.point).title]})),
  ...practice.map(item => ({id:item.id,title:item.prompt,type:'课后原题',priority:0,parts:[topics.get(item.point).title]}))
];
const normalize = value => String(value).normalize('NFKC').toLowerCase().replace(/[\s\u2010-\u2015−]+/g, '');
function searchSite() {
  const tokens = input.value.trim().split(/\s+/).map(normalize).filter(Boolean);
  if (!tokens.length) {
    $('#search-info').textContent = '可搜索正文、图注、表格、演示说明和练习题干。';
    $('#search-results').textContent = '';
    return;
  }
  const matches = searchIndex.map(item => {
    const title = normalize(item.title), parts = item.parts.map(normalize);
    if (!tokens.every(token => title.includes(token) || parts.some(part => part.includes(token)))) return null;
    const hit = parts.findIndex(part => tokens.some(token => part.includes(token)));
    const exact = tokens.length === 1 && title.endsWith(tokens[0]) ? 2 : 0;
    return {...item,score:item.priority + exact + Math.min(5,tokens.filter(token => title.includes(token)).length), excerpt:item.parts[Math.max(hit,0)]||''};
  }).filter(Boolean).sort((a,b) => b.score-a.score);
  $('#search-info').textContent = matches.length ? `找到 ${matches.length} 条${matches.length > 30 ? '，显示前 30 条' : ''}` : '没有找到。可试试较短的术语，如「回火」。';
  $('#search-results').innerHTML = matches.slice(0,30).map(item => {
    const text = item.excerpt;
    const needle = input.value.trim().split(/\s+/)[0];
    const hit = text.toLowerCase().indexOf(needle.toLowerCase());
    const start = Math.max(0, hit - 20);
    const excerpt = (start ? '…' : '') + text.slice(start,start+95) + (text.length > start+95 ? '…' : '');
    const target = activeView === 'book' && topics.has(item.id) ? 'book-' + item.id : item.id;
    return `<li><a href="#${target}"><small>${escapeHtml(item.type)}</small><strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(excerpt)}</span></a></li>`;
  }).join('');
}
function showSearch() { if (!search.open) search.showModal(); input.focus(); input.select(); searchSite(); }
$('#open-search').addEventListener('click',showSearch);
input.addEventListener('input',searchSite);
$('#search-results').addEventListener('click',event => {
  const link = event.target.closest('a');
  if (link) {event.preventDefault(); search.close(); go(link.hash.slice(1));}
});
document.addEventListener('keydown',event => {
  if (event.key === '/' && !event.ctrlKey && !event.metaKey && !$('dialog[open]') &&
      !event.target.closest('input, textarea, select, [contenteditable]')) {
    event.preventDefault();
    showSearch();
  }
});

function printScope() {
  const current = document.getElementById(activeView);
  const title = $('h1',current).textContent;
  const includes = $('#print-answers').checked ? '包含' : '不含';
  const label = activeView === 'quiz' ? `${title.replace('自测练习','自测')}，共 ${quizVisible.length} 题，${includes}答案与速记` :
    activeView === 'practice' ? `课后原题，共 ${practice.length} 题，${includes}答案` :
    current.classList.contains('chapter') ? `${title}全章考点与原图` : title + '全页';
  $('#print-scope').textContent = label;
}
$('#open-print').addEventListener('click', () => {
  printScope();
  $('#print-dialog').showModal();
});
$('#print-answers').addEventListener('change',printScope);
$('#print-now').addEventListener('click', async () => {
  $('#print-dialog').close();
  preparePrint();
  const images = $$('img', document.getElementById(activeView)).filter(image => image.getClientRects().length);
  await Promise.allSettled(images.map(image => image.decode()));
  window.print();
});
let detailsToClose = [];
let previousImageLoading = [];
let printFrames = [];
let preparingPrint = false;
function preparePrint() {
  if (preparingPrint) return;
  preparingPrint = true;
  document.body.classList.toggle('include-answers', $('#print-answers').checked);
  const current = document.getElementById(activeView);
  detailsToClose = $$('details:not([open]):not([data-source-only])',current).filter(details => !details.classList.contains('qa-answer') || $('#print-answers').checked);
  detailsToClose.forEach(details => {details.open = true;});
  previousImageLoading = $$('img[loading="lazy"]',current);
  previousImageLoading.forEach(image => {image.loading = 'eager';});
  if (activeView === 'lab') {
    pauseDemos.forEach(pause => pause());
    printFrames = demonstrations.map(item => {
      const frame = $('.demo-frame',document.getElementById('demo-' + item.id));
      const previous = frame.innerHTML;
      const selected=frame.closest('.demo').querySelector('[data-mode][aria-pressed="true"]');
      frame.innerHTML = item.render(item.steps.length - 1,Number(selected?.dataset.mode||0));
      return [frame,previous];
    });
  }
}
window.addEventListener('beforeprint', preparePrint);
window.addEventListener('afterprint', () => {
  detailsToClose.forEach(details => {details.open = false;});
  previousImageLoading.forEach(image => {image.loading = 'lazy';});
  printFrames.forEach(([frame,previous]) => {frame.innerHTML = previous;});
  printFrames = [];
  preparingPrint = false;
  document.body.classList.remove('include-answers');
});
resetRound();
updateProgress();
route(false);
