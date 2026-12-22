/** Buste et poignet, taillés dans des scans réels */
/* --- Mannequin : scan réel, vêtement découpé dans la géométrie du scan --- */
const HS = 0.62,
  skinMats = [],
  hairs = [];
let scanGeo,
  scanTex = {};
async function buildBust(off, flat, breathe) {
  const g = new THREE.Group(),
    src = scanGeo.clone();
  if (flat) {
    const q = src.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const x = q.getX(i),
        ax = Math.abs(x + 0.08),
        y = q.getY(i);
      if (y > 0.4 && y < 2.2 && ax > 1.42) q.setX(i, -0.08 + Math.sign(x) * (1.42 + (ax - 1.42) * 0.4));
    }
    src.computeVertexNormals();
  }
  const hairG = scanTex.col ? await growHair(src, scanTex.col.image, flat, breathe) : null;
  const veil = hairG && hairVeil(src, flat);
  const geo = src.scale(HS, HS, HS).translate(...off);
  const skin = phys({
    roughness: 0.5,
    map: scanTex.skin || scanTex.col,
    normalMap: scanTex.nrm,
    normalScale: new THREE.Vector2(0.95, 0.95),
    sheen: 0.25,
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color(0xd9826b),
    specularIntensity: 0.75,
  });
  skinShader(skin);
  if (scanTex.rough) {
    skin.roughnessMap = scanTex.rough;
  }
  skin.userData.scan = true;
  skinMats.push(skin);
  if (hairG) {
    const hair = new THREE.Mesh(
      hairG.scale(HS, HS, HS).translate(...off),
      phys({
        color: 0x3b2618,
        roughness: 0.6,
        specularIntensity: 0.4,
        sheen: 0.25,
        sheenRoughness: 0.4,
        sheenColor: new THREE.Color(0x8a5a38),
        side: THREE.DoubleSide,
      }),
    );
    hairs.push(hair);
    g.add(hair);
    veil.geometry.scale(HS, HS, HS).translate(...off);
    lettering.veils.push(veil);
    g.add(veil);
  }
  const head = new THREE.Mesh(geo, skin);
  g.add(head);
  // T-shirt : triangles sous l'encolure, découpés au plan, soulevés le long des normales
  const w = scanGeo.clone();
  w.deleteAttribute('uv');
  w.deleteAttribute('normal');
  for (const k in w.attributes) if (k !== 'position') w.deleteAttribute(k);
  const m = mergeVertices(w, 1e-4);
  m.computeVertexNormals();
  const p = m.attributes.position,
    n = m.attributes.normal,
    ix = m.index.array,
    out = [],
    rim = [];
  const pt = i => {
    const a = V().fromBufferAttribute(p, i),
      b = V().fromBufferAttribute(n, i);
    a.d = a.y - (-1.42 - 0.3 * a.z + 0.1 * a.x * a.x * 0.2);
    const k = 0.085 + 0.02 * Math.sin(a.x * 5 + a.y * 3) * Math.sin(a.y * 4 + a.z * 2);
    const q = a.clone().addScaledVector(b, k);
    q.d = a.d;
    return q;
  };
  const cut = (a, b) => {
    const t = a.d / (a.d - b.d);
    const c = a.clone().lerp(b, t);
    c.d = 0;
    return c;
  };
  const C = new Map(),
    get = i => C.get(i) || (C.set(i, pt(i)), C.get(i));
  for (let i = 0; i < ix.length; i += 3) {
    const T = [get(ix[i]), get(ix[i + 1]), get(ix[i + 2])],
      poly = [],
      e = [];
    for (let k = 0; k < 3; k++) {
      const a = T[k],
        b = T[(k + 1) % 3];
      if (a.d <= 0) poly.push(a);
      if (a.d <= 0 !== b.d <= 0) {
        const c = cut(a, b);
        poly.push(c);
        e.push(c);
      }
    }
    if (e.length === 2) rim.push(...e);
    for (let k = 1; k + 1 < poly.length; k++) out.push(poly[0], poly[k], poly[k + 1]);
  }
  const cg = new THREE.BufferGeometry().setFromPoints(out);
  const cw = mergeVertices(cg, 1e-4);
  cw.computeVertexNormals();
  const cp = cw.attributes.position,
    uv = new Float32Array(cp.count * 2);
  for (let i = 0; i < cp.count; i++) {
    uv[i * 2] = cp.getX(i) * 0.55 + cp.getZ(i) * 0.3;
    uv[i * 2 + 1] = cp.getY(i) * 0.55 + cp.getZ(i) * 0.4;
  }
  cw.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const cloth = phys({
    color: 0x1b1d22,
    roughness: 0.92,
    normalMap: TX.jersey || TX.weave,
    normalScale: new THREE.Vector2(0.7, 0.7),
    sheen: 0.6,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color(0x5a6070),
    side: THREE.DoubleSide,
  });
  g.add(new THREE.Mesh(cw.scale(HS, HS, HS).translate(...off), cloth));
  if (rim.length) {
    const c = rim.reduce((s, q) => s.add(q), V()).divideScalar(rim.length),
      B = Array(48)
        .fill(0)
        .map(() => []);
    rim.forEach(q => B[Math.floor(((Math.atan2(q.z - c.z, q.x - c.x) + PI) / (2 * PI)) * 47.99)].push(q));
    let ring = B.filter(b => b.length).map(b => b.reduce((s, q) => s.add(q), V()).divideScalar(b.length));
    for (let k = 0; k < 3; k++)
      ring = ring.map((q, i) =>
        q
          .clone()
          .multiplyScalar(2)
          .add(ring[(i + 1) % ring.length])
          .add(ring.at(i - 1))
          .multiplyScalar(0.25),
      );
    g.add(
      new THREE.Mesh(
        sweep(curve(ring, 120, true), {
          closed: true,
          sec: () => [0.05, 0.1, 3],
          up: (t, q) => V((c.x - q.x) * 0.35, 1, (c.z - q.z) * 0.35),
          cols: 14,
        })
          .scale(HS, HS, HS)
          .translate(...off),
        cloth,
      ),
    );
  }
  return g;
}
function buildWrist(gltf) {
  const g = new THREE.Group();
  let sk;
  gltf.scene.traverse(o => {
    if (o.isSkinnedMesh) sk = o;
  });
  gltf.scene.updateMatrixWorld(true);
  const bone = n => sk.skeleton.bones.find(b => b.name === n),
    ax = V(0, 0, 1);
  // pose détendue : flexion autour de l'axe pouce-auriculaire
  for (const [f, k] of [
    ['index', 0.16],
    ['middle', 0.24],
    ['ring', 0.32],
    ['pinky', 0.38],
  ])
    for (const [s, m] of [
      ['proximal', 1],
      ['intermediate', 1.5],
      ['distal', 0.9],
    ]) {
      const b = bone(`${f}-finger-phalanx-${s}`);
      if (!b) continue;
      const q = b.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
      b.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(ax.clone().applyQuaternion(q), k * m));
      b.updateMatrixWorld(true);
    }
  gltf.scene.updateMatrixWorld(true);
  sk.skeleton.update();
  const src = sk.geometry,
    P = [],
    v = V();
  for (let i = 0; i < src.attributes.position.count; i++) {
    sk.getVertexPosition(i, v);
    v.applyMatrix4(sk.matrixWorld);
    P.push(V(-v.y, v.z, -v.x).multiplyScalar(37));
  }
  const cutX = Math.min(...P.map(p => p.x)),
    edge = P.filter(p => p.x < cutX + 0.5),
    bb = new THREE.Box3().setFromPoints(edge),
    bc = bb.getCenter(V()),
    bs = bb.getSize(V());
  const T = V(0.12 - cutX, 0.1 - bc.y, -0.24 - bb.max.z),
    hy = bs.y / 2,
    hz = bs.z / 2,
    cz = -0.24 - hz;
  contexts.wristInfo = { hy, hz, cz };
  const hg = new THREE.BufferGeometry();
  hg.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      P.flatMap(p => p.add(T).toArray()),
      3,
    ),
  );
  hg.setAttribute(
    'uv',
    new THREE.Float32BufferAttribute(
      P.flatMap(p => [p.x, p.y]),
      2,
    ),
  );
  hg.setIndex(src.index.clone());
  const sm = mergeVertices(
    (() => {
      const q = hg.clone();
      q.deleteAttribute('uv');
      return q;
    })(),
    1e-3,
  );
  sm.computeVertexNormals();
  {
    const q = sm.attributes.position,
      u = [];
    for (let i = 0; i < q.count; i++) u.push(q.getX(i), q.getY(i));
    sm.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  }
  const skin = phys({
    roughness: 0.5,
    map: TX.mottle,
    normalMap: TX.skin,
    normalScale: new THREE.Vector2(0.8, 0.8),
    sheen: 0.25,
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color(0xd9826b),
    specularIntensity: 0.75,
  });
  skinShader(skin);
  skinMats.push(skin);
  g.add(new THREE.Mesh(sm, skin));
  const X = Array.from({ length: 40 }, (_, i) => lerp(0.62, -5.5, i / 39)),
    sx = x => 1 + 0.42 * smooth(-x, 0.2, 5.5);
  g.add(
    new THREE.Mesh(
      sweep(
        X.map(x => V(x, 0.1, cz - (sx(x) - 1) * hz * 0.4)),
        {
          sec: t => {
            const x = lerp(0.62, -5.5, t),
              k = x > 0.1 ? lerp(1.0, 0.9, (x - 0.1) / 0.52) : 1;
            return [hy * sx(x) * k, hz * sx(x) * k, 2.25];
          },
          up: () => V(0, 0, 1),
          cols: 56,
        },
      ),
      skin,
    ),
  );
  {
    const arm = g.children.at(-1).geometry,
      down = new THREE.Mesh(
        downHair(arm, 760, (q, n) => n.z > 0.15 && q.x > -1.5 && q.x < 0.55 && rnd() < smooth(-q.x, -0.7, 1.4) + 0.12),
        phys({ color: 0x7a573d, roughness: 0.6, side: THREE.DoubleSide }),
      );
    hairs.push(down);
    g.add(down);
  }
  const cuff = (x0, col, r, mat) => {
    const pr = Array.from({ length: 46 }, (_, i) => V(lerp(x0, -6, i / 45), 0.1, cz));
    const s = sweep(pr, {
      sec: t => {
        const w = Math.sin(t * 60) * 0.018 * smooth(t, 0.03, 0.2) + Math.sin(t * 23 + 1) * 0.03 * smooth(t, 0.05, 0.3),
          e = t < 0.012 ? -0.05 : 0;
        return [hy * r + 0.5 * t + w + e, hz * r + 0.05 + 0.42 * t + w * 1.4 + e, 2.3];
      },
      up: () => V(0, 0, 1),
      cols: 72,
      caps: false,
    });
    return new THREE.Mesh(
      s,
      phys({
        color: col,
        roughness: 0.9,
        normalMap: TX.weave,
        normalScale: new THREE.Vector2(0.5, 0.5),
        sheen: 0.5,
        sheenRoughness: 0.6,
        sheenColor: new THREE.Color(mat),
        side: THREE.DoubleSide,
      }),
    );
  };
  g.add(cuff(-1.45, 0xe9e7e2, 1.17, 0xffffff), cuff(-1.85, 0x20242d, 1.32, 0x5a6478));
  if (TX.wool && TX.wool.map)
    Object.assign(g.children.at(-1).material, { map: TX.wool.map, normalMap: TX.wool.normalMap }).color.setHex(
      0x7d86a0,
    );
  return g;
}
function applySkin(i) {
  const s = SKINS[i];
  for (const h of hairs) h.visible = !!s.scan;
  for (const m of skinMats) {
    m.color.setHex(s.scan && !m.userData.scan ? s.hand : s.color);
    const map = m.userData.scan ? (s.scan ? scanTex.skin || scanTex.col : null) : s.scan ? TX.mottle : null;
    if (m.map !== map) {
      m.map = map;
      m.needsUpdate = true;
    }
    m.roughness = m.roughnessMap ? s.rough * 1.35 : s.rough;
    m.sheen = s.scan ? 0.25 : 0.1;
    m.clearcoat = s.scan ? 0 : 0.25;
    m.clearcoatRoughness = 0.4;
  }
}
