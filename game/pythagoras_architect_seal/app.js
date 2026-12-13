"use strict";

const app = document.querySelector("#app");
const dialog = document.querySelector("#dialog");
const key = "urock.pythagoras-architect-seal.v1";
const bank = [...tasks,bonus];
const byId = Object.fromEntries(bank.map(t => [t.id,t]));
const screens = ["intro","map","task","result","review"];
const topics = [
  ["Стороны прямоугольного треугольника",["T00","H01","H03"]],
  ["Нахождение неизвестного катета",["H02","D03","E01"]],
  ["Неравенство треугольника и обратная теорема",["A01","A02","A03","A04","A05","D01","E02"]],
  ["Связанные конструкции и разбор случаев",["D02","E03"]],
  ["Доказательство через площади",["F01"]]
];
const defaultSettings = () => ({contrast:false,motion:false,sound:false});
const fresh = settings => ({
  version:1, screen:"intro", selected:"T00", records:{}, started:Date.now(), active:0,
  settings:{...settings}, bonus:"new", reviewFilter:"all"
});
const blank = () => ({
  step:0, draft:{}, checks:[], attempts:0, hints:0, hintsTotal:0, solution:false,
  done:false, hadError:false, doneAfterSolution:false, contour:false, tool:"", toolReady:false
});
let storageIssue = "";
let invalidSave = false;
let state = restore();
let settings = state?.settings || restoreSettings();
let screen = "title";
let activeSince = 0;
let pause = false;
let focusMath = "";
let audio;
let feedback = null;

function isObject(x) {
  return x !== null && typeof x === "object" && !Array.isArray(x);
}
function restoreSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(key + ".settings"));
    return sanitizeSettings(saved);
  } catch {
    return defaultSettings();
  }
}
function sanitizeSettings(value) {
  return Object.fromEntries(Object.keys(defaultSettings()).map(name => [name,value?.[name] === true]));
}
function restore() {
  let raw;
  try {
    raw = localStorage.getItem(key);
  } catch {
    storageIssue = "Прогресс не сохранится после закрытия страницы.";
    return null;
  }
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    if (!isObject(value) || value.version !== 1 || !screens.includes(value.screen) ||
      !Object.hasOwn(byId,value.selected) || !isObject(value.records) ||
      !Number.isFinite(value.started) || !Number.isFinite(value.active)) throw Error("Несовместимое сохранение");
    for (const [id,r] of Object.entries(value.records)) {
      if (!Object.hasOwn(byId,id) || !isObject(r) || !isObject(r.draft) || !Array.isArray(r.checks) ||
        !Number.isInteger(r.step) || r.step < 0 || r.step > byId[id].steps.length ||
        (r.step === byId[id].steps.length && !r.done) ||
        r.checks.some(c => !isObject(c) || ![1,.7,.4].includes(c.rate) || !Array.isArray(c.answers) || c.answers.some(x => typeof x !== "string")))
        throw Error("Повреждён ход решения");
      if (r.draft.rope && (!Array.isArray(r.draft.rope) || r.draft.rope.some(n => !Number.isInteger(n) || n < 0 || n > 11))) throw Error("Узлы");
      if (r.draft.order && (!Array.isArray(r.draft.order) || r.draft.order.some(n => !Number.isInteger(n) || n < 0 || n > 3))) throw Error("Рассуждение");
      if (r.draft.placements && (!isObject(r.draft.placements) || Object.entries(r.draft.placements).some(([z,n]) =>
        !["0","1","2","3"].includes(z) || !Number.isInteger(n) || n < 0 || n > 3))) throw Error("Детали");
      if (r.draft.rot && (!Array.isArray(r.draft.rot) || r.draft.rot.length !== 4 || r.draft.rot.some(n => !Number.isInteger(n) || n < 0 || n > 3))) throw Error("Повороты");
      for (const field of ["piece","sector"]) {
        if (r.draft[field] != null && (!Number.isInteger(r.draft[field]) || r.draft[field] < 0 || r.draft[field] > 3)) throw Error("Выбранный объект");
      }
      r.hints = Math.max(0, Math.min(3,Number(r.hints) || 0));
      r.hintsTotal = Math.max(0,Number(r.hintsTotal) || 0);
      r.attempts = Math.max(0,Number(r.attempts) || 0);
      r.tool = [DIRECT,CONVERSE].includes(r.tool) ? r.tool : "";
    }
    value.settings = sanitizeSettings(value.settings);
    value.active = Math.max(0,value.active);
    value.bonus = ["new","playing","done","declined"].includes(value.bonus) ? value.bonus : "new";
    return value;
  } catch {
    invalidSave = true;
    return null;
  }
}
function record(id) {
  return state.records[id] ||= blank();
}
function save() {
  try {
    if (state) localStorage.setItem(key,JSON.stringify(state));
    localStorage.setItem(key + ".settings",JSON.stringify(settings));
  } catch {
    storageIssue = "Прогресс не сохранится после закрытия страницы.";
    updateNotice();
  }
}
function accepted(time = Date.now()) {
  if (activeSince) {
    state.active += Math.max(0,time-activeSince);
    activeSince = time;
  }
}
function updateClockRun() {
  const running = state && ["task","map","intro"].includes(screen) && !state.finished && !pause && !document.hidden;
  if (activeSince && !running) {
    accepted();
    activeSince = 0;
  } else if (running && !activeSince) {
    activeSince = Date.now();
  }
}
function elapsed() {
  return state ? Math.max(0,(state.finished || Date.now()) - state.started) : 0;
}
function clock(ms) {
  const sec = Math.max(0,Math.floor(ms/1000));
  return Math.floor(sec/60) + ":" + String(sec%60).padStart(2,"0");
}
function updateNotice() {
  const notice = document.querySelector("#notice");
  const message = storageIssue || (invalidSave ? "Сохранение устарело или повреждено. Можно начать новое прохождение." :
    state && ["intro","map","task"].includes(screen) && elapsed() >= 3600000 ?
    "Основное время вышло, но прохождение можно завершить." : "");
  if (notice.textContent !== message) notice.textContent = message;
  notice.hidden = !message;
}
function updateTime() {
  const timer = document.querySelector("#timer");
  if (timer) timer.textContent = clock(elapsed());
  updateNotice();
}
function go(next, selected) {
  screen = next;
  if (state && next !== "title") {
    state.screen = next;
    if (selected) state.selected = selected;
  }
  feedback = null;
  focusMath = "";
  updateClockRun();
  save();
  render("heading");
}
function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g,char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}
function button(label,action,style="",extra="") {
  return `<button type="button" class="${style}" data-action="${action}" ${extra}>${label}</button>`;
}
function primary(label,action) {
  return button(label,action,"primary");
}
function head(title,extra="") {
  return `<h1 id="heading" tabindex="-1" ${extra}>${title}</h1>`;
}
function start() {
  state = fresh(settings);
  invalidSave = false;
  go("intro");
}
function titleView() {
  return `<div class="shell">
    <section class="hero">
      <img class="hero-art" src="sanctuary.svg" alt="" width="1440" height="760">
      <div class="hero-copy">
        <p class="kicker">Геометрия · 8 класс · 60 минут</p>
        ${head("Пифагор<span>Печать архитектора</span>")}
        <p class="lead">Восстанови чертежи святилища. Найди длину каната, проверь углы каменных плит и докажи теорему, из которой складывается печать.</p>
        <div class="actions">
          ${state ? primary("Продолжить","continue") : primary("Начать","start")}
          ${button("Как играть","help")}
          ${button("Настройки","settings")}
        </div>
        ${state ? button("Начать заново","restart","text") : ""}
      </div>
    </section>
    <div class="hero-footer small muted"><a href="../index.html">← Все игры UROCK</a><span>Теорема Пифагора и обратная теорема</span></div>
  </div>`;
}
function introView() {
  return `<div class="shell"><div class="reading panel">
    <p class="kicker">Вводная табличка</p>${head("Записка геометра")}
    <p>Перед открытием святилища обнаружились повреждённые чертежи. Проверь их и восстанови печать архитектора.</p>
    <p><strong>Вычислить.</strong> Если прямой угол уже известен, прямая теорема связывает катеты и гипотенузу. По двум сторонам можно найти третью.</p>
    <p><strong>Доказать.</strong> Если известны три стороны существующего треугольника, сравни квадрат наибольшей с суммой квадратов двух других. Равенство доказывает прямой угол.</p>
    <p>Длины даны в условных единицах. Чертежи схематичны. Можно исправлять ответы, брать подсказки и продолжать после окончания основного времени.</p>
    <div class="actions">${primary("Открыть карту","map")}</div>
  </div></div>`;
}
function nextMain() {
  return tasks.find(t => !state.records[t.id]?.done);
}
function mapView() {
  const next = nextMain();
  return `<div class="shell"><div class="map-head"><div>
    <p class="kicker">Путешествие геометра</p>${head("Карта маршрута")}
    </div><span class="muted">Выполнено ${tasks.filter(t => state.records[t.id]?.done).length} из ${tasks.length} заданий</span></div>
    <ol class="route">${chapters.map(([chapter,name,time],i) => {
      const current = next?.chapter === i;
      const complete = !next || next.chapter > i;
      return `<li><button type="button" data-chapter="${i}" ${current ? 'class="current" aria-current="step"' : ""} ${!current && !complete ? "disabled" : ""}>
        <span class="small">${chapter} · ${time}</span><strong>${name}</strong>
        <span class="small">${complete ? "✓ Пройдено · решения" : current ? "Продолжить →" : "Откроется после предыдущей главы"}</span>
      </button></li>`;
    }).join("")}</ol>
    ${!next ? `<p>${primary("Открыть результат","result")}</p>` : ""}
    ${next?.id === "F01" && bonusOpen() ? `<p>${button(state.bonus === "playing" ? "Продолжить дополнительное исследование" : "Дополнительное исследование","offer-bonus")}</p>` : ""}
  </div>`;
}
function toolTablets(t,r,s) {
  const labels = [[DIRECT,"Прямой угол известен, ищем сторону"],[CONVERSE,"Известны три стороны, проверяем угол"]];
  const note = r.done ? "Проверь, как обоснован вывод в разборе." : t.id === "E03" && r.step === 2 ?
    "Первое значение найдено. Проверь, обязательно ли x — гипотенуза." :
    "Сначала реши, какие сведения даны и что нужно получить.";
  return `<aside class="tablets" aria-label="Восковые таблички теорем">
    <div class="tablet-row">${labels.map(([name,desc]) =>
      `<button type="button" data-tool="${name}" aria-pressed="${r.tool===name}">${name}<small>${desc}</small></button>`
    ).join("")}</div><p class="mentor">${note}</p>
    ${r.tool && (!s?.tool || r.done || r.solution) ?
      `<p class="mentor">${r.tool === DIRECT ? "В прямоугольном треугольнике a² + b² = c², где c — гипотенуза." :
        "Если a² + b² = c² и c — наибольшая сторона треугольника, угол напротив c прямой."}</p>` : ""}
  </aside>`;
}
function fieldOptions(field,id) {
  const offset = [...id].reduce((n,c) => n + c.charCodeAt(0),0) % field.options.length;
  const mixed = field.options.slice(offset).concat(field.options.slice(0,offset));
  return mixed;
}
function fieldView(field,id,value,result) {
  const invalid = result === false ? ' aria-invalid="true"' : result === true ? ' data-correct="true"' : "";
  if (field.kind === "choice") {
    return `<label class="field"><span>${field.label}</span><select id="${id}" data-answer="${id}"${invalid}>
      <option value="">Выбери вариант</option>${fieldOptions(field,id).map(option =>
        `<option value="${esc(option)}" ${option === value ? "selected" : ""}>${esc(option)}</option>`).join("")}</select></label>`;
  }
  return `<label class="field"><span>${field.label}</span><input id="${id}" data-answer="${id}" maxlength="80"
    type="text" inputmode="${field.kind === "number" ? "decimal" : "text"}" autocomplete="off" spellcheck="false"
    value="${esc(value)}"${invalid}></label>`;
}
function mathKeys() {
  return `<div class="math-keys" aria-label="Математические знаки">${["√","²","(",")","·"].map(char =>
    `<button type="button" data-symbol="${char}" aria-label="${({"√":"Квадратный корень","²":"Квадрат","(":"Открывающая скобка",")":"Закрывающая скобка","·":"Умножение"})[char]}">${char}</button>`
  ).join("")}</div>`;
}
function specialView(field,r) {
  if (field.kind === "rope") {
    return `<div class="small muted">Отмечено узлов: ${(r.draft.rope || []).length} из 3. Нажми метку ещё раз, чтобы снять её.</div>`;
  }
  if (field.kind === "sector") {
    return `<div class="sectors"><button type="button" class="tile" data-tile draggable="true" aria-pressed="${!!r.draft.tile}">Плита · ${r.draft.tile ? "выбрана" : "выбрать"}</button>
      ${sectors.map((name,i) => `<button type="button" data-sector="${i}" aria-pressed="${r.draft.sector === i}">${r.draft.sector === i ? "▰ " : ""}${name}</button>`).join("")}</div>
      <p class="small muted">Перетащи плиту или выбери её, затем нажми сектор.</p>`;
  }
  if (field.kind === "seal") {
    const taken = Object.values(r.draft.placements || {});
    const rot = r.draft.rot || sealPieces.map(p => p.rotation);
    return `<div class="piece-rack" aria-label="Детали печати">${sealPieces.map((piece,i) =>
      `<button type="button" data-piece="${i}" draggable="${!taken.includes(i)}" aria-label="Деталь ${piece.name}, поворот ${rot[i]*90}°"
        aria-pressed="${r.draft.piece === i}" ${taken.includes(i) ? "disabled" : ""}>${pieceIcon(i,rot[i])}${taken.includes(i) ? "✓" : piece.name}</button>`
    ).join("")}</div><div class="actions">
      ${button("Повернуть ↻","rotate","",r.draft.piece === undefined ? "disabled" : "")}
      ${button(r.contour ? "Скрыть контур" : "Показать контур цели","contour","text")}
      </div><p class="small muted">Размещено ${taken.length} из 4. Выбери деталь, поверни кнопкой или клавишей R, затем нажми угол. Готовую деталь можно перенести мышью.</p>`;
  }
  const order = r.draft.order || [];
  const arrangement = [...order,...[2,0,3,1].filter(i => !order.includes(i))];
  return `<div class="order-list">${arrangement.map(i =>
    `<button type="button" data-order="${i}" aria-pressed="${order.includes(i)}">${order.includes(i) ? (order.indexOf(i)+1)+". " : ""}${reasonBlocks[i]}</button>`
  ).join("")}</div><div class="actions">${button("Сбросить порядок","clear-order","text")}</div>`;
}
function feedbackView() {
  if (!feedback) return "";
  return `<div id="feedback" class="feedback ${feedback.ok ? "good" : ""}" tabindex="-1" role="status">${feedback.ok ? "✓ " : "• "}${feedback.message}</div>`;
}
function solvedHistory(t,r) {
  const lines = r.checks.flatMap((c,i) => c.answers.length ?
    [t.steps[i].prompt + " " + c.answers.join(" · ")] : []);
  if (!lines.length) return "";
  return `<details class="history"><summary>Проверенные шаги</summary><ul>${lines.map(text => `<li>${esc(text)}</li>`).join("")}</ul></details>`;
}
function fullSolution(t,r) {
  if (r.done) return `<p class="feedback good">${t.id === "F01" ? "✓ Печать восстановлена" : "✓ Задание завершено"}${r.doneAfterSolution ? " после разбора" : ""}</p>
    <h3>Разбор</h3><p>${t.solution}</p><p><strong>Обрати внимание.</strong> ${t.mistake}</p>
    ${solvedHistory(t,r)}<div class="actions">${primary(t.id === "F01" ? "К результату" : "Дальше","after-task")}${button("К карте","map")}</div>`;
  return `<h3>Разбор</h3><p>${t.solution}</p><p><strong>Обрати внимание.</strong> ${t.mistake}</p>
    <form data-form="control" novalidate><p class="prompt">Завершающий контрольный шаг</p>
      ${fieldView(t.check.field,"control",r.draft.control,feedback?.fields?.[0])}${feedbackView()}
      <div class="actions"><button type="submit" class="primary">Проверить и завершить</button></div>
    </form>`;
}
function toolGate(s,r) {
  const direct = s.tool === DIRECT;
  const field = choice("Что требуется в этом шаге?",
    direct ? "Найти сторону по данным прямоугольного треугольника" : "Проверить прямой угол по известным сторонам",
    direct ? "Проверить прямой угол по известным сторонам" : "Найти сторону по данным прямоугольного треугольника");
  return `<p class="prompt">Выбери подходящую табличку.</p>
    ${r.tool ? `<form data-form="tool" novalidate>
      <p class="small muted">Выбрано: ${r.tool}</p>
      ${fieldView(field,"purpose",r.draft.purpose,feedback?.fields?.[0])}${feedbackView()}
      <div class="actions"><button type="submit" class="primary">Проверить выбор</button></div></form>` : feedbackView()}`;
}
function stepForm(s,r) {
  return `<form data-form="step" novalidate><p class="prompt" id="step-prompt">${s.prompt}</p>
    <div class="fields">${s.fields.map((field,i) => {
      const id = "field-" + i;
      return ["choice","number","radical"].includes(field.kind)
        ? fieldView(field,id,r.draft[id],feedback?.fields?.[i]) : specialView(field,r);
    }).join("")}</div>${s.fields.some(f => f.kind === "radical") ? mathKeys() : ""}
    ${feedbackView()}<div class="actions"><button type="submit" class="primary">Проверить</button></div>
    </form>`;
}
function taskView() {
  const t = byId[state.selected];
  const r = record(t.id);
  const [chapter,name,,palette] = chapters[t.chapter];
  const s = t.steps[r.step];
  const gate = s?.tool && !r.toolReady;
  const hints = s && r.hints ? `<ol class="hints">${s.hints.slice(0,r.hints).map(text => `<li>${text}</li>`).join("")}</ol>` : "";
  const form = r.done || r.solution ? fullSolution(t,r) :
    (gate ? toolGate(s,r) : stepForm(s,r)) + `<div class="actions">
      ${button(r.hints ? "Следующая подсказка" : "Подсказка","hint","",r.hints === 3 ? "disabled" : "")}
      ${button(r.attempts >= 3 ? "Разбор доступен" : "Показать разбор","solution","text")}
      ${t.id === "X01" ? button("К финалу","decline-bonus","text") : ""}
    </div>${hints}${solvedHistory(t,r)}`;
  const liveScene = !r.done && !r.solution && !gate;
  const ariaDescription = t.id === "T00" && r.step === 0 ? "Отмечай узлы, считая промежутки по кругу." :
    t.id === "F01" ? "Сторона внешнего квадрата равна a + b." :
    r.done && t.id === "A05" ? "✓ Заготовки отложены. Треугольник не существует." :
    r.done && t.chapter === 2 ? "✓ Плита размещена в секторе «" + sectors[t.steps.at(-1).fields[0].answer] + "»." :
    r.done ? "✓ Расчёт подтверждён." : "Чертёж схематический. Длины указаны в условных единицах.";
  return `<div class="shell"><div class="task-head"><div>
    <p class="kicker">${chapter} · ${name} · ${t.id === "X01" ? "Дополнительно" : "Задание " + (tasks.filter(x => x.chapter === t.chapter).indexOf(t)+1) + " из " + tasks.filter(x => x.chapter === t.chapter).length}</p>
    ${head(t.title)}
    </div><div class="step-track" aria-label="Прогресс по шагам">${t.steps.map((_,i) =>
      `<span class="${r.done || i < r.step ? "done" : i === r.step ? "active" : ""}" aria-label="Шаг ${i+1}${r.done || i < r.step ? " выполнен" : ""}">${r.done || i<r.step ? "✓" : i+1}</span>`
    ).join("")}</div></div>
    <div class="workspace">
      <div class="visual"><figure class="figure diagram-wrap ${palette} ${r.done ? "success-anim" : ""}">
        <div class="board-image">${scene(t,r,liveScene || (t.id === "F01" && !r.solution && !r.done))}</div>
        <figcaption>${ariaDescription}</figcaption></figure>
        ${toolTablets(t,r,s)}
      </div>
      <section class="panel response" aria-label="Условие и решение">
        <p class="statement">${t.statement}</p>${form}
      </section>
    </div>
  </div>`;
}
function evaluate() {
  const earned = {[COMPUTE]:0,[PROVE]:0,[ARCH]:0};
  const totals = {...earned};
  let score = 0;
  let hints = 0;
  for (const t of tasks) {
    const r = state.records[t.id];
    hints += r?.hintsTotal || 0;
    for (const [i,s] of t.steps.entries()) {
      const points = s.weight * (r?.checks[i]?.rate || 0);
      score += points;
      s.profiles.forEach(profile => {
        earned[profile] += points;
        totals[profile] += s.weight;
      });
    }
  }
  const profiles = Object.fromEntries(Object.keys(totals).map(name => [name,100*earned[name]/totals[name]]));
  const points = Math.round(score);
  const title = points >= 900 && Object.values(profiles).every(p => p >= 80) ? "Хранитель геометрии" :
    points >= 750 ? "Архитектор" : points >= 600 ? "Помощник геометра" : "Исследователь";
  const review = topics.filter(([,ids]) => ids.some(id => {
    const r = state.records[id];
    return r?.hadError || r?.checks.some(c => c.rate < 1);
  })).map(([name]) => name);
  return {points,title,profiles,review,hints,rope:state.records.T00?.doneAfterSolution ? "После разбора" :
    state.records.T00?.hintsTotal ? "С подсказками" : "Самостоятельно"};
}
function reportText(report) {
  return ["Пифагор: Печать архитектора", "Печать восстановлена", report.title + " · " + report.points + " / 1000",
    ...Object.entries(report.profiles).map(([name,value]) => name + " · " + Math.round(value) + "%"),
    "Фактическое время · " + clock(elapsed()), "Активная работа · " + clock(state.active),
    "Подсказок в основном маршруте · " + report.hints, "Пролог · " + report.rope,
    ...(report.review.length ? ["Темы для повторения",...report.review] : []),
    ...(state.bonus === "done" ? ["Дополнительное исследование выполнено"] : [])
  ].join("\n");
}
function resultView() {
  const r = evaluate();
  return `<div class="shell"><div class="report">
    <p class="kicker">Пифагор · Итог путешествия</p>${head("Печать восстановлена")}
    <div class="report-grid">
      <section class="panel report-score"><h2>${r.title}</h2><p><strong>${r.points}</strong> / 1000 баллов</p>
        <dl><div><dt>Фактическое время</dt><dd>${clock(elapsed())}</dd></div><div><dt>Активная работа</dt><dd>${clock(state.active)}</dd></div>
        <div><dt>Подсказок</dt><dd>${r.hints}</dd></div><div><dt>Пролог</dt><dd>${r.rope}</dd></div></dl>
      </section>
      <section class="panel"><h2>Профили</h2>${Object.entries(r.profiles).map(([name,value]) =>
        `<div class="report-progress"><span>${name}</span><strong>${Math.round(value)}%</strong><progress aria-label="${name}" max="100" value="${value}"></progress></div>`
      ).join("")}${state.bonus === "done" ? "<p>✓ Дополнительное исследование выполнено</p>" : ""}</section>
    </div>
    <section class="panel"><h2>Темы для повторения</h2>${r.review.length ?
      `<ul>${r.review.map(x => `<li>${x}</li>`).join("")}</ul>` :
      "<p>Все контрольные точки пройдены без ошибок и разбора.</p>"}</section>
    <div class="actions no-print" style="margin-top:.8rem">
      ${primary("Разобрать ошибки","review-errors")}${button("Печать результата","print")}${button("Скопировать текстовый результат","copy")}${button("Пройти заново","restart","text")}
    </div>${feedbackView()}
  </div></div>`;
}
function reviewView() {
  const selected = tasks.filter(t => {
    const r = state.records[t.id];
    return r?.done && (state.reviewFilter === "errors" ? r.hadError || r.checks.some(c => c.rate < 1) : t.chapter === state.reviewFilter);
  });
  const errorsOnly = state.reviewFilter === "errors";
  const chapter = chapters[state.reviewFilter]?.[1];
  return `<div class="shell"><div class="reading">
    <p class="kicker">Разбор решений</p>${head(errorsOnly ? "Разбор ошибок" : chapter ?? "Завершённые задания")}
    ${selected.length ? `<ul class="review-list">${selected.map(t => `<li class="panel"><details>
      <summary>${t.title}</summary><p>${t.statement}</p><p><strong>Решение.</strong> ${t.solution}</p>
      <p><strong>Обрати внимание.</strong> ${t.mistake}</p>${solvedHistory(t,state.records[t.id])}</details></li>`).join("")}</ul>`
      : "<p>В этом прохождении нет заданий с ошибками или раскрытым решением.</p>"}
    <div class="actions">${primary(errorsOnly ? "К результату" : "К карте",errorsOnly ? "result" : "map")}</div>
  </div></div>`;
}
function render(target) {
  document.body.classList.toggle("high-contrast",settings.contrast);
  document.body.classList.toggle("no-motion",settings.motion);
  const playing = ["intro","map","task"].includes(screen);
  document.querySelector("#sitebar").innerHTML =
    `<a class="brand" href="../index.html">UROCK · Игры</a><div class="bar-actions">${playing ?
      `<span class="time" id="timer" aria-label="Фактическое время"></span>${screen !== "map" ? button("Карта","map","text") : ""}
       ${button("Пауза","pause")}${button(settings.sound ? "Звук вкл." : "Звук выкл.","sound","",'aria-pressed="' + settings.sound + '"')}` : ""}
     ${screen !== "title" ? button("Настройки","settings") : ""}</div>`;
  const views = {title:titleView,intro:introView,map:mapView,task:taskView,result:resultView,review:reviewView};
  app.innerHTML = views[screen]();
  updateTime();
  if (target) {
    const element = target.startsWith("#") || target.startsWith("[") ? document.querySelector(target) : document.getElementById(target);
    (element && !element.disabled ? element : document.querySelector("#heading"))?.focus({preventScroll:target !== "heading"});
  }
}

function normalize(value) {
  return String(value ?? "").normalize("NFKC").trim().toLowerCase().replace(/\s+/g,"").replace(/,/g,".");
}
function correctField(field,value) {
  if (field.kind === "choice") return value === field.answer;
  const text = normalize(value);
  if (field.kind === "number") return /^[+]?\d+(?:\.\d+)?$/.test(text) && Number(text) === field.answer;
  if (field.kind === "radical") {
    const input = normalize(String(value).replace(/²/g,"^2")).replace(/[·×]/g,"*").replace(/−/g,"-");
    const parts = input.match(/^(?:(\d+)\*?)?(?:√(?:\(([^()]+)\)|(\d+))|sqrt\(([^()]+)\))$/);
    if (!parts) return false;
    const coefficient = Number(parts[1] || 1);
    const radicand = radicandValue(parts[2] || parts[3] || parts[4]);
    return coefficient > 0 && coefficient ** 2 * radicand === field.answer;
  }
  return false;
}
function radicandValue(text) {
  if (/^\d+$/.test(text)) return Number(text);
  const parts = text.match(/^(\d+)(\^2)?([+*-])(\d+)(\^2)?$/);
  if (!parts) return NaN;
  const left = Number(parts[1]) ** (parts[2] ? 2 : 1);
  const right = Number(parts[4]) ** (parts[5] ? 2 : 1);
  if (parts[3] === "+") return left + right;
  if (parts[3] === "-") return left - right;
  return left * right;
}
function ropeGaps(knots) {
  const sorted = [...knots].sort((a,b) => a-b);
  return sorted.map((n,i) => (sorted[(i+1)%sorted.length] - n + 12) % 12);
}
function answersFor(s,r) {
  return s.fields.map((field,i) => {
    if (field.kind === "rope") {
      const knots = r.draft.rope || [];
      return {answered:knots.length === 3, ok:ropeGaps(knots).sort((a,b)=>a-b).join() === "3,4,5", text:"Узлы " + knots.map(n => n+1).join(", ")};
    }
    if (field.kind === "seal") {
      const placed = Object.keys(r.draft.placements || {}).length;
      return {answered:placed === 4, ok:placed === 4, text:"Установлены четыре треугольника"};
    }
    if (field.kind === "sector") {
      return {answered:r.draft.sector !== undefined, ok:r.draft.sector === field.answer, text:sectors[r.draft.sector]};
    }
    if (field.kind === "order") {
      const order = r.draft.order || [];
      return {answered:order.length === 4, ok:order.join() === field.answer.join(), text:order.map(n => reasonBlocks[n]).join(" ")};
    }
    const value = r.draft["field-" + i];
    return {answered:!!normalize(value), ok:correctField(field,value), text:field.label + " — " + String(value ?? "")};
  });
}
function goodSound() {
  if (!settings.sound || !window.AudioContext) return;
  try {
    audio ||= new AudioContext();
    audio.resume().catch(() => {});
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    const time = audio.currentTime;
    tone.type = "sine";
    tone.frequency.setValueAtTime(520,time);
    tone.frequency.setValueAtTime(660,time+.09);
    volume.gain.setValueAtTime(.055,time);
    volume.gain.exponentialRampToValueAtTime(.001,time+.24);
    tone.connect(volume).connect(audio.destination);
    tone.start(time);
    tone.stop(time+.24);
  } catch {
    // Sound is optional and never affects scoring.
  }
}
function setFeedback(message,ok = false,fields) {
  feedback = {message,ok,fields};
  accepted();
  save();
  render(screen === "task" && (document.activeElement?.closest("#app") || fields) ? "feedback" : undefined);
}
function failed(r,message,fields) {
  r.attempts++;
  r.hadError = true;
  setFeedback(message,false,fields);
}
function complete(t,r,afterSolution) {
  r.done = true;
  r.step = t.steps.length;
  r.doneAfterSolution = afterSolution;
  if (t.id === "X01") state.bonus = "done";
  accepted();
  if (t.id === "F01") {
    state.finished = Date.now();
    activeSince = 0;
  }
  save();
  render("heading");
  goodSound();
}
function verifyStep(t,r) {
  const s = t.steps[r.step];
  const answers = answersFor(s,r);
  if (answers.some(a => !a.answered)) {
    const message = s.fields.some(f => f.kind === "seal") ? "Размести все четыре детали и затем проверь сборку." :
      s.fields.some(f => f.kind === "rope") ? "Отметь три узла, чтобы натянуть верёвку." : "Заполни все поля и заверши действия этого шага.";
    setFeedback(message,false,answers.map(a => a.answered ? a.ok : undefined));
    return;
  }
  const incorrect = answers.findIndex(a => !a.ok);
  if (incorrect !== -1) {
    const field = s.fields[incorrect];
    const label = ["choice","number","radical"].includes(field.kind) ? `Поле «${field.label}». ` : "";
    const message = field.kind === "number" && answers[0]?.ok && incorrect > 0 ?
      "Перепроверь вычисление в этом поле." : s.error;
    failed(r,label + message,answers.map(a => a.ok));
    return;
  }

  const simplified = t.id === "E03" && r.step === 3 && !/^3(?:[·×*])?(?:√\(?7\)?|sqrt\(7\))$/.test(normalize(r.draft["field-0"]));
  r.checks[r.step] = {rate:r.hints >= 2 ? .7 : 1, answers:answers.map(a => a.text)};
  r.step++;
  r.attempts = 0;
  r.hints = 0;
  r.tool = "";
  r.toolReady = false;
  r.draft = t.id === "T00" ? {rope:r.draft.rope} : t.id === "F01" ? {placements:r.draft.placements} : {};
  focusMath = "";
  feedback = null;
  if (r.step === t.steps.length) {
    complete(t,r,false);
    return;
  }
  goodSound();
  const message = simplified ? "Точный ответ принят. Упрости его: √63 = √(9 · 7) = 3√7." :
    t.id === "D02" && r.step === 1 ? "AB = 15. Размер перенесён на второй чертёж." :
    t.id === "E03" && r.step === 2 ? "Первое значение принято. Проверь, обязательно ли x — гипотенуза." : "Шаг выполнен.";
  setFeedback(message,true);
  document.querySelector("#feedback")?.focus({preventScroll:true});
}
function finishControl(t,r) {
  const value = r.draft.control;
  if (!normalize(value)) {
    setFeedback("Ответь на контрольный вопрос.",false,[false]);
    return;
  }
  if (!correctField(t.check.field,value)) {
    failed(r,t.check.feedback,[false]);
    return;
  }
  for (let i=r.step; i<t.steps.length; i++) {
    r.checks[i] = {rate:.4,answers:i===t.steps.length-1 ? [t.check.field.label + " — " + value] : []};
  }
  feedback = null;
  complete(t,r,true);
}
function checkTool(t,r) {
  const expected = t.steps[r.step].tool;
  const purpose = expected === DIRECT ? "Найти сторону по данным прямоугольного треугольника" : "Проверить прямой угол по известным сторонам";
  if (!r.draft.purpose) {
    setFeedback("Выбери назначение таблички.",false,[false]);
    return;
  }
  if (r.tool !== expected || r.draft.purpose !== purpose) {
    failed(r,r.tool !== expected ? "Сверь, известен ли прямой угол в условии этого шага. Выбери табличку ещё раз." :
      "Сопоставь выбранную табличку с её назначением.",[false]);
    return;
  }
  r.toolReady = true;
  delete r.draft.purpose;
  setFeedback("Теорема выбрана верно.",true);
}
function bonusOpen() {
  return state.bonus === "playing" || (state.bonus === "new" && elapsed() < 52*60*1000 && nextMain()?.id === "F01");
}
function afterTask() {
  const t = byId[state.selected];
  if (t.id === "F01") go("result");
  else if (t.id === "X01") go("task","F01");
  else {
    const next = nextMain();
    if (next?.chapter === t.chapter) go("task",next.id);
    else go("map");
  }
}
function openModal(title,content) {
  dialog.innerHTML = `<h2 id="dialog-title">${title}</h2>${content}`;
  if (!dialog.open) dialog.showModal();
}
function closeModal() {
  if (dialog.open) dialog.close();
}
function pauseModal() {
  pause = true;
  updateClockRun();
  save();
  openModal("Пауза",`<p>Время активной работы остановлено. Прогресс сохранён в этом браузере, если доступно локальное хранение.</p>
    <div class="actions">${primary("Продолжить","resume")}${button("Настройки","settings")}${button("Вернуться к началу","home")}</div>`);
}
function settingsModal() {
  openModal("Настройки",`<div>
    ${[["sound","Звук успешного шага"],["motion","Без анимации"],["contrast","Повышенный контраст"]].map(([name,label]) =>
      `<label><input type="checkbox" data-setting="${name}" ${settings[name] ? "checked" : ""}> ${label}</label>`).join("")}</div>
    <div class="actions">${primary("Готово",pause ? "pause" : "close")}</div>`);
}
function recoverModal() {
  openModal("Показать полный разбор?",`<p>Уже проверенные шаги сохранят свой балл. За оставшиеся шаги после контрольного вопроса начислится 40% их веса.</p>
    <div class="actions">${primary("Показать разбор","reveal")}${button("Вернуться к решению","close")}</div>`);
}
function copyReport() {
  const text = reportText(evaluate());
  const fallback = () => {
    openModal("Текст результата",`<textarea class="copy-box" aria-label="Текст результата" readonly>${esc(text)}</textarea>
      <div class="actions">${primary("Закрыть","close")}</div>`);
    const field = dialog.querySelector("textarea");
    field.focus();
    field.select();
  };
  if (!navigator.clipboard) {
    fallback();
    return;
  }
  navigator.clipboard.writeText(text).then(() => setFeedback("Текст результата скопирован.",true),fallback);
}
function perform(action) {
  switch (action) {
    case "start": start(); break;
    case "restart": openModal("Начать заново?",`<p>Текущее прохождение и результат будут удалены из этого браузера.</p>
        <div class="actions">${primary("Сбросить и начать","reset")}${button("Сохранить прохождение","close")}</div>`); break;
    case "reset": closeModal(); start(); break;
    case "continue": go(state.screen); break;
    case "help": openModal("Как играть",`<p>На карте открываются главы. В каждой проверь чертёж, выбери теорему, если этого требует шаг, и проверь решение.</p><p>Кнопка «Подсказка» открывает подсказки по одной. Можно запросить полный разбор и завершить задание контрольным вопросом.</p><p>Tab переводит фокус, Enter и Пробел активируют кнопки. Для плиты или детали нажми объект, затем цель. Стрелки переключают цели, Escape снимает выбор. В финале R поворачивает деталь.</p>
        <div class="actions">${primary("Понятно","close")}</div>`); break;
    case "settings": settingsModal(); break;
    case "sound": settings.sound = !settings.sound; save(); render('[data-action="sound"]'); break;
    case "pause": pauseModal(); break;
    case "resume": case "close": closeModal(); break;
    case "home": closeModal(); go("title"); break;
    case "map": go("map"); break;
    case "result": if (!nextMain()) go("result"); break;
    case "review-errors": state.reviewFilter = "errors"; go("review"); break;
    case "after-task": afterTask(); break;
    case "print": window.print(); break;
    case "copy": copyReport(); break;
    case "offer-bonus":
      if (!bonusOpen()) { render("heading"); break; }
      if (state.bonus === "playing") { go("task","X01"); break; }
      openModal("За пределами прямого угла",`<p>Дополнительное исследование: определи виды трёх треугольников по их сторонам. Балл основного маршрута останется прежним.</p>
        <div class="actions">${primary("Исследовать","start-bonus")}${button("К финалу","decline-bonus")}</div>`);
      break;
    case "start-bonus": if(bonusOpen()) { closeModal(); state.bonus = "playing"; go("task","X01"); } else closeModal(); break;
    case "decline-bonus": closeModal(); state.bonus = "declined"; go("task","F01"); break;
    case "hint": {
      const r = record(state.selected);
      if (r.hints < 3) { r.hints++; r.hintsTotal++; }
      accepted(); save(); render('[data-action="hint"]');
      break;
    }
    case "solution": recoverModal(); break;
    case "reveal": closeModal(); record(state.selected).solution = true; feedback = null; accepted(); save(); render("heading"); break;
    case "clear-order": record(state.selected).draft.order = []; commitInteraction('[data-action="clear-order"]'); break;
    case "rotate": rotatePiece(); break;
    case "contour": {
      const r = record(state.selected);
      r.contour = !r.contour;
      if (r.contour && r.hints < 2) { r.hintsTotal += 2-r.hints; r.hints = 2; }
      commitInteraction('[data-action="contour"]');
      break;
    }
  }
}

function commitInteraction(target) {
  feedback = null;
  accepted();
  save();
  render(target);
}
function placeSector(index,dragged = false) {
  const r = record(state.selected);
  if (!r.draft.tile && !dragged) {
    setFeedback("Сначала выбери плиту, затем сектор.");
    return;
  }
  r.draft.sector = index;
  r.draft.tile = false;
  commitInteraction('[data-sector="' + index + '"]');
}
function rotatePiece() {
  const r = record(state.selected);
  const piece = r.draft.piece;
  if (piece === undefined) return;
  r.draft.rot ||= sealPieces.map(p => p.rotation);
  r.draft.rot[piece] = (r.draft.rot[piece]+1)%4;
  commitInteraction('[data-action="rotate"]');
}
function placePiece(zone,dragged) {
  const r = record(state.selected);
  const piece = dragged ?? r.draft.piece;
  if (piece === undefined) {
    setFeedback("Сначала выбери деталь. Затем выбери свободный угол.");
    return;
  }
  r.draft.placements ||= {};
  r.draft.rot ||= sealPieces.map(p => p.rotation);
  if (Object.values(r.draft.placements).includes(piece) || Object.hasOwn(r.draft.placements,zone)) return;
  r.draft.piece = piece;
  if (r.draft.rot[piece] !== zone) {
    r.hadError = true;
    setFeedback("Катеты пока не совпадают со сторонами квадрата. Поверни выбранную деталь.");
    return;
  }
  r.draft.placements[zone] = piece;
  delete r.draft.piece;
  commitInteraction(Object.keys(r.draft.placements).length === 4 ? '[data-form="step"] button[type="submit"]' : "[data-piece]:not(:disabled)");
}
function insertSymbol(symbol) {
  const field = document.getElementById(focusMath) || document.querySelector("input[data-answer]");
  if (!field) return;
  const start = field.selectionStart;
  const end = field.selectionEnd;
  if (field.value.length - (end-start) + symbol.length > 80) return;
  field.setRangeText(symbol,start,end,"end");
  field.focus();
  field.dispatchEvent(new Event("input",{bubbles:true}));
}

document.addEventListener("click",event => {
  const b = event.target.closest("button");
  if (!b || b.disabled) return;
  const d = b.dataset;
  if (d.action) { perform(d.action); return; }
  if (d.chapter !== undefined) {
    const index = Number(d.chapter);
    const next = nextMain();
    if (next?.chapter === index) go("task",next.id);
    else {
      state.reviewFilter = index;
      go("review");
    }
    return;
  }
  if (screen !== "task") return;
  const r = record(state.selected);
  if (d.tool) {
    r.tool = d.tool;
    delete r.draft.purpose;
    commitInteraction('[data-tool="' + d.tool + '"]');
  } else if (d.knot !== undefined) {
    const i = Number(d.knot);
    const marks = r.draft.rope ||= [];
    if (marks.includes(i)) r.draft.rope = marks.filter(n => n !== i);
    else if (marks.length < 3) marks.push(i);
    else { setFeedback("Уже отмечено три узла. Сними одну из меток, чтобы выбрать другой узел."); return; }
    commitInteraction('[data-knot="' + i + '"]');
  } else if (d.tile !== undefined) {
    r.draft.tile = !r.draft.tile;
    commitInteraction("[data-tile]");
  } else if (d.sector !== undefined) {
    placeSector(Number(d.sector));
  } else if (d.piece !== undefined) {
    const id = Number(d.piece);
    if (r.draft.piece === id) delete r.draft.piece;
    else r.draft.piece = id;
    commitInteraction('[data-piece="' + id + '"]');
  } else if (d.zone !== undefined) {
    placePiece(Number(d.zone));
  } else if (d.order !== undefined) {
    const id = Number(d.order);
    const order = r.draft.order ||= [];
    r.draft.order = order.includes(id) ? order.filter(n => n !== id) : [...order,id];
    commitInteraction('[data-order="' + id + '"]');
  } else if (d.symbol) {
    insertSymbol(d.symbol);
  } else if (d.angle !== undefined) {
    const names = state.selected === "H01" ? ["У основания мачты","На вершине мачты","У крепления каната"] :
      ["На повороте с востока на север","В начале пути","У второго причала"];
    r.draft["field-0"] = names[Number(d.angle)];
    commitInteraction("field-0");
  }
});
document.addEventListener("input",event => {
  const field = event.target;
  const id = field.dataset.answer;
  if (screen !== "task" || !id) return;
  record(state.selected).draft[id] = field.value;
  field.removeAttribute("aria-invalid");
  accepted();
  save();
});
document.addEventListener("change",event => {
  const field = event.target;
  if (field.dataset.setting) {
    settings[field.dataset.setting] = field.checked;
    save();
    render();
  }
});
document.addEventListener("focusin",event => {
  if (event.target.matches("input[data-answer]")) focusMath = event.target.id;
});
document.addEventListener("submit",event => {
  const type = event.target.dataset.form;
  if (!type || screen !== "task") return;
  event.preventDefault();
  const t = byId[state.selected];
  const r = record(t.id);
  if (r.done) return;
  if (type === "control") finishControl(t,r);
  else if (type === "tool") checkTool(t,r);
  else verifyStep(t,r);
});

document.addEventListener("dragstart",event => {
  const b = event.target.closest("[data-tile],[data-piece]");
  if (!b || b.disabled || screen !== "task") return;
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setData("text/plain",b.hasAttribute("data-tile") ? "plate" : "piece-" + b.dataset.piece);
});
document.addEventListener("dragover",event => {
  const target = event.target.closest("[data-sector],[data-zone]:not(:disabled)");
  if (target) { event.preventDefault(); event.dataTransfer.dropEffect = "move"; }
});
document.addEventListener("drop",event => {
  const target = event.target.closest("[data-sector],[data-zone]:not(:disabled)");
  if (!target || screen !== "task") return;
  event.preventDefault();
  const value = event.dataTransfer.getData("text/plain");
  if (target.dataset.sector !== undefined && value === "plate") placeSector(Number(target.dataset.sector),true);
  else if (target.dataset.zone !== undefined && /^piece-[0-3]$/.test(value)) placePiece(Number(target.dataset.zone),Number(value.slice(-1)));
});
document.addEventListener("keydown",event => {
  if (screen !== "task" || dialog.open || event.target.matches("input,select,textarea")) return;
  const r = record(state.selected);
  const board = document.querySelector("[data-zone]:not(:disabled)");
  const tile = document.querySelector("[data-tile]");
  if (event.key === "Escape" && (r.draft.piece !== undefined || r.draft.tile)) {
    delete r.draft.piece;
    r.draft.tile = false;
    commitInteraction(board ? "[data-piece]:not(:disabled)" : "[data-tile]");
    return;
  }
  if (board && r.draft.piece !== undefined && event.key.toLowerCase() === "r") {
    event.preventDefault();
    rotatePiece();
    return;
  }
  if ((!board && !tile) || !["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(event.key)) return;
  if (!(r.draft.piece !== undefined || r.draft.tile || event.target.matches("[data-zone],[data-sector]"))) return;
  const targets = [...document.querySelectorAll(board ? "[data-zone]:not(:disabled)" : "[data-sector]")];
  const current = targets.indexOf(document.activeElement);
  const direction = ["ArrowLeft","ArrowUp"].includes(event.key) ? -1 : 1;
  event.preventDefault();
  targets[current < 0 ? 0 : (current+direction+targets.length)%targets.length]?.focus();
});
dialog.addEventListener("close",() => {
  if (!pause) return;
  pause = false;
  updateClockRun();
  save();
});
document.addEventListener("visibilitychange",() => { updateClockRun(); save(); });
window.addEventListener("pagehide",() => { accepted(); save(); });
window.addEventListener("pageshow",event => { if (event.persisted) { activeSince = 0; updateClockRun(); } });
setInterval(() => {
  updateTime();
  if (activeSince) { accepted(); save(); }
},1000);
render();
