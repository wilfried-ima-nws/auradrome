/** Textures scannées (Poly Haven), arrière-plan flou, usure des surfaces */
const PH = (n, m) => `https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/${n}/${n}_${m}_1k.jpg`;
const loadTex = (url, rep = 1, srgb = false) =>
  new THREE.TextureLoader()
    .loadAsync(url)
    .then(t => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rep, rep);
      t.anisotropy = 8;
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    })
    .catch(() => {
      console.warn('Texture indisponible', url);
      return null;
    });
/** Jeu de textures scannées : couleur, relief, rugosité */
const scanSet = async (n, rep, diff = 'diff') => {
  const [map, normalMap, roughnessMap] = await Promise.all([
    diff && loadTex(PH(n, diff), rep, true),
    loadTex(PH(n, 'nor_gl'), rep),
    loadTex(PH(n, 'rough'), rep),
  ]);
  return { map, normalMap, roughnessMap };
};

/** Arrière-plan hors foyer : chaque point lumineux du lieu devient un disque, comme à travers un objectif ouvert */
function bokehSky(tex, radius = 0.036) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  const W = 2048,
    H = 1024,
    rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false });
  const q = new FullScreenQuad(
    new THREE.ShaderMaterial({
      uniforms: { map: { value: tex }, R: { value: radius } },
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 u;uniform sampler2D map;uniform float R;void main(){float c=max(cos((u.y-.5)*3.14159),.12);vec3 s=vec3(0.);float n=0.;for(int i=0;i<180;i++){float t=(float(i)+.5)/180.,r=sqrt(t)*R,a=float(i)*2.39996;float k=.85+.4*t*t;s+=k*min(textureLod(map,vec2(u.x+cos(a)*r/(6.28318*c),clamp(u.y+sin(a)*r/3.14159,.002,.998)),0.).rgb,vec3(7.));n+=k;}gl_FragColor=vec4(s/n,1.);}`,
    }),
  );
  const old = renderer.getRenderTarget();
  renderer.setRenderTarget(rt);
  q.render(renderer);
  const d = new Uint16Array(W * H * 4);
  renderer.readRenderTargetPixels(rt, 0, 0, W, H, d);
  renderer.setRenderTarget(old);
  rt.dispose();
  q.material.dispose();
  q.dispose();
  const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = THREE.RepeatWrapping;
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.needsUpdate = true;
  return t;
}

/** Usure : micro-rayures, traces de doigts, poussière, dans la carte de rugosité */
function initWear() {
  const S = 1024,
    c = mkCanvas(S),
    x = c.getContext('2d');
  x.fillStyle = 'rgb(150,150,150)';
  x.fillRect(0, 0, S, S);
  const wrap = (f, m) => {
    for (const a of [-S, 0, S])
      for (const b of [-S, 0, S]) {
        x.setTransform(1, 0, 0, 1, a, b);
        f();
      }
    x.setTransform(1, 0, 0, 1, 0, 0);
  };
  for (let i = 0; i < 46; i++) {
    const px = rnd() * S,
      py = rnd() * S,
      r = 50 + rnd() * 150,
      up = rnd() > 0.4;
    wrap(() => {
      const g = x.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, up ? 'rgba(205,205,205,.2)' : 'rgba(110,110,110,.22)');
      g.addColorStop(1, 'rgba(150,150,150,0)');
      x.fillStyle = g;
      x.fillRect(px - r, py - r, r * 2, r * 2);
    });
  }
  for (let i = 0; i < 9; i++) {
    const px = rnd() * S,
      py = rnd() * S,
      a = rnd() * PI;
    wrap(() => {
      x.translate(px, py);
      x.rotate(a);
      x.strokeStyle = 'rgba(220,220,220,.2)';
      x.lineWidth = 1.6;
      for (let k = 3; k < 34; k += 3.6) {
        x.beginPath();
        x.ellipse(0, k * 0.25, k * 0.72, k, 0, 0.2 + ((k * 7) % 1), 5.7);
        x.stroke();
      }
    });
  }
  for (let i = 0; i < 520; i++) {
    const px = rnd() * S,
      py = rnd() * S,
      a = rnd() * PI,
      l = 12 + rnd() * rnd() * 170,
      b = (rnd() - 0.5) * 14,
      o = 0.06 + rnd() * 0.24;
    wrap(() => {
      x.strokeStyle = `rgba(235,235,235,${o})`;
      x.lineWidth = 0.7;
      x.beginPath();
      x.moveTo(px, py);
      x.quadraticCurveTo(
        px + (Math.cos(a) * l) / 2 + b,
        py + (Math.sin(a) * l) / 2 + b,
        px + Math.cos(a) * l,
        py + Math.sin(a) * l,
      );
      x.stroke();
    });
  }
  for (let i = 0; i < 500; i++) {
    x.fillStyle = `rgba(250,250,250,${0.15 + rnd() * 0.35})`;
    x.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 1.4, 1 + rnd());
  }
  TX.wear = texFrom(c, false, 0.55);
}
const WEAR = 255 / 150; // la carte est neutre à 150/255
const worn = (m, k = 1) => {
  m.roughnessMap = TX.wear;
  m.roughness = Math.min(1, m.roughness * WEAR * k);
  return m;
};

/** Plans de travail scannés, un par lieu */
const SURF = {
  pure: ['black_walnut_veneer_02', 1.6, 0xd8c8ba, 1],
  cyber: ['smooth_concrete_floor', 1.5, 0x6d6a78, 0.55],
  golden: ['marble_01', 1.3, 0xffffff, 0.55],
  obsidian: ['black_walnut_veneer_02', 1.6, 0x8d7f78, 0.75],
};
async function loadSurface(id) {
  const [n, r, col, rough] = SURF[id],
    s = await scanSet(n, r);
  return { ...s, col, rough };
}
