/** Menu, volet de réglages et passage d'un parcours à l'autre */
function toggleOpen(button, element, on) {
  const open = $(element).classList.toggle('open', on);
  $(button).setAttribute('aria-expanded', open);
}
function toggleMenu(on) {
  toggleOpen('menu-toggle', 'journey-nav', on);
  toggleTools(false);
}
const toggleTools = on => toggleOpen('tools-toggle', 'studio-controls-bar', on);

function renderNavigation() {
  setHTML($('journey-nav'), [
    JOURNEYS.map(
      ([id, name]) =>
        html`<button class="journey-tab" data-j="${id}" data-action="switchJourney:${id}">${name}</button>`,
    ),
    html`<button class="nav-facade" data-action="toggleFacade">Changer de façade</button>`,
  ]);
}

function switchJourney(id) {
  state.journey = id;
  document.body.dataset.journey = id;
  toggleMenu(false);
  closeHotspotCard();
  $('menu-label').textContent = JOURNEYS.find(j => j[0] === id)[1];
  if (shooting && id !== 'lookbook') shooting.cancel = true; // la photo en cours s'arrête : la 3D reprend tout de suite
  document.querySelectorAll('.journey-tab').forEach(t => {
    if (t.dataset.j === id) t.setAttribute('aria-current', 'page');
    else t.removeAttribute('aria-current');
  });
  document.querySelectorAll('.journey-panel').forEach(p => p.classList.toggle('hidden', p.id !== 'panel-' + id));
  if (id !== 'audiolab' && audio.on) toggleAudioEngine();
  if (!shooting) applyQuality(); // la scène change de taille d'un parcours à l'autre

  controls.maxDistance = id === 'compare' ? 26 : 17;
  if (id === 'compare') {
    updateComparison();
    anim.cam = compareView();
  } else if (id === 'checkout') openCheckout();
  else if (id === 'story') {
    $('panel-story').scrollTop = 0;
    setStoryChapter(0, true);
  } else if (id === 'atelier') setAtelierStep(1);
  else setCameraView('global');
  if (id === 'lookbook') openLookbook();
  layoutShift();
  remount();
  syncButtons();
}

/** Façade aluminium ou noire */
function toggleFacade() {
  const root = document.documentElement;
  root.dataset.facade = root.dataset.facade === 'noire' ? 'argent' : 'noire';
  try {
    localStorage.setItem('aura-facade', root.dataset.facade);
  } catch {}
  syncFacade();
}
function syncFacade() {
  const label =
    document.documentElement.dataset.facade === 'noire' ? 'Passer en façade argent' : 'Passer en façade noire';
  $('btn-facade').setAttribute('aria-label', label);
  $('btn-facade').title = label;
}
