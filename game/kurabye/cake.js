import { grams } from './chocolate.js';

export function cakePhases(task) {
  if (task?.id === 't2') return ['solve', 'checked', 'whisk'];
  return task ? ['solve', 'checked'] : ['stand', 'place', 'done'];
}

export function cakeShape(element, layers, cream, nuts, stand = false) {
  const shape = element('div', '', 'cake-shape');
  if (nuts) shape.append(element('div', '', 'cake-peanuts'));
  if (layers > 1) shape.append(element('div', '', 'cake-layer'));
  if (cream) shape.append(element('div', '', 'cake-cream'));
  if (layers > 0) shape.append(element('div', '', 'cake-layer'));
  if (stand) shape.append(element('div', '', 'cake-stand'));
  return shape;
}

export function cakeView({ order, task, state, element, product }) {
  const base = state.used.length >= 1;
  const cream = state.used.length >= 2;
  const nuts = state.used.length >= 3;
  const onStand = state.phase === 'place' || state.phase === 'done';
  const visual = element('div', '', 'tool-visual cake-tools');
  const prepared = !base ? 'Подготовленные ингредиенты коржей' : 'Два коржа на рабочем столе';
  let status = prepared + ' · белок ' + grams(order.whites) + ', сахар ' + grams(order.sugar) + '.';
  let action;
  let next;
  if (onStand) visual.append(product(order, state.used));
  else if (base) visual.append(cakeShape(element, 2, cream, nuts));
  else visual.append(element('div', 'Белок · ' + grams(order.whites), 'prep-vessel'),
    element('div', 'Сахар · ' + grams(order.sugar), 'prep-vessel'));
  if (task?.id === 't2') {
    const whipped = state.phase === 'whisk';
    visual.append(element('div', whipped ? 'Масло и сгущённое молоко' : 'Масло · ' + grams(order.butter), 'prep-vessel'));
    status += whipped ? ' В миске масло ' + grams(order.butter) + ' и сгущённое молоко ' + grams(state.doses[0]) + '.' :
      ' В миске масло ' + grams(order.butter) + '.';
    if (state.phase === 'checked') {
      action = 'Добавить сгущённое молоко · ' + grams(state.doses[0]);
      next = { phase: 'whisk' };
    } else if (whipped) {
      action = 'Взбить и прослоить коржи';
      next = 'apply';
    }
  } else if (task?.id === 't1' && state.phase === 'checked') {
    action = 'Приготовить два коржа';
    next = 'apply';
  } else if (task?.id === 't3') {
    status = 'Два коржа прослоены кремом. Осталось добавить ореховую отделку.';
    if (state.phase === 'checked') {
      action = 'Украсить арахисом · ' + grams(state.doses[0]);
      next = 'apply';
    }
  } else if (state.phase === 'stand') {
    status = 'Торт прослоен кремом и украшен арахисом.';
    action = 'Поставить торт на подставку';
    next = { phase: 'place' };
  } else if (state.phase === 'place') {
    status = 'Торт на подставке. Можно отнести его на витрину.';
    action = 'На витрину';
    next = { phase: 'done', screen: 'hall' };
  } else if (state.phase === 'done') {
    status = 'Торт «Полёт» уже на витрине.';
  }
  return { visual, status, action, next };
}
