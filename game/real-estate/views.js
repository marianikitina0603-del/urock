import { byId, cases, figures } from './bank.js';
import { reference } from './plans.js';
import { awardTitle, canOpen, clockRemaining, fieldsFor, money, nextCase, number, ready, stats } from './logic.js';
import { escapeHtml as e, renderPlan } from './svg.js';

const btn = (label, action, attrs = '', cls = 'button') => `<button type="button" class="${cls}" data-action="${action}" ${attrs}>${label}</button>`;
const anchor = (label, href, cls = 'button') => `<a class="${cls}" href="${href}">${label}</a>`;
const img = (asset, alt = '', cls = '') => `<img src="assets/${asset}.webp" alt="${e(alt)}" class="${cls}" loading="lazy">`;
const portrait = (asset, name) => asset ? img(asset, name, 'portrait') : `<span class="portrait initials" aria-hidden="true">${e(name.charAt(0))}</span>`;
const badge = (text, cls = '') => `<span class="badge ${cls}">${text}</span>`;
const checked = value => value ? 'checked' : '';
const disabled = value => value ? 'disabled' : '';
const xmlOptions = (options, value) => Object.entries(options).map(([id, label]) => `<option value="${e(id)}" ${value === id ? 'selected' : ''}>${e(label)}</option>`).join('');
const pageTitle = (title, lead = '', extra = '') => `<div class="page-title"><div><h1>${title}</h1>${lead ? `<p>${lead}</p>` : ''}</div>${extra}</div>`;
const openButton = (item, text = 'Открыть дело', cls = 'button primary') => btn(text, 'open', `data-id="${item.id}"`, cls);
const source = item => `<div class="source"><p>${e(item.listing)}</p><dl>${item.declared ? `<div><dt>${item.reserve ? 'В документах' : 'Заявлено'}</dt><dd>${e(item.declared)}</dd></div>` : ''}${item.price ? `<div><dt>Цена</dt><dd>${e(item.price)}</dd></div>` : ''}</dl><p class="note">${e(item.note)}</p></div>`;
const client = item => `<div class="client-box">${portrait(item.portrait, item.client)}<div><strong>${e(item.client)}</strong><blockquote>«${e(item.quote)}»</blockquote><p>${e(item.brief)}</p></div></div>`;

function caseStatus(state, item) {
  const job = state.jobs[item.id];
  if (job?.done) return badge('Заключение готово', 'good');
  if (job && canOpen(state, item.id)) return badge('В работе', 'active');
  const selected = (item.reserve ? state.settings.reserve : state.settings.main).includes(item.id);
  if (!selected) return badge('Вне урока');
  return canOpen(state, item.id) ? badge('Доступно', 'good') : badge('В очереди');
}
function caseAction(state, item) {
  if (canOpen(state, item.id)) return openButton(item, state.jobs[item.id]?.done ? 'Открыть заключение' : 'Открыть дело');
  const enrolled = state.settings.main.includes(item.id);
  return `<span class="muted">${enrolled ? 'Откроется после предыдущего дела' : 'Выбирается преподавателем'}</span>`;
}
function caseRows(state, ids) {
  return ids.length ? `<ol class="case-rows">${ids.map(id => {
    const item = byId[id];
    return `<li><div><strong>${e(item.title)}</strong><small>${e(item.client)}</small></div>${caseStatus(state, item)}${canOpen(state, id) ? openButton(item, 'Открыть', 'button compact') : ''}</li>`;
  }).join('')}</ol>` : `<p class="empty">Дела появятся здесь после настройки маршрута.</p>`;
}
function metrics(entries) {
  return `<dl class="metrics">${entries.map(([label, amount]) => `<div><dt>${label}</dt><dd>${amount}</dd></div>`).join('')}</dl>`;
}

export function office(state) {
  const report = stats(state);
  const next = nextCase(state);
  const ongoing = state.current && !state.jobs[state.current]?.done && canOpen(state, state.current) ? state.current : next;
  const completedMain = state.settings.main.length - report.remaining;
  const end = state.settings.main.length > 0 && !report.remaining;
  const planned = state.settings.main.reduce((total, id) => total + byId[id].minutes, 0);
  let message = 'Заявка на экспертизу уже на столе. Сверьте объявление с планом и решите, что посоветовать клиенту.';
  if (end) message = 'Все основные заключения отправлены. В отчёте собраны расчёты и темы для обсуждения.';
  if (ongoing && state.jobs[ongoing]?.planOpen) message = 'Чертёж и черновик сохранены. Можно вернуться к расчётам с того же места.';
  return `<section class="hero"><div class="hero-inner"><p class="eyebrow">АГЕНТСТВО НЕДВИЖИМОСТИ</p><h1>Квадратный<br>метр</h1><p>${message}</p><div class="actions">
    ${ongoing ? openButton(byId[ongoing], state.jobs[ongoing] ? 'Продолжить экспертизу' : 'Принять заявку') : anchor(end ? 'Открыть итоговый отчёт' : 'Настроить занятие', end ? '#report' : '#teacher', 'button primary')}
    ${anchor('Открыть каталог', '#catalog', 'button hero-secondary')}</div></div></section>
    <section class="panel profile"><div><div class="eyebrow">КАБИНЕТ ЭКСПЕРТА</div><h2>${e(awardTitle(report.completed.length))}</h2><label class="name-field">Имя эксперта<input id="expert-name" maxlength="60" autocomplete="off" placeholder="Введите имя" value="${e(state.name)}"></label></div>
      ${metrics([['Заключения', report.completed.length], ['Основных осталось', report.remaining], ['Ваш гонорар', money(report.fee)], ['Экономия клиентов', money(report.savings)]])}</section>
    <div class="office-grid"><section class="panel routes"><div class="section-top"><div><h2>Маршрут занятия</h2><p>${completedMain} из ${state.settings.main.length} основных дел · около ${planned} мин на экспертизу</p></div>${anchor('Отчёт', '#report', 'button compact')}</div>
      <progress value="${completedMain}" max="${state.settings.main.length || 1}" aria-label="Прогресс основных дел"></progress>
      ${caseRows(state, state.settings.main)}${state.settings.timed ? `<div class="actions">${timerButtons(state)}</div>` : ''}</section>
    <aside class="office-news"><section class="panel visitor"><div class="section-top">${portrait('bayun', 'Баюн в очках')}<div><h2>Баюн</h2><p>Владелец агентства</p></div></div><blockquote>«Я умею чуять выгодную сделку. А хорошие обмеры всё равно важнее».</blockquote></section>
    <section class="panel visitor"><div class="section-top">${portrait('alice', 'Алиса')}<div><h2>Алиса</h2><p>Журналистка</p></div></div><blockquote>${report.discrepancies ? '«В редакцию уже пришли исправленные цифры. С планом спорить трудно».' : '«Иногда подозрительно круглые цифры стоит проверить рулеткой».'}</blockquote>${anchor('Посмотреть срочные заявки', '#urgent', 'text-link')}</section></aside></div>
    ${report.completed.length ? `<section class="panel routes finished"><h2>Завершённые дела</h2>${caseRows(state, report.completed.map(item => item.id))}</section>` : ''}`;
}

export function catalog(state, category) {
  return pageTitle('Каталог недвижимости', 'Объявления и документы, которые ждут независимой проверки.') +
    `<div class="tabs" aria-label="Категории недвижимости">${['Жилая недвижимость', 'Земельные участки'].map(name => btn(name, 'category', `data-category="${name}" aria-pressed="${category === name}"`, 'tab')).join('')}</div>` +
    `<div class="listing-grid">${cases.filter(item => item.category === category).map(item => `<article class="panel listing-card">${img(item.asset)}<div class="listing-body">
      <div class="section-top"><small>${e(item.address)}</small>${caseStatus(state, item)}</div><h2>${e(item.title)}</h2><p>${e(item.listing)}</p>
      <dl class="listing-facts"><div><dt>Заявлено</dt><dd>${e(item.declared)}</dd></div><div><dt>Цена</dt><dd>${e(item.price)}</dd></div></dl>
      <div class="listing-foot"><span>${e(item.client)}</span>${caseAction(state, item)}</div></div></article>`).join('')}</div>`;
}

export function clients(state) {
  const ids = [...new Set([...state.settings.main, ...state.settings.reserve, ...stats(state).completed.map(item => item.id)])];
  return pageTitle('Заявки клиентов', 'Требования клиентов влияют на рекомендацию в экспертном заключении.') +
    (ids.length ? `<div class="client-grid">${ids.map(id => { const item = byId[id]; return `<article class="panel client-card"><div class="section-top"><h2>${e(item.title)}</h2>${caseStatus(state, item)}</div>${client(item)}<div class="actions">${caseAction(state, item)}</div></article>`; }).join('')}</div>` : `<p class="panel empty">Преподаватель ещё не выбрал заявки для этого занятия.</p>`);
}

export function urgent(state) {
  return pageTitle('Срочные заявки', 'Дополнительные экспертизы. Их можно открыть в любом порядке.') +
    `<div class="client-grid">${cases.filter(item => item.reserve).map(item => `<article class="panel urgent-card${item.secret ? ' secret' : ''}"><div class="section-top"><small>Дело ${item.id.slice(1).padStart(2, '0')}${item.secret ? ' · КОНФИДЕНЦИАЛЬНО' : ''}</small>${caseStatus(state, item)}</div><h2>${e(item.title)}</h2><p>${e(item.brief)}</p><p class="muted">${e(item.client)} · гонорар ${money(item.fee)}</p><div class="actions">${caseAction(state, item)}</div></article>`).join('')}</div>`;
}

function renderField(field, job) {
  const { id, label, options, unit, units } = field;
  const value = job.answers[id] ?? '';
  const status = job.checked[id];
  const isLocked = job.done || status === true;
  const statusClass = status === true ? 'correct' : status === false ? 'incorrect' : '';
  const aria = `aria-describedby="feedback-${id}" aria-invalid="${status === false}"`;
  let control;
  if (options) {
    control = `<select id="answer-${id}" data-answer="${id}" ${aria} ${disabled(isLocked)}><option value="">Выберите ответ</option>${xmlOptions(options, value)}</select>`;
  } else {
    const unitsHtml = units ? `<select class="unit-picker" aria-label="Единица для поля ${e(label)}" data-unit="${id}" ${disabled(isLocked)}><option value="">Ед.</option>${xmlOptions(Object.fromEntries(units.map(u => [u, u])), job.units[id])}</select>` : `<span class="unit">${e(unit)}</span>`;
    control = `<div class="input-wrap"><input id="answer-${id}" type="text" inputmode="${units ? 'text' : 'decimal'}" maxlength="45" autocomplete="off" data-answer="${id}" value="${e(value)}" ${aria} ${isLocked ? 'readonly' : ''}>${unitsHtml}</div>`;
  }
  let feedback = '';
  if (status === true) feedback = '✓ Верно';
  if (status === false) feedback = units && job.units[id] !== unit ? 'Проверьте единицу, которую требует это поле.' : e(field.feedback);
  return `<div class="answer ${statusClass}"><label for="answer-${id}">${e(label)}</label>${control}<small id="feedback-${id}" class="feedback" ${feedback ? '' : 'hidden'}>${feedback}</small></div>`;
}

function geometryField(item, job) {
  if (!item.shapes) return '';
  const verified = job.checked.shapes;
  return `<fieldset class="shapes ${verified === false ? 'incorrect' : ''}"><legend>Геометрические фигуры</legend><p class="muted">Отметьте типы фигур, прямо использованные для описания помещений, участка и закреплённых зон.</p><div>${figures.map(figure => `<label><input type="checkbox" data-shape="${figure}" ${checked(job.shapes.includes(figure))} ${disabled(verified === true || job.done)}> ${figure}</label>`).join('')}</div>
    ${verified === true ? '<small class="good-text">✓ Верно</small>' : verified === false ? '<small class="bad-text">Сверьте контуры с условием. Вспомогательные построения могут содержать дополнительные фигуры.</small>' : ''}</fieldset>`;
}

function planBlock(state, item, job, zoom) {
  const guides = job.guides && (state.settings.maxHints >= 2 || job.done);
  return `<article class="panel plan-panel"><div class="section-top"><h2>План объекта</h2><span class="badge">${item.id === 'r4' ? '1 : 500' : item.id === 'r5' ? 'Без масштаба' : 'В пропорции'}</span></div>
    ${job.planOpen || job.done ? `<div class="plan-tools"><div class="actions zoom">${btn('−', 'zoom-out', `aria-label="Уменьшить план" ${disabled(zoom === 1)}`, 'button compact')}<output aria-label="Масштаб просмотра">${Math.round(zoom * 100)}%</output>${btn('+', 'zoom-in', `aria-label="Увеличить план" ${disabled(zoom === 2.5)}`, 'button compact')}${zoom > 1 ? btn('Сбросить', 'zoom-reset', '', 'button compact') : ''}</div>
      ${item.plan.guides.length && (state.settings.maxHints >= 2 || job.done) ? btn(guides ? 'Скрыть построение' : 'Показать построение', 'guides', `aria-pressed="${guides}"`) : ''}</div>
      <div class="plan-scroll" tabindex="0" aria-label="Прокручиваемая область плана"><div class="plan-paper" style="width:max(${zoom * 100}%, ${zoom * 401}px)">${renderPlan(item.plan, { guides, selected: job.answers.line, locked: job.checked.line === true || job.done })}</div></div>
      ${item.plan.legend ? `<p class="muted plan-legend">${e(item.plan.legend)}</p>` : ''}` : `<div class="plan-closed"><span class="blueprint-mark" aria-hidden="true">⌑</span><p>Откройте чертёж, чтобы сверить границы и размеры.</p>${btn('Открыть план', 'view-plan', '', 'button primary')}</div>`}
    </article>`;
}

function conclusion(item, job) {
  const verdict = item.fields.find(field => field.id === 'verdict');
  const delta = item.fields.find(field => field.id === 'delta');
  const keys = new Set(['total', 'loss', 'free', 'height', 'half', 'line', 'percent', 'cost', 'rate', 'fit', 'best', 'left']);
  const results = item.fields.filter(field => keys.has(field.id));
  const active = ready(item, job);
  return `<section class="panel conclusion"><h2>Экспертное заключение</h2>${job.done ? `<div class="outcome" role="status"><strong>Заключение отправлено</strong><p>${e(item.outcome)}</p>${metrics([['Гонорар', money(item.fee)], ['Экономия клиента', money(item.savings || 0)]])}</div>` : ''}
    ${job.done ? `<dl class="summary-lines">${results.map(field => `<div><dt>${e(field.label)}</dt><dd>${field.options ? e(field.options[job.answers[field.id]]) : `${number.format(field.value)} ${field.unit}`}</dd></div>`).join('')}
    ${verdict ? `<div><dt>Вердикт</dt><dd>${e(verdict.options[job.answers.verdict])}${delta.value ? ` · ${number.format(delta.value)} ${delta.unit}` : ''}</dd></div>` : ''}</dl>` : ''}
    ${job.done ? (job.note ? `<p class="saved-note">${e(job.note)}</p>` : '') : `<label>Комментарий к заключению <small class="muted">(по желанию)</small><textarea rows="2" maxlength="650" id="case-note" placeholder="Какие расчёты обосновывают рекомендацию?">${e(job.note)}</textarea></label>
    <div class="actions">${btn('Отправить заключение', 'finish', disabled(!active), 'button primary')}${active ? '' : '<small class="muted">Проверьте и подтвердите все ответы.</small>'}</div>`}</section>`;
}

export function desk(state, item, job, zoom, feedback) {
  if (!item) return pageTitle('Рабочий стол') + `<div class="panel empty">${state.settings.main.length ? 'Все основные дела завершены.' : 'Сначала выберите заявку.'} <div class="actions">${anchor('Срочные заявки', '#urgent')}${anchor('Отчёт', '#report')}</div></div>`;
  const known = fieldsFor(item).filter(field => job.checked[field.id] === true).length;
  const next = nextCase(state);
  const options = job.done ? `${state.settings.solutions ? btn('Посмотреть решение', 'solution', `data-id="${item.id}"`) : ''}${next ? openButton(byId[next], 'Следующее дело') : anchor('Перейти к отчёту', '#report', 'button primary')}` : '';
  return `${pageTitle(e(item.title), item.secret ? 'Дело под грифом «Конфиденциально»' : e(item.address || 'Срочная экспертиза'), `<div class="actions">${btn('Формулы', 'reference')}${options}</div>`)}
  <div class="desk-grid"><div class="desk-left">${planBlock(state, item, job, zoom)}<section class="panel detail-panel"><h2>${item.reserve ? 'Исходные документы' : 'Объявление'}</h2>${source(item)}</section><section class="panel detail-panel"><h2>Заявка клиента</h2>${client(item)}</section></div>
  <div class="desk-right"><section class="panel work"><div class="section-top"><h2>Проверка расчётов</h2>${badge(`${known} / ${fieldsFor(item).length}`, 'good')}</div>
    ${job.planOpen && !job.done ? `<div class="actions desk-tools">${state.settings.maxHints ? btn('Подсказки', 'jump-hints', '', 'button compact') : ''}${btn('Черновик', 'jump-scratch', '', 'button compact')}</div>` : ''}
    ${job.planOpen || job.done ? `${geometryField(item, job)}${item.groups.map(group => `<fieldset class="answer-group"><legend>${e(group.title)}</legend><div class="answer-grid">${group.fields.map(field => renderField(field, job)).join('')}</div></fieldset>`).join('')}
      ${job.done ? '' : `<div class="actions check-controls">${btn('Проверить ответы', 'check', '', 'button primary')}<p role="status" id="feedback-summary">${e(feedback)}</p></div>`}` : '<p class="muted">Откройте план объекта, чтобы начать расчёты.</p>'}</section>
    ${!job.done && job.planOpen ? support(state, item, job) : ''}${conclusion(item, job)}</div></div>`;
}

function support(state, item, job) {
  const max = state.settings.maxHints;
  const levels = ['Формула', 'Чертёж', 'Алгоритм'];
  return `<section class="panel support"><div class="section-top"><h2>Подсказки</h2><small>${job.hints.length} использовано</small></div>
    ${max ? `<div class="actions hint-buttons">${levels.slice(0, max).map((label, index) => btn(`${index + 1}. ${label}`, 'hint', `data-level="${index + 1}"`, 'button compact')).join('')}</div>
      ${job.hints.filter(level => level <= max).sort().map(level => `<details class="help" data-hint="${level}" open><summary>${levels[level - 1]}</summary><p>${e(item.hints[level - 1])}</p></details>`).join('')}` : '<p class="muted">Подсказки отключены преподавателем.</p>'}
    <details class="scratch"${job.scratch ? ' open' : ''}><summary>Черновик</summary><label class="sr-only" for="scratch">Записи черновика</label><textarea rows="4" id="scratch" maxlength="5000" placeholder="Запишите вычисления или способ разбиения">${e(job.scratch)}</textarea></details></section>`;
}

export function referenceBody() {
  return `<div class="formula-grid">${reference.map(item => `<article class="panel formula"><h2>${item.title}</h2><div class="mini-plan">${renderPlan(item.plan, { compact: true })}</div><p class="formula-value">${item.formula}</p><p>${item.meaning}</p><p class="muted">${item.example}</p></article>`).join('')}</div>
  <div class="formula-topics"><article class="panel formula"><h2>Составные фигуры</h2><p>Разбиение: разделите фигуру на неперекрывающиеся части и сложите площади.</p><p>Дополнение: достройте удобную фигуру и вычтите добавленные части.</p><p class="muted">Пример: прямоугольник 11 × 7 м с выемкой 3 × 2 м имеет площадь 77 − 6 = 71 м².</p></article>
  <article class="panel formula"><h2>Единицы площади</h2><table><thead><tr><th>Единица</th><th>В квадратных метрах</th></tr></thead><tbody><tr><td>1 м²</td><td>1 м²</td></tr><tr><td>1 сотка</td><td>100 м²</td></tr><tr><td>1 гектар</td><td>10 000 м²</td></tr></tbody></table><p>1 га = 100 соток. Пример: 350 м² = 3,5 сотки = 0,035 га.</p></article>
  <article class="panel formula"><h2>Масштаб</h2><p>При масштабе 1 : k один сантиметр плана соответствует k сантиметрам на местности. Когда длины выражены в одной единице, площадь меняется в k² раз.</p><p class="muted">При 1 : 200 сторона 3 см соответствует 6 м, а площадь квадрата с этой стороной — 36 м².</p></article></div>`;
}
export function referencePage() {
  return pageTitle('Справочник эксперта', 'Формулы, обозначения и примеры для работы с планом.', anchor('На рабочий стол', '#desk')) + referenceBody();
}

export function reportPage(state, heading = true) {
  const report = stats(state);
  const remaining = report.remaining;
  const summary = !state.settings.main.length ? 'Основные дела для этого занятия не выбраны.' : remaining ? `В маршруте осталось ${remaining} из ${state.settings.main.length} основных дел.` : 'Маршрут завершён. Срочные дела можно продолжить в любое время.';
  return `${heading ? pageTitle('Отчёт эксперта', e(state.name.trim() || 'Без имени') + ' · ' + summary, btn('Скачать отчёт CSV', 'export', '', 'button primary')) : ''}
  <section class="panel report-metrics">${metrics([['Проверено объектов', report.completed.length], ['Правильных ответов', report.correct], ['Верно с первой проверки', report.first], ['Попыток проверки', report.attempts], ['Подсказок', report.hints], ['Выявлено расхождений', report.discrepancies], ['Гонорар', money(report.fee)], ['Экономия клиентов', money(report.savings)], ['Резервных дел', report.reserves]])}</section>
  <section class="panel routes"><h2>Практика по итогам проверок</h2>${report.topics.length ? `<ul class="topic-list">${report.topics.map(([topic, count]) => `<li>${e(topic)} ${badge(`Ошибок: ${count}`)}</li>`).join('')}</ul>` : '<p class="muted">В проверенных ответах пока нет ошибок.</p>'}</section>
  <section class="panel routes"><h2>Заключения</h2>${report.completed.length ? `<ul class="case-rows report-rows">${report.completed.map(item => `<li><div><strong>${e(item.title)}</strong><small>${e(item.outcome)}</small></div>${openButton(item, 'Заключение', 'button compact')}${heading && state.settings.solutions ? btn('Решение', 'solution', `data-id="${item.id}"`, 'button compact') : ''}</li>`).join('')}</ul>` : '<p class="muted">Завершённые дела появятся здесь.</p>'}</section>`;
}

function timerButtons(state) {
  return `${state.clock.deadline && clockRemaining(state) > 0 ? btn('Пауза', 'timer-pause') : btn(clockRemaining(state) === 0 ? 'Начать отсчёт заново' : 'Запустить таймер', 'timer-start')}${state.clock.remaining !== null || state.clock.deadline ? btn('Сбросить таймер', 'timer-reset') : ''}`;
}

export function teacher(state) {
  const settings = state.settings;
  const picked = settings.main.map(id => byId[id]);
  const items = [...picked, ...cases.filter(item => !item.reserve && !settings.main.includes(item.id))];
  return `${pageTitle('Панель преподавателя', 'Маршрут, подсказки, решения и прогресс ученика.', btn('Скачать отчёт CSV', 'export', '', 'button primary'))}
    <div class="teacher-grid"><section class="panel routes"><h2>Основные дела</h2><p class="muted">Порядок отмеченных дел определяет очередь на рабочем столе. Дела можно менять во время занятия.</p>
      <ol class="settings-list">${items.map(item => { const i = settings.main.indexOf(item.id); return `<li><label><input type="checkbox" data-main="${item.id}" ${checked(i >= 0)}> ${e(item.title)} <small> · ${item.minutes} мин</small></label><div class="actions">${i >= 0 ? `${btn('↑', 'reorder', `data-id="${item.id}" data-offset="-1" aria-label="Выше: ${e(item.title)}" ${disabled(i === 0)}`, 'button compact')}${btn('↓', 'reorder', `data-id="${item.id}" data-offset="1" aria-label="Ниже: ${e(item.title)}" ${disabled(i === picked.length - 1)}`, 'button compact')}` : ''}${btn('Досье', 'solution', `data-id="${item.id}"`, 'button compact')}</div></li>`; }).join('')}</ol></section>
    <div><section class="panel routes"><h2>Настройки занятия</h2><div class="settings-controls">
      <label>Длительность, мин <input id="duration" type="number" min="1" max="240" step="1" value="${settings.minutes}"></label>
      <label><input type="checkbox" data-setting="timed" ${checked(settings.timed)}> Использовать таймер</label>
      ${settings.timed ? `<div class="actions">${timerButtons(state)}</div>` : ''}
      <label><input type="checkbox" data-setting="openAll" ${checked(settings.openAll)}> Открыть все выбранные основные дела сразу</label>
      <label>Доступные подсказки <select id="max-hints">${xmlOptions({ 0: 'Отключены', 1: 'Только формула', 2: 'Формула и чертёж', 3: 'Все три уровня' }, String(settings.maxHints))}</select></label>
      <label><input type="checkbox" data-setting="solutions" ${checked(settings.solutions)}> Показывать ученику решения завершённых дел</label>
    </div><div class="timing"><strong>Маршрут на 60 минут</strong><p>10 мин — введение и формулы<br>40 мин — экспертиза пяти объектов<br>10 мин — отчёт и обсуждение ошибок</p></div></section>
    <section class="panel routes"><h2>Резервные дела</h2><ul class="settings-list">${cases.filter(item => item.reserve).map(item => `<li><label><input type="checkbox" data-reserve="${item.id}" ${checked(settings.reserve.includes(item.id))}> ${e(item.title)}</label>${btn('Досье', 'solution', `data-id="${item.id}"`, 'button compact')}</li>`).join('')}</ul></section></div></div>
    <h2 class="teacher-progress">Прогресс ученика</h2>${reportPage(state, false)}
    <section class="panel routes"><h2>Новое занятие</h2><p class="muted">Можно очистить результаты с сохранением маршрута или восстановить исходные настройки.</p><div class="actions">${btn('Сбросить результаты', 'reset', '', 'button danger')}${btn('Сбросить все данные', 'reset-all', '', 'button danger')}</div></section>`;
}

export function solutionBody(item, teacherMode, job) {
  return `${teacherMode ? `<section class="solution-source"><h3>Исходные данные</h3>${source(item)}${client(item)}<div class="plan-paper">${renderPlan(item.plan, { guides: true, selected: job?.answers.line, locked: true })}</div></section>` : ''}
    <h3>Ход решения</h3><ol class="solution-steps">${item.solution.map(step => `<li>${e(step)}</li>`).join('')}</ol>
    ${teacherMode ? `<h3>Ответы для проверки</h3><dl class="summary-lines">${item.shapes ? `<div><dt>Фигуры</dt><dd>${e(item.shapes.join(', '))}</dd></div>` : ''}${item.fields.map(field => {
      const answer = field.options ? (Array.isArray(field.value) ? field.value : [field.value]).map(value => field.options[value]).join(' / ') : `${number.format(field.value)} ${field.unit}`;
      return `<div><dt>${e(field.label)}</dt><dd>${e(answer)}</dd></div>`;
    }).join('')}</dl>` : ''}<p class="outcome">${e(item.outcome)}</p>`;
}
