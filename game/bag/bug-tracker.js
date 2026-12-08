"use strict";

(() => {
  const tasks = [
    {
      title: "Снежный выброс",
      icon: "snow",
      interval: "0; 4",
      markers: [0, 1, 3, 4],
      answer: 1,
      prompt: "Найди момент внутри прогона, когда высота снежного выброса достигает локального максимума.",
      formula: `<mi>h</mi><mo>(</mo><mi>t</mi><mo>)</mo><mo>=</mo><mn>4</mn><mo>+</mo><mn>2</mn><mi>sin</mi>
        <mfrac><mrow><mi>π</mi><mi>t</mi></mrow><mn>6</mn></mfrac><mo>+</mo><mi>cos</mi>
        <mfrac><mrow><mi>π</mi><mi>t</mi></mrow><mn>3</mn></mfrac>`,
      hint: "Вырази синус двойного угла через синус и косинус одного угла.",
      explanation: `<p>Положим <var>u</var> = π<var>t</var>/6. Производная равна</p>
        <math display="block"><mrow><mi>h</mi><mo>′</mo><mo>(</mo><mi>t</mi><mo>)</mo><mo>=</mo>
          <mfrac><mi>π</mi><mn>3</mn></mfrac><mi>cos</mi><mi>u</mi><mo>(</mo><mn>1</mn><mo>−</mo><mn>2</mn><mi>sin</mi><mi>u</mi><mo>)</mo></mrow></math>
        <p>Внутри отрезка производная обращается в ноль при <var>t</var> = 1 и <var>t</var> = 3.
          При <var>t</var> = 1 знак меняется с плюса на минус, поэтому здесь локальный максимум.</p>`,
    },
    {
      title: "Гирлянда моргнула",
      icon: "garland",
      interval: "0; 6",
      markers: [0, 2, 4, 6],
      answer: 4,
      prompt: "Найди момент внутри прогона, когда яркость достигает локального минимума.",
      formula: `<mi>g</mi><mo>(</mo><mi>t</mi><mo>)</mo><mo>=</mo><mn>10</mn><mo>+</mo><mi>ln</mi><mo>(</mo>
        <mi>t</mi><mo>+</mo><mn>1</mn><mo>)</mo><mo>+</mo>
        <mfrac><mn>25</mn><mrow><mn>2</mn><msup><mrow><mo>(</mo><mi>t</mi><mo>+</mo><mn>1</mn><mo>)</mo></mrow><mn>2</mn></msup></mrow></mfrac>`,
      hint: "Приведи производную к общему знаменателю.",
      explanation: `<p>Найдём производную и приведём выражение к общему знаменателю.</p>
        <math display="block"><mrow><mi>g</mi><mo>′</mo><mo>(</mo><mi>t</mi><mo>)</mo><mo>=</mo><mfrac>
          <mrow><msup><mrow><mo>(</mo><mi>t</mi><mo>+</mo><mn>1</mn><mo>)</mo></mrow><mn>2</mn></msup><mo>−</mo><mn>25</mn></mrow>
          <msup><mrow><mo>(</mo><mi>t</mi><mo>+</mo><mn>1</mn><mo>)</mo></mrow><mn>3</mn></msup>
        </mfrac></mrow></math>
        <p>Знаменатель положителен на отрезке. При <var>t</var> = 4 числитель меняет знак с минуса на плюс,
          поэтому здесь локальный минимум.</p>`,
    },
  ];

  function displayFormula(task) {
    return `<div class="bug-formula"><math display="block"><mrow>${task.formula}</mrow></math>
      <span class="bug-interval"><var>t</var> ∈ [${task.interval}]</span></div>`;
  }

  function reviewList(count) {
    if (!count) return "";
    return `<div class="bug-history">${tasks.slice(0, count).map(task => `
      <details>
        <summary>${task.title} · метка ${task.answer}</summary>
        <div class="bug-history-copy">${displayFormula(task)}${task.explanation}</div>
      </details>`).join("")}</div>`;
  }

  function markerForm(task) {
    const maximum = task.markers.at(-1);
    const markers = task.markers.map(marker => `
      <label class="bug-tick" style="--tick:${marker / maximum * 100}%">
        <input type="radio" name="marker" value="${marker}">
        <span>${marker}</span>
      </label>`).join("");
    return `<form class="bug-form">
      <fieldset class="bug-scale">
        <legend>Метка времени <var>t</var></legend>
        <div class="bug-track">${markers}</div>
      </fieldset>
      <div class="bug-actions">
        <p class="bug-selection" aria-live="polite">Выбери метку на шкале.</p>
        <button type="submit" class="button button-primary" disabled>
          <img class="button-icon" src="assets/ui/buttons/button-check.png" alt="">
          <span>Привязать</span>
        </button>
      </div>
      <p class="bug-feedback" role="status"></p>
    </form>`;
  }

  function mount(slot, { progress, onSave, onReport, onNext, reportSeen }) {
    function paint(focus = false) {
      if (progress.completed === tasks.length && !progress.review) {
        slot.innerHTML = `<section class="bug-card" aria-labelledby="bug-heading">
          <h2 tabindex="-1" id="bug-heading">Обе привязки подтверждены</h2>
          ${reviewList(tasks.length)}
          <button type="button" class="button button-primary bug-continue">Открыть редактор</button>
        </section>`;
        slot.querySelector(".bug-continue").addEventListener("click", reportSeen ? onNext : onReport);
        return;
      }

      const index = progress.review ? progress.completed - 1 : progress.completed;
      const task = tasks[index];
      slot.innerHTML = `<section class="bug-card" aria-labelledby="bug-heading">
        <div class="bug-heading">
          <img src="assets/ui/icons/icon-${task.icon}.png" alt="">
          <div><p class="bug-count">Задание ${index + 1} из ${tasks.length}</p>
          <h2 id="bug-heading" tabindex="-1">${task.title}</h2></div>
        </div>
        <p class="bug-prompt">${task.prompt}</p>
        ${displayFormula(task)}
        ${progress.review ? `<div class="bug-answer">
          <p class="bug-success">Привязка подтверждена · метка ${task.answer}</p>
          ${task.explanation}
        </div><button type="button" class="button button-primary bug-continue">Далее</button>` : markerForm(task)}
        ${reviewList(index)}
      </section>`;

      if (progress.review) {
        slot.querySelector(".bug-continue").addEventListener("click", () => {
          progress.review = false;
          if (progress.completed === tasks.length) {
            onReport();
          } else {
            onSave();
            paint(true);
          }
        });
      } else {
        const form = slot.querySelector(".bug-form");
        const feedback = form.querySelector(".bug-feedback");
        const selection = form.querySelector(".bug-selection");
        const submit = form.querySelector("[type=submit]");
        function wrongMessage() {
          feedback.textContent = progress.attempts[index] === 1
            ? "Метка не подошла. Проверь знаки производной слева и справа от выбранной точки."
            : `Метка не подошла. ${task.hint}`;
        }
        if (progress.attempts[index]) wrongMessage();

        form.addEventListener("change", () => {
          const value = new FormData(form).get("marker");
          submit.disabled = value === null;
          if (value !== null) selection.textContent = `Выбрана метка ${value}.`;
        });

        form.addEventListener("submit", event => {
          event.preventDefault();
          const value = new FormData(form).get("marker");
          if (value === null || !task.markers.includes(Number(value))) return;

          progress.attempts[index] += 1;
          if (Number(value) === task.answer) {
            progress.completed += 1;
            progress.review = true;
            onSave();
            paint(true);
          } else {
            onSave();
            wrongMessage();
          }
        });
      }
      if (focus) slot.querySelector("#bug-heading").focus();
    }

    slot.hidden = false;
    paint();
  }

  window.PatchBugTracker = { mount };
})();
