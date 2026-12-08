"use strict";

const art = "assets/";
const title = "Патч в 23:59";
const goal = "Проверить сборку и разрешить новогодний релиз";
const order = "Саша, выкрути Новый год на максимум";
const rooms = [
  { id: "bug-tracker", title: "Баг-трекер", art: "bg-bugs", pin: [38.4, 42.6] },
  { id: "effects-editor", title: "Редактор эффектов", art: "bg-effects", pin: [68.2, 42.6] },
  { id: "load-bench", title: "Стенд нагрузки", art: "bg-load", pin: [72.3, 75.0] },
  { id: "release-console", title: "Пульт релиза", art: "bg-release", pin: [38.4, 87.3] },
];
const routeLegs = [
  [rooms[0].pin, [53.5, 42.6], [55.6, 45.7], [65.3, 45.7], [66.8, 42.6], rooms[1].pin],
  [rooms[1].pin, [70.6, 42.6], [72.3, 46.3], rooms[2].pin],
  [rooms[2].pin, [72.3, 84.9], [70.5, 87.3], rooms[3].pin],
];
const intro = [
  ["Рита", "На крыше кто?"],
  ["Саша", "Тестовый игрок. Он нажал «Поймать снежинку»."],
  ["Рита", "Публикацию держу закрытой. Открой баг-трекер. Сначала найдём, в какой момент снег начал вести себя как салют."],
  ["Саша", "Я сохранил оба прогона. У каждого бага есть формула и метки времени."],
];
const finale = [
  ["Рита", "Я про впечатление."],
  ["Саша", "А я добавил ползунок «Новый год». Он двигал сразу всё."],
  ["Рита", "«Снег оседает на землю. Салют запускается после полуночи». Так годится?"],
  ["Саша", "Уже могу написать два теста."],
];
const releaseDialogue = [
  ["Рита", "Здесь ровно восемьдесят?"],
  ["Саша", "Да, на четвёртой секунде. До неё и после — ниже."],
  ["Рита", "Тогда выпускаем."],
];
const releasedStages = ["release-preview", "final-journal", "final-dialogue", "victory"];
const stageNames = [
  "start", "intro-preview", "intro-dialogue", "map", "room", "bug-report", "effects-report", "load-report",
  "release-report", ...releasedStages,
];
const storageKey = "urock.patch2359.foundation.v1";
const app = document.getElementById("quest");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const preparedImages = new Map();
let walkFrame = null;

function initialState() {
  return {
    stage: "start", line: 0, unlocked: 0, position: 0,
    bug: initialBug(), effects: window.PatchEffectsEditor.initialProgress(),
    load: window.PatchLoadBench.initialProgress(), release: window.PatchReleaseConsole.initialProgress(),
  };
}

function initialBug() {
  return { completed: 0, review: false, attempts: [0, 0] };
}

function validBug(bug) {
  return bug && [0, 1, 2].includes(bug.completed) &&
    typeof bug.review === "boolean" && (bug.completed > 0 || !bug.review) &&
    Array.isArray(bug.attempts) && bug.attempts.length === 2 &&
    bug.attempts.every((count, index) => Number.isInteger(count) && count >= Number(index < bug.completed));
}

function readState() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    const lineLimit = saved?.stage === "release-report" ? releaseDialogue.length : intro.length;
    if (
      saved && stageNames.includes(saved.stage) &&
      Number.isInteger(saved.line) && saved.line >= 0 && saved.line < lineLimit &&
      Number.isInteger(saved.unlocked) && saved.unlocked >= 0 && saved.unlocked < rooms.length &&
      Number.isInteger(saved.position) && saved.position >= 0 && saved.position <= saved.unlocked
    ) {
      const bug = validBug(saved.bug) ? saved.bug : initialBug();
      const effects = window.PatchEffectsEditor.validProgress(saved.effects)
        ? saved.effects : window.PatchEffectsEditor.initialProgress();
      const load = window.PatchLoadBench.validProgress(saved.load)
        ? saved.load : window.PatchLoadBench.initialProgress();
      const release = window.PatchReleaseConsole.validProgress(saved.release)
        ? saved.release : window.PatchReleaseConsole.initialProgress();
      const pastConsole = saved.stage === "release-report" || releasedStages.includes(saved.stage);
      const pastBench = saved.unlocked > 2 || saved.stage === "load-report" || pastConsole;
      const pastEditor = saved.unlocked > 1 || saved.stage === "effects-report" || pastBench;
      const slippedPastTracker = saved.unlocked > 0 || saved.stage === "bug-report" || pastEditor;
      if (slippedPastTracker && (bug.completed < 2 || bug.review)) {
        return { ...initialState(), stage: "room", bug };
      }
      if (pastEditor && (effects.completed < 2 || effects.review)) {
        return { ...initialState(), stage: "room", unlocked: 1, position: 1, bug, effects };
      }
      if (pastBench && (load.completed < 2 || load.review)) {
        return { ...initialState(), stage: "room", unlocked: 2, position: 2, bug, effects, load };
      }
      if (pastConsole && (release.completed < 2 || release.review)) {
        return { ...initialState(), stage: "room", unlocked: 3, position: 3, bug, effects, load, release };
      }
      return { ...saved, bug, effects, load, release };
    }
  } catch {
    // The full route is also available when browser storage is disabled.
  }
  return initialState();
}

let state = readState();

function setStage(stage, changes = {}) {
  Object.assign(state, { stage, line: 0 }, changes);
  saveState();
  render();
}

function saveState() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    // Keep progressing in the active tab.
  }
}

function button(label, action, options = {}) {
  const icon = options.icon
    ? `<img class="button-icon" src="${art}ui/buttons/button-${options.icon}.png" alt="">`
    : "";
  return `<button type="button" class="button ${options.secondary ? "button-secondary" : "button-primary"}" data-action="${action}">${icon}<span>${label}</span></button>`;
}

function sceneFrame(contents, alt) {
  return `<div class="art-frame" role="img" aria-label="${alt}">${contents}</div>`;
}

function sceneImage(src) {
  return `<img class="scene-image" src="${src}" alt="" decoding="sync" draggable="false">`;
}

function square(finished, mode = "") {
  const effects = finished
    ? ["fx-snow-calm", "fx-garland-on", "fx-fireworks"]
    : ["fx-snow-bug"];
  return squareFrame(
    effects, finished,
    finished
      ? "На заснеженной площади горит гирлянда, над крышами салют. Заяц тянется за снежинкой."
      : "Снежный выброс возле киоска подбрасывает зайца на крышу.",
    { animateSnow: finished, animateCaughtFlake: finished && mode === "release-preview" }
  );
}

function snowfall() {
  const elapsed = performance.now() / 1000;
  const flakes = Array.from({ length: 38 }, (_, index) => {
    const near = index % 4 === 0;
    const left = (index * 37 + 13) % 100;
    const duration = (near ? 7.5 : 10) + (index * 13 % 34) / 8;
    const offset = (index * 1.71 + elapsed) % duration;
    const size = (near ? 0.53 : 0.27) + (index % 7) * 0.025;
    const drift = (index * 11 % 31) - 13;
    return `<span style="--flake-x:${left}%;--flake-size:${size.toFixed(2)}%;--flake-drift:${drift}px;--flake-opacity:${near ? 0.88 : 0.62};--flake-time:${duration}s;--flake-offset:-${offset.toFixed(3)}s"></span>`;
  }).join("");
  return `<div class="snowfall" aria-hidden="true">${flakes}</div>`;
}

function squareFrame(effects, grounded, description, { animateSnow = false, animateCaughtFlake = false } = {}) {
  const layers = effects.map(file =>
    `<img class="scene-image effect${file === "fx-snow-calm" ? " snow-calm-layer" : ""}" src="${art}effects/${file}.png" alt="" decoding="sync" draggable="false">`
  ).join("");
  const hare = grounded ? "avatar-catch" : "avatar-hare";
  const movingFlake = animateCaughtFlake
    ? `<img class="caught-flake" src="${art}ui/icons/icon-snow.png" alt="">` : "";
  return sceneFrame(
    sceneImage(art + "backgrounds/square-base.webp") + layers +
    (animateSnow ? snowfall() : "") +
    `<img class="square-hare ${grounded ? "hare-ground" : "hare-launch"}" src="${art}characters/${hare}.png" alt="">` + movingFlake,
    description
  );
}

function effectsSquare(overload = false) {
  const snowFixed = state.effects.completed >= 1;
  const garlandFixed = state.effects.completed >= 2;
  const description = (snowFixed ? "Снег спокойно оседает." : "У киоска снежный выброс.") +
    (garlandFixed ? " Огни гирлянды горят." : " Гирлянда погашена.");
  const effects = [snowFixed ? "fx-snow-calm" : "fx-snow-bug"];
  if (garlandFixed) effects.push("fx-garland-on");
  if (overload) effects.push("fx-fireworks");
  return squareFrame(effects, snowFixed, description + (overload ? " Салют застыл в небе." : ""), {
    animateSnow: snowFixed && !overload,
  });
}

function effectsPreview() {
  const status = [
    "У киоска снежный выброс. Гирлянда погашена.",
    "Снег спокойно оседает. Гирлянда погашена.",
    "Снег спокойно оседает. Огни гирлянды горят.",
  ][state.effects.completed];
  return `<div class="effects-monitor">${effectsSquare()}</div>
    <figcaption class="effects-preview-caption"><strong>Предпросмотр площади</strong>
      <span role="status">${status}</span>
    </figcaption>`;
}

function clock(value) {
  return `<time class="clock" datetime="${value}">${value}</time>`;
}

function renderStart() {
  return `<section class="view cover">
    ${sceneFrame(sceneImage(art + "story/cover.webp"), "Заснеженная ночью мастерская, украшенная к Новому году")}
    <div class="cover-shade"></div>
    <div class="cover-copy">
      <h1 tabindex="-1">${title}</h1>
      ${button("Начать", "start", { icon: "start" })}
    </div>
  </section>`;
}

function renderPreview(finished) {
  return `<section class="view square-view">
    <h1 class="sr-only" tabindex="-1">${title}</h1>
    ${square(finished, state.stage)}
    ${clock(finished ? "00:00" : "23:59")}
    <div class="scene-controls">${button("Далее", finished ? "open-journal" : "intro", { icon: "next" })}</div>
  </section>`;
}

function sceneStory(finished) {
  const artName = finished ? "story-finale" : "story-intro";
  return sceneFrame(sceneImage(art + "story/" + artName + ".webp"),
    finished ? "Рита и Саша стоят возле рабочего стола в студии после релиза."
      : "Рита стоит у рабочего стола, Саша сидит у монитора и поворачивается к ней.");
}

function renderDialogue(finished) {
  const sequence = finished ? finale : intro;
  const [speaker, line] = sequence[state.line];
  const canAdvance = state.line < sequence.length - 1;
  const nextLabel = !finished && !canAdvance ? "Открыть баг-трекер" : "Далее";
  const inSliderBeat = finished && state.line > 0 && state.line < finale.length - 1;
  return `<section class="view dialogue-view">
    <h1 class="sr-only" tabindex="-1">${title}</h1>
    ${sceneStory(finished)}
    ${clock(finished ? "00:00" : "23:59")}
    ${inSliderBeat ? `<div class="slider-echo"><span>Новый год</span><meter min="0" max="1" value="1" aria-label="Новый год"></meter></div>` : ""}
    <div class="dialogue-box ${speaker === "Рита" ? "rita" : "sasha"}">
      <div class="dialogue-copy">
        <p class="speaker">${speaker}</p>
        <p class="line" id="dialogue-line">${line}</p>
      </div>
      ${button(nextLabel, "advance-line", { icon: "next" })}
    </div>
  </section>`;
}

function renderMap() {
  const pins = rooms.map((room, index) => {
    const isLocked = index > state.unlocked;
    const isNext = index === state.unlocked;
    return `<button type="button" class="pin ${isNext ? "pin-current" : ""}" data-room="${index}" style="--x:${room.pin[0]}%;--y:${room.pin[1]}%"
      ${isLocked ? "disabled" : ""} ${isNext ? 'aria-current="step"' : ""}>
      <img src="${art}ui/icons/icon-${isLocked || isNext ? "marker" : "pass"}.png" alt="">
      <span>${room.title}</span>
    </button>`;
  }).join("");
  const pin = rooms[state.position].pin;
  return `<section class="map-view">
    <header class="map-header">
      <div>
        <h1 tabindex="-1">Карта</h1>
        <p>${goal}</p>
      </div>
      <div class="map-actions">
        ${state.bug.completed === 2 && !state.bug.review ? clueJournal("map-journal") : ""}
        ${button("Сбросить прогресс", "restart", { secondary: true })}
      </div>
    </header>
    <div class="map-frame">
      <img class="map-image" src="${art}backgrounds/map-walkable.webp" alt="Четыре комнаты студии, соединённые маршрутом" draggable="false">
      <div class="map-hare" aria-hidden="true" style="--x:${pin[0]}%;--y:${pin[1]}%"></div>
      ${pins}
    </div>
  </section>`;
}

function renderRoom() {
  const room = rooms[state.position];
  const isEffectsEditor = room.id === "effects-editor";
  const roomClasses = { "effects-editor": "effects-room", "load-bench": "bench-room", "release-console": "console-room" };
  return `<section class="view room-view has-activity ${roomClasses[room.id] ?? ""}">
    ${sceneFrame(sceneImage(art + "backgrounds/" + room.art + ".webp"), room.title)}
    <div class="room-top">
      <h1 tabindex="-1">${room.title}</h1>
      <div class="room-top-actions">
        ${button("Карта", "map", { secondary: true })}
        ${button("Сбросить прогресс", "restart", { secondary: true })}
      </div>
    </div>
    <div class="room-controls">
      <div id="mini-game-slot" data-mini-game="${room.id}" hidden></div>
      ${isEffectsEditor ? `<figure class="effects-preview">${effectsPreview()}</figure>` : ""}
    </div>
  </section>`;
}

function clueJournal(className, open = false) {
  return `<details class="bug-journal ${className}"${open ? " open" : ""}>
    <summary>Журнал</summary>
    <blockquote>«Выкрути…»</blockquote>
    ${state.stage === "effects-report" || state.unlocked >= 2 ? "<blockquote>«…Новый год…»</blockquote>" : ""}
    ${state.stage === "load-report" || state.unlocked >= 3 ? "<blockquote>«…на максимум»</blockquote>" : ""}
  </details>`;
}

function renderBugReport() {
  return `<section class="view dialogue-view">
    <h1 class="sr-only" tabindex="-1">Баг-трекер</h1>
    ${sceneStory(false)}
    ${clock("23:59")}
    ${clueJournal("report-journal", true)}
    <div class="bug-profile">
      <img src="${art}ui/icons/icon-snow.png" alt="">
      <img src="${art}ui/icons/icon-garland.png" alt="">
      <span>Общий профиль</span>
    </div>
    <div class="dialogue-box sasha">
      <div class="dialogue-copy">
        <p class="speaker">Саша</p>
        <p class="line" id="dialogue-line">Снег и гирлянда получили настройки из одного профиля. Я думал, он только для гирлянд.</p>
      </div>
      ${button("Открыть редактор", "open-editor", { icon: "next" })}
    </div>
  </section>`;
}

function renderEffectsReport() {
  return `<section class="view effects-report">
    <h1 class="sr-only" tabindex="-1">Общий прогон</h1>
    ${effectsSquare(true)}
    <header class="effects-report-bar">
      ${clueJournal("report-journal", true)}
      ${clock("23:59")}
    </header>
    <div class="effects-warning" role="status">
      <img src="${art}ui/icons/icon-warning.png" alt="">
      <span>Перегрузка · предпросмотр остановлен</span>
    </div>
    <div class="dialogue-box rita">
      <div class="dialogue-copy">
        <p class="speaker">Рита</p>
        <p class="line" id="dialogue-line">Картинка замерла раньше, чем я успела сказать «сохрани».</p>
        <p class="effects-report-note">Стенд нагрузки записал замеры общего прогона.</p>
      </div>
      ${button("Открыть стенд", "open-load-bench", { icon: "next" })}
    </div>
  </section>`;
}

function renderLoadReport() {
  return `<section class="view dialogue-view load-report">
    <h1 class="sr-only" tabindex="-1">Выводы стенда нагрузки</h1>
    ${sceneFrame(sceneImage(art + "backgrounds/bg-load.webp"), "Стенд нагрузки в игровой студии")}
    ${clock("23:59")}
    ${clueJournal("report-journal", true)}
    <div class="dialogue-box sasha">
      <div class="dialogue-copy">
        <img class="bench-portrait" src="${art}characters/sasha-focus.png" alt="">
        <p class="speaker">Саша</p>
        <p class="line" id="dialogue-line">Загрузка достигает пика в самом начале, отрисовка — в конце. Часть загрузки вынесу до запуска, а финальные эффекты распределю по времени.</p>
      </div>
      ${button("Открыть пульт", "open-console", { icon: "next" })}
    </div>
  </section>`;
}

function renderReleaseReport() {
  const [speaker, line] = releaseDialogue[state.line];
  const isRita = speaker === "Рита";
  const ready = state.line === releaseDialogue.length - 1;
  return `<section class="view dialogue-view release-report">
    <h1 class="sr-only" tabindex="-1">Контрольные прогоны пройдены</h1>
    ${sceneFrame(sceneImage(art + "backgrounds/bg-release.webp"), "Пульт релиза в игровой студии")}
    ${clock("23:59")}
    ${clueJournal("report-journal", true)}
    <div class="dialogue-box ${isRita ? "rita" : "sasha"}">
      <div class="dialogue-copy">
        <img class="console-portrait" src="${art}characters/${isRita ? "rita-relief" : "sasha-relief"}.png" alt="">
        <p class="speaker">${speaker}</p>
        <p class="line" id="dialogue-line">${line}</p>
      </div>
      ${button(ready ? "Выпустить обновление" : "Далее", ready ? "release-preview" : "advance-release", { icon: ready ? "check" : "next" })}
    </div>
  </section>`;
}

function renderJournal() {
  return `<section class="view journal-view">
    ${sceneStory(true)}
    ${clock("00:00")}
    <div class="journal-panel">
      <h1 tabindex="-1">Журнал</h1>
      <blockquote>«${order}»</blockquote>
      <p class="signature">Рита</p>
      ${button("Далее", "final-dialogue", { icon: "next" })}
    </div>
  </section>`;
}

function renderVictory() {
  const locations = [state.bug, state.effects, state.load, state.release];
  const completed = locations.reduce((count, location) => count + location.completed, 0);
  const attempts = locations.flatMap(location => location.attempts);
  return `<section class="view victory-view">
    <div class="victory-layout">
      <div class="victory-hero">
        <header class="victory-header">
          <h1 tabindex="-1">Релиз выпущен</h1>
          <p>Выполнено ${completed} из ${attempts.length}</p>
        </header>
        <div class="victory-scene">${square(true)}${clock("00:00")}</div>
        ${button("Начать заново", "restart", { icon: "retry", secondary: true })}
      </div>
      <aside class="victory-results" aria-labelledby="victory-attempts">
        <h2 id="victory-attempts">Попытки по заданиям</h2>
        <table aria-labelledby="victory-attempts">
          <thead><tr><th scope="col">Задание</th><th scope="col">Попытки</th></tr></thead>
          <tbody>${attempts.map((count, index) => `<tr><th scope="row">№ ${index + 1}</th><td>${count}</td></tr>`).join("")}</tbody>
        </table>
        <h2>Вопросы для разбора</h2>
        <ol>
          <li>Почему в задании № 7 проверка концов отрезка пропускает перегрузку у сборки Б?</li>
          <li>Почему в задании № 8 одного локального максимума сборки Г недостаточно, чтобы проверить ограничение на всём отрезке?</li>
        </ol>
      </aside>
    </div>
  </section>`;
}

const views = {
  start: renderStart,
  "intro-preview": () => renderPreview(false),
  "intro-dialogue": () => renderDialogue(false),
  map: renderMap,
  room: renderRoom,
  "bug-report": renderBugReport,
  "effects-report": renderEffectsReport,
  "load-report": renderLoadReport,
  "release-report": renderReleaseReport,
  "release-preview": () => renderPreview(true),
  "final-journal": renderJournal,
  "final-dialogue": () => renderDialogue(true),
  victory: renderVictory,
};

function prepareNextScene() {
  const upcoming = {
    start: ["backgrounds/square-base.webp", "effects/fx-snow-bug.png", "characters/avatar-hare.png"],
    "intro-preview": ["story/story-intro.webp"],
    "intro-dialogue": ["backgrounds/map-walkable.webp", "characters/avatar-map-walk.png"],
    map: [`backgrounds/${rooms[state.unlocked].art}.webp`],
    room: state.position === rooms.length - 1
      ? ["backgrounds/square-base.webp", "effects/fx-snow-calm.png", "effects/fx-garland-on.png",
        "effects/fx-fireworks.png", "characters/avatar-catch.png"]
      : state.position === 1
        ? ["effects/fx-snow-calm.png", "effects/fx-garland-on.png", "effects/fx-fireworks.png", "characters/avatar-catch.png"]
        : [],
    "bug-report": ["backgrounds/bg-effects.webp"],
    "effects-report": ["backgrounds/bg-load.webp"],
    "load-report": ["backgrounds/bg-release.webp"],
    "release-report": ["characters/rita-relief.png", "characters/sasha-relief.png"],
    "release-preview": ["story/story-finale.webp"],
  };
  for (const path of upcoming[state.stage] ?? []) {
    if (preparedImages.has(path)) continue;
    const image = new Image();
    image.src = art + path;
    preparedImages.set(path, image);
  }
}

function render() {
  app.dataset.stage = state.stage;
  app.innerHTML = views[state.stage]();
  if (state.stage === "room" && state.position === 0) {
    window.PatchBugTracker.mount(document.getElementById("mini-game-slot"), {
      progress: state.bug,
      onSave: saveState,
      onReport: () => setStage("bug-report"),
      onNext: openEditor,
      reportSeen: state.unlocked > 0,
    });
  }
  if (state.stage === "room" && state.position === 1) {
    window.PatchEffectsEditor.mount(document.getElementById("mini-game-slot"), {
      progress: state.effects,
      onSave: saveState,
      onPreviewChange: () => { app.querySelector(".effects-preview").innerHTML = effectsPreview(); },
      onReport: () => setStage("effects-report"),
      onNext: openLoadBench,
      reportSeen: state.unlocked >= 2,
    });
  }
  if (state.stage === "room" && state.position === 2) {
    window.PatchLoadBench.mount(document.getElementById("mini-game-slot"), {
      progress: state.load,
      onSave: saveState,
      onReport: () => setStage("load-report"),
      onNext: openReleaseConsole,
      reportSeen: state.unlocked >= 3,
    });
  }
  if (state.stage === "room" && state.position === 3) {
    window.PatchReleaseConsole.mount(document.getElementById("mini-game-slot"), {
      progress: state.release,
      onSave: saveState,
      onReport: () => setStage("release-report"),
    });
  }
  const dialogueButton = app.querySelector('.dialogue-box .button');
  if (dialogueButton) {
    dialogueButton.setAttribute("aria-describedby", "dialogue-line");
    dialogueButton.focus({ preventScroll: true });
  } else {
    app.querySelector("h1")?.focus({ preventScroll: true });
  }
  prepareNextScene();
}

function waypointsBetween(from, destination) {
  const path = [rooms[from].pin];
  const step = Math.sign(destination - from);
  for (let i = from; i !== destination; i += step) {
    const segment = step > 0 ? routeLegs[i] : [...routeLegs[i - 1]].reverse();
    path.push(...segment.slice(1));
  }
  return path;
}

function walkTo(destination) {
  if (
    walkFrame !== null || state.stage !== "map" ||
    destination < 0 || destination > state.unlocked
  ) return;
  if (state.position === destination || reducedMotion.matches) {
    setStage("room", { position: destination });
    return;
  }

  const hare = app.querySelector(".map-hare");
  const frame = app.querySelector(".map-frame");
  const box = frame.getBoundingClientRect();
  const path = waypointsBetween(state.position, destination);
  const legs = path.slice(1).map(([x, y], i) => {
    const [startX, startY] = path[i];
    const px = (x - startX) * box.width / 100;
    const py = (y - startY) * box.height / 100;
    const direction = Math.abs(px) >= Math.abs(py) ? (px > 0 ? 0 : 1) : (py > 0 ? 2 : 3);
    return { startX, startY, x, y, direction, length: Math.hypot(px, py) };
  });
  const total = legs.reduce((length, leg) => length + leg.length, 0);
  const speed = 0.21;
  const start = performance.now();

  frame.setAttribute("aria-busy", "true");
  frame.querySelectorAll("button").forEach(control => {
    if (!control.disabled) control.setAttribute("aria-disabled", "true");
  });

  function arrive() {
    walkFrame = null;
    setStage("room", { position: destination });
  }

  function animate(now) {
    let walked = (now - start) * speed;
    if (reducedMotion.matches || walked >= total) {
      arrive();
      return;
    }
    const leg = legs.find(segment => {
      if (walked < segment.length) return true;
      walked -= segment.length;
      return false;
    });
    if (!leg) {
      arrive();
      return;
    }
    const blend = walked / leg.length;
    const x = leg.startX + (leg.x - leg.startX) * blend;
    const y = leg.startY + (leg.y - leg.startY) * blend;
    const gait = Math.floor((now - start) / 110) % 4;
    hare.style.setProperty("--x", `${x}%`);
    hare.style.setProperty("--y", `${y}%`);
    hare.style.backgroundPosition = `${gait * 100 / 3}% ${leg.direction * 100 / 3}%`;
    walkFrame = requestAnimationFrame(animate);
  }

  walkFrame = requestAnimationFrame(animate);
}

function restartGame() {
  if (!window.confirm("Сбросить прогресс и начать игру заново? Ответы, попытки и открытые локации будут сброшены.")) return;
  if (walkFrame !== null) {
    cancelAnimationFrame(walkFrame);
    walkFrame = null;
  }
  setStage("start", initialState());
}

function openEditor() {
  if (state.bug.completed === 2 && !state.bug.review) {
    setStage("map", { unlocked: Math.max(state.unlocked, 1) });
  }
}

function openLoadBench() {
  if (state.effects.completed === 2 && !state.effects.review) {
    setStage("map", { unlocked: Math.max(state.unlocked, 2) });
  }
}

function openReleaseConsole() {
  if (state.load.completed === 2 && !state.load.review) {
    setStage("map", { unlocked: Math.max(state.unlocked, 3) });
  }
}

app.addEventListener("click", event => {
  const control = event.target.closest("button");
  if (!control || control.disabled || control.getAttribute("aria-disabled") === "true") return;
  if (control.dataset.room !== undefined) {
    walkTo(Number(control.dataset.room));
    return;
  }
  switch (control.dataset.action) {
    case "start":
      setStage("intro-preview");
      break;
    case "intro":
      setStage("intro-dialogue");
      break;
    case "advance-line": {
      const isIntro = state.stage === "intro-dialogue";
      const sequence = isIntro ? intro : finale;
      if (state.line + 1 < sequence.length) {
        setStage(state.stage, { line: state.line + 1 });
      } else {
        setStage(isIntro ? "map" : "victory");
      }
      break;
    }
    case "map":
      setStage("map");
      break;
    case "advance-release":
      if (state.stage === "release-report" && state.line < releaseDialogue.length - 1) {
        setStage("release-report", { line: state.line + 1 });
      }
      break;
    case "release-preview":
      if (state.stage === "release-report" && state.line === releaseDialogue.length - 1 &&
        state.release.completed === 2 && !state.release.review) {
        setStage("release-preview");
      }
      break;
    case "open-editor":
      openEditor();
      break;
    case "open-load-bench":
      openLoadBench();
      break;
    case "open-console":
      openReleaseConsole();
      break;
    case "open-journal":
      setStage("final-journal");
      break;
    case "final-dialogue":
      setStage("final-dialogue");
      break;
    case "restart":
      restartGame();
      break;
  }
});

render();
