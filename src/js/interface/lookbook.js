/** Lookbook et prises de vue */
const lbCfg = l => ({
  productId: l.productId,
  colorId: l.colorId,
  materialId: l.materialId,
  engraving: 'AURA 2026',
  addon: !!l.addon,
  worn: l.worn,
  skin: 0,
  ambiance: l.ambiance,
  explode: 0,
  rotY: 0,
  time: MID,
});
const lbView = l => ({ pos: V(...l.pos), target: V(...l.target) });
const lookImage = l =>
  html`<img
    src="photos/${l.id}.jpg"
    data-look="${l.id}"
    alt="${l.caption}"
    width="1000"
    height="750"
    loading="lazy"
    decoding="async"
  />`;
const findLook = id => LOOKBOOK.find(l => l.id === id);

/** Si une photo manque dans photos/, le rendu temps réel la remplace */
async function replaceMissingPhoto(image) {
  const l = findLook(image.dataset.look);
  if (!l || l.missing) return;
  l.missing = true;
  await loadEnv(l.ambiance);
  while (shooting) await pause(400);
  const url = still(lbCfg(l), lbView(l));
  remount();
  document.querySelectorAll(`img[data-look="${l.id}"]`).forEach(i => (i.src = url));
}
addEventListener('error', e => e.target.dataset?.look && replaceMissingPhoto(e.target), true);

function openLookbook() {
  $('shoot-config').textContent = configLabel() + '.';
  $('shoot-scene').value = state.ambiance;
  renderLookbook();
}
function renderLookbook() {
  const filters = [['all', 'Tous'], ...Object.entries(CATALOG).map(([id, p]) => [id, p.kind])];
  setHTML(
    $('lb-filters'),
    filters.map(
      ([id, name]) =>
        html`<button data-action="filterLookbook:${id}" aria-pressed="${id === state.filter}">${name}</button>`,
    ),
  );
  const looks = LOOKBOOK.filter(l => state.filter === 'all' || l.productId === state.filter);
  $('lookbook-grid').classList.toggle('complet', state.filter === 'all');
  setHTML(
    $('lookbook-grid'),
    looks.map(
      l =>
        html`<article>
          <button class="lb-image" data-action="openLightbox:${l.id}" aria-label="Agrandir : ${l.title}">
            ${lookImage(l)}
          </button>
          <div class="lb-legende">
            <h2>${l.title}</h2>
            <p>${l.caption}</p>
            <button class="lien" data-action="tryLookbook:${l.id}">Charger en 3D</button>
          </div>
        </article>`,
    ),
  );
}
function filterLookbook(id) {
  state.filter = id;
  renderLookbook();
}

/** Remonte en 3D la configuration d'une photo */
function tryLookbook(id) {
  const l = findLook(id);
  Object.assign(state, { colorId: l.colorId, materialId: l.materialId, worn: l.worn, exploded: false, xray: false });
  closeLightbox();
  selectProduct(l.productId);
  state.hasAddon = $('chk-addon').checked = !!l.addon;
  refreshUI();
  setStudioAmbiance(l.ambiance);
  switchJourney('showroom');
  toast('Configuration chargée');
}
function openLightbox(id) {
  const l = findLook(id);
  $('lightbox-img').src = `photos/${l.id}.jpg`;
  $('lightbox-img').alt = l.caption;
  $('lightbox-title').textContent = l.title;
  $('lightbox-try').dataset.action = 'tryLookbook:' + id;
  $('photo-lightbox').classList.remove('hidden');
}
const closeLightbox = () => $('photo-lightbox').classList.add('hidden');

/* --- Photos en lancer de rayons --- */
const showProgress = prefix => (progress, text) => {
  $(prefix + '-status').textContent = text;
  $(prefix + '-bar').style.width = progress * 100 + '%';
};
async function lookbookShoot() {
  const cfg = {
    ...liveCfg(),
    worn: state.worn,
    xray: false,
    box: false,
    explode: 0,
    rotY: 0,
    ambiance: $('shoot-scene').value,
    time: MID,
  };
  $('shoot-box').classList.remove('hidden');
  $('shoot-title').textContent = configLabel();
  $('btn-shoot').disabled = true;
  const view = viewOf(state.productId, 'portrait', state.worn, 1.5);
  await photograph({ cfg, view, canvas: $('shoot-canvas'), onProgress: showProgress('shoot') });
  $('btn-shoot').disabled = false;
  remount();
}
async function startStudioPhoto() {
  if (shooting) return;
  toggleTools(false);
  $('photo-modal').classList.remove('hidden');
  const size = stageSize(),
    aspect = clamp(size.w / size.h, 0.6, 1.8),
    w = Math.round(Math.sqrt(780000 * aspect)),
    h = Math.round(w / aspect);
  await photograph({
    cfg: { ...liveCfg(), time: state.productId === 'watch' ? new Date() : undefined },
    view: { pos: camera.position.clone(), target: controls.target.clone() },
    canvas: $('photo-canvas'),
    w,
    h,
    onProgress: showProgress('photo'),
  });
  remount();
}
function closeStudioPhoto() {
  if (shooting) shooting.cancel = true;
  $('photo-modal').classList.add('hidden');
}

function saveURL(url, name) {
  const a = document.createElement('a');
  a.download = name;
  a.href = url;
  a.click();
}
const downloadShoot = id => saveURL($(id).toDataURL('image/png'), `AURA-${state.productId}-photo.png`);
function captureSnapshot() {
  composer.render();
  saveURL(renderer.domElement.toDataURL('image/png'), `AURA-${state.productId}.png`);
  toast('Capture téléchargée');
}
