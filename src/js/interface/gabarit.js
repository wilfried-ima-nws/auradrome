/** Seul endroit du site qui écrit du HTML. Chaque valeur insérée est échappée : une donnée ne devient jamais du code. */
class Fragment {
  constructor(source) {
    this.source = source;
  }
}
const escapeText = s => String(s).replace(/[&<>"'`]/g, c => '&#' + c.charCodeAt(0) + ';');
function encode(value) {
  if (value instanceof Fragment) return value.source;
  if (Array.isArray(value)) return value.map(encode).join('');
  return value === null || value === undefined || value === false ? '' : escapeText(value);
}
const html = (parts, ...values) => new Fragment(parts.reduce((out, part, i) => out + encode(values[i - 1]) + part));

/** Trusted Types : le navigateur refuse tout HTML qui ne passe pas par ici */
const policy = window.trustedTypes?.createPolicy('aura', { createHTML: s => s }) ?? { createHTML: s => s };
const rendered = new WeakMap();
function setHTML(element, content) {
  const source = encode(content);
  if (rendered.get(element) === source) return; // rien de neuf : ni recalcul, ni image rechargée
  rendered.set(element, source);
  const focused = element.contains(document.activeElement) && document.activeElement.dataset.action;
  element.innerHTML = policy.createHTML(source);
  if (focused) [...element.querySelectorAll('[data-action]')].find(e => e.dataset.action === focused)?.focus();
}
