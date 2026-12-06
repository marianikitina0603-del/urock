import { models } from './geometry.js';

export function readTeachingLink(params) {
  const points = params.get('points');
  if (params.get('mode') !== 'teacher' || points === null) return null;
  const modelId = params.get('model');
  if (!Object.hasOwn(models, modelId)) return { invalid: true };
  const raw = points.split(',');
  if (raw.length !== 3) return { invalid: true };
  const model = models[modelId];
  const specs = [];
  for (const part of raw) {
    const match = /^([^:]+):(\d{1,3})$/.exec(part);
    if (!match || !Object.hasOwn(model.edgeById, match[1]) || Number(match[2]) > 100) return { invalid: true };
    specs.push([match[1], Number(match[2]) / 100]);
  }
  return { modelId, specs };
}

export function taskLink(address, taskId, mode, teaching) {
  const result = new URL(address);
  result.search = '';
  result.hash = '';
  result.searchParams.set('task', taskId);
  result.searchParams.set('mode', mode);
  if (mode === 'teacher' && teaching) {
    result.searchParams.set('model', teaching.modelId);
    result.searchParams.set('points', teaching.specs.map(([edge, t]) => edge + ':' + Math.round(t * 100)).join(','));
  }
  return result.href;
}
