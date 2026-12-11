const prefix = 'urock.find-the-unknown.v1';
export function readStore(key, fallback) {
  try { return JSON.parse(localStorage.getItem(prefix + '.' + key)) ?? fallback; }
  catch { return fallback; }
}
export function writeStore(key, value) {
  try { localStorage.setItem(prefix + '.' + key, JSON.stringify(value)); return true; }
  catch { return false; }
}

export function withSessionLock(update) {
  return navigator.locks?.request(prefix + '.session', update) ?? Promise.resolve().then(update);
}

export function seeded(seed) {
  let state = 2166136261;
  for (const symbol of String(seed)) state = Math.imul(state ^ symbol.codePointAt(0), 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let x = Math.imul(state ^ (state >>> 15), state | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(items, random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

const familyOf = task => `${task.origin}/${task.meta.group || `${task.number}.${task.prototype}`}`;
const signature = task => JSON.stringify([task.text.replace(/<style[\s\S]*?<\/style>/gi, '')
  .replace(/\balt="[^"]*"|\bloading="[^"]*"|\bdecoding="[^"]*"/gi, '').replace(/\s+/g, ' ').trim(),
  [...new Set(task.assets || [])].sort()]);
const historyKey = task => `${task.origin}/${task.id}`;

export function selectTasks(pool, config, history, target = config.count) {
  const recent = new Set(history.filter(row => row.result === 'solved'
    && Date.parse(row.date) >= Date.now() - 30 * 86400000).map(historyKey));
  const active = pool.filter(task => config.numbers.includes(task.number) && config.levels.includes(task.meta.level)
    && (!task.revision || task.meta.status === 'checked' || config.allowUnverified)
    && (!config.skills?.length || task.meta.skills.some(skill => config.skills.includes(skill))));
  const randomized = shuffle(active, seeded(config.seed + '/tasks'));
  const usedIds = new Set(), usedText = new Set(), usedFamilies = new Set();
  const numbers = new Map(), skills = new Map(), chosen = [];
  const add = task => {
    chosen.push(task);
    usedIds.add(historyKey(task));
    usedText.add(signature(task));
    usedFamilies.add(familyOf(task));
    numbers.set(task.number, (numbers.get(task.number) || 0) + 1);
    task.meta.skills.forEach(skill => skills.set(skill, (skills.get(skill) || 0) + 1));
  };
  if (config.mode === 'manual') {
    const conflicts = [];
    for (const id of config.manual) {
      const task = active.find(item => item.id === id);
      if (!task || usedFamilies.has(familyOf(task)) || usedText.has(signature(task))) conflicts.push(id);
      else add(task);
    }
    return {chosen, conflicts, available: chosen.length};
  }

  const prefer = task => {
    const recentPenalty = config.avoid && recent.has(historyKey(task)) ? 100 : 0;
    const numberPenalty = (numbers.get(task.number) || 0) * (config.mode === 'mixed' ? 8 : 3);
    const skillPenalty = Math.max(0, ...task.meta.skills.map(skill => skills.get(skill) || 0));
    return recentPenalty + numberPenalty + skillPenalty * 2;
  };
  while (chosen.length < target) {
    let candidate = null;
    let cost = Infinity;
    for (const task of randomized) {
      if (usedIds.has(historyKey(task)) || usedFamilies.has(familyOf(task)) || usedText.has(signature(task))) continue;
      const penalty = prefer(task);
      if (penalty < cost) {
        candidate = task;
        cost = penalty;
        if (!cost) break;
      }
    }
    if (!candidate) break;
    add(candidate);
  }
  return {chosen, conflicts: [], available: chosen.length};
}

export function placeTasks(location, chosen, config) {
  const random = seeded(config.seed + '/scene/' + location.id);
  const all = shuffle(location.caches, random);
  const weight = level => config.search === 'easy' ? 4 - level : config.search === 'hard' ? level + 0.3 : 1;
  const ranked = all.map(cache => ({cache, order: random() ** (1 / weight(cache.difficulty))}))
    .sort((a, b) => b.order - a.order).map(item => item.cache);
  return Object.fromEntries(chosen.map((task, i) => [ranked[i].id, task]));
}

export function createSession(location, chosen, config) {
  return {
    id: crypto.randomUUID(), started: new Date().toISOString(), config,
    placements: placeTasks(location, chosen, config), objects: {}, findings: {}, math: {},
    attempts: {}, hints: 0, teacherOpened: 0, searchMs: 0, mathMs: 0, elapsedMs: 0, ended: null
  };
}

export function historyRows(session) {
  return Object.entries(session.placements).map(([cache, task]) => {
    const result = session.findings[cache]?.result;
    return {sessionId: session.id, id: task.id, origin: task.origin, revision: task.revision,
      number: task.number, prototype: task.prototype, topic: task.topic, class: task.class, subject: task.subject,
      source: task.source, level: task.meta.level, skills: task.meta.skills,
      date: session.started, attempts: (session.attempts[cache] || []).length,
      wrong: (session.attempts[cache] || []).filter(entry => entry.correct === false).length,
      firstTry: Boolean(session.attempts[cache]?.[0]?.correct),
      result: result || (session.findings[cache] ? 'found' : 'hidden'), seconds: Math.round((session.math[cache] || 0) / 1000),
      location: session.config.location, cache};
  });
}

export function updateHistory(session) {
  const previous = readStore('history', []).filter(row => row.sessionId !== session.id);
  writeStore('history', [...previous, ...historyRows(session)].slice(-2400));
}
