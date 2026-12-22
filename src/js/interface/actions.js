/** Commandes de l'interface. Le HTML ne contient aucun script : il nomme une action de cette liste. */
const ACTIONS = {
  toggleMenu: () => toggleMenu(),
  toggleTools: () => toggleTools(),
  toggleFacade,
  switchJourney,
  selectProduct,
  setCameraView,
  setStudioAmbiance,
  toggleWornMode: () => toggleWornMode(),
  cycleHumanSkinTone,
  toggleExplodedView,
  toggleXray,
  cycleLedSignature,
  atelierNext: () => setAtelierStep(state.atelierStep + 1),
  atelierPrevious: () => setAtelierStep(state.atelierStep - 1),
  setAtelierStep: step => setAtelierStep(+step),
  selectColor,
  selectMaterial,
  setEngravingPreset,
  toggleCompareSync,
  toggleAudioEngine,
  setAudioPreset,
  filterLookbook,
  tryLookbook,
  openLightbox,
  closeLightbox,
  lookbookShoot,
  startStudioPhoto,
  closeStudioPhoto,
  downloadShoot,
  captureSnapshot,
  addToCart: () => addToCart(),
  addAndCheckout: () => {
    addToCart(true);
    setCheckoutStep(1);
  },
  removeCartItem: uid => removeCartItem(+uid),
  applyPromoCode,
  saveToWishlist,
  loadWishlistItem: id => loadWishlistItem(+id),
  removeWish: id => removeWish(+id),
  openDrawer,
  closeDrawer,
  switchDrawerTab,
  proceedToCheckout,
  finalizeOrder,
  openHotspotCard: i => openHotspotCard(+i),
  closeHotspotCard,
  goToChapter,
  reload: () => location.reload(),
};
/** Champs : l'action reçoit la valeur saisie, ou l'état de la case */
const FIELDS = { toggleAddon, toggleCare, updateComparison, updateAudioPan, updateEngravingText };

function listenActions() {
  addEventListener('click', e => {
    const element = e.target.closest?.('[data-action]');
    if (!element || element.disabled) return;
    if (element.matches('.voile') && e.target !== element) return; // le fond d'une fenêtre, pas son contenu
    const [name, argument] = element.dataset.action.split(/:(.*)/s);
    if (Object.hasOwn(ACTIONS, name)) ACTIONS[name](argument);
  });
  addEventListener('input', e => {
    const { field } = e.target.dataset;
    if (field && Object.hasOwn(FIELDS, field))
      FIELDS[field](e.target.type === 'checkbox' ? e.target.checked : e.target.value);
  });
  addEventListener('submit', e => {
    e.preventDefault(); // rien n'est envoyé : la page n'a pas de serveur
    if (e.target.id === 'ck-step-1') setCheckoutStep(2);
  });
}
