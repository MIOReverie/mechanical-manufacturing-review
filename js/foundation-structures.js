function projectedCell(offset, type) {
  const cubic = [[0,34],[84,34],[84,105],[0,105],[32,0],[116,0],[116,71],[32,71]];
  const hex = [[3,19],[29,0],[81,0],[107,19],[81,38],[29,38]];
  const hcp = [...hex,...hex.map(([x,y])=>[x,y+67])];
  const vertices = type===2 ? hcp : cubic;
  const extra = type===0 ? [[58,52.5]] : type===1 ? [[42,69.5],[74,35.5],[58,17],[58,88],[16,52.5],[100,52.5]]
    : [[55,19],[55,86],[39,49],[71,49],[55,62]];
  return `<g transform="translate(${offset} 45)">
  <path class="line" d="${type===2?'M3 19L29 0H81L107 19L81 38H29ZM3 86L29 67H81L107 86L81 105H29ZM3 19v67m104-67v67m-78-48v67m52-67v67':'M0 34H84V105H0ZM0 34L32 0H116V71L84 105M84 34L116 0'}"/>
  <path class="guide" d="${type===2?'M29 0v67m52-67v67':'M0 105l32-34h84M32 0v71'}"/>
  ${vertices.map(([x,y])=>`<circle class="corner" cx="${x}" cy="${y}" r="4"/>`).join('')}
  ${extra.map(([x,y])=>dot(x,y,5)).join('')}
  </g>`;
}
const foundationCells = fd('fig-cells','k-2-2','体心立方、面心立方与密排六方','看图指南。蓝点是角点，橙点是体心、面心或六方柱内的附加位置。立方图依次找体心、六个面心；六方图先找顶底密排面，再确认中间一层的三个原子位置。比较有效原子数时，要折算相邻晶胞共享的原子。','BCC、FCC 与 HCP 三种晶胞立体投影。',()=>`
 ${projectedCell(28,0)}${projectedCell(208,1)}${projectedCell(393,2)}
 ${label(32,179,'体心立方 BCC')}${label(207,179,'面心立方 FCC')}${label(390,179,'密排六方 HCP')}
 ${label(43,207,'配位数 8')}${label(221,207,'配位数 12')}${label(405,207,'配位数 12')}
 `);
const foundationGrains = fd('fig-grain','k-3-2','从晶胚到晶界的四阶段','看图指南。先看液体中无长程有序的摆放，再找局部稳定晶核。晶核长大后彼此接触形成界面。最右图虚线示意固态受载后位错在某晶粒内的运动，到达异取向晶界时受阻或需重新满足传递条件；这一步发生在后续变形中。','液态、形核、长大、晶粒相遇形成晶界，以及后续固态滑移。',()=>`
 <g class="grain-box"><rect x="8" y="40" width="120" height="123"/><rect x="142" y="40" width="120" height="123"/><rect x="276" y="40" width="120" height="123"/><rect x="410" y="40" width="120" height="123"/></g>
 ${[[22,54],[79,64],[111,54],[41,79],[96,91],[17,102],[48,113],[125,124],[84,135],[27,143],[54,133],[113,149]].map(([x,y])=>`<circle class="corner" cx="${x}" cy="${y}" r="2.8"/>`).join('')}
 ${dot(165,70,5)}${dot(218,94,5)}${dot(192,135,5)}
 <path class="fluid" d="M293 56l26 7 6 25-24 13-17-18z M357 64l28 27-14 23-33-4 4-33z M312 119l21-13 18 25-11 24-24-8z"/>
 <path class="line" d="M457 40l21 47-19 32 10 44m9-76 52-15m-71 47-49 14"/>
 <path class="emphasis differential" d="M416 108h47" marker-end="@arrow"/>
 ${label(45,193,'液态')}${label(177,193,'形核')}${label(313,193,'长大')}${label(432,193,'形成晶界')}
 ${label(415,222,'后续位错受阻')}
 `);
const phaseDiagram = fd('fig-course-phase-map','k-4-3','Fe–Fe₃C 课程相图与包晶区放大','看图指南。横轴为碳质量百分数，主图看 1148℃ 共晶线和 727℃ 共析线。小图放大高温低碳端，沿 1495℃ 水平线从 H（δ）经 J（γ）到 B（液相）读包晶三相。沿固定碳含量向下跨界读相区；下表给点坐标。曲线为课程示意，不宜按线条插值作定量查表。','覆盖低碳包晶、铸铁共晶和钢的共析区，标注 A、C、D、E、G、J、P、Q、S 等点。',()=>{
  const inset = `
   <rect x="424" y="10" width="214" height="157" class="grain-box"/>
   ${label(434,31,'高温低碳端放大')}
   <path class="line" d="M441 57l128 56 51 16M441 57l22 56 25 34M441 132l42-19 31-17M463 113h106M483 113l27 41"/>
   ${label(448,79,'δ')}${label(481,79,'L＋δ')}${label(548,66,'液相 L')}${label(522,147,'L＋γ')}${label(428,151,'δ＋γ')}${label(489,150,'γ')}
   ${label(454,111,'H')}${label(479,111,'J')}${label(571,112,'B')}${label(550,95,'1495℃')}
  `;
  return `
   <path class="axis" d="M78 380V31 M78 380H635" marker-end="@arrow"/>
   <path class="guide" d="M78 183H590 M78 289H590"/>
   <path class="line" d="M78 53Q160 63 240 98T400 183L590 156V380 M78 53Q146 92 240 183H590 M78 243Q107 258 138 289L240 183 M80 289H590 M78 243l2 46-1 92"/>
   ${[[78,53],[400,183],[590,156],[240,183],[78,243],[80,289],[79,380],[138,289]].map(([x,y])=>dot(x,y,3.5)).join('')}
   ${label(33,25,'温度')}${label(18,188,'1148℃')}${label(25,294,'727℃')}
   ${label(61,47,'A')}${label(403,177,'C')}${label(596,154,'D')}${label(231,176,'E')}
   ${label(62,240,'G')}${label(84,307,'P')}${label(64,371,'Q')}${label(141,282,'S')}
   ${label(594,187,'F')}${label(594,293,'K')}
   ${label(350,88,'液相 L')}${label(218,134,'L＋γ')}${label(482,177,'L＋Fe₃C')}
   ${label(145,202,'奥氏体 γ')}${label(85,277,'α＋γ')}${label(307,243,'γ＋Fe₃C')}${label(387,313,'α＋Fe₃C')}
   ${label(92,348,'α 窄区在左边界旁')}${label(78,401,'0')}${label(122,401,'0.77')}
   ${label(223,401,'2.11')}${label(383,401,'4.30')}${label(570,401,'6.67')}
   ${label(471,430,'碳质量百分数 / %')}${inset}
  `;
},'0 0 650 440');

diagrams.splice(diagrams.findIndex(d=>d.id==='fig-cells'),1,foundationCells);
diagrams.splice(diagrams.findIndex(d=>d.id==='fig-grain'),1,foundationGrains);
diagrams.push(...addedFoundationDiagrams,phaseDiagram);
const additionalReadingGuides = {
  'fig-tensile':'看图指南。沿中央平行段找到原始标距 L₀，再在断后试样上读 L₁。S₀ 是加载前截面积，S₁ 沿断口最窄处读，伸长率与收缩率的基准分别是 L₀ 和 S₀。',
  'fig-defects':'看图指南。左图虚线圈指空格点；中图橙点是额外半原子面的近端，位错线垂直于纸面；右图两个点阵的排列方向不同，交界在截面中画成线，在三维中是面。',
  'fig-reactions':'看图指南。先读左列反应物的相态，再读箭头上的温度及成分。上行由固相 A 在 727℃ 共析为 F 和 Fe₃C；下行由 4.3%C 液相在 1148℃ 共晶为 A 和 Fe₃C。右侧 P、Le 是组织名称。'
};
for (const item of diagrams) {
  if (additionalReadingGuides[item.id]) item.caption = additionalReadingGuides[item.id];
}

