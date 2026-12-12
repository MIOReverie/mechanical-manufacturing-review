'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[char]);
const pad = number => String(number).padStart(2, '0');
const chapterOf = new Map(chapters.flatMap(ch => ch.sections.map(section => [section.id, ch])));
const topics = new Map(chapters.flatMap(ch => ch.sections.map(section => [section.id, section])));
const chapterStages = {'-example':'典型例题','-checkpoint':'达标自测','-summary':'考前小结'};
const questionsByChapter = new Map(chapters.map(ch => [ch.id, checks.filter(q => chapterOf.get(q.point) === ch)]));
const figureBlocks = new Map([...topics.values()].flatMap(t => t.blocks.filter(b => b[0] === 'figure').map(b => [b[1], b])));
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

const symbols = {Rm:'R|m',Re:'R|e',Fm:'F|m',Fe:'F|e',Fb:'F|b',S0:'S|0',S1:'S|1',L0:'L|0',L1:'L|1',Ac1:'A|c1',Ac3:'A|c3',
  Accm:'A|ccm',AC1:'A|C1',AC3:'A|C3',ACcm:'A|Ccm',T1:'T|1',Tm:'T|m',Ak:'A|k',αk:'α|k',VK:'V|K',Fe3C:'Fe|3|C',
  'Rp0.2':'R|p0.2','σb':'σ|b','σs':'σ|s','σe':'σ|e','v形核':'v|形核','v长大':'v|长大','T再':'T|再','T熔':'T|熔','Cₗ':'C|左','Cᵣ':'C|右','fₗ':'f|左'};
const typographyTokens = /Fe3C|σ[bse]|v形核|v长大|T再|T熔|Cₗ|Cᵣ|fₗ|(?<![A-Za-z0-9])(?:Rp0\.2|Accm|ACcm|AC[13]|Ac[13]|R[me]|F[mb]|Fe(?=\s*[/／=＝])|[SL][01]|T[1m]|Ak|αk|VK)(?![A-Za-z0-9])|[−-]?\d+(?:\.\d+)?(?:\s*[~～–−-]\s*\d+(?:\.\d+)?\s*)?(?:\s*(?:℃|°C|MPa|HRC|HBW|HBS|HB|mm²|mm|μm|J\/cm²|J\/m²|K|N|%C?))|\d+(?:\.\d+)?\s*[~～–]\s*\d+(?:\.\d+)?/g;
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
function figure(file, width, height, caption, plain = false) {
  const caution = !plain && figureCautions[file];
  return `<figure class="source-figure" data-figure-preview><img src="./assets/source/${file}" width="${width}" height="${height}" loading="lazy" alt="${escapeHtml(caption)}">
    <figcaption${plain ? ' class="screen-only"' : ''}>${plain ? '' : escapeHtml(caption)} ${imageZoom}
    ${caution ? `<p class="figure-caution"><strong>读图限制</strong> ${escapeHtml(caution)}</p>` : ''}</figcaption></figure>`;
}
function renderBlocks(section) {
  const out = [];
  const blocks = section.blocks;
  const teaching = diagrams.filter(item => item.point === section.id && !item.beforeSource).map(renderDiagram).join('');
  const firstFigure = blocks.findIndex(block => block[0] === 'figure');
  const suspect = suspectReview[section.id];
  const flagged = blocks.filter(([type,text]) => (type === 'p' || type === 'term') && suspect?.test.test(text));
  for (let index = 0; index < blocks.length; index++) {
    const [type, a, b] = blocks[index];
    if (flagged.includes(blocks[index])) {
      if (blocks[index] === flagged[0]) {
        out.push(`<aside class="source-warning"><strong>校读说明</strong><p>${technical(suspect.reason)}</p>
          <details class="screen-only" data-source-only><summary>查看原稿疑句（不作背诵依据）</summary>
          ${flagged.map(([,text,body]) => `<p>${technical(text + (body || ''))}</p>`).join('')}</details></aside>`);
      }
    } else if (type === 'p') out.push(`<p>${technical(a)}</p>`);
    else if (type === 'term') out.push(`<p><strong>${technical(a)}</strong>${technical(b)}</p>`);
    else if (type === 'list') out.push(`<ul>${a.map(line => `<li>${technical(line)}</li>`).join('')}</ul>`);
    else if (type === 'table') out.push(table(a[0], a.slice(1)));
    else if (type === 'figure') {
      if (index === firstFigure) out.push(teaching);
      const images = [], core = [];
      let supplementalTitle;
      while (index < blocks.length && blocks[index][0] === 'figure') {
        const [file, width, height, caption] = blocks[index].slice(1);
        const situated = diagrams.find(item => item.point === section.id && item.beforeSource === file);
        if (situated) out.push(renderDiagram(situated));
        const instruction = coreFigures[file];
        if (file === 'review-13.jpg') {
          images.push(figure(file,width,height,caption));
          supplementalTitle = '原资料英文标注图（补充对照）';
        } else if (instruction) core.push(`<div class="core-figure" id="source-${file.slice(0,-4)}" tabindex="-1">
          <p class="read-figure"><strong>怎么读</strong> ${technical(instruction)}</p>${figure(file,width,height,caption)}</div>`);
        else {
          supplementalTitle ??= caption.replace(/^图\s[\d-]+\s+/, '');
          images.push(figure(file,width,height,caption));
        }
        index++;
      }
      index--;
      if (core.length === 1) out.push(core[0]);
      else if (core.length > 1) out.push(`<div class="core-figure-grid">${core.join('')}</div>`);
      if (images.length) {
        const title = images.length > 1 && galleryTitles[section.id] || '查看' + supplementalTitle + (images.length > 1 ? '等资料图' : '');
        const englishArchive = blocks[index][1] === 'review-13.jpg';
        out.push(`<details class="source-gallery${englishArchive ? ' screen-only' : ''}" ${englishArchive ? 'data-source-only' : ''}><summary>${escapeHtml(title)} <span class="figure-count">${images.length} 幅</span></summary><div class="figure-grid">${images.join('')}</div></details>`);
      }
    }
  }
  if (firstFigure === -1) out.push(teaching);
  return out.join('');
}
function renderDiagram(item) {
  return `<figure id="${item.id}" class="teaching-figure" tabindex="-1" data-figure-preview>
    <div class="drawing-surface">${item.render()}</div>
    <figcaption><strong>${item.title} <span class="en print-only" lang="en">${item.en}</span></strong>
    <p>辅助理解 · ${item.caption}</p>${imageZoom}${item.demo ? ` <a class="screen-only" href="#demo-${item.demo}">逐步操作 ↗</a>` : ''}</figcaption>
  </figure>`;
}
function renderFoundation(topic, heading) {
  const entry = foundationLessons[topic.id];
  if (!entry) return '';
  const [principle, comparison, pitfalls, rows] = entry;
  return `<${heading}>核心原理与物理图像</${heading}><p>${technical(principle)}</p>
  <${heading}>公式、关键数据与工艺对照</${heading}><p>${technical(comparison)}</p>
  ${rows ? table(rows[0],rows.slice(1)) : ''}
  <${heading}>易错辨析与考场避坑</${heading}><p>${technical(pitfalls)}</p>`;
}
function renderTopic(topic) {
  const nested = topic.num.split('.').length > 2;
  const tag = nested ? 'h3' : 'h2';
  const linked = practice.filter(item => item.point === topic.id);
  const demos = demonstrations.filter(item => item.point === topic.id);
  const addition = studySupplements[topic.id];
  const firstChild = firstTopic(topic);
  return `<section class="topic ${nested ? 'subtopic' : ''}" id="${topic.id}" tabindex="-1">
    <${tag}><span class="point-number">${topic.num}</span> ${escapeHtml(topic.title)}</${tag}>
    ${topic.notes.map(([label, body]) => `<aside class="study-note"><strong>${label}</strong> <span>${technical(body)}</span></aside>`).join('')}
    ${firstChild !== topic ? `<p class="source-line">从 ${topicLink(firstChild.id)} 开始。</p>` : ''}
    ${renderBlocks(topic)}
    ${renderFoundation(topic,nested ? 'h4' : 'h3')}
    ${addition ? `<div class="study-supplement"><p><strong>${addition.title}</strong> <span class="meta">${addition.source ? '课后练习补充' : '辅助理解'}</span></p>
      ${addition.body ? `<p>${addition.body}</p>` : table(addition.headers, addition.rows)}</div>` : ''}
    ${demos.length || linked.length ? `<div class="topic-links screen-only">${demos.map(item => `<a href="#demo-${item.id}">操作演示 ↗</a>`).join('')}
      ${linked.map(item => `<a href="#${item.id}">课后练习 ${item.id.slice(2).replace('-', '·')} ↗</a>`).join('')}</div>` : ''}
  </section>`;
}
function pageTitle(id, title, en, intro, extra = '') {
  return `<div class="view-heading"><p class="breadcrumb screen-only"><a href="#home">知识地图</a> <span aria-hidden="true">/</span> ${title}</p>
    <p class="eyebrow en" lang="en">${en}</p><h1 tabindex="-1" id="${id}-heading">${title}</h1><p class="lede">${intro}</p>${extra}</div>`;
}
function firstTopic(topic) {
  if (topic.blocks.length || diagrams.some(item => item.point === topic.id) || studySupplements[topic.id]) return topic;
  return chapterOf.get(topic.id).sections.find(t => t.num.startsWith(topic.num + '.') && t.blocks.length) || topic;
}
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
function chapterGuide(ch, plan, index) {
  const related = demonstrations.filter(item => chapterOf.get(item.point) === ch);
  return `<section class="learning-guide" id="${ch.id}-guide" tabindex="-1">
    <h2>学习导引</h2><ol>${plan.goals.map(goal => `<li>${technical(goal)}</li>`).join('')}</ol>
    <dl><div><dt>核心概念</dt><dd>${technical(plan.core)}</dd></div><div><dt>常见题型</dt><dd>${escapeHtml(plan.use)}</dd></div>
    <div><dt>章节联系</dt><dd>${topicLink(plan.bridge[0],plan.bridge[1])}</dd></div></dl>
    <nav class="guide-nav screen-only" aria-label="复习阶段"><a href="#${ch.sections[0].id}">核心知识</a>
    ${related.map(item => `<a href="#demo-${item.id}">工艺演示</a>`).join('')}
    <a href="#${ch.id}-example">典型例题</a><a href="#${ch.id}-checkpoint">达标自测</a></nav>
  </section>
  <div class="source-line"><span>资料定位 · 复习资料第 ${index+1} 部分</span></div>`;
}
function renderFoundationExamples(examples) {
  return examples.map(([prompt, point, objective, steps, answer], index) => `
    <h3>例 ${index+1}</h3><p>${technical(prompt)}</p>
    <details class="worked-example qa-answer"><summary>查看考点、推理和标准作答</summary>
      <p><strong>考点定位</strong> · ${topicLink(point)} · ${technical(objective)}</p>
      <p><strong>分步推理过程</strong></p><ol>${steps.map(step => `<li><p>${technical(step)}</p></li>`).join('')}</ol>
      <p><strong>考场标准作答模板</strong></p><p>${technical(answer)}</p>
    </details>`).join('');
}
function renderChapter(ch, index) {
  const next = chapters[index + 1], prev = chapters[index - 1];
  const chapterPractice = practice.filter(item => chapterOf.get(item.point) === ch);
  const plan = chapterPlans[index];
  const [caseTitle, solution, caseLink] = plan.example;
  const steps = Array.isArray(solution) ? `<ol>${solution.map(step => `<li><p>${technical(step)}</p></li>`).join('')}</ol>` : `<p>${technical(solution)}</p>`;
  const select = `<label class="chapter-jump">切换章节 <select data-chapter-jump>${chapters.map((item,i) => `<option value="${item.id}" ${item===ch?'selected':''}>${pad(i+1)} ${item.title}</option>`).join('')}</select></label>`;
  return `<article class="view chapter" id="${ch.id}" aria-labelledby="${ch.id}-heading" hidden>
    ${pageTitle(ch.id, ch.title, '<span lang="zh-CN">第 ' + (index+1) + ' 章</span><span class="print-only"> / ' + ch.en + '</span>', ch.intro)}
    <div class="chapter-index screen-only">${select}<div class="chapter-mobile"><label>章内目录<select data-section-jump aria-label="跳到章内知识点">
      <option value="${ch.id}">学习导引</option>${sectionOptions(ch)}
      <option value="${ch.id}-example">典型例题</option><option value="${ch.id}-checkpoint">达标自测</option><option value="${ch.id}-summary">考前小结</option>
      </select></label><a class="button" href="#quiz-${ch.id}">本章自测</a></div></div>
    <div class="chapter-layout"><div>
      ${chapterGuide(ch,plan,index)}
      ${ch.sections.map(renderTopic).join('')}
      <section class="chapter-stage" id="${ch.id}-example" tabindex="-1"><h2>典型例题</h2>
        ${foundationExamples[ch.id] ? renderFoundationExamples(foundationExamples[ch.id]) : `<p>${technical(caseTitle)}</p>
        <details class="worked-example qa-answer"><summary>${Array.isArray(solution) ? '查看完整解题过程' : '查看解题思路'}</summary>${steps}<a class="screen-only" href="#${caseLink}">核对对应资料 ↗</a></details>`}
        <h3>易错辨析</h3><p>${technical(plan.trap)}</p></section>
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
      <nav aria-label="章内目录"><h2>章内目录</h2><ol class="chapter-outline"><li><a href="#${ch.id}">学习导引</a></li>${sectionOutline(ch)}
        <li><a href="#${ch.id}-example">典型例题与易错辨析</a></li><li><a href="#${ch.id}-checkpoint">达标自测</a></li><li><a href="#${ch.id}-summary">考前小结</a></li></ol></nav>
      <a href="#quiz-${ch.id}">本章自测 ↗</a>
      ${chapterPractice.length ? `<a href="#${chapterPractice[0].id}">关联课后原题 ↗</a>` : ''}
      <a href="#reference">公式与速查 ↗</a>
      <a href="#sources">资料与校读说明 ↗</a>
    </aside></div>
  </article>`;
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
    <p class="source-line">辅助理解 · ${topicLink(item.point)} · <a href="#${item.diagram}">查看对应图示</a></p>
    <div class="demo-layout">
      <div data-figure-preview><div class="drawing-surface demo-frame" aria-hidden="true"></div>${imageZoom}</div>
      <div class="step-info">
        <ol class="steps screen-only" aria-label="演示步骤">${item.steps.map(([name],i) => `<li><button type="button" data-step="${i}"><span>${pad(i+1)}</span> ${name}</button></li>`).join('')}</ol>
        <p class="step-status screen-only" aria-live="polite"></p>
        <ol class="print-only print-steps">${item.steps.map(([name, body]) => `<li><strong>${name}</strong>　${body}</li>`).join('')}</ol>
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
  const illustration = q.picture && (q.picture.length === 2 ? [...figureBlocks.get(q.picture[0]).slice(1,4),q.picture[1]] : q.picture);
  const visual = q.diagram && diagrams.find(item => item.id === q.diagram);
  const fields = q.choices ? q.choices.map((choice,i) => `<label class="choice"><input type="radio" name="answer" value="${i}" required><span>${technical(choice)}</span></label>`).join('')
    : `<label class="numeric">数值 <input inputmode="decimal" type="number" step="any" name="answer" required> <span>${q.unit}</span></label>`;
  return `<article class="question" id="${q.id}" tabindex="-1">
    <p class="question-meta"><span>${pad(index+1)} / ${q.type}</span> ${topicLink(q.point)} <span class="previous-result screen-only"></span></p>
    <form data-question="${q.id}">
      <fieldset><legend>${technical(q.prompt)}</legend>${illustration ? figure(...illustration,true) : ''}${visual ? `<div data-figure-preview><div class="quiz-drawing drawing-surface">${visual.render()}</div>${imageZoom}</div>` : ''}
        ${fields}
      </fieldset>
      <div class="question-actions screen-only"><button class="primary" type="submit">核对答案</button><button type="button" data-retry="${q.id}">重新作答</button><button type="button" data-mark="${q.id}" aria-pressed="false">标为错题</button></div>
    </form>
    <div class="feedback qa-answer" hidden><p class="result screen-only" aria-live="polite"></p>
      <p><strong>答案 <span class="print-only" lang="en">/ Answer</span></strong>　${technical(checkAnswer(q))}</p>
      <p><strong>解析 <span class="print-only" lang="en">/ Explanation</span></strong>　${technical(q.expl)}${q.from ? ` <a class="screen-only" href="#${q.from}">课后原题 ↗</a>` : ''}</p>
    </div>
  </article>`;
}
function renderQuiz() {
  return `<section class="view" id="quiz" hidden>
    ${pageTitle('quiz','自测练习','SELF-ASSESSMENT','按章练习读图、工艺选择、缺陷诊断和计算。提交本轮答案后查看解析。')}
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
    ${pageTitle('practice','课后原题','SOURCE EXERCISES','先口述思路或在纸上推算，再展开原资料答案。题号沿用课后练习的章号与序号。')}
    <nav class="section-tabs screen-only" aria-label="练习章号">${practice.filter(item => item.id.endsWith('-1')).map(item=>`<a href="#${item.id}">练习第 ${item.id.split('-')[1]} 章</a>`).join('')}</nav>
    <div class="question-list">${practice.map(item => `<article class="question original" id="${item.id}" tabindex="-1">
      <p class="question-meta"><span>练习 ${item.id.slice(2).replace('-','·')}</span> ${topicLink(item.point)}</p>
      <h2>${technical(item.prompt)}</h2>
      ${item.images.length ? `<div class="figure-grid practice-images">${item.images.map(img => figure(...img.slice(0,3),'磨损形貌对照图',true)).join('')}</div>` : ''}
      ${suspectPractice[item.id] ? `<aside class="source-warning"><strong>原资料疑误或条件受限，暂不纳入背诵</strong><p>${technical(suspectPractice[item.id])}</p></aside>` : ''}
      <details class="practice-answer qa-answer${suspectPractice[item.id] ? ' screen-only' : ''}" ${suspectPractice[item.id] ? 'data-source-only' : ''}><summary>${suspectPractice[item.id] ? '核对有疑点的资料原答' : '展开资料原答'}</summary>
        <div>${item.answer.map(line => `<p>${technical(line)}</p>`).join('')}${item.images.length ? `<p>资料图注 · ${item.images.map(img => escapeHtml(img[3])).join('；')}</p>` : ''}
        <p class="screen-only">${topicLink(item.point,'复习知识点 ↗')}</p></div>
      </details></article>`).join('')}</div>
  </section>`;
}
function renderSources() {
  const notes = chapters.flatMap(ch => ch.sections.flatMap(t => t.notes.filter(([name]) => name === '资料核对' || name === '符号对照')
    .map(([name, body])=>({topic:t.id,name,body}))));
  return `<section class="view" id="sources" hidden>
    ${pageTitle('sources','资料与校读说明','SOURCES & EDITORIAL NOTES','章节按复习稿组织，课后练习用于核对知识点及补足应用题。')}
    <div class="prose">
      <h2>依据材料 <span class="en" lang="en">Course materials</span></h2>
      <ul><li>《机械制造基础-复习资料-净化版.docx》：11 部分，原有表格与图注保留在对应知识点下。</li>
      <li>《机械制造基础-课后练习-净化版.docx》：7 章、36 道原题和 3 幅题图。相同结晶路线在正文合并，原题仍可查看。</li></ul>
      <p>教学图与流程演示用于辅助理解。Le 与 Ld 属于可以并存的记法。原文与图示或题解条件无法互证的条目，在小节和原题旁列出，原文可按需展开核对。</p>
      <h2>资料差异索引 <span class="en" lang="en">Source differences</span></h2>
      <ul>${Object.entries(suspectReview).map(([id, entry]) => `<li>${topicLink(id)} · ${technical(entry.reason)}</li>`).join('')}</ul>
      <ul>${notes.map(t => `<li>${topicLink(t.topic)} · ${t.name} · ${technical(t.body)}</li>`).join('')}</ul>
      <h2>校读参考</h2>
      <p>相图题按课程所附相图的数值判读。其他教材的临界点数值可能因图版而有细微差异。</p>
      <ul><li><a href="https://mie.njit.edu/sites/mie/files/me215-4-Fall2017.pdf#page=16">NJIT 工程材料课程相图</a></li>
      <li><a href="https://www.iso.org/standard/78322.html">ISO 6892-1 拉伸试验术语</a></li>
      <li><a href="https://www.iam.kit.edu/wk/downloads/PTiM/3b-Solidification_Elements-Growth.pdf#page=46">卡尔斯鲁厄理工学院凝固课程</a></li>
      <li><a href="https://www.asminternational.org/results/-/journal_content/56/42403430/PUBLICATION/">ASM 钢的热处理参考</a></li>
      <li><a href="https://www.twi-global.com/technical-knowledge/faqs/faq-when-manual-metal-arc-welding-which-electrode-polarity-should-i-use">TWI 焊条极性说明</a></li></ul>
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

$('#views').innerHTML = chapters.map(renderChapter).join('') + renderReference() + renderLab() + renderQuiz() + renderPractice() + renderSources();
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

function connectDemo(item) {
  const root = document.getElementById('demo-' + item.id);
  const frames = $('.demo-frame',root);
  const status = $('.step-status',root);
  const steps = $$('[data-step]',root);
  const buttons = Object.fromEntries($$('[data-demo-control]',root).map(button => [button.dataset.demoControl,button]));
  const speed = $('[data-speed]',root);
  const last = item.steps.length - 1;
  let timer, step = 0;
  function show() {
    frames.innerHTML = item.render(step);
    status.textContent = `${step+1}/${last+1} · ${item.steps[step][1]}`;
    steps.forEach((button,index) => {
      if (index === step) button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
    });
    buttons.play.textContent = timer ? '暂停' : step === last ? '重播' : '播放';
    buttons.prev.disabled = step === 0;
    buttons.next.disabled = step === last;
  }
  function stop() {
    clearInterval(timer);
    timer = undefined;
  }
  function seek(index) {
    stop();
    step = Math.max(0, Math.min(last,index));
    show();
  }
  function play() {
    if (step === last) step = 0;
    timer = setInterval(() => {
      step++;
      if (step === last) stop();
      show();
    }, 1900 / Number(speed.value));
    show();
  }
  steps.forEach((button,index) => button.addEventListener('click', () => seek(index)));
  buttons.prev.addEventListener('click', () => seek(step-1));
  buttons.next.addEventListener('click', () => seek(step+1));
  buttons.reset.addEventListener('click', () => seek(0));
  buttons.play.addEventListener('click', () => {if (timer) seek(step); else play();});
  speed.addEventListener('change', () => {if (timer) {stop(); play();}});
  pauseDemos.push(() => {if (timer) seek(step);});
  show();
}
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
      ...(foundationLessons[t.id]?.flat(Infinity) || []),
      ...(suspectReview[t.id] ? [suspectReview[t.id].reason] : []),
      ...t.blocks.filter(([,text])=>typeof text !== 'string' || !suspectReview[t.id]?.test.test(text))
        .flatMap(([type,...parts]) => type === 'figure' ? [parts[3]] : parts.flat(Infinity)).filter(v => typeof v === 'string'),
      ...(studySupplements[t.id] ? [studySupplements[t.id].title,studySupplements[t.id].body,...(studySupplements[t.id].rows || []).flat()].filter(Boolean) : [])
    ]
  }))),
  ...references.flatMap(r => r.rows.map((row,index) => ({id:r.id+'-row-'+index,title:row[0],type:r.title,priority:10,parts:[row[1],row[2]]}))),
  ...demonstrations.map(item => ({id:'demo-'+item.id,title:item.title,type:'工艺演示',priority:10,parts:item.steps.flat()})),
  ...checks.map(q => ({id:q.id,title:q.prompt,type:'自测 · '+q.type,priority:0,parts:[topics.get(q.point).title]})),
  ...practice.map(item => ({id:item.id,title:item.prompt,type:'课后原题',priority:0,parts:[topics.get(item.point).title]}))
];
const normalize = value => value.normalize('NFKC').toLowerCase().replace(/[\s\u2010-\u2015−]+/g, '');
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
    return `<li><a href="#${item.id}"><small>${escapeHtml(item.type)}</small><strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(excerpt)}</span></a></li>`;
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
  const label = activeView === 'quiz' ? `${title.replace('自测练习','自测')}，共 ${quizVisible.length} 题，${includes}答案与解析` :
    activeView === 'practice' ? `课后原题，共 ${practice.length} 题，${includes}原答` :
    current.classList.contains('chapter') ? `${title}全章讲义，${includes}例题解答` : title + '全页';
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
      frame.innerHTML = item.render(item.steps.length - 1);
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

