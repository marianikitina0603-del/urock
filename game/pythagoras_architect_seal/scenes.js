"use strict";

const sealPieces = [
  {name:"A", color:"#d29160", rotation:0},
  {name:"B", color:"#78a99c", rotation:3},
  {name:"C", color:"#b3bb79", rotation:1},
  {name:"D", color:"#c97c64", rotation:0}
];
const sectors = ["Прямоугольный", "Существует, угол не прямой", "Треугольник не существует"];

function schematic(title, body, solved = false) {
  return `<svg class="diagram ${solved ? "solved-diagram" : ""}" viewBox="0 0 540 310" role="img" aria-label="${title}">
  <defs><pattern id="grid" width="22" height="22" patternUnits="userSpaceOnUse"><path class="grid" d="M22 0H0V22"/></pattern></defs>
  <rect x="14" y="12" width="512" height="286" rx="8" fill="url(#grid)"/>${body}</svg>`;
}
const label = (x,y,value,cls="") => `<text x="${x}" y="${y}" class="${cls}">${value}</text>`;
const poly = points => `<polygon class="geom" points="${points}"/>`;
const line = (d,cls="feature") => `<path class="${cls}" fill="none" d="${d}"/>`;
const corner = d => line(d,"right");

function ropeScene(r, live) {
  const knots = Array.from({length:12},(_,i) => {
    const theta = (i / 12 - .25) * 2 * Math.PI;
    return [50 + 36 * Math.cos(theta), 50 + 37 * Math.sin(theta)];
  });
  const marked = r.draft.rope || [];
  if (r.step === 0 && live) {
    return `<div class="rope-board" aria-label="Замкнутая верёвка с двенадцатью узлами">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <ellipse cx="50" cy="50" rx="36" ry="37" fill="none" stroke="#a5774c" stroke-width="2.5"/>
      </svg>${knots.map(([x,y],i) =>
        `<button type="button" class="knot" style="left:${x}%;top:${y}%" data-knot="${i}" aria-label="Узел ${i+1}" aria-pressed="${marked.includes(i)}">${i+1}</button>`
      ).join("")}</div>`;
  }
  return schematic("Натянутая верёвка со сторонами 3, 4 и 5", poly("136,228 136,92 332,228") +
    (r.done ? corner("136 210h18v18") : "") + label(113,169,"3") + label(236,253,"4") + label(243,145,"5"),r.done);
}

function pieceIcon(index, rotation) {
  return `<svg viewBox="0 0 56 56" class="tile-svg" aria-hidden="true"><polygon points="9,9 39,9 9,47" fill="${sealPieces[index].color}" stroke="#293b3a" stroke-width="2" transform="rotate(${90*rotation} 28 28)"/></svg>`;
}
function sealArt(r, live) {
  const placements = r.draft.placements || {};
  const built = r.step > 0 || r.done;
  const points = [0,1,2,3].map(i => {
    const onBoard = built || Object.hasOwn(placements,i);
    if (!onBoard && !r.contour) return "";
    return `<polygon points="0,0 94,0 0,136" transform="rotate(${90*i} 115 115)"
      fill="${onBoard ? sealPieces[placements[i] ?? i].color : "none"}"
      stroke="${onBoard ? "#344d48" : r.contour ? "#8f603c" : "#b0aa83"}"
      stroke-width="${onBoard || r.contour ? 2 : 1}" ${onBoard ? "" : 'stroke-dasharray="4 4"'} />`;
  }).join("");
  const reward = r.done ? `<circle cx="115" cy="115" r="151" fill="#ddb85d" stroke="#866136" stroke-width="4"/><circle cx="115" cy="115" r="143" fill="none" stroke="#866136" stroke-width="2" stroke-dasharray="2 5"/>` : "";
  const zoneNames = ["Верхний левый угол","Верхний правый угол","Нижний правый угол","Нижний левый угол"];
  const cornerLabels = ["↖","↗","↘","↙"];
  const interactive = live && r.step === 0;
  return `<div class="seal-board"><svg viewBox="${r.done ? "-43 -43 316 316" : "0 0 230 230"}" role="img" aria-label="${built ? "Четыре прямоугольных треугольника образуют большой квадрат с внутренним квадратом из гипотенуз" : "Квадрат со стороной a + b для размещения четырёх деталей"}">
    ${reward}<rect width="230" height="230" fill="#fbf4db" stroke="#65563b" stroke-width="3"/>${points}
    ${built ? '<path d="M94 0L230 94L136 230L0 136Z" fill="#f1d994" stroke="#344d48" stroke-width="2"/><g fill="#20333b" font-family="Georgia,serif" font-size="15" font-style="italic"><text x="44" y="17">a</text><text x="158" y="17">b</text><text x="153" y="64">c</text></g>' : ""}
    </svg>${interactive ? zoneNames.map((name,i) =>
      `<button type="button" data-zone="${i}" class="zone zone-${i}${Object.hasOwn(placements,i) ? " filled" : ""}" aria-label="${name}${Object.hasOwn(placements,i) ? ", занято" : ""}" ${Object.hasOwn(placements,i) ? "disabled" : ""}><span>${Object.hasOwn(placements,i) ? "✓" : cornerLabels[i]}</span></button>`
    ).join("") : ""}</div>`;
}

function scene(t,r,live) {
  const active = r.done;
  const feature = active ? "success-stroke" : "feature";
  const named = t.diagram;
  if (named === "T00") return ropeScene(r,live);
  if (named === "F01") return sealArt(r,live);
  if (named === "H01" || named === "H02" || named === "D03" || named === "E01") {
    const values = {
      H01:["24","7",active ? "25" : "c","Вертикальная мачта 24. По земле до анкера 7. Канат соединяет анкер с вершиной."],
      H02:[active ? "12" : "b","9","15","Земля 9, наклонная опора 15, высота стены b."],
      D03:[active ? "√51" : "x","7","10","Прямоугольный треугольник. Гипотенуза 10, катеты 7 и x."],
      E01:[active ? "12" : "b","5","13","Прямоугольный треугольник. Гипотенуза 13, катеты 5 и b."]
    };
    const [leg,base,hyp,title] = values[named];
    const shortBase = named === "H01" || named === "E01";
    const left = shortBase ? 187 : 130;
    const end = shortBase ? 337 : 390;
    const annotation = named === "H01" ? line(`M${left-36} 242h${end-left+76}`,"grid") +
      `<path fill="#8d432d" d="M${left} 52v31l-35-9z"/><path d="M${end-10} 248l10-17 10 17z" fill="#8d432d"/>` : "";
    const content = annotation + poly(`${left},58 ${left},238 ${end},238`) +
      line(named === "H01" ? `M${left} 58L${end} 238` : `M${left} 58v180`,feature) +
      corner(`M${left} 219h19v19`) + label(left-29,155,leg) + label((left+end)/2,267,base) +
      label((left+end)/2+15,138,hyp,"accent-text");
    const mark = named === "H01" && live && r.step === 0 && !r.solution;
    return schematic(title,content,active) + (mark ? diagramMarks(["У основания мачты","На вершине мачты","У крепления каната"],[[35,77],[35,19],[62,77]]) : "");
  }
  if (named === "H03") {
    const content = poly("121,236 397,236 397,62") + corner("378 236v-19h19") +
      line("M121 236L397 62",feature) + label(252,263,"20 · восток","smalltext") +
      label(459,154,"21 · север","smalltext") + label(242,125,active ? "29" : "c","accent-text");
    const mark = live && r.step === 0 && !r.solution;
    return schematic("Путь сначала на восток 20, затем на север 21. Прямой отрезок соединяет начало и конец.",content,active) +
      (mark ? diagramMarks(["На повороте с востока на север","В начале пути","У второго причала"],[[74,76],[22,76],[74,20]]) : "");
  }
  if (named === "D01" && r.step === 0 && !active) {
    return schematic("Прямоугольный фундамент 18 на 24 с диагональю d", poly("66,57 458,57 458,250 66,250") +
      line("M66 250L458 57") + corner("66 229h21v21") + label(264,278,"24") + label(40,158,"18") + label(247,131,"d","accent-text"));
  }
  if (named === "D02") {
    const abFound = r.step > 0 || active;
    return schematic("Треугольник ACB с катетами 9 и 12 и треугольник ABD с катетами AB и 20. Общая сторона AB.", 
      poly("90,156 180,36 340,156") + poly("90,156 340,156 340,275") +
      line("M90 156H340",abFound ? "success-stroke" : "feature") +
      corner("340 174h-18v-18 M169.2 50.4l14.4 10.8 10.8-14.4") +
      label(75,163,"A") + label(360,156,"B") + label(173,29,"C") + label(348,294,"D") +
      label(109,93,"9") + label(275,83,"12") + label(220,142,abFound ? "AB = 15" : "AB","accent-text") +
      label(367,222,"20") + label(206,246,active || r.step > 1 ? "AD = 25" : "AD"),active);
  }
  if (named === "E03") {
    const second = r.step >= 2 && !active;
    const first = poly("56,220 56,93 236,220") + corner("56 203h17v17") +
      label(42,160,"9") + label(144,247,"12") + label(149,143,r.step >= 2 || active ? "x = 15" : "x");
    const other = poly("306,220 306,112 490,220") + corner("306 203h17v17") +
      label(281,176,r.step > 3 || active ? "3√7" : "x") + label(400,247,"9") + label(416,147,"12");
    return schematic(second || active ? "Два возможных расположения x: гипотенуза или катет" : "Первое расположение: x является гипотенузой",
      first + (second || active ? other : ""),active);
  }
  if (named === "X01") {
    return schematic("Три набора сторон для сравнения квадратов", [0,1,2].map((i) => {
      const x = 33 + 167*i;
      return `<g transform="translate(${x} 60)">${poly("0,129 58,20 139,129")}${label(68,160,["4 · 5 · 6","5 · 8 · 10","6 · 8 · 10"][i])}</g>`;
    }).join(""),active);
  }
  const sides = named === "D01" ? [18,24,30] : named === "E02" ? [7,24,25] :
    t.statement.match(/\d+/g).slice(0,3).map(Number);
  if (named === "A05") {
    const names = [sides[0],sides[1],sides[2]];
    return schematic("Три отдельные заготовки длиной 5, 8 и 14", names.map((value,i) =>
      line(`M104 ${70+76*i}h${value*22}`,active ? "success-stroke" : "feature") + label(75,76+76*i,value)
    ).join(""),active);
  }
  const proven = (active || (named === "D01" && r.step > 2)) && ["D01","E02","A01","A02"].includes(named);
  const plate = proven ? poly("158,58 158,236 402,236") + corner("158 217h19v19") : poly("205,58 133,236 402,236");
  return schematic("Плита со сторонами " + sides.join(", ") + (proven ? ". Прямой угол напротив наибольшей стороны." : ". Чертёж схематический."),
    plate + label(125,142,sides[0]) + label(266,267,sides[1]) + label(317,138,sides[2],"accent-text"),active);
}
function diagramMarks(names,positions) {
  return names.map((name,i) => `<button class="mark-angle" type="button" data-angle="${i}" style="left:${positions[i][0]}%;top:${positions[i][1]}%" aria-label="${name}">${i+1}</button>`).join("");
}
