/** Cheveux, sourcils, cils, barbe et duvet, poil par poil */
/** Duvet du poignet */
function downHair(geo, count, ok) {
  const g = geo.index ? geo.toNonIndexed() : geo,
    p = g.attributes.position,
    T = p.count / 3,
    pos = [],
    nor = [],
    A = V(),
    B = V(),
    C = V(),
    N = V(),
    d = V(),
    s = V(),
    q = V();
  for (let k = 0, m = 0; k < count && m < count * 60; m++) {
    const t = (rnd() * T) | 0;
    A.fromBufferAttribute(p, t * 3);
    B.fromBufferAttribute(p, t * 3 + 1);
    C.fromBufferAttribute(p, t * 3 + 2);
    const a = Math.sqrt(rnd()),
      b = rnd();
    q.set(0, 0, 0)
      .addScaledVector(A, 1 - a)
      .addScaledVector(B, a * (1 - b))
      .addScaledVector(C, a * b);
    N.copy(B).sub(A).cross(C.clone().sub(A)).normalize();
    if (!ok(q, N)) continue;
    k++;
    d.set(0.55 + rnd() * 0.5, -0.35 + (rnd() - 0.5) * 0.7, 0)
      .addScaledVector(N, 0.3)
      .normalize();
    s.copy(N).cross(d).normalize();
    const l = 0.05 + rnd() * 0.09,
      w = 0.00055,
      e = q
        .clone()
        .addScaledVector(d, l)
        .addScaledVector(N, -l * 0.22),
      M = q.clone().addScaledVector(d, l * 0.5),
      v = [
        q.clone().addScaledVector(s, -w),
        q.clone().addScaledVector(s, w),
        M.clone().addScaledVector(s, w * 0.8),
        q.clone().addScaledVector(s, -w),
        M.clone().addScaledVector(s, w * 0.8),
        M.clone().addScaledVector(s, -w * 0.8),
        M.clone().addScaledVector(s, -w * 0.8),
        M.clone().addScaledVector(s, w * 0.8),
        e,
      ];
    for (const z of v) {
      pos.push(z.x, z.y, z.z);
      nor.push(N.x, N.y, N.z);
    }
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  o.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return o;
}
/* Implantation en coordonnées du scan : hauteur de la ligne des cheveux selon la profondeur */
const HAIRLINE = [
  [-3, -0.3],
  [-1.4, -0.2],
  [-0.85, 0.25],
  [-0.45, 1.05],
  [-0.28, 1.95],
  [0.2, 2.12],
  [0.62, 2.0],
  [0.74, 1.25],
  [1.0, 1.3],
  [1.12, 2.0],
  [1.32, 2.6],
  [1.6, 2.86],
  [1.95, 3.0],
  [2.4, 3.1],
];
const scalp = (x, y, z) => {
  let i = 1;
  while (i < HAIRLINE.length - 1 && HAIRLINE[i][0] < z) i++;
  const [a, h] = HAIRLINE[i - 1],
    [b, k] = HAIRLINE[i];
  return (
    y - lerp(h, k, clamp((z - a) / (b - a), 0, 1)) + 0.05 * Math.sin(x * 9 + z * 5) + 0.03 * Math.sin(x * 23 - z * 17)
  );
};
/** Cheveux courts, sourcils, cils et barbe naissante : rubans effilés plantés sur le scan */
async function growHair(src, img, flat, breathe) {
  const p = src.attributes.position,
    n = src.attributes.normal,
    u = src.attributes.uv,
    ix = src.index.array,
    T = ix.length / 3;
  const c = mkCanvas(1024),
    cx = c.getContext('2d');
  cx.drawImage(img, 0, 0, 1024, 1024);
  const D = cx.getImageData(0, 0, 1024, 1024).data;
  const A = V(),
    B = V(),
    C = V(),
    cum = new Float32Array(T);
  let sum = 0,
    total = 0; // les triangles sans poil sont écartés d'emblée : même densité, moins d'essais
  for (let t = 0; t < T; t++) {
    A.fromBufferAttribute(p, ix[t * 3]);
    B.fromBufferAttribute(p, ix[t * 3 + 1]);
    C.fromBufferAttribute(p, ix[t * 3 + 2]);
    const bald =
      Math.max(A.y, B.y, C.y) < -1 ||
      (Math.max(A.z, B.z, C.z) < 0.55 && Math.max(...[A, B, C].map(q => scalp(q.x, q.y, q.z))) < -0.4);
    const area = B.sub(A).cross(C.sub(A)).length() / 2;
    total += area;
    if (!bald) sum += area;
    cum[t] = sum;
  }
  const pos = [],
    nor = [],
    idx = [],
    P = V(),
    N = V(),
    dir = V(),
    side = V(),
    q = V(),
    nn = V(),
    ln = V();
  const face = [];
  let crop = false;
  const strand = (o, up, d, len, w, bend) => {
    // deux segments, pointe effilée
    side
      .set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5)
      .cross(d)
      .normalize();
    const i = pos.length / 3;
    for (const [s, k] of [
      [0, 1],
      [0.55, 0.8],
      [1, 0],
    ]) {
      q.copy(o)
        .addScaledVector(d, len * s)
        .addScaledVector(bend, len * s * s);
      nn.copy(up).multiplyScalar(0.8).addScaledVector(d, 0.35);
      for (const e of k ? [-1, 1] : [0]) {
        pos.push(q.x + side.x * w * k * e, q.y + side.y * w * k * e, q.z + side.z * w * k * e);
        const l = ln
          .copy(nn)
          .addScaledVector(side, e * 0.5)
          .normalize();
        nor.push(l.x, l.y, l.z);
      }
    }
    (crop ? idx : face).push(i, i + 1, i + 2, i + 1, i + 3, i + 2, i + 2, i + 3, i + 4);
  };
  const small = innerWidth < 768,
    tries = ((small ? 120000 : 420000) * sum) / total,
    W = small ? 0.0075 : 0.0034,
    bend = V();
  for (let k = 0; k < tries; k++) {
    if (breathe && k % 12000 === 11999) await breathe();
    let r = rnd() * sum,
      lo = 0,
      hi = T - 1;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      cum[m] < r ? (lo = m + 1) : (hi = m);
    }
    let a = rnd(),
      b = rnd();
    if (a + b > 1) {
      a = 1 - a;
      b = 1 - b;
    }
    const w = 1 - a - b,
      [i, j, l] = [ix[lo * 3], ix[lo * 3 + 1], ix[lo * 3 + 2]];
    P.set(0, 0, 0)
      .addScaledVector(A.fromBufferAttribute(p, i), w)
      .addScaledVector(B.fromBufferAttribute(p, j), a)
      .addScaledVector(C.fromBufferAttribute(p, l), b);
    if (P.y < -1) continue;
    const X = P.x + 0.08,
      ax = Math.abs(X),
      z = P.z,
      h = scalp(P.x, P.y, z);
    N.set(0, 0, 0)
      .addScaledVector(A.fromBufferAttribute(n, i), w)
      .addScaledVector(B.fromBufferAttribute(n, j), a)
      .addScaledVector(C.fromBufferAttribute(n, l), b)
      .normalize();
    if (h > 0) {
      if (rnd() > smooth(h, -0.06, 0.34)) continue;
      const top = smooth(P.y, 2.5, 3.5);
      let len = lerp(0.085, 0.27, top) * (0.7 + rnd() * 0.5) * smooth(h, -0.25, 0.3);
      if (flat) len *= lerp(0.3, 1, smooth(Math.abs(z + 0.15), 0.25, 0.6));
      dir.copy(N).multiplyScalar(lerp(0.75, 0.62, top));
      dir.x += (rnd() - 0.5) * 0.45 + 0.22 * top;
      dir.y += lerp(-0.55, 0.08, top) + (rnd() - 0.5) * 0.3;
      dir.z += lerp(-0.35, 0.62, top) + (rnd() - 0.5) * 0.4;
      dir.normalize();
      bend.set(0.12 * top, -0.3, 0.22 * top).addScaledVector(N, -0.12);
      crop = true;
      strand(P, N, dir, len, W, bend);
      crop = false;
      continue;
    }
    if (z < 0.55 || (N.z < -0.1 && P.y > 0.5)) continue;
    const U = u.getX(i) * w + u.getX(j) * a + u.getX(l) * b,
      Y = 1 - (u.getY(i) * w + u.getY(j) * a + u.getY(l) * b),
      o = ((((((Y % 1) + 1) % 1) * 1023) | 0) * 1024 + (((((U % 1) + 1) % 1) * 1023) | 0)) * 4,
      lum = (D[o] + D[o + 1] + D[o + 2]) / 3,
      red = D[o] - D[o + 1];
    if (P.y > 1.88 && P.y < 2.25 && ax > 0.14 && ax < 1.25 && z > 1.2) {
      // sourcils : là où la photo est sombre
      for (let e = 0; e < 3; e++)
        if (lum < 118 && rnd() < (135 - lum) / 70) {
          dir
            .set(Math.sign(X) * (0.9 + rnd() * 0.3), 0.42 - ax * 0.5 + (rnd() - 0.5) * 0.4, 0.1)
            .addScaledVector(N, 0.3)
            .normalize();
          bend.set(0, -0.25, -0.1);
          strand(
            P.clone().add(V((rnd() - 0.5) * 0.05, (rnd() - 0.5) * 0.025, 0.004)),
            N,
            dir,
            0.06 + rnd() * 0.06,
            0.0023,
            bend,
          );
        }
    } else if (
      P.y < 0.85 &&
      P.y > -0.75 &&
      z > 0.55 &&
      red < 58 &&
      rnd() < smooth(z, 0.55, 1.3) * (1 - smooth(P.y, 0.5, 0.82))
    ) {
      dir
        .copy(N)
        .multiplyScalar(0.55)
        .add(V((rnd() - 0.5) * 0.5, -0.7, 0.1))
        .normalize();
      strand(P, N, dir, 0.01 + rnd() * 0.013, 0.0017, bend.set(0, -0.1, 0));
    }
  }
  // cils : bord de la paupière close, retrouvé par lancer de rayons sur le scan
  const probe = new THREE.Mesh(src),
    rc = new THREE.Raycaster();
  probe.updateMatrixWorld();
  for (const s of [-1, 1])
    for (let k = 0; k < 240; k++) {
      const t = rnd(),
        x = -0.08 + s * lerp(0.3, 0.93, t),
        y = LASH(t) + 0.045 + (rnd() - 0.5) * 0.014;
      rc.set(V(x, y, 4), V(0, 0, -1));
      const hit = rc.intersectObject(probe)[0];
      if (!hit) continue;
      dir.set(s * (t - 0.4) * 0.9 + (rnd() - 0.5) * 0.2, -0.62, 0.7).normalize();
      bend.set(0, 0.42, 0.1);
      strand(hit.point, hit.face.normal, dir, 0.06 + 0.05 * t + rnd() * 0.035, 0.0024, bend);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setIndex(face.concat(idx));
  g.userData.lite = face.length + Math.floor((idx.length / 9) * 0.24) * 9;
  return g;
}
/** Chevelure complète pour les photos, allégée pour l'animation */
const hairDetail = full => {
  for (const h of hairs)
    if (h.geometry.userData.lite) h.geometry.setDrawRange(0, full ? Infinity : h.geometry.userData.lite);
};
const LASH = t => 1.63 - 0.1 * Math.sin(t * PI) + 0.03 * t; // courbe de la paupière, du nez vers la tempe
