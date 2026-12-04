export function giftPhases(task) {
  return task ? ['solve', 'checked'] : ['closeBoxes', 'place', 'done'];
}

export function giftBoxes({ element, count, cells, hazelnut, caramel, closed }) {
  const visual = element('div', '', 'gift-boxes');
  for (let index = 0; index < count; index += 1) {
    const lid = closed && index < count - 1;
    const box = element('div', '', lid ? 'gift-box gift-lid' : 'gift-box');
    if (!lid && cells) {
      const insert = element('div', '', 'gift-insert');
      for (let slot = 0; slot < cells; slot += 1) {
        const filled = slot < hazelnut ? ' hazelnut' : slot < hazelnut + caramel ? ' caramel' : '';
        insert.append(element('span', '', 'gift-cell' + filled));
      }
      box.append(insert);
    } else {
      box.append(element('span', lid ? '' : 'Коробка ' + (index + 1), 'gift-box-label'));
    }
    visual.append(box);
  }
  return visual;
}

export function giftView({ order, task, state, element }) {
  const count = order.boxes;
  const cells = (state.used[0]?.doses[0] ?? 0) / count;
  const hazelnut = (state.used[1]?.doses[1] ?? 0) / count;
  const caramel = state.used[2]?.doses[0] ?? 0;
  const closed = state.phase === 'place' || state.phase === 'done';
  const visual = element('div', '', 'tool-visual gift-tools');
  visual.append(giftBoxes({ element, count, cells, hazelnut, caramel, closed }));
  let status = 'На столе шесть пустых коробок.';
  let action;
  let next;
  if (cells) status = 'В каждой коробке по ' + cells + ' ячеек.';
  if (hazelnut) status += ' В каждой по ' + hazelnut + ' конфеты с фундуком.';
  if (caramel) status += ' В каждой по ' + caramel + ' карамельные конфеты.';
  if (task && state.phase === 'checked') {
    const actions = [
      ['Установить вкладыши', state.doses[0] + ' ячеек'],
      ['Разложить конфеты с фундуком', state.doses[1] + ' шт.'],
      ['Разложить карамельные конфеты', state.doses[1] + ' шт.']
    ];
    action = actions[state.step].join(' · ');
    next = 'apply';
  } else if (state.phase === 'closeBoxes') {
    action = 'Закрыть пять коробок';
    next = { phase: 'place' };
  } else if (state.phase === 'place') {
    status = 'Пять коробок закрыты. Одна открыта, чтобы показать набор на витрине.';
    action = 'На витрину';
    next = { phase: 'done', screen: 'hall' };
  } else if (state.phase === 'done') {
    status = 'Подарочные наборы уже на витрине.';
  }
  return { visual, status, action, next };
}
