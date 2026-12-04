import { grams } from './chocolate.js';
import { giftBoxes } from './gifts.js';

export function reserveVisual(task, values, element) {
  const visual = element('div', '', 'tool-visual reserve-tools');
  const add = (title, amount, style = 'prep-vessel') => {
    const item = element('div', title, style);
    item.append(element('strong', amount));
    visual.append(item);
  };
  if (task.id === 'r4') {
    const boxes = 5;
    const perBox = (values[0] - 1) / boxes;
    visual.append(giftBoxes({ element, count: boxes, cells: perBox, hazelnut: perBox, caramel: 0, closed: false }));
    const saucer = element('div', 'Блюдце · 1 пробная конфета', 'prep-vessel');
    saucer.append(element('span', '', 'gift-cell hazelnut sample-candy'));
    visual.append(saucer);
  } else if (task.id === 'r3') {
    for (const [index, label] of task.output.labels.entries()) add(label, grams(values[index]), 'chocolate-doser dark');
    add('Дегустационная форма', grams(values.reduce((sum, value) => sum + value, 0)), 'chocolate-mold');
  } else if (task.id === 'r5') {
    add('Масло', grams(task.portions[0]));
    add('Сгущённое молоко', grams(task.portions[1]));
  } else if (task.id === 'r2') {
    add('Базовый рецепт · 16 печений', grams(values[0]));
    add('Весы · масло на 14 печений', grams(values[1]));
  } else {
    for (const [index, label] of task.output.labels.entries()) add(label + ' · мука', grams(values[index]));
  }
  return visual;
}
