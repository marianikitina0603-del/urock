"use strict";

(() => {
  const formula = markup => `<math><mrow>${markup}</mrow></math>`;
  const t = "<mi>t</mi>";
  const c = "<mi>c</mi>";
  const pi = "<mi>π</mi>";
  const number = value => `<mn>${value}</mn>`;
  const op = value => `<mo>${value}</mo>`;
  const frac = (top, bottom) => `<mfrac><mrow>${top}</mrow><mrow>${bottom}</mrow></mfrac>`;
  const parens = contents => op("(") + contents + op(")");
  const fn = (name, argument) => `<mi>${name}</mi>${parens(argument)}`;
  const derivative = name => `<mi>${name}</mi>${op("′")}${parens(t)}`;
  const half = frac(number(1), number(2));
  const angle = denominator => frac(pi + t, number(denominator));

  const tasks = [
    {
      id: "q7",
      title: "Салют отдельно",
      end: 5,
      answer: "A",
      builds: [
        {
          id: "A",
          label: "А",
          lines: [
            [fn("A", t) + op("=") + number(79) + op("+") + number(8) + fn("ln", frac(t + op("+") + number(1), number(4))),
              op("−") + number(2) + parens(t + op("−") + number(3))],
          ],
        },
        {
          id: "B",
          label: "Б",
          lines: [
            [fn("B", t) + op("=") + number(67) + op("+") + number(24) + fn("cos", angle(6)),
              op("−") + number(12) + fn("cos", angle(3))],
          ],
        },
      ],
      hint: "Проверь, возникает ли перегрузка внутри отрезка. Для сборки Б используй формулу косинуса двойного угла.",
      explanation: `
        <p><strong>Сборка А.</strong> Производная ${formula(derivative("A") + op("=") +
          frac(number(8), t + op("+") + number(1)) + op("−") + number(2))} меняет знак с плюса на минус при
          <var>t</var> = 3. Максимальная нагрузка <var>A</var>(3) = 79.</p>
        <p><strong>Сборка Б.</strong> При ${formula(c + op("=") + fn("cos", angle(6)))} по формуле двойного угла получаем
          ${formula(fn("B", t) + op("=") + number(85) + op("−") + number(24) +
            `<msup><mrow>${parens(c + op("−") + half)}</mrow><mn>2</mn></msup>`)}.
          При <var>t</var> = 2 имеем ${formula(c + op("=") + half)}, поэтому максимум равен 85. На концах отрезка нагрузка
          равна ${formula(fn("B", number(0)) + op("=") + number(79))} и
          ${formula(fn("B", number(5)) + op("=") + number(61) + op("−") + number(12) + "<msqrt><mn>3</mn></msqrt>")}.
          Оба конца проходят проверку, а на второй секунде возникает перегрузка.</p>`,
    },
    {
      id: "q8",
      title: "Вся праздничная сцена",
      end: 6,
      answer: "V",
      builds: [
        {
          id: "V",
          label: "В",
          lines: [
            [c + op("=") + fn("cos", angle(12))],
            [fn("V", t) + op("=") + number(80) + op("+") + number(12) +
              fn("ln", frac(number(2) + parens(number(1) + op("+") + c), number(3))),
              op("−") + number(8) + parens(c + op("−") + half)],
          ],
        },
        {
          id: "G",
          label: "Г",
          lines: [
            [fn("G", t) + op("=") + number(60) + op("+") + pi + t,
              op("+") + number(6) + fn("cos", angle(3))],
          ],
        },
      ],
      hint: "Ровно 80 допустимо. Проверь правый конец отрезка у сборки Г.",
      explanation: `
        <p><strong>Сборка В.</strong> За время прогона <var>c</var> меняется от 1 до 0. Производная выражения по <var>c</var>
          равна ${formula(frac(number(4) + parens(number(1) + op("−") + number(2) + c), number(1) + op("+") + c))}.
          На отрезке [0; 1] она меняет знак с плюса на минус при ${formula(c + op("=") + half)}. Это соответствует <var>t</var> = 4,
          когда <var>V</var>(4) = 80. Граница включена в допустимый диапазон.</p>
        <p><strong>Сборка Г.</strong> Производная ${formula(derivative("G") + op("=") +
          pi + parens(number(1) + op("−") + number(2) + fn("sin", angle(3))))} даёт локальный максимум
          при ${formula(t + op("=") + half)} и локальный минимум при ${formula(t + op("=") + frac(number(5), number(2)))}.
          Локальный максимум меньше 68,
          нагрузка в начале равна 66. На правом конце
          ${formula(fn("G", number(6)) + op("=") + number(66) + op("+") + number(6) + pi + op("&gt;") + number(84))}.
          Здесь достигается наибольшее значение на всём отрезке, и оно выше лимита.</p>`,
    },
  ];

  function initialProgress() {
    return {
      completed: 0,
      review: false,
      attempts: [0, 0],
      choices: [null, null],
      rejected: [false, false],
    };
  }

  function validProgress(progress) {
    return progress && [0, 1, 2].includes(progress.completed) &&
      typeof progress.review === "boolean" && (progress.completed > 0 || !progress.review) &&
      [progress.attempts, progress.choices, progress.rejected].every(values =>
        Array.isArray(values) && values.length === tasks.length
      ) && tasks.every((task, index) => {
        const choice = progress.choices[index];
        const done = index < progress.completed;
        return (choice === null || task.builds.some(build => build.id === choice)) &&
          Number.isInteger(progress.attempts[index]) && progress.attempts[index] >= Number(done) &&
          typeof progress.rejected[index] === "boolean" &&
          (!done || (choice === task.answer && !progress.rejected[index])) &&
          (!progress.rejected[index] || (progress.attempts[index] > 0 && choice !== null && choice !== task.answer));
      });
  }

  const rule = `<p class="console-rule">Нагрузка не выше <strong>80</strong> во все моменты прогона</p>`;

  function buildCards(task, selection, review = false) {
    return task.builds.map(build => {
      const name = `Сборка ${build.label}`;
      const mathLines = build.lines.map(chunks =>
        `<span class="console-formula-line">${chunks.map(formula).join("")}</span>`
      ).join("");
      const description = `<strong>${name}</strong>
        <span class="console-formulas">${mathLines}</span>`;
      if (review) {
        const allowed = build.id === task.answer;
        return `<div class="console-build console-judged${allowed ? " console-allowed" : ""}">
          ${description}<span class="console-decision">${allowed ? "Допущена" : "Перегрузка"}</span>
        </div>`;
      }
      return `<label class="console-build">
        <input type="radio" name="build" value="${build.id}" aria-label="${name}"${build.id === selection ? " checked" : ""}>
        <span class="console-build-copy">${description}</span>
      </label>`;
    }).join("");
  }

  function reviewList(count) {
    if (!count) return "";
    return `<div class="console-history">${tasks.slice(0, count).map(task => `
      <details>
        <summary>${task.title}</summary>
        <div class="console-explanation">
          <div class="console-builds">${buildCards(task, null, true)}</div>
          ${task.explanation}
        </div>
      </details>`).join("")}</div>`;
  }

  function form(task, selection) {
    return `<form class="console-form">
      <fieldset class="console-builds">
        <legend class="sr-only">Доступные сборки</legend>
        ${buildCards(task, selection)}
      </fieldset>
      <p class="console-feedback" role="status"></p>
      <button type="submit" class="button button-primary console-continue"${selection ? "" : " disabled"}>
        <img class="button-icon" src="assets/ui/buttons/button-check.png" alt="">
        <span>Допустить сборку</span>
      </button>
    </form>`;
  }

  function mount(slot, { progress, onSave, onReport }) {
    function paint(focus = false) {
      if (progress.completed === tasks.length && !progress.review) {
        slot.innerHTML = `<section class="console-panel" aria-labelledby="console-heading">
          <h2 tabindex="-1" id="console-heading">Оба прогона пройдены</h2>
          ${rule}
          ${reviewList(tasks.length)}
          <button type="button" class="button button-primary console-continue">Посмотреть итог прогона</button>
        </section>`;
        slot.querySelector(".console-continue").addEventListener("click", onReport);
      } else {
        const index = progress.review ? progress.completed - 1 : progress.completed;
        const task = tasks[index];
        slot.innerHTML = `<section class="console-panel" aria-labelledby="console-heading" data-task="${task.id}">
          <header><p class="console-count">Задание ${index + 7} из 8</p>
          <h2 id="console-heading" tabindex="-1">${task.title}</h2></header>
          ${rule}
          <p class="console-prompt">Выбери сборку, которая проходит ограничение на всём отрезке <span><var>t</var> ∈ [0; ${task.end}].</span></p>
          ${progress.review ? `<div class="console-explanation">
            <div class="console-builds">${buildCards(task, null, true)}</div>
            ${task.explanation}
          </div><button type="button" class="button button-primary console-continue">
            ${progress.completed === tasks.length ? "Посмотреть итог прогона" : "Далее"}
          </button>` : form(task, progress.choices[index])}
          ${reviewList(index)}
        </section>`;
        if (progress.review) {
          slot.querySelector(".console-continue").addEventListener("click", () => {
            progress.review = false;
            if (progress.completed === tasks.length) {
              onReport();
            } else {
              onSave();
              paint(true);
            }
          });
        } else {
          bindForm(task, index);
        }
      }
      if (focus) slot.querySelector("#console-heading").focus();
    }

    function bindForm(task, index) {
      const controls = slot.querySelector(".console-form");
      const submit = controls.querySelector("button");
      const feedback = controls.querySelector(".console-feedback");

      function showRejection() {
        if (!progress.rejected[index]) {
          feedback.textContent = "";
          return;
        }
        const hint = progress.attempts[index] === 1
          ? "Проверь максимум нагрузки на всём отрезке."
          : task.hint;
        feedback.textContent = `Сборка не прошла проверку. ${hint}`;
      }

      controls.addEventListener("change", event => {
        if (event.target.name !== "build") return;
        progress.choices[index] = event.target.value;
        progress.rejected[index] = false;
        submit.disabled = false;
        showRejection();
        onSave();
      });
      controls.addEventListener("submit", event => {
        event.preventDefault();
        const selected = new FormData(controls).get("build");
        if (!task.builds.some(build => build.id === selected)) return;
        progress.choices[index] = selected;
        progress.attempts[index] += 1;
        if (selected === task.answer) {
          progress.completed += 1;
          progress.review = true;
          progress.rejected[index] = false;
          onSave();
          paint(true);
        } else {
          progress.rejected[index] = true;
          onSave();
          showRejection();
        }
      });
      showRejection();
    }

    slot.hidden = false;
    paint();
  }

  window.PatchReleaseConsole = { initialProgress, mount, validProgress };
})();
