/** Chargement en deux temps : d'abord la scène d'accueil, puis le reste du studio pendant que l'on regarde */
const HAND = 'https://cdn.jsdelivr.net/npm/@webxr-input-profiles/assets@1.0.20/dist/profiles/generic-hand/left.glb';
const optional = promise =>
  promise.catch(e => {
    console.warn('Ressource indisponible', e);
    return null;
  });
function addContext(name, group) {
  if (!group) return;
  group.visible = false;
  group.traverse(o => {
    if (o.isMesh) o.castShadow = o.receiveShadow = !hairs.includes(o) && !lettering.veils.includes(o);
  });
  contexts[name] = group;
  scene.add(group);
}

/** 1. Le strict nécessaire pour l'accueil : lumière, mannequin, casque */
async function loadAssets() {
  const textures = new THREE.TextureLoader();
  const step = (promise, message) => promise.then(r => (loader.tick(message), r));
  const [, head, col, nrm, jersey, leather] = await Promise.all([
    step(loadEnv('pure'), 'Installation des éclairages'),
    step(optional(new GLTFLoader().loadAsync(GH3 + 'LeePerrySmith.glb')), 'Arrivée du mannequin'),
    step(optional(textures.loadAsync(GH3 + 'Map-COL.jpg'))),
    step(optional(textures.loadAsync(GH3 + 'Infinite-Level_02_Tangent_SmoothUV.jpg'))),
    loadTex(PH('cotton_jersey', 'nor_gl'), 3),
    scanSet('leather_white', 0.6, null),
  ]);
  TX.jersey = jersey;
  if (leather.normalMap) {
    TX.leather = leather.normalMap;
    TX.leatherR = leather.roughnessMap;
  }
  if (!head) return;
  for (const t of [col, nrm])
    if (t) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 8;
    }
  if (col) col.colorSpace = THREE.SRGBColorSpace;
  scanTex = { col, nrm: nrm && skinNormal(nrm.image), rough: col && skinRoughness(col.image) };
  head.scene.updateMatrixWorld(true);
  head.scene.traverse(o => {
    if (o.isMesh) scanGeo = o.geometry.clone().applyMatrix4(o.matrixWorld);
  });
  if (col && scanGeo) scanTex.skin = tintScalp(scanGeo, col);
  addContext('headphone', await buildBust([0.05, -1.017, 0.09], true));
}

/** 2. Le reste, par petits morceaux, quand le navigateur est disponible */
const idle = () =>
  new Promise(r => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 250 }) : setTimeout(r, 30)));
let openStudio;
const studioReady = new Promise(r => (openStudio = r));
async function finishStudio(onContext) {
  const arrive = (name, group) => {
    addContext(name, group);
    onContext(name);
  };
  const tasks = [
    async () => {
      const [hand, wool] = await Promise.all([
        optional(new GLTFLoader().loadAsync(HAND)),
        scanSet('poly_wool_herringbone', 0.9),
      ]);
      TX.wool = wool;
      await idle();
      if (hand) arrive('watch', buildWrist(hand));
    },
    async () => arrive('speaker', await buildInterior()),
    async () => arrive('box', buildCase()),
    async () => scanGeo && arrive('vision', await buildBust([0.05, -1.0, -0.735], false, idle)),
  ];
  for (const task of tasks) {
    await idle();
    await optional(task());
  }
  // Produits construits et matières compilées d'avance : le premier changement de produit est immédiat
  for (const id of Object.keys(BUILDERS)) {
    await idle();
    if (!shooting) prepareProduct(id);
  }
  await compileScene();
  openStudio();
}
/** Compile les matières sans bloquer l'affichage */
async function compileScene() {
  if (shooting) return;
  const target = renderer.getRenderTarget();
  renderer.setRenderTarget(composer.renderTarget1);
  const compiled = renderer.compileAsync(scene, camera);
  renderer.setRenderTarget(target);
  await compiled.catch(() => {});
}
