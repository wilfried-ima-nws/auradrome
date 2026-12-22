/** Produit présenté : textes, choix et outils du studio */
function selectProduct(id) {
  if (id !== state.productId) {
    state.hasAddon = false;
    $('chk-addon').checked = false;
  }
  state.productId = id;
  closeHotspotCard();
  buildHotspots();
  refreshUI();
  const engraving = state.journey === 'atelier' && state.atelierStep === 3;
  setCameraView(engraving ? 'engrave' : viewName === 'engrave' ? 'global' : viewName);
  remount();
}

/** Met à jour tous les textes qui dépendent de la configuration */
function refreshUI() {
  const p = currentProduct();
  document.documentElement.dataset.teinte = state.colorId;
  $('sr-category').textContent = p.category;
  setHTML($('sr-title'), html`<span>AURA </span><b>${shortName(p)}</b>`);
  $('sr-subtitle').textContent = p.subtitle;
  $('story-ch4-title').textContent = 'Votre ' + p.name;
  document.querySelectorAll('.js-price').forEach(e => (e.textContent = eur(unitPrice())));
  setHTML(
    $('sr-specs'),
    p.specs.map(
      ([k, v]) =>
        html`<div>
          <dt>${k}</dt>
          <dd>${v}</dd>
        </div>`,
    ),
  );
  setHTML(
    $('sr-real-gallery'),
    LOOKBOOK.filter(l => l.productId === state.productId).map(
      l => html`<button data-action="openLightbox:${l.id}" aria-label="Agrandir : ${l.title}">${lookImage(l)}</button>`,
    ),
  );
  setHTML(
    $('product-switcher-bar'),
    Object.entries(CATALOG).map(
      ([id, v]) =>
        html`<button data-action="selectProduct:${id}" aria-pressed="${id === state.productId}" aria-label="${v.name}">
          <b>${shortName(v)}</b><small>${v.kind}</small>
        </button>`,
    ),
  );
  refreshAtelier();
}

/** Reporte l'état des outils sur leurs boutons */
function syncButtons() {
  const press = (id, on) => $(id).setAttribute('aria-pressed', on);
  press('btn-worn', isWorn());
  press('btn-explode', state.exploded);
  press('btn-xray', state.xray);
  press('btn-sync', state.compareSync);
  $('skin-label').textContent = SKINS[state.skin].name;
  $('btn-skin').classList.toggle('hidden', state.productId === 'speaker');
  $('led-label').textContent = 'LED : ' + LEDS.find(l => l[0] === state.led)[1];
  setHTML(
    $('amb-buttons'),
    Object.entries(AMBIANCES).map(
      ([id, a]) =>
        html`<button data-action="setStudioAmbiance:${id}" aria-pressed="${id === state.ambiance}">${a.name}</button>`,
    ),
  );
}

/* --- Outils du studio --- */
function toggleWornMode(on = !isWorn()) {
  state.worn = on;
  if (on) state.exploded = state.xray = false;
  setCameraView(on && viewName === 'engrave' ? 'global' : viewName);
  syncButtons();
  remount();
}
function cycleHumanSkinTone() {
  state.skin = (state.skin + 1) % SKINS.length;
  if (!isWorn()) return toggleWornMode(true);
  syncButtons();
  remount();
}
function toggleExplodedView() {
  state.exploded = !state.exploded;
  setCameraView('global');
  syncButtons();
}
function toggleXray() {
  state.xray = !state.xray;
  setCameraView(viewName);
  syncButtons();
  remount();
}
function cycleLedSignature() {
  state.led = LEDS[(LEDS.findIndex(l => l[0] === state.led) + 1) % LEDS.length][0];
  syncButtons();
}
async function setStudioAmbiance(id) {
  state.ambiance = id;
  syncButtons();
  if (!AMBIANCES[id].tex) {
    toast('Changement d’éclairage');
    await loadEnv(id);
  }
  if (state.ambiance === id) remount();
}
