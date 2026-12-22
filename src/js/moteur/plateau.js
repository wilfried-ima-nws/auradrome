/** Pose un produit configuré sur le plateau */
function product(id, slot = 'main') {
  const k = slot + id;
  if (!products[k]) {
    products[k] = BUILDERS[id]();
    products[k].group.visible = false;
    stage.add(products[k].group);
  }
  return products[k];
}

function prepareProduct(id) {
  const P = product(id);
  if (P.key) return;
  const c = { ...liveCfg(), productId: id, xray: false };
  applyConfig(P, c);
  P.key = configKey(c);
}
const configKey = c => [c.colorId, c.materialId, c.engraving, c.addon, c.xray].join('|');

/** Monte une configuration complète sur le plateau */
let mounted = null;
function mount(c) {
  for (const k in products) products[k].group.visible = false;
  const P = product(c.productId);
  P.group.visible = true;
  P.group.position.set(0, 0, 0);
  P.group.scale.setScalar(1);
  const key = configKey(c);
  if (P.key !== key) {
    applyConfig(P, c);
    P.key = key;
  }
  applySkin(c.skin);
  setAmbianceScene(c.ambiance);
  const ctx = contexts[c.productId],
    worn = !!(c.worn && !c.box && ctx && c.explode < 0.02);
  for (const k of ['headphone', 'vision', 'watch', 'speaker'])
    if (contexts[k]) contexts[k].visible = worn && k === c.productId;
  if (contexts.box) {
    contexts.box.visible = !!c.box;
    contexts.box.position.y = P.floorY - 0.35;
  }
  floor.visible = !worn;
  floor.position.y = P.floorY - (c.box ? 0.35 : 0) - c.explode * 0.75;
  if (P.hudPart) P.hudPart.visible = !c.xray;
  P.explode(c.explode);
  rotateStage(P, worn, c.rotY || 0);
  if (P.setTime) P.setTime(c.time || new Date());
  renderer.shadowMap.needsUpdate = true;
  mounted = { P, worn, id: c.productId };
  return mounted;
}
function rotateStage(P, worn, r) {
  P.group.rotation.y = r;
  const ctx = contexts[P.id];
  if (ctx && P.id !== 'speaker') ctx.rotation.y = r;
}
