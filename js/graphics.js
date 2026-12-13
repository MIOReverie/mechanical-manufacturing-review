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
