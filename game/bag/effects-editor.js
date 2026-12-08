"use strict";

(() => {
  const tasks = [
    {
      title: "Настройка снегопада",
      icon: "snow",
      min: 0,
      max: 6,
      answer: 3,
      prompt: "При каком положении ползунка равномерность оседания снега наибольшая?",
      formula: `<mi>S</mi><mo>(</mo><mi>x</mi><mo>)</mo><mo>=</mo><mn>10</mn><mo>+</mo>
        <mo>(</mo><mi>x</mi><mo>+</mo><mn>1</mn><mo>)</mo><mo>(</mo><mn>1</mn><mo>+</mo>
        <mi>ln</mi><mfrac><mn>4</mn><mrow><mi>x</mi><mo>+</mo><mn>1</mn></mrow></mfrac><mo>)</mo>`,
      metric: "S",
      value: x => 10 + (x + 1) * (1 + Math.log(4 / (x + 1))),
      hint: "Примени правило произведения. Какие слагаемые сокращаются?",
      explanation: `<p>По правилу произведения получаем</p>
        <math display="block"><mrow><mi>S</mi><mo>′</mo><mo>(</mo><mi>x</mi><mo>)</mo><mo>=</mo>
          <mi>ln</mi><mfrac><mn>4</mn><mrow><mi>x</mi><mo>+</mo><mn>1</mn></mrow></mfrac></mrow></math>
        <p>Производная положительна при 0 ≤ <var>x</var> &lt; 3 и отрицательна при 3 &lt; <var>x</var> ≤ 6.
          Значит, наибольшее значение на всём отрезке достигается при <var>x</var> = 3. <var>S</var>(3) = 14.</p>`,
    },
    {
      title: "Настройка гирлянды",
      icon: "garland",
      min: 1,
      max: 6,
      answer: 6,
      prompt: "При каком положении ползунка контраст огней наибольший на всём отрезке?",
      formula: `<mi>I</mi><mo>(</mo><mi>x</mi><mo>)</mo><mo>=</mo><mn>10</mn><mo>+</mo>
        <msup><mrow><mo>(</mo><mi>x</mi><mo>−</mo><mn>4</mn><mo>)</mo></mrow><mn>2</mn></msup>
        <msup><mi>e</mi><mrow><mi>x</mi><mo>−</mo><mn>4</mn></mrow></msup>`,
      metric: "I",
      value: x => 10 + (x - 4) ** 2 * Math.exp(x - 4),
      hint: "Проверь границы отрезка. Сравни правый конец с локальным максимумом.",
      explanation: `<math display="block"><mrow><mi>I</mi><mo>′</mo><mo>(</mo><mi>x</mi><mo>)</mo><mo>=</mo>
          <msup><mi>e</mi><mrow><mi>x</mi><mo>−</mo><mn>4</mn></mrow></msup>
          <mo>(</mo><mi>x</mi><mo>−</mo><mn>4</mn><mo>)</mo><mo>(</mo><mi>x</mi><mo>−</mo><mn>2</mn><mo>)</mo></mrow></math>
        <p>Функция возрастает на [1; 2] и [4; 6], убывает на [2; 4]. Поэтому сравним локальный максимум
          <math><mi>I</mi><mo>(</mo><mn>2</mn><mo>)</mo><mo>=</mo><mn>10</mn><mo>+</mo><mn>4</mn><msup><mi>e</mi><mrow><mo>−</mo><mn>2</mn></mrow></msup></math>
          и значение на правом конце
          <math><mi>I</mi><mo>(</mo><mn>6</mn><mo>)</mo><mo>=</mo><mn>10</mn><mo>+</mo><mn>4</mn><msup><mi>e</mi><mn>2</mn></msup></math>.
          Наибольшее значение достигается при <var>x</var> = 6.</p>`,
    },
  ];

  const numberFormat = new Intl.NumberFormat("ru", { maximumFractionDigits: 2 });

  function initialProgress() {
    return {
      completed: 0,
      review: false,
      attempts: tasks.map(() => 0),
      positions: tasks.map(task => task.min),
      rejected: tasks.map(() => null),
    };
  }

  function validPosition(task, value) {
    return Number.isInteger(value) && value >= task.min && value <= task.max;
  }

  function validProgress(progress) {
    return progress && [0, 1, 2].includes(progress.completed) &&
      typeof progress.review === "boolean" && (progress.completed > 0 || !progress.review) &&
      [progress.attempts, progress.positions, progress.rejected].every(values =>
        Array.isArray(values) && values.length === tasks.length
      ) && tasks.every((task, index) =>
        Number.isInteger(progress.attempts[index]) &&
        progress.attempts[index] >= Number(index < progress.completed) &&
        validPosition(task, progress.positions[index]) &&
        (progress.rejected[index] === null ||
          (validPosition(task, progress.rejected[index]) && progress.rejected[index] !== task.answer))
      );
  }

  function displayFormula(task) {
    return `<div class="effects-formula"><math display="block"><mrow>${task.formula}</mrow></math>
      <span class="effects-interval"><var>x</var> ∈ [${task.min}; ${task.max}]</span></div>`;
  }

  function reviewList(count) {
    if (!count) return "";
    return `<div class="effects-history">${tasks.slice(0, count).map(task => `
      <details>
        <summary>${task.title} · положение ${task.answer}</summary>
        <div class="effects-history-copy">${displayFormula(task)}${task.explanation}</div>
      </details>`).join("")}</div>`;
  }

  function sliderForm(task, value) {
    return `<form class="effects-form">
      <div class="effects-slider-label">
        <label for="effect-position">Положение ползунка</label>
        <output for="effect-position" id="effect-value">${value}</output>
      </div>
      <div class="effects-slider-controls">
        <button type="button" class="effects-step" data-step="-1" aria-label="Уменьшить положение">−</button>
        <div class="effects-slider-track">
          <input type="range" id="effect-position" min="${task.min}" max="${task.max}" step="1" value="${value}">
          <div class="effects-slider-limits" aria-hidden="true"><span>${task.min}</span><span>${task.max}</span></div>
        </div>
        <button type="button" class="effects-step" data-step="1" aria-label="Увеличить положение">+</button>
      </div>
      <p class="effects-feedback" role="status"></p>
      <button type="submit" class="button button-primary effects-continue">
        <img class="button-icon" src="assets/ui/buttons/button-check.png" alt="">
        <span>Применить</span>
      </button>
    </form>`;
  }

  function mount(slot, { progress, onSave, onPreviewChange, onReport, onNext, reportSeen }) {
    function paint(focus = false) {
      if (progress.completed === tasks.length && !progress.review) {
        slot.innerHTML = `<section class="effects-card" aria-labelledby="effects-heading">
          <h2 tabindex="-1" id="effects-heading">Эффекты настроены</h2>
          ${reviewList(tasks.length)}
          <button type="button" class="button button-primary effects-continue">
            ${reportSeen ? "Открыть стенд" : "Запустить общий прогон"}
          </button>
        </section>`;
        slot.querySelector(".effects-continue").addEventListener("click", reportSeen ? onNext : onReport);
      } else {
        const index = progress.review ? progress.completed - 1 : progress.completed;
        const task = tasks[index];
        slot.innerHTML = `<section class="effects-card" aria-labelledby="effects-heading">
          <div class="effects-heading">
            <img src="assets/ui/icons/icon-${task.icon}.png" alt="">
            <div><p class="effects-count">Задание ${index + 3} из 8</p>
            <h2 id="effects-heading" tabindex="-1">${task.title}</h2></div>
          </div>
          <p class="effects-prompt">${task.prompt}</p>
          ${displayFormula(task)}
          ${progress.review ? `<div class="effects-answer">
            <p class="effects-success">Настройка принята · положение ${task.answer}</p>
            ${task.explanation}
          </div><button type="button" class="button button-primary effects-continue">Далее</button>` :
          sliderForm(task, progress.positions[index])}
          ${reviewList(index)}
        </section>`;

        if (progress.review) {
          slot.querySelector(".effects-continue").addEventListener("click", () => {
            progress.review = false;
            onSave();
            paint(true);
          });
        } else {
          bindSlider(task, index);
        }
      }
      if (focus) slot.querySelector("#effects-heading").focus();
    }

    function bindSlider(task, index) {
      const form = slot.querySelector(".effects-form");
      const input = form.querySelector("#effect-position");
      const output = form.querySelector("#effect-value");
      const feedback = form.querySelector(".effects-feedback");
      const steps = [...form.querySelectorAll("[data-step]")];

      function updateControls() {
        const value = input.valueAsNumber;
        output.value = String(value);
        steps[0].setAttribute("aria-disabled", String(value === task.min));
        steps[1].setAttribute("aria-disabled", String(value === task.max));
      }

      function savePosition() {
        progress.positions[index] = input.valueAsNumber;
        updateControls();
        onSave();
      }

      function showRejection() {
        const value = progress.rejected[index];
        if (value === null) return;
        const hint = progress.attempts[index] === 1
          ? "Проверь, при каком положении показатель достигает наибольшего значения."
          : task.hint;
        feedback.textContent = `Положение ${value} не даёт максимума. ${task.metric}(${value}) ≈ ${numberFormat.format(task.value(value))}. ${hint}`;
      }

      updateControls();
      showRejection();
      input.addEventListener("input", savePosition);
      for (const step of steps) {
        step.addEventListener("click", () => {
          if (step.getAttribute("aria-disabled") === "true") return;
          input.valueAsNumber += Number(step.dataset.step);
          savePosition();
        });
      }
      form.addEventListener("submit", event => {
        event.preventDefault();
        const value = input.valueAsNumber;
        if (!validPosition(task, value)) return;
        progress.attempts[index] += 1;
        progress.positions[index] = value;
        if (value === task.answer) {
          progress.completed += 1;
          progress.review = true;
          progress.rejected[index] = null;
          onSave();
          onPreviewChange();
          paint(true);
        } else {
          progress.rejected[index] = value;
          onSave();
          showRejection();
        }
      });
    }

    slot.hidden = false;
    paint();
  }

  window.PatchEffectsEditor = { initialProgress, mount, validProgress };
})();
