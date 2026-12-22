/** Les quatre lieux : lumière HDRI, décor et plan de travail */
const HDR = n => `https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/${n}_1k.hdr`;
const GH3 = 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r180/examples/models/gltf/LeePerrySmith/';
const AMBIANCES = {
  pure: {
    name: 'Loft',
    hdr: 'photo_studio_loft_hall',
    bgi: 0.8,
    env: 0.7,
    key: 0xfff4e6,
    ki: 2.1,
    rim: 0xdbe8ff,
    ri: 2.2,
    top: '#14161b',
    hor: '#4a4f59',
    bot: '#24262c',
    floor: 0x17191d,
    exp: 0.8,
    rot: 5.236,
  },
  cyber: {
    name: 'Néon',
    hdr: 'neon_photostudio',
    bgi: 0.55,
    env: 0.75,
    key: 0xff9ee8,
    ki: 1.1,
    rim: 0x35d6ff,
    ri: 5,
    top: '#0a0911',
    hor: '#352a4d',
    bot: '#14111d',
    floor: 0x120c20,
    exp: 0.85,
    rot: 2.094,
  },
  golden: {
    name: 'Dorée',
    hdr: 'venice_sunset',
    bgi: 0.75,
    env: 1.0,
    key: 0xffc58a,
    ki: 3.2,
    rim: 0xff9a4d,
    ri: 2.6,
    top: '#1c1714',
    hor: '#77604f',
    bot: '#2c2420',
    floor: 0x2a1c14,
    exp: 0.78,
    rot: 1.6,
  },
  obsidian: {
    name: 'Nuit',
    hdr: 'cobblestone_street_night',
    bgi: 1,
    env: 0.8,
    key: 0xc7d6f2,
    ki: 2.4,
    rim: 0x9cc8ff,
    ri: 3.4,
    top: '#050608',
    hor: '#1c2129',
    bot: '#0b0d11',
    floor: 0x0a0c0f,
    exp: 0.9,
    rot: 5.236,
  },
};
const SKINS = [
  { name: 'Portrait naturel', color: 0xf3dfd2, hand: 0xc79478, scan: true, rough: 0.5 },
  { name: 'Mannequin ambré', color: 0xa9724c, rough: 0.42 },
  { name: 'Mannequin ébène', color: 0x4b2e20, rough: 0.38 },
  { name: 'Mannequin graphite', color: 0x5c626c, rough: 0.45 },
];
let renderer,
  scene,
  camera,
  controls,
  composer,
  gtao,
  bloom,
  stage,
  floor,
  film,
  quality = 3;
const L = {},
  envs = {},
  products = {},
  contexts = {};
const loader = {
  n: 0,
  total: 6,
  tick(t) {
    this.n++;
    $('loader').style.setProperty('--charge', Math.min(1, this.n / this.total));
    if (t) $('loader-text').textContent = t;
  },
};

function gradientSky(a) {
  // équirectangulaire : identique en temps réel et en lancer de rayons
  const H = 1024,
    W = 4,
    d = new Uint16Array(W * H * 4),
    S = [
      [0, a.bot],
      [0.36, a.bot],
      [0.5, a.hor],
      [0.7, a.top],
      [1, a.top],
    ].map(([k, c]) => [k, new THREE.Color(c)]),
    c = new THREE.Color(),
    h = THREE.DataUtils.toHalfFloat;
  for (let y = 0; y < H; y++) {
    const v = y / (H - 1);
    let i = 1;
    while (S[i][0] < v) i++;
    c.copy(S[i - 1][1]).lerp(S[i][1], smooth(v, S[i - 1][0], S[i][0]));
    for (let x = 0; x < W; x++) d.set([h(c.r), h(c.g), h(c.b), h(1)], (y * W + x) * 4);
  }
  const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.needsUpdate = true;
  return t;
}
function loadEnv(id) {
  const a = AMBIANCES[id];
  return (a.job = a.job || fetchEnv(id));
} // un seul chargement par lieu
async function fetchEnv(id) {
  const a = AMBIANCES[id];
  const breathe = () => (window.READY ? idle() : null); // site déjà ouvert : le travail est découpé entre les images
  a.bg = a.bg || gradientSky(a);
  try {
    const t = await new HDRLoader().loadAsync(HDR(a.hdr));
    await breathe();
    const d = t.image.data,
      cap = THREE.DataUtils.toHalfFloat(40);
    if (d instanceof Uint16Array) for (let i = 0; i < d.length; i++) if (i % 4 !== 3 && d[i] > cap) d[i] = cap;
    /* pics plafonnés : moins de grain en lancer de rayons */ t.mapping = THREE.EquirectangularReflectionMapping;
    const s = await loadSurface(id);
    for (const texture of [t, s?.map, s?.normalMap, s?.roughnessMap])
      if (texture && renderer) {
        await breathe();
        if (!shooting) renderer.initTexture(texture);
      }
    await breathe();
    a.bg = bokehSky(t);
    await breathe();
    a.surf = s;
    a.tex = t;
  } catch (e) {
    console.warn('HDRI indisponible, éclairage de secours', e);
    if (!envs.room) {
      const p = new THREE.PMREMGenerator(renderer);
      envs.room = p.fromScene(new RoomEnvironment(), 0.03).texture;
    }
    a.tex = envs.room;
    a.fallback = true;
  }
  return a;
}
function setAmbianceScene(id) {
  const a = AMBIANCES[id];
  if (!a.tex) return false;
  scene.environment = a.tex;
  scene.environmentIntensity = a.env;
  scene.background = a.bg;
  scene.environmentRotation.set(0, a.rot, 0);
  scene.backgroundRotation.set(0, a.fallback ? 0 : a.rot, 0);
  scene.backgroundIntensity = a.fallback ? 1 : a.bgi;
  L.key.color.setHex(a.key);
  L.key.intensity = a.ki;
  L.rim.color.setHex(a.rim);
  L.rim.intensity = a.ri;
  L.ptKey.color.setHex(a.key);
  L.ptKey.intensity = a.ki * 6;
  L.ptRim.color.setHex(a.rim);
  L.ptRim.intensity = a.ri * 6;
  {
    const f = floor.material,
      s = a.surf;
    if (s && s.map) {
      if (f.map !== s.map) {
        Object.assign(f, { map: s.map, normalMap: s.normalMap, roughnessMap: s.roughnessMap });
        f.needsUpdate = true;
      }
      f.normalScale.setScalar(0.6);
      f.color.setHex(s.col);
      f.roughness = s.rough;
    } else f.color.setHex(a.floor);
  }
  renderer.toneMappingExposure = a.exp;
  return true;
}
