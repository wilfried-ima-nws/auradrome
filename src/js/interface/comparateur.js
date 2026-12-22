/** Comparateur : deux produits côte à côte sur le même plateau */
function initComparison() {
  for (const id of ['compare-left', 'compare-right'])
    setHTML(
      $(id),
      Object.entries(CATALOG).map(([id, p]) => html`<option value="${id}">${p.name}</option>`),
    );
  $('compare-right').value = 'speaker';
}
function compareView() {
  const { w, h } = stageSize();
  return { pos: V(0, 1.3, 9.2 * clamp(2.15 / (w / h), 0.92, 2.6)), target: V(0, 0.05, 0) };
}
function mountCompare() {
  for (const k in products) products[k].group.visible = false;
  for (const k in contexts) if (contexts[k]) contexts[k].visible = false;
  setAmbianceScene(state.ambiance);
  const place = (slot, x) => {
    const P = product($('compare-' + slot).value, slot);
    const cfg = { ...liveCfg(), addon: false, xray: false };
    if (P.key !== configKey(cfg)) {
      applyConfig(P, cfg);
      P.key = configKey(cfg);
    }
    P.explode(0);
    P.group.visible = true;
    P.group.position.set(x, -1.1 - P.floorY, 0);
    if (P.setTime) P.setTime(new Date());
    return P;
  };
  mounted = { compare: [place('left', -1.6), place('right', 1.6)] };
  floor.visible = true;
  floor.position.y = -1.1;
  renderer.shadowMap.needsUpdate = true;
}
function updateComparison() {
  const a = CATALOG[$('compare-left').value],
    b = CATALOG[$('compare-right').value];
  const spec = (p, key) => p.specs.find(s => s[0] === key)?.[1] ?? 'Non précisé';
  const keys = [...new Set([...a.specs, ...b.specs].map(s => s[0]))]; // les fiches n’ont pas toutes les mêmes lignes
  const row = (label, x, y) => html`<div><span>${x}</span><span>${label}</span><span>${y}</span></div>`;
  setHTML($('compare-table'), [
    row('Prix', eur(a.price), eur(b.price)),
    keys.map(key => row(key, spec(a, key), spec(b, key))),
  ]);
  if (state.journey === 'compare') remount();
}
function toggleCompareSync() {
  state.compareSync = !state.compareSync;
  syncButtons();
}
