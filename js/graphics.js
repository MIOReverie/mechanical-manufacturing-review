let drawingSequence = 0;

function drawing(title, content, size = '0 0 540 230') {
  const id = 'drawing-' + ++drawingSequence;
  return `<svg class="drawing" viewBox="${size}" role="img" aria-labelledby="${id}-title">
    <title id="${id}-title">${title}</title><defs>
      <marker id="${id}-arrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto-start-reverse"><path d="M1 1l5 3-5 3z" class="arrowhead"/></marker>
      <pattern id="${id}-hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0v9" class="hatch"/></pattern>
    </defs>${content.replaceAll('@arrow',`url(#${id}-arrow)`).replaceAll('@hatch',`url(#${id}-hatch)`)}</svg>`;
}
const label = (x,y,body,cls='') => `<text x="${x}" y="${y}" class="${cls}">${body}</text>`;

function heatDrawing(stage = 3) {
  return drawing('热处理温度随时间变化。保温后依次比较炉冷、空冷和水或油冷的示意斜率。',`
    <path class="axis" d="M58 192V25 M58 192H509" marker-end="@arrow"/>
    <path class="guide" d="M58 64H482 M168 64V192 M287 64V192"/>
    ${label(24,23,'温度')}${label(469,218,'时间')}
    <path class="guide" d="M68 173L168 64H287"/>
    ${stage >= 1 ? '<path class="emphasis" d="M68 173L168 64"/>' : ''}
    ${stage >= 2 ? '<path class="emphasis" d="M168 64H287"/>' : ''}
    <circle class="point" cx="${[68,168,287,329][stage]}" cy="${[173,64,64,173][stage]}" r="5"/>
    ${stage >= 3 ? `<path class="line" d="M287 64Q391 115 483 173"/>
    <path class="line differential" d="M287 64Q337 129 414 173"/>
    <path class="emphasis" d="M287 64Q296 130 329 173"/>
    ${label(441,131,'炉冷')}${label(402,151,'空冷')}${label(345,187,'水／油冷','accent')}` : ''}
    ${label(96,214,'加热')}${label(201,214,'保温')}${label(326,214,'冷却')}
  `);
}

function castDrawing(stage = 3) {
  const zone = [
    '<path class="fluid" d="M373 47H424V123H468V194H72V156H265V123H373z"/>',
    '<path class="fluid" d="M391 62H407V140H451V177H89V172H281V140H391z"/>',
    '<path class="fluid" d="M391 68H407V143H436V166H306V151H391z"/><path class="emphasis" d="M399 94v44l-75 15" marker-end="@arrow"/>',
    '<path class="void" d="M381 47h36l-9 20-9 18-8-14z"/>'
  ][stage];
  return drawing('冒口在厚大部位上方。铸件从远离冒口处向冒口方向凝固，凝固中的金属液从冒口补入铸件。',`
    <rect x="50" y="35" width="440" height="174" class="sand"/>
    <path class="metal" d="M373 47H424V123H468V194H72V156H265V123H373z"/>
    ${zone}
    <path class="axis" d="M350 30h47v15 M188 114v25h-49v15"/>
    ${label(301,32,'冒口')}${label(118,105,stage === 0 ? '远端薄壁' : '薄壁先凝固')}${label(294,220,'厚大部位')}${stage === 2 ? label(282,108,'金属液补缩 ↓','accent') : ''}
    ${stage === 3 ? label(431,78,'缩孔','accent') : ''}
  `);
}

function bendDrawing(stage = 3) {
  const tip = [68,86,133,86][stage];
  const board = ['M113 126H427','M113 115Q205 115 270 123Q335 115 427 115','M113 100L236 160Q270 181 304 160L427 100','M113 100L236 160Q270 181 304 160L427 100'][stage];
  return drawing('凸模下行使板料在凹模中弯曲。圆角内层压缩，外层拉伸。',`
    <path class="sand" d="M78 130H159L270 177L381 130H462V219H78Z"/>
    <path class="tool" d="M222 ${tip-46}H318V${tip}L270 ${tip+33}L222 ${tip}Z"/>
    <path class="sheet" d="${board}"/>
    ${stage === 1 || stage === 2 ? `<path class="emphasis" d="M347 39v53" marker-end="@arrow"/>${label(355,53,'下压','accent')}` : ''}
    ${stage === 3 ? `<path class="emphasis" d="M346 89V37" marker-end="@arrow"/>
    <path class="axis" d="M274 163l36-59h43 M277 175l64 18h46"/>
    ${label(359,64,'抬起','accent')}${label(356,109,'内层受压')}${label(394,200,'外层受拉')}` : ''}
    ${label(102,67,'板料')}${label(239,18,'凸模')}${label(98,204,'凹模')}
  `);
}

const diagrams = [
  {id:'fig-bend-fibres',point:'k-10-4',beforeSource:'review-76.jpg',title:'弯曲线与纤维方向',en:'Bend line and grain direction',caption:'细实线表示板料纤维方向，粗虚线表示弯曲线。单向弯曲优先选乙，让弯曲线垂直于纤维方向。',render:()=>drawing('从左到右依次为弯曲线与纤维平行、垂直和斜交。',`
    <g class="grain-box"><rect x="15" y="52" width="155" height="112"/><rect x="192" y="52" width="155" height="112"/><rect x="369" y="52" width="155" height="112"/></g>
    ${[15,192,369].flatMap(x=>[70,86,102,118,134,150].map(y=>`<path class="line" d="M${x+12} ${y}h131"/>`)).join('')}
    <path class="emphasis differential" d="M27 110h131M269 56v104M388 151l118-86"/>
    ${label(84,186,'甲')}${label(262,186,'乙')}${label(439,186,'丙')}
    <path class="line" d="M95 211h24"/><path class="emphasis differential" d="M288 211h28"/>
    ${label(127,217,'纤维方向')}${label(326,217,'弯曲线')}
  `)},
  {id:'fig-defects',point:'k-2-3',title:'空位、位错与晶界',en:'Crystal defects',caption:'三幅均为二维示意。空位位于缺失的格点；刃型位错线沿额外半原子面边缘延伸，垂直于这个截面；晶界在截面上看起来像线，在三维中是面。',render:()=>{
    const atom=(x,y)=>`<circle class="corner" cx="${x}" cy="${y}" r="4"/>`;
    const rows=[62,83,104,125,146];
    return drawing('空位、刃型位错与晶界的中文对照图。',`
      <g class="grain-box"><rect x="12" y="40" width="160" height="125"/><rect x="190" y="40" width="160" height="125"/><rect x="368" y="40" width="160" height="125"/></g>
      ${rows.flatMap(y=>[45,66,87,108,129].filter(x=>x!==87||y!==104).map(x=>atom(x,y))).join('')}
      <circle cx="87" cy="104" r="7" class="guide"/>
      ${rows.flatMap(y=>[212,235,258,282,305,328].map(x=>atom(x,y))).join('')}
      ${[62,83,104].map(y=>`<circle class="point" cx="270" cy="${y}" r="4"/>`).join('')}
      <path class="emphasis" d="M270 110v13m-8 0h16"/>
      <path class="emphasis" d="M447 40v125"/>
      ${rows.flatMap(y=>[381,400,419,438].map(x=>atom(x,y))).join('')}
      <g transform="rotate(16 487 104)">${[70,89,108,127,146].flatMap(y=>[462,482,502].map(x=>atom(x,y))).join('')}</g>
      ${label(41,197,'点缺陷：空位')}${label(201,197,'线缺陷：刃型位错')}${label(393,197,'面缺陷：晶界')}
    `);
  }},
  {id:'fig-shrinkage',point:'k-7-3',title:'收缩阶段和缺陷发生位置',en:'Casting shrinkage stages',caption:'沿冷却过程读阶段。凝固补缩不足时，末端集中液区可能留下缩孔，分散液区可能形成缩松。固态收缩受约束时，还要检查尺寸、变形和裂纹。',render:()=>drawing('液态收缩、凝固收缩、固态收缩及应观察的证据。',`
    <g class="grain-box"><rect x="12" y="53" width="146" height="100"/><rect x="197" y="53" width="146" height="100"/><rect x="382" y="53" width="146" height="100"/></g>
    <path class="emphasis" d="M164 102h26m159 0h26" marker-end="@arrow"/>
    ${label(43,87,'液态收缩')}${label(226,87,'凝固收缩')}${label(411,87,'固态收缩')}
    ${label(26,122,'观察液面下降')}${label(207,122,'观察补缩与孔洞')}${label(391,122,'观察尺寸及约束')}
  `)},
  {id:'fig-weld-polarity',point:'k-11-2',title:'直流正接与反接的极性对照',en:'DC electrode polarity',caption:'以焊条端的正负区分两种接法。记工件最简单，工件接正叫正接，接负叫反接。',render:()=>drawing('正接焊条负工件正，反接焊条正工件负。',`
    <path class="tool" d="M104 46l12 4-27 76-12-4z M375 46l12 4-27 76-12-4z"/>
    <path class="metal" d="M42 148h191v12H42z M307 148h191v12H307z"/>
    <path class="guide" d="M83 126v19m271-19v19M270 32v153"/>
    ${label(57,29,'正接')}${label(322,29,'反接')}
    ${label(130,70,'焊条接负极（−）')}${label(397,70,'焊条接正极（＋）')}
    ${label(61,191,'工件接正极（＋）')}${label(326,191,'工件接负极（−）')}
  `)},
  {id:'fig-tensile',point:'k-1-1',title:'拉伸试样与测量基准',en:'Tensile specimen',caption:'同一试样在拉伸前后比较：伸长率取标距，断面收缩率取截面积。',render:()=>drawing('拉伸前的 L0、S0 与断裂后的 L1、S1 对照，拉伸力指向两端外侧。',`
    <path class="metal" d="M122 52h59l23 13h132l23-13h59v49h-59l-23-13H204l-23 13h-59z"/>
    <path class="metal" d="M109 131h58l22 12h46l29 9-4 18-25 8h-46l-22 13h-58z M281 152l26-9h43l22-12h59v60h-59l-22-13h-43l-29-8z"/>
    <path class="emphasis" d="M109 77H66 M431 77h43" marker-end="@arrow"/>
    <path class="axis" d="M207 40h126 M190 203h160" marker-start="@arrow" marker-end="@arrow"/>
    <path class="guide" d="M207 40v26m126-26v26M190 177v26m160-26v26"/>
    ${label(44,71,'F','accent')}${label(483,81,'F','accent')}${label(259,32,'L0')}${label(259,223,'L1')}${label(298,115,'S0')}${label(260,138,'S1')}
    <path class="axis" d="M294 109l-11-21m-10 52-2 12"/>
  `)},
  {id:'fig-cells',point:'k-2-2',title:'体心立方与面心立方',en:'Cubic unit cells',caption:'两者都有角点原子。橙点标示体心或六个面心，虚线标示部分后方棱。',render:()=>{
    function cell(x,face) {
      const dots = face ? [[52,80.5],[90,40.5],[71,20],[71,101],[19,60.5],[123,60.5]] : [[71,60.5]];
      return `<g transform="translate(${x} 36)">
        <path class="line" d="M0 40H104V121H0ZM0 40L38 0H142V81L104 121M104 40L142 0"/>
        <path class="guide" d="M0 121L38 81H142M38 0V81"/>
        ${[[0,40],[104,40],[104,121],[0,121],[38,0],[142,0],[142,81],[38,81]].map(([a,b])=>`<circle cx="${a}" cy="${b}" r="5" class="corner"/>`).join('')}
        ${dots.map(([a,b])=>`<circle cx="${a}" cy="${b}" r="6" class="point"/>`).join('')}
      </g>`;
    }
    return drawing('左为体心立方，右为面心立方。角点与体心或面心用两类圆点区分。',cell(88,false)+cell(309,true)+label(94,197,'体心立方（bcc）')+label(312,197,'面心立方（fcc）'));
  }},
  {id:'fig-grain',point:'k-3-2',title:'晶核如何演变成晶粒',en:'Nucleation and growth',caption:'从左到右，先冒出小晶核，再长成晶粒，最后相邻晶粒挤到一起，交界处形成晶界。',render:()=>drawing('形核、长大和形成晶界的三个阶段。',`
    <g class="grain-box"><rect x="32" y="45" width="141" height="129"/><rect x="199" y="45" width="141" height="129"/><rect x="366" y="45" width="141" height="129"/></g>
    ${[[70,81],[131,104],[91,145]].map(([x,y])=>`<circle class="point" cx="${x}" cy="${y}" r="5"/>`).join('')}
    <path class="fluid" d="m237 53 29 22-9 27-32 6-16-34z M299 75l29 18-9 33-33 3-13-26z M254 116l27 25-12 26-31-4-13-23z"/>
    <path class="metal" d="M366 45h141v129H366z"/>
    <path class="emphasis" d="M408 45l13 48 37 9 49-14M366 122l55-29m37 9-17 72m-20-81 20 81"/>
    <path class="emphasis" d="M176 108h19m148 0h19" marker-end="@arrow"/>
    ${label(82,205,'形核')}${label(249,205,'长大')}${label(409,205,'形成晶界')}
  `)},
  {id:'fig-reactions',point:'k-4-3',title:'共析与共晶的反应对照',en:'Eutectoid and eutectic',caption:'两个反应都产生两个固相。对照反应物的相态、转变温度和成分。',render:()=>drawing('上行固态 A 转变为 F 与 Fe3C。下行液态 L 转变为 A 与 Fe3C。',`
    <rect class="metal" x="32" y="31" width="155" height="55"/><rect class="fluid" x="32" y="138" width="155" height="55"/>
    <rect class="metal" x="337" y="31" width="170" height="55"/><rect class="metal" x="337" y="138" width="170" height="55"/>
    <path class="emphasis" d="M195 58h133 M195 165h133" marker-end="@arrow"/>
    ${label(65,65,'固态  A')}${label(65,173,'液态  L')}${label(370,64,'P = F + Fe₃C')}${label(362,173,'Le = A + Fe₃C')}
    ${label(228,44,'727 ℃','accent')}${label(220,150,'1148 ℃','accent')}${label(219,83,'0.77% C')}${label(224,191,'4.3% C')}
  `)},
  {id:'fig-heat',point:'k-5-3',title:'热处理冷却方式对照',en:'Cooling routes',caption:'看保温段右侧的下降速度。炉冷最缓，对应退火，空冷较快，对应正火，水冷或油冷常用于淬火。',render:heatDrawing,demo:'heat'},
  {id:'fig-cast',point:'k-7-3-1',title:'冒口补缩与最后凝固区',en:'Directional solidification',caption:'示意顺序凝固时，由远离冒口的部位先凝固。厚处靠近冒口，收缩缺陷集中到可去除的冒口。',render:castDrawing,demo:'cast'},
  {id:'fig-mold',point:'k-8-2',title:'分型面与取模方向',en:'Parting plane',caption:'在本例最大截面处采用平直分型面。分开上下箱后，沿箭头方向取模，便于保全型腔。',render:()=>drawing('水平分型线穿过模样最大横截面，上下箱沿相反方向分开。',`
    <rect class="sand" x="66" y="40" width="408" height="155"/>
    <rect x="66" y="40" width="408" height="155" fill="@hatch"/>
    <path class="metal" d="M239 53h62l53 64-53 65h-62l-53-65z"/>
    <path class="emphasis differential" d="M48 117h446"/>
    <path class="line" d="M152 101V55 M152 131v46" marker-end="@arrow"/>
    ${label(80,34,'上箱')}${label(80,221,'下箱')}${label(375,104,'平直分型面')}${label(246,111,'模样')}
  `)},
  {id:'fig-bend',point:'k-10-4',title:'板料弯曲的内外层',en:'Sheet bending',caption:'凸模向下压入，变形主要集中在圆角；外层受拉、内层受压。卸载后观察两臂夹角，夹角张开就是回弹。',render:bendDrawing,demo:'bend'},
  {id:'fig-weld',point:'k-11-4-1',title:'四类焊接接头截面',en:'Weld joint types',caption:'比较两块板的相对位置。接头形式与接合边缘的坡口形式分别选择。',render:()=>drawing('从左到右为对接、角接、T 形接、搭接。',`
    <g class="metal"><path d="M25 118h47v14H25zm51 0h46v14H76z M151 118h81v14h-81zm0-55h14v52h-14z
      M271 118h89v14h-89zm37-55h14v52h-14z M393 109h71v14h-71zm47 17h76v14h-76z"/></g>
    <path class="fluid" d="M71 115h6v20h-6z M165 118v-17l19 17z M289 118l19-17v17zm33 0v-17l19 17z M464 126v-17l17 17z"/>
    ${label(52,169,'对接')}${label(173,169,'角接')}${label(287,169,'T 形接')}${label(431,169,'搭接')}
  `)}
];
