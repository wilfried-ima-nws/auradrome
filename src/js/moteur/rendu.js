/** Initialisation de la 3D et niveaux de qualité */
function initEngine() {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // recalculées quand le sujet bouge (boucle.js) et à chaque montage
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
  composer = new EffectComposer(
    renderer,
    new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }),
  );
  composer.addPass(smoothScenePass());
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
    bloom.setSize = (w, h) => set(w / 4, h / 4);
  }
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  composer.addPass((film = new ShaderPass(FilmShader)));
  initLettering();
  applyQuality();
}
/** La scène seule est dessinée avec anticrénelage, puis copiée : les effets suivants travaillent sur une image simple, bien moins chère */
function smoothScenePass() {
  const pass = new RenderPass(scene, camera),
    draw = pass.render.bind(pass),
    target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }),
    copy = new FullScreenQuad(
      new THREE.ShaderMaterial({
        uniforms: { map: { value: target.texture } },
        vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: 'varying vec2 u;uniform sampler2D map;void main(){gl_FragColor=texture2D(map,u);}',
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      }),
    );
  pass.setSize = (w, h) => target.setSize(w, h);
  pass.render = (r, writeBuffer, readBuffer, ...rest) => {
    draw(r, writeBuffer, target, ...rest);
    r.setRenderTarget(readBuffer);
    copy.render(r);
  };
  return pass;
}
/** Taille de la zone de scène, relevée seulement quand elle change ; masquée, elle garde la dernière valeur */
let stageBox = { w: 1280, h: 720 };
const stageSize = () => stageBox;
function measureStage() {
  const { clientWidth: w, clientHeight: h } = $('stage');
  if (w && h) stageBox = { w, h };
}

/** Niveaux de qualité, choisis par boucle.js : millions de points calculés, puis effets. Le coût reste le même quelle que soit la fenêtre */
const LEVELS = [
  { points: 0.28 },
  { points: 0.4, bloom: true },
  { points: 0.4, bloom: true, ao: true },
  { points: 0.55, bloom: true, ao: true },
  { points: 0.72, bloom: true, ao: true },
  { points: 0.95, bloom: true, ao: true },
  { points: 1.3, bloom: true, ao: true, hair: true },
  { points: 2, bloom: true, ao: true, hair: true },
];
let applied = '';
function applyQuality() {
  measureStage();
  const { w, h } = stageSize(),
    level = LEVELS[quality],
    d = Math.min(devicePixelRatio, 1.6, Math.sqrt((level.points * 1e6) / (w * h)));
  const key = [w, h, d, quality].join();
  if (key === applied) return; // rien n'a changé : on évite de recréer les images de travail
  applied = key;
  renderer.setPixelRatio(d);
  renderer.setSize(w, h, false);
  composer.setPixelRatio(d);
  composer.setSize(w, h);
  hairDetail(!!level.hair);
  gtao.enabled = !!level.ao;
  bloom.enabled = !!level.bloom;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
