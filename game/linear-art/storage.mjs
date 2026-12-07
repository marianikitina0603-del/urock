const PREFIX = 'urock.linear-art.v1.';
const transientProgress = new Map();
const taskKey = assignment => `task.${assignment.id}`;
export const progressStorageKey = assignment => PREFIX + taskKey(assignment);

export function read(key, fallback) {
  try {
    const data = localStorage.getItem(PREFIX + key);
    return data === null ? fallback : JSON.parse(data);
  } catch {
    return fallback;
  }
}

export function write(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function emptyProgress(assignment, reset = 0) {
  return { active: 0, reset, entries: assignment.lines.map(() =>
    ({ state: null, hints: 0, errors: 0, draft: ['', '', '', ''] })) };
}

export function readProgress(assignment) {
  const saved = transientProgress.get(assignment.id) ?? read(taskKey(assignment), null);
  if (!saved) return emptyProgress(assignment);
  const states = ['independent', 'hinted', 'shown'];
  return {
    reset: Number.isSafeInteger(saved?.reset) && saved.reset >= 0 ? saved.reset : 0,
    active: Number.isInteger(saved?.active) && saved.active >= 0 && saved.active < assignment.lines.length ? saved.active : 0,
    entries: assignment.lines.map((_, index) => {
      const row = saved?.entries?.[index];
      return {
        state: states.includes(row?.state) ? row.state : null,
        hints: Number.isInteger(row?.hints) ? Math.min(4, Math.max(0, row.hints)) : 0,
        errors: Number.isSafeInteger(row?.errors) && row.errors > 0 ? row.errors : 0,
        draft: Array.from({ length: 4 }, (_, field) => typeof row?.draft?.[field] === 'string' ? row.draft[field].slice(0, 64) : ''),
      };
    }),
  };
}

export function updateProgress(assignment, change) {
  const transaction = () => {
    const progress = readProgress(assignment);
    if (change(progress) === false) return { applied: false, saved: null };
    const saved = write(taskKey(assignment), progress);
    if (saved) transientProgress.delete(assignment.id);
    else transientProgress.set(assignment.id, progress);
    return { applied: true, saved };
  };
  // Serialize the read, change and write across tabs that share this assignment.
  if (globalThis.navigator?.locks) return navigator.locks.request(progressStorageKey(assignment), transaction);
  return Promise.resolve(transaction());
}

export function tally(progress) {
  const totals = { done: 0, independent: 0, hinted: 0, shown: 0, errors: 0, hints: 0 };
  for (const entry of progress.entries) {
    if (entry.state) {
      totals[entry.state]++;
      totals.done++;
    }
    totals.errors += entry.errors;
    totals.hints += entry.hints;
  }
  return totals;
}
