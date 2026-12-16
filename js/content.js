'use strict';
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[char]);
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
  return `<figure class="source-figure${!plain && (width / height >= 1.63 || file.endsWith('.svg') || ['slide-image59.png','slide-image49.jpeg','slide-image57.jpeg'].includes(file)) ? ' wide-plate' : ''}" data-figure-preview><img src="./assets/source/${file}" width="${width}" height="${height}" loading="lazy" alt="${escapeHtml(caption)}">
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
    <h3>${topic.num === '4.2' ? '相图与结晶路线导读' : '看图抓考点'}</h3>${images.length ? '<div class="figure-grid">'+images.join('')+'</div>' : '<p class="meta">本节直接记定义与结论</p>'}
    <h3>考场速记 / 对比表</h3><p class="study-note"><strong>${technical(topic.tip)}</strong></p>
    ${comparisons.join('')}
  </section>`;
}
function pageTitle(id, title, en, intro, extra = '') {
  return `<div class="view-heading"><p class="breadcrumb screen-only"><a href="#home">知识地图</a> <span aria-hidden="true">/</span> ${title}</p>
    <p class="eyebrow en" lang="en">${en}</p><h1 tabindex="-1" id="${id}-heading">${title}</h1><p class="lede">${intro}</p>${extra}</div>`;
}
function bookContent() {
  return pageTitle('book','全书通读','FULL REVIEW','11 章连续阅读 · 正文、原图、速记与考前小结') +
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
