"use strict";

(() => {
  const cards = {
    start: "Начало",
    critical: "Критическая точка",
    end: "Конец",
  };
  const cardIds = Object.keys(cards);
  const angle = `<mo>(</mo><mfrac><mrow><mi>π</mi><mo>(</mo><mn>6</mn><mo>−</mo><mi>t</mi><mo>)</mo></mrow>
    <mn>18</mn></mfrac><mo>)</mo>`;
  const tasks = [
    {
      title: "Отрисовка",
      metric: "P",
      start: 0,
      end: 6,
      critical: 3,
      answer: ["critical", "start", "end"],
      formula: [
        `<mi>P</mi><mo>(</mo><mi>t</mi><mo>)</mo><mo>=</mo><mn>104</mn><mo>−</mo><mn>240</mn><mi>sin</mi>${angle}`,
        `<mo>+</mo><mn>240</mn><msup><mi>sin</mi><mn>2</mn></msup>${angle}`,
      ],
      hint: "Обозначь синус одной буквой и найди, когда производная равна нулю.",
      explanation: `
        <p>Пусть <math><mi>u</mi><mo>=</mo><mi>sin</mi>${angle}</math>. Угол меняется от π/3 до 0, поэтому
          <var>u′</var>(<var>t</var>) &lt; 0 на отрезке. Тогда <var>P′</var>(<var>t</var>) = 240(2<var>u</var> − 1)<var>u′</var>(<var>t</var>).</p>
        <p>Производная равна нулю при <var>u</var> = 1/2, то есть при <var>t</var> = 3. Сравним значения.</p>
        <ul class="bench-values">
          <li><var>P</var>(3) = 44</li>
          <li><math><mi>P</mi><mo>(</mo><mn>0</mn><mo>)</mo><mo>=</mo><mn>284</mn><mo>−</mo><mn>120</mn><msqrt><mn>3</mn></msqrt></math></li>
          <li><var>P</var>(6) = 104</li>
        </ul>
        <p>Из <math><mfrac><mn>3</mn><mn>2</mn></mfrac><mo>&lt;</mo><msqrt><mn>3</mn></msqrt><mo>&lt;</mo><mn>2</mn></math>
          следует 44 &lt; <var>P</var>(0) &lt; 104.</p>`,
    },
    {
      title: "Загрузка эффектов",
      metric: "Q",
      start: 1,
      end: 8,
      critical: 4,
      answer: ["critical", "end", "start"],
      formula: [
        `<mi>Q</mi><mo>(</mo><mi>t</mi><mo>)</mo><mo>=</mo><mn>10</mn><mo>+</mo><mi>ln</mi><mi>t</mi><mo>+</mo>
          <mfrac><mn>4</mn><mi>t</mi></mfrac>`,
      ],
      hint: "Определи знак производной по обе стороны от её корня. Затем сравни два края.",
      explanation: `
        <p>Производная <math><mi>Q</mi><mo>′</mo><mo>(</mo><mi>t</mi><mo>)</mo><mo>=</mo>
          <mfrac><mrow><mi>t</mi><mo>−</mo><mn>4</mn></mrow><msup><mi>t</mi><mn>2</mn></msup></mfrac></math>
          меняет знак с минуса на плюс при <var>t</var> = 4. Здесь функция достигает минимума на отрезке.</p>
        <ul class="bench-values">
          <li><var>Q</var>(4) = 11 + ln 4</li>
          <li><math><mi>Q</mi><mo>(</mo><mn>8</mn><mo>)</mo><mo>=</mo><mfrac><mn>21</mn><mn>2</mn></mfrac><mo>+</mo><mi>ln</mi><mn>8</mn></math></li>
          <li><var>Q</var>(1) = 14</li>
        </ul>
        <p>Так как ln 2 &lt; 1, то ln 8 = 3 ln 2 &lt; 3. Следовательно, <var>Q</var>(8) &lt; 13,5 &lt; <var>Q</var>(1).</p>`,
    },
  ];

  function initialProgress() {
    return {
      completed: 0,
      review: false,
      attempts: [0, 0],
      arrangements: tasks.map(() => [...cardIds]),
      rejected: [false, false],
    };
  }

  function matchesAnswer(task, arrangement) {
    return task.answer.every((card, index) => arrangement[index] === card);
  }

  function validProgress(progress) {
    return progress && [0, 1, 2].includes(progress.completed) &&
      typeof progress.review === "boolean" && (progress.completed > 0 || !progress.review) &&
      [progress.attempts, progress.arrangements, progress.rejected].every(values =>
        Array.isArray(values) && values.length === tasks.length
      ) && tasks.every((task, index) => {
        const arrangement = progress.arrangements[index];
        const done = index < progress.completed;
        return Array.isArray(arrangement) && arrangement.length === cardIds.length &&
          cardIds.every(card => arrangement.includes(card)) &&
          Number.isInteger(progress.attempts[index]) && progress.attempts[index] >= Number(done) &&
          typeof progress.rejected[index] === "boolean" &&
          (!done || (matchesAnswer(task, arrangement) && !progress.rejected[index])) &&
          (!progress.rejected[index] || (progress.attempts[index] > 0 && !matchesAnswer(task, arrangement)));
      });
  }

  function displayFormula(task) {
    return `<div class="bench-formula">
      ${task.formula.map(part => `<math display="block"><mrow>${part}</mrow></math>`).join("")}
      <span class="bench-interval"><var>t</var> ∈ [${task.start}; ${task.end}]</span>
    </div>`;
  }

  function timeFor(task, card, reveal = false) {
    if (card === "critical" && !reveal) return "Найди момент по формуле";
    return `<var>t</var> = ${task[card]}`;
  }

  function solution(task) {
    return `<div class="bench-solution">
      <p class="bench-success">Порядок подтверждён</p>
      <ol class="bench-confirmed">${task.answer.map(card =>
        `<li><strong>${cards[card]}</strong><span>${timeFor(task, card, true)}</span></li>`
      ).join("")}</ol>
      ${task.explanation}
    </div>`;
  }

  function reviewList(count) {
    if (!count) return "";
    return `<div class="bench-history">${tasks.slice(0, count).map(task => `
      <details>
        <summary>${task.title}</summary>
        <div class="bench-history-copy">${displayFormula(task)}${solution(task)}</div>
      </details>`).join("")}</div>`;
  }

  function sortingForm() {
    return `<form class="bench-form">
      <p id="bench-directions">Перетащи карточку или выбери её и нажми номер нужной позиции.</p>
      <ol class="bench-board" aria-label="Порядок карточек" aria-describedby="bench-directions"></ol>
      <div class="bench-actions">
        <div class="bench-moves" role="group" aria-label="Перемещение выбранной карточки">
          <button type="button" class="bench-move" data-move="-1" aria-disabled="true">← Левее</button>
          <button type="button" class="bench-move" data-move="1" aria-disabled="true">Правее →</button>
        </div>
        <button type="submit" class="button button-primary">
          <img class="button-icon" src="assets/ui/buttons/button-check.png" alt="">
          <span>Проверить порядок</span>
        </button>
      </div>
      <p class="bench-feedback" role="status"></p>
      <p class="sr-only bench-announcement" role="status"></p>
    </form>`;
  }

  function mount(slot, { progress, onSave, onReport, onNext, reportSeen }) {
    function paint(focus = false) {
      if (progress.completed === tasks.length && !progress.review) {
        slot.innerHTML = `<section class="bench-panel" aria-labelledby="bench-heading">
          <h2 tabindex="-1" id="bench-heading">Замеры разобраны</h2>
          ${reviewList(tasks.length)}
          <button type="button" class="button button-primary bench-continue">
            ${reportSeen ? "Открыть пульт" : "Посмотреть выводы"}
          </button>
        </section>`;
        slot.querySelector(".bench-continue").addEventListener("click", reportSeen ? onNext : onReport);
      } else {
        const index = progress.review ? progress.completed - 1 : progress.completed;
        const task = tasks[index];
        slot.innerHTML = `<section class="bench-panel" aria-labelledby="bench-heading">
          <header><p class="bench-count">Задание ${index + 5} из 8</p>
          <h2 id="bench-heading" tabindex="-1">${task.title}</h2></header>
          <p class="bench-prompt">Разложи карточки по возрастанию значения <var>${task.metric}</var>(<var>t</var>).</p>
          ${displayFormula(task)}
          ${progress.review ? `${solution(task)}<button type="button" class="button button-primary bench-continue">
            ${progress.completed === tasks.length ? "Посмотреть выводы" : "Далее"}
          </button>` : sortingForm()}
          ${reviewList(index)}
        </section>`;
        if (progress.review) {
          slot.querySelector(".bench-continue").addEventListener("click", () => {
            progress.review = false;
            if (progress.completed === tasks.length) {
              onReport();
            } else {
              onSave();
              paint(true);
            }
          });
        } else {
          bindBoard(task, index);
        }
      }
      if (focus) slot.querySelector("#bench-heading").focus();
    }

    function bindBoard(task, index) {
      const form = slot.querySelector(".bench-form");
      const board = form.querySelector(".bench-board");
      const feedback = form.querySelector(".bench-feedback");
      const announcement = form.querySelector(".bench-announcement");
      const moves = [...form.querySelectorAll("[data-move]")];
      const arrangement = progress.arrangements[index];
      let selected = null;
      let dragged = null;
      let dropTarget = null;

      function updateSelection() {
        for (const card of board.querySelectorAll("[data-card]")) {
          card.setAttribute("aria-pressed", String(card.dataset.card === selected));
        }
        const position = arrangement.indexOf(selected);
        for (const control of board.querySelectorAll("[data-place]")) {
          control.setAttribute("aria-disabled", String(position < 0 || Number(control.dataset.place) === position));
        }
        moves[0].setAttribute("aria-disabled", String(position <= 0));
        moves[1].setAttribute("aria-disabled", String(position < 0 || position === arrangement.length - 1));
      }

      function paintBoard() {
        board.innerHTML = arrangement.map((card, position) => `
          <li class="bench-position" data-position="${position}">
            <button type="button" class="bench-place" data-place="${position}" aria-label="Поставить на позицию ${position + 1}">${position + 1}</button>
            <button type="button" class="bench-card" data-card="${card}" draggable="true">
              <strong>${cards[card]}</strong><span>${timeFor(task, card)}</span>
            </button>
          </li>`).join("");
        updateSelection();
      }

      function markFeedback() {
        const pairEnd = progress.rejected[index] && progress.attempts[index] > 1
          ? arrangement.findIndex((card, i) => i > 0 && task.answer.indexOf(arrangement[i - 1]) > task.answer.indexOf(card))
          : -1;
        for (const [position, tile] of [...board.children].entries()) {
          tile.classList.toggle("bench-inversion", pairEnd > 0 && (position === pairEnd || position === pairEnd - 1));
        }
        if (!progress.rejected[index]) {
          feedback.textContent = "";
        } else if (pairEnd > 0) {
          feedback.textContent = `Проверь позиции ${pairEnd} и ${pairEnd + 1}. ${task.hint}`;
        } else {
          feedback.textContent = "Проверь направление. Слева должно быть меньшее значение функции.";
        }
      }

      function moveCard(card, destination, restoreCardFocus = false) {
        const origin = arrangement.indexOf(card);
        if (origin < 0 || destination < 0 || destination >= arrangement.length || origin === destination) return;
        arrangement.splice(origin, 1);
        arrangement.splice(destination, 0, card);
        progress.rejected[index] = false;
        onSave();
        paintBoard();
        markFeedback();
        if (restoreCardFocus) board.querySelector(`[data-card="${card}"]`).focus({ preventScroll: true });
        announcement.textContent = `«${cards[card]}» на позиции ${destination + 1}.`;
      }

      function changeDropTarget(target) {
        dropTarget?.classList.remove("bench-drop-target");
        dropTarget = target;
        dropTarget?.classList.add("bench-drop-target");
      }

      form.addEventListener("click", event => {
        const control = event.target.closest("button");
        if (!control || control.getAttribute("aria-disabled") === "true") return;
        if (control.dataset.card) {
          selected = selected === control.dataset.card ? null : control.dataset.card;
          updateSelection();
        } else if (control.dataset.place !== undefined) {
          moveCard(selected, Number(control.dataset.place), true);
        } else if (control.dataset.move) {
          moveCard(selected, arrangement.indexOf(selected) + Number(control.dataset.move));
        }
      });
      board.addEventListener("keydown", event => {
        const card = event.target.closest("[data-card]");
        if (!card || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
        event.preventDefault();
        selected = card.dataset.card;
        const destination = arrangement.indexOf(selected) + (event.key === "ArrowLeft" ? -1 : 1);
        updateSelection();
        moveCard(selected, destination, true);
      });
      board.addEventListener("dragstart", event => {
        const card = event.target.closest("[data-card]");
        if (!card || !event.dataTransfer) return;
        dragged = card.dataset.card;
        selected = dragged;
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", dragged);
        updateSelection();
      });
      board.addEventListener("dragover", event => {
        const target = event.target.closest("[data-position]");
        if (!dragged || !target || !event.dataTransfer) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        if (dropTarget !== target) changeDropTarget(target);
      });
      board.addEventListener("dragleave", event => {
        if (dropTarget && !dropTarget.contains(event.relatedTarget)) changeDropTarget(null);
      });
      board.addEventListener("drop", event => {
        const target = event.target.closest("[data-position]");
        if (!dragged || !target) return;
        event.preventDefault();
        changeDropTarget(null);
        moveCard(dragged, Number(target.dataset.position), true);
        dragged = null;
      });
      board.addEventListener("dragend", () => {
        changeDropTarget(null);
        dragged = null;
      });
      form.addEventListener("submit", event => {
        event.preventDefault();
        progress.attempts[index] += 1;
        if (matchesAnswer(task, arrangement)) {
          progress.completed += 1;
          progress.review = true;
          progress.rejected[index] = false;
          onSave();
          paint(true);
        } else {
          progress.rejected[index] = true;
          onSave();
          markFeedback();
        }
      });

      paintBoard();
      markFeedback();
    }

    slot.hidden = false;
    paint();
  }

  window.PatchLoadBench = { initialProgress, mount, validProgress };
})();
