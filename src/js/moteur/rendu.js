/** Initialisation de la 3D et niveaux de qualité */
function initEngine() {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // recalculées une image sur deux (boucle.js) et à chaque montage
  $('canvas-container').append(renderer.domElement);
  renderer.domElement.setAttribute('aria-label', 'Studio 3D interactif');
  controls = new OrbitControls(camera, renderer.domElement);
  Object.assign(controls, {
    enableDamping: true,
    dampingFactor: 0.06,
    enablePan: false,
    minDistance: 2.4,
    maxDistance: 12,
    maxPolarAngle: PI * 0.54,
  });
  L.key = new THREE.DirectionalLight(0xffffff, 2.4);
  L.key.position.set(3.6, 6.2, 4.6);
  L.key.castShadow = true;
  L.key.shadow.mapSize.set(2048, 2048);
  Object.assign(L.key.shadow.camera, { left: -3.6, right: 3.6, top: 3.6, bottom: -3.6, near: 1, far: 18 });
  L.key.shadow.bias = -0.0004;
  L.key.shadow.normalBias = 0.018;
  L.key.shadow.radius = 5;
  L.rim = new THREE.DirectionalLight(0xffffff, 2);
  L.rim.position.set(-4.5, 3.2, -4.5);
  const area = (w, h, p) => {
    const l = new THREE.RectAreaLight(0xffffff, 10, w, h);
    l.position.copy(p);
    l.lookAt(0, 0.2, 0);
    l.visible = false;
    return l;
  };
  L.ptKey = area(3.6, 3.6, L.key.position);
  L.ptRim = area(3, 3, L.rim.position);
  stage = new THREE.Group();
  floor = new THREE.Mesh(
    new THREE.CircleGeometry(5.4, 96).rotateX(-PI / 2),
    phys({
      color: 0x31343b,
      roughness: 0.62,
      normalMap: TX.grain,
      normalScale: new THREE.Vector2(0.05, 0.05),
      transparent: true,
      alphaMap: TX.fade,
    }),
  );
  floor.receiveShadow = true;
  scene.add(stage, floor, L.key, L.rim, L.ptKey, L.ptRim);
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  gtao = new GTAOPass(scene, camera, 4, 4);
  gtao.updateGtaoMaterial({
    radius: 0.32,
    distanceExponent: 1.4,
    thickness: 1.2,
    scale: 1.1,
    samples: 8,
    distanceFallOff: 1,
  });
  gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 4, rings: 2, samples: 8 });
  gtao.blendIntensity = 0.9;
  {
    // Occlusion en demi-définition et sans les cheveux : moitié moins chère, différence invisible
    const size = gtao.setSize.bind(gtao),
      draw = gtao.render.bind(gtao);
    gtao.setSize = (w, h) => size(Math.ceil(w / 2), Math.ceil(h / 2));
    gtao.render = (...args) => {
      const shown = [...hairs, lettering.mesh, ...lettering.veils].filter(h => h.visible);
      for (const h of shown) h.visible = false;
      draw(...args);
      for (const h of shown) h.visible = true;
    };
  }
  composer.addPass(gtao);
  bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.16, 0.5, 1.6);
  {
    const set = bloom.setSize.bind(bloom);
    bloom.setSize = (w, h) => set(w / 2.5, h / 2.5);
  }
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  composer.addPass((film = new ShaderPass(FilmShader)));
  initLettering();
  applyQuality();
}
/** Taille de la zone de scène, relevée seulement quand elle change ; masquée, elle garde la dernière valeur */
let stageBox = { w: 1280, h: 720 };
const stageSize = () => stageBox;
function measureStage() {
  const { clientWidth: w, clientHeight: h } = $('stage');
  if (w && h) stageBox = { w, h };
}

/** Quatre niveaux de qualité, choisis par boucle.js selon la fluidité mesurée */
const DPR = [0.75, 1, 1, 1.6];
function applyQuality() {
  measureStage();
  const { w, h } = stageSize(),
    d = Math.min(devicePixelRatio, DPR[quality]);
  renderer.setPixelRatio(d);
  renderer.setSize(w, h, false);
  composer.setPixelRatio(d);
  composer.setSize(w, h);
  hairDetail(quality >= 3);
  gtao.enabled = quality >= 2;
  bloom.enabled = quality >= 1;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
