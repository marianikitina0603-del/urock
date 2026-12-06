import { taskById } from './bank.js';

export const progressKey = 'urock-sections-v2';
export const legacyKey = 'urock-sections-v1';
export const progressKinds = [
  ['explained', 'Разбор просмотрен'],
  ['predicted', 'Прогноз верен'],
  ['assisted', 'С подсказками'],
  ['independent', 'Самостоятельно'],
];

export function readProgress(current, legacy) {
  const records = {};
  const attempts = {};
  const previous = current || legacy || {};
  for (const id of Object.keys(taskById)) {
    const record = current?.records?.[id];
    if (record) {
      records[id] = Object.fromEntries([...progressKinds.map(([kind]) => kind), 'predictionRevealed']
        .filter(kind => record[kind] === true).map(kind => [kind, true]));
    }
    const draft = current?.attempts?.[id];
    const actions = current ? draft?.actions : legacy?.drafts?.[id];
    if (Array.isArray(actions) && actions.length) {
      attempts[id] = { actions: actions.slice(0, 100), assisted: !current || draft.assisted === true };
    } else if (draft?.assisted === true) {
      attempts[id] = { actions: [], assisted: true };
    }
  }
  const unclassified = current ? current.legacy : legacy?.completed;
  return {
    task: previous.task,
    mode: previous.mode,
    records,
    attempts,
    legacy: Array.isArray(unclassified) ? [...new Set(unclassified.filter(id => Object.hasOwn(taskById, id)))] : [],
  };
}

export function countProgress(progress) {
  return Object.fromEntries(progressKinds.map(([kind]) => [
    kind, Object.values(progress.records).filter(record => record[kind]).length,
  ]));
}

export function showConstructionHelp(progress, id) {
  progress.attempts[id] ||= { actions: [], assisted: false };
  progress.attempts[id].assisted = true;
}

export function recordExplanation(progress, id) {
  progress.records[id] ||= {};
  progress.records[id].explained = true;
  showConstructionHelp(progress, id);
}

export function recordPrediction(progress, id, correct) {
  progress.records[id] ||= {};
  const record = progress.records[id];
  const counted = correct && !record.predictionRevealed;
  if (counted) record.predicted = true;
  record.predictionRevealed = true;
  showConstructionHelp(progress, id);
  return counted;
}

export function saveConstruction(progress, id, actions, finished = false) {
  const attempt = progress.attempts[id] ||= { actions: [], assisted: false };
  attempt.actions = actions;
  if (!finished) return;
  const outcome = attempt.assisted ? 'assisted' : 'independent';
  progress.records[id] ||= {};
  progress.records[id][outcome] = true;
  return outcome;
}

export function resetConstruction(progress, id) {
  delete progress.attempts[id];
}
