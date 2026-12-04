const number = new Intl.NumberFormat('ru-RU');

export function grams(value) {
  return number.format(value) + ' г';
}

export function chocolatePhases(task) {
  if (!task) return ['set', 'unmold', 'place', 'done'];
  if (task.output.action === 'salt') return ['solve', 'checked', 'saltedLarge'];
  return ['solve', 'checked', 'dosed', 'mixed'];
}

export function chocolateView({ order, task, state, element, product }) {
  const visual = element('div', '', 'tool-visual chocolate-tools');
  const append = (parent, classes, title, caption) => {
    const item = element('div', '', classes);
    item.append(element('strong', title), element('span', caption));
    parent.append(item);
    return item;
  };
  if (state.step > 0) {
    const trial = state.used[0].doses.reduce((sum, dose) => sum + dose, 0);
    const sample = append(visual, 'chocolate-trial', 'Шоколад на пробу', grams(trial));
    const dish = element('div', '', 'chocolate-trial-dish');
    const picture = element('img');
    picture.alt = '';
    picture.addEventListener('load', () => dish.replaceChildren(picture), { once: true });
    picture.src = 'assets/chocolate-sample.webp';
    sample.prepend(dish);
  }

  const salt = task?.output.action === 'salt';
  const baseMilk = task?.output.action === 'batch' ? order.preparedMilk : 0;
  let status;
  let action;
  let next;
  if (task && !salt) {
    const delivered = state.phase === 'dosed' || state.phase === 'mixed';
    const [dark, milk] = delivered ? state.doses : [0, 0];
    const total = dark + milk + baseMilk;
    const caption = state.phase === 'mixed' ? 'Готовая смесь' : 'В ёмкости';
    const vat = append(visual, 'chocolate-vat', caption, grams(total));
    const fill = element('div', '', 'chocolate-fill');
    fill.style.setProperty('--level', Math.min(100, total / 2) + '%');
    vat.prepend(fill);
    if (state.phase !== 'mixed') {
      append(visual, 'chocolate-doser dark', 'Тёмный', grams(dark));
      append(visual, 'chocolate-doser milk', 'Молочный', grams(milk));
    }
    const detail = dark + milk ? `Тёмный — ${grams(dark)}, молочный — ${grams(milk + baseMilk)}.` :
      baseMilk ? `В ёмкости уже ${grams(baseMilk)} молочного шоколада.` : 'Ёмкость для пробы пуста.';
    switch (state.phase) {
      case 'solve':
        status = detail + ' Рассчитай дозы для двух каналов.';
        break;
      case 'checked':
        status = detail + ' Дозаторы готовы.';
        action = 'Подать шоколад';
        next = { phase: 'dosed' };
        break;
      case 'dosed':
        status = detail;
        action = 'Перемешать шоколад';
        next = { phase: 'mixed' };
        break;
      case 'mixed':
        status = 'Смесь готова · ' + grams(total) + '.';
        action = task.output.action === 'trial' ? 'Налить в круглую форму' : 'Разлить по двум формам';
        next = 'apply';
        break;
    }
  } else {
    if (state.phase === 'place' || state.phase === 'done') {
      visual.classList.add('chocolate-ready');
      const finished = element('div', '', 'chocolate-finished');
      finished.append(product(order), element('strong', 'Плитки для витрины'));
      visual.append(finished);
    } else {
      const shown = salt ? (state.phase === 'saltedLarge' ? [state.doses[0], null] : []) : state.used[2].doses;
      for (const [index, mass] of order.molds.entries()) {
        const amount = shown[index];
        const className = 'chocolate-mold' + (amount ? ' salted' : '') + (index ? ' small-mold' : '');
        append(visual, className, index ? 'Малая форма' : 'Большая форма', grams(mass) +
          (amount ? ' · соль ' + grams(amount) : ''));
      }
    }
    switch (state.phase) {
      case 'solve':
        status = 'В формах ' + order.molds.map(grams).join(' и ') + ' шоколада. Распредели соль.';
        break;
      case 'checked':
        status = 'Дозы проверены. Начни с большой формы.';
        action = 'Посыпать большую форму · ' + grams(state.doses[0]);
        next = { phase: 'saltedLarge' };
        break;
      case 'saltedLarge':
        status = 'На большой форме ' + grams(state.doses[0]) + ' соли.';
        action = 'Посыпать малую форму · ' + grams(state.doses[1]);
        next = 'apply';
        break;
      case 'set':
        status = 'Обе формы посыпаны. Шоколад готов к застыванию.';
        action = 'Дать застыть';
        next = { phase: 'unmold' };
        visual.classList.add('liquid-chocolate');
        break;
      case 'unmold':
        status = 'Шоколад застыл.';
        action = 'Вынуть из форм';
        next = { phase: 'place' };
        break;
      case 'place':
        status = 'Две плитки готовы. Шоколад на пробу остаётся на рабочем столе.';
        action = 'На витрину';
        next = { phase: 'done', screen: 'hall' };
        break;
      case 'done':
        status = 'Шоколад уже на витрине.';
        break;
    }
  }
  return { visual, status, action, next };
}
