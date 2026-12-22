/** Accès au moteur, réservé aux essais sur cet ordinateur : rien n'est exposé une fois le site en ligne */
function exposeForTests() {
  if (!['localhost', '127.0.0.1'].includes(location.hostname)) return;
  Object.assign(
    window,
    { ...ACTIONS, ...FIELDS },
    {
      state,
      toggleMenu,
      toggleTools,
      toggleWornMode,
      addToCart,
      setAtelierStep,
      setCheckoutStep,
      removeCartItem,
      removeWish,
      loadWishlistItem,
    },
  );
  window.AURA = {
    THREE,
    V,
    L,
    AMBIANCES,
    SURF,
    LOOKBOOK,
    EXPL,
    hairs,
    skinMats,
    products,
    contexts,
    anim,
    lettering,
    perf,
    adaptQuality,
    renderer,
    composer,
    scene,
    camera,
    gtao,
    bloom,
    photograph,
    still,
    mount,
    remount,
    setAmbianceScene,
    lbCfg,
    lbView,
    viewOf,
    liveCfg,
    loadEnv,
    restoreCart,
    updateCart,
    updateWishlist,
    controls: () => controls,
    setAcc: k => {
      for (const p in products) products[p].mats.accent.emissiveIntensity = k;
    },
    get shooting() {
      return shooting;
    },
    get quality() {
      return quality;
    },
    set quality(q) {
      quality = perf.cap = q;
      perf.hold = 1e9;
      applyQuality();
    },
  };
}

function listenWindow() {
  addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    closeLightbox();
    closeStudioPhoto();
    closeDrawer();
    closeHotspotCard();
    toggleMenu(false);
  });
  // La 3D suit la taille de sa zone, pas celle de la fenêtre
  new ResizeObserver(() => {
    if (shooting) return;
    applyQuality();
    layoutShift();
    if (state.journey === 'compare') anim.cam = compareView();
    else if (state.journey !== 'checkout') setCameraView(viewName);
    if (!covered() && mounted) composer.render();
  }).observe($('stage'));
}
function showStartError(error) {
  console.error(error);
  $('loader-text').textContent =
    'Le studio 3D n’a pas pu démarrer. Vérifiez votre connexion et l’accélération graphique du navigateur, puis réessayez dans une ou deux minutes.';
  const retry = document.createElement('button');
  retry.className = 'btn btn-fort';
  retry.textContent = 'Réessayer';
  retry.dataset.action = 'reload';
  $('loader-text').after(retry);
}
function openCurtain() {
  document.body.classList.add('pret');
  $('loader').classList.add('leve');
  setTimeout(() => $('loader').remove(), 1000);
}

async function start() {
  listenActions();
  renderNavigation();
  syncFacade();
  initStory();
  initComparison();
  initMeters();
  restoreCart();
  try {
    // Les polices servent aussi aux gravures, aux cadrans et au lettrage : prêtes avant les textures
    const fonts = [
      '600 40px "Space Grotesk"',
      '700 40px "Space Grotesk"',
      '600 40px Inter',
      '800 expanded 40px Archivo',
    ];
    await Promise.all(fonts.map(f => document.fonts.load(f))).catch(() => {});
    loader.tick('Usinage des matières');
    await pause(0);
    initTextures();
    initEngine();
    guardContext();
    await loadAssets();
    controls.addEventListener('start', () => {
      anim.interacting = true;
      anim.cam = null;
    });
    controls.addEventListener('end', () => {
      anim.interacting = false;
    });
    loader.tick('Dernières retouches');
    buildHotspots();
    audioUI();
    refreshUI();
    updateCart();
    updateWishlist();
    switchJourney('showroom');
    camera.position.copy(anim.cam.pos);
    controls.target.copy(anim.cam.target);
    await compileScene();
    listenWindow();
    exposeForTests();
    frame();
    openCurtain();
    window.READY = true;
    await finishStudio(name => (name === state.productId || name === 'box') && remount());
    document.documentElement.dataset.studio = 'complet';
  } catch (error) {
    showStartError(error);
  }
}
start();
