/** Cadrages demandés par l'interface ; les positions sont dans moteur/cadrages.js */
let viewName = 'global';
function setCameraView(name) {
  viewName = name;
  EXPL.v = wantsExplode();
  const { w, h } = stageSize();
  anim.cam = viewOf(state.productId, name, isWorn(), w / h);
  document.querySelectorAll('[data-vue]').forEach(b => b.setAttribute('aria-pressed', b.dataset.vue === name));
}

/** Décale le sujet pour laisser la place au texte du récit */
function layoutShift() {
  const { w, h } = stageSize();
  if (state.journey !== 'story') anim.shiftT = [0, 0];
  else if (stacked()) anim.shiftT = [0, h * 0.17];
  else anim.shiftT = [[0, 2, 4].includes(state.storyCh) ? -w * 0.19 : w * 0.19, 0];
}
