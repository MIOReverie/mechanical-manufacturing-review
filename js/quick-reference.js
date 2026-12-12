// 速查面板与相图只在 #reference 使用。
function referenceTools(id) {
  if (id === 'ref-fe') return quickPhase();
  if (!['ref-mech','ref-process'].includes(id)) return '';
  const mech = id==='ref-mech';
  const inputs = mech ? [
    ['Fm','最大载荷','N'],['Fe','屈服载荷','N'],['S0','原始面积','mm²'],
    ['L0','原始标距','mm'],['L1','断后标距','mm'],['d0','原始直径','mm'],['d1','断后直径','mm']
  ] : [['T熔','熔点','℃']];
  return `<details class="quick-math screen-only"><summary><span>展开公式速算</span><span>收起公式速算</span></summary>
    <form data-calc="${id}">
      <p class="meta">${mech?'可按需填写。强度优先用给定面积，留空时由圆棒直径按 π≈3.14 计算。断面收缩率用两直径之比计算。':'按习题约定加 273 转为 K，乘温度系数后再减 273 转回 ℃。'}</p>
      <div class="quick-fields">${inputs.map(([name,title,u])=>`<label>${title} ${technical(name)}（${u}）<input name="${name}" type="number" step="any" placeholder="—"></label>`).join('')}</div>
      <output aria-live="polite"></output><button type="reset">清空</button>
    </form></details>`;
}
function connectReference(){
  const ref=document.getElementById('reference');
  ref.querySelectorAll('[data-calc]').forEach(form=>{
    function calculate(){
      const v={}, messages=[];
      for (const input of form.querySelectorAll('input')) {
        const x=input.valueAsNumber, key=input.name;
        if(!input.value&&!input.validity.badInput) continue;
        if(!Number.isFinite(x)||(key==='T熔'?x<=-273:x<=0)) messages.push(input.parentNode.textContent+'需'+(key==='T熔'?'高于 −273 ℃':'大于零'));
        else v[key]=x;
      }
      const fmt=n=>Number.isFinite(n)?String(+n.toFixed(4)):'—';
      const show=(k,value)=>`<span>${technical(k)} = <b>${value}</b></span>`;
      const out=form.querySelector('output');
      let result='';
      if(form.dataset.calc==='ref-mech'){
        const {Fm,Fe,S0,L0,L1,d0,d1}=v;
        const area=S0??(!form.elements.S0.value&&d0?3.14*d0*d0/4:null);
        const stress=f=>f&&area?fmt(f/area)+' MPa':'—';
        if(Fe>Fm) messages.push('屈服载荷应小于或等于最大载荷');
        if(L1<L0) messages.push('断后标距小于原始标距，请检查输入值');
        if(d1>d0) messages.push('断后直径大于原始直径，请检查输入值');
        if(!S0&&area)result+=show('S0',fmt(area)+' mm²');
        result+=show('Rm',stress(Fm))+show('Re',Fe>Fm?'—':stress(Fe))+
          show('A',L1>=L0?fmt((L1-L0)/L0*100)+'%':'—')+
          show('Z',d1<=d0?fmt((1-(d1/d0)**2)*100)+'%':'—');
      }else{
        const T=v.T熔+273;
        const range=(a,b)=>T>0?`${fmt(T*a)}～${fmt(T*b)} K（${fmt(T*a-273)}～${fmt(T*b-273)} ℃）`:'—';
        result=show('T熔',T>0?fmt(T)+' K':'—')+show('T回',range(.25,.30))+show('T再',range(.35,.40));
      }
      out.innerHTML=result+messages.map(m=>'<span class="calc-error">'+escapeHtml(m)+'</span>').join('');
    }
    form.addEventListener('input',calculate);
    form.addEventListener('reset',()=>setTimeout(calculate,0));
    form.addEventListener('submit',e=>e.preventDefault());
    calculate();
  });
  ref.querySelectorAll('[data-phase]').forEach(point=>{
    const activate=()=>{
      ref.querySelectorAll('[data-phase]').forEach(p=>p.setAttribute('aria-pressed',String(p===point)));
      const row=document.getElementById(point.getAttribute('aria-controls'));
      ref.querySelectorAll('.phase-match').forEach(r=>r.classList.remove('phase-match'));
      row.classList.add('phase-match');
      if(row.getBoundingClientRect().bottom>innerHeight)row.scrollIntoView({block:'center'});
    };
    point.addEventListener('click',activate);
    point.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();activate();}});
  });
}
function quickPhase(){
  const points=[
    ['A',83,40,-19,0],['H',101,69,20,-24],['J',132,69,4,23],['N',83,107,-20,6],
    ['G',83,243,-20,6],['P',93,300,-20,5],['Q',86,374,-22,6],
    ['S',186,300,0,0],['E',312,177,0,0],['C',523,177,0,0],
    ['D',741,139,17,-5],['F',741,177,17,7]
  ];
  const text=(x,y,t)=>`<text x="${x}" y="${y}" text-anchor="middle">${t}</text>`;
  return `<figure class="phase-chart"><svg viewBox="0 0 790 440" class="drawing" role="group" aria-label="Fe–Fe₃C 简化相图，选择 S、C、E 查看参数">
    <path d="M83 40L101 69L132 69Q228 137 312 177L186 300Q123 295 83 243V107L132 69H101L83 40Z" fill="#f6dfc9"/>
    <path d="M186 300L312 177H741V300Z" fill="#cce2e1"/>
    <path d="M93 300H741V374H86Z" fill="#e3eaf0"/>
    <path d="M83 40L101 69L83 107Z" fill="#bdd5e6"/>
    <path d="M83 19V381H755 M83 40L162 69Q343 112 523 177L741 139V374 M83 40L101 69L83 107 M101 69H162 M83 107L132 69Q228 137 312 177L186 300Q123 295 83 243 M83 243L93 300L86 374" class="axis" fill="none" stroke-width="2.3"/>
    <path d="M312 177H741 M93 300H741" stroke="#9c3f28" stroke-width="2.8"/>
    <path d="M186 318V379M312 194V379M523 194V379" class="guide"/>
    ${text(42,20,'温度 / ℃')+text(41,181,'1148')+text(37,305,'727')+text(426,66,'液相 L')+text(195,191,'奥氏体 A')+text(353,152,'L ＋ A')+text(408,240,'A ＋ Fe₃C')+text(426,345,'F ＋ Fe₃C')+text(641,204,'共晶线 1148 ℃')+text(632,288,'共析线 727 ℃')+text(186,403,'0.77')+text(312,403,'2.11')+text(523,403,'4.30')+text(741,403,'6.69')+text(417,430,'碳质量分数 / %')}
    ${points.map(([k,x,y,dx,dy])=>{
      const index='SCE'.indexOf(k);
      return index<0?`<circle cx="${x}" cy="${y}" r="3.5" fill="#23475b"/>${text(x+dx,y+dy,k)}`:
        `<g data-phase="${k}" tabindex="0" role="button" aria-pressed="false" aria-label="高亮 ${k} 点参数" aria-controls="ref-fe-row-${index}"><circle cx="${x}" cy="${y}" r="24" fill="transparent"/><circle class="phase-dot" cx="${x}" cy="${y}" r="15"/>${text(x,y+6,k)}</g>`;
    }).join('')}
  </svg><figcaption class="meta">Fe–Fe₃C 简化相图 · 低碳区放大，坐标非等比例。<span class="screen-only">点击 S、C 或 E 点，对照下表。</span></figcaption></figure>`;
}
