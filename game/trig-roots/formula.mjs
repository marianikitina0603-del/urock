const fractionPattern = /(?<numerator>\((?:[^()]|\([^()]*\))+\)|\d*arc(?:sin|cos|tg|ctg)\([^()]+\)|(?:sin|cos)(?: x)?|\d*(?:√\d+|sqrt\(\d+\))|\d*[πnxyk]|πn|\d+(?:[.,]\d+)?)[ \t]*\/[ \t]*(?<denominator>(?:sin|cos)(?: x)?|[xyk]|\d+)(?![\p{L}\d])/gu;

function fraction(numerator, denominator, original) {
  const box = document.createElement('span');
  box.className = 'fraction';
  box.setAttribute('role', 'math');
  box.setAttribute('aria-label', numerator + ' делить на ' + denominator);

  const top = document.createElement('span');
  top.className = 'fraction-numerator';
  renderFormula(top, numerator);

  const slash = document.createElement('span');
  slash.className = 'fraction-slash';
  slash.setAttribute('aria-hidden', 'true');
  slash.textContent = original.slice(numerator.length, original.length - denominator.length);

  const bottom = document.createElement('span');
  bottom.className = 'fraction-denominator';
  bottom.textContent = denominator;

  box.append(top, slash, bottom);
  return box;
}

export function renderFormula(element, source) {
  if (!source.includes('/')) {
    element.textContent = source;
    return;
  }
  const parts = [];
  let offset = 0;
  for (const match of source.matchAll(fractionPattern)) {
    const {index, groups: {numerator, denominator}} = match;
    parts.push(source.slice(offset, index), fraction(numerator, denominator, match[0]));
    offset = index + match[0].length;
  }
  element.replaceChildren(...parts, source.slice(offset));
}
