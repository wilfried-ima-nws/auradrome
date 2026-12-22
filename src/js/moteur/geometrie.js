/** Formes : surfaces paramétriques, profils tournés, balayages */
function grid(rows, cols, f, { wrapU = false, wrapV = false, planar = null } = {}) {
  const pos = [],
    uv = [],
    idx = [],
    P = [];
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) P.push(f(i, j));
  const W = cols + 1,
    at = (i, j) => P[i * W + j];
  // UV en longueur réelle : le grain des matières garde la même échelle partout
  let per = 0;
  for (let i = 0; i <= rows; i++) {
    let l = 0;
    for (let j = 0; j < cols; j++) l += at(i, j).distanceTo(at(i, j + 1));
    per = Math.max(per, l);
  }
  let acc = 0;
  for (let i = 0; i <= rows; i++) {
    if (i) {
      let d = 0;
      for (let j = 0; j < cols; j++) d += at(i, j).distanceTo(at(i - 1, j));
      acc += d / cols;
    }
    for (let j = 0; j <= cols; j++) {
      const p = at(i, j);
      pos.push(p.x, p.y, p.z);
      planar ? uv.push(...planar(p)) : uv.push((j / cols) * per, acc);
    }
  }
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++) {
      const a = i * W + j,
        b = a + 1,
        c = a + W,
        d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  const c = P.reduce((s, p) => s.add(p), V(0, 0, 0)).divideScalar(P.length);
  let vol = 0;
  const t = V(),
    u = V(),
    w = V();
  for (let k = 0; k < idx.length; k += 3) {
    t.copy(P[idx[k]]).sub(c);
    u.copy(P[idx[k + 1]]).sub(c);
    w.copy(P[idx[k + 2]]).sub(c);
    vol += t.dot(u.cross(w));
  }
  if (vol < 0)
    for (let k = 0; k < idx.length; k += 3) {
      const q = idx[k + 1];
      idx[k + 1] = idx[k + 2];
      idx[k + 2] = q;
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const n = g.attributes.normal;
  const fuse = (a, b) => {
    t.fromBufferAttribute(n, a).add(u.fromBufferAttribute(n, b)).normalize();
    n.setXYZ(a, t.x, t.y, t.z);
    n.setXYZ(b, t.x, t.y, t.z);
  };
  if (wrapU) for (let i = 0; i <= rows; i++) fuse(i * W, i * W + cols);
  if (wrapV) for (let j = 0; j <= cols; j++) fuse(j, rows * W + j);
  // pôles : normale unique
  for (const i of [0, rows])
    if (at(i, 0).distanceTo(at(i, cols >> 1)) < 1e-6) {
      t.set(0, 0, 0);
      for (let j = 0; j <= cols; j++) t.add(u.fromBufferAttribute(n, i * W + j));
      t.normalize();
      for (let j = 0; j <= cols; j++) n.setXYZ(i * W + j, t.x, t.y, t.z);
    }
  return g;
}
const superR = (th, a, b, n) =>
  Math.pow(Math.pow(Math.abs(Math.cos(th)) / a, n) + Math.pow(Math.abs(Math.sin(th)) / b, n), -1 / n);

/** Arrondit un profil [[r, h, rayon?], ...] */
function roundProfile(pts, seg = 4) {
  const out = [];
  pts.forEach((p, i) => {
    const rad = p[2] || 0;
    if (!rad || !i || i === pts.length - 1) {
      out.push([p[0], p[1]]);
      return;
    }
    const A = pts[i - 1],
      B = pts[i + 1],
      da = Math.hypot(A[0] - p[0], A[1] - p[1]),
      db = Math.hypot(B[0] - p[0], B[1] - p[1]);
    const ka = Math.min(rad / da, 0.48),
      kb = Math.min(rad / db, 0.48);
    const s = [lerp(p[0], A[0], ka), lerp(p[1], A[1], ka)],
      e = [lerp(p[0], B[0], kb), lerp(p[1], B[1], kb)];
    for (let k = 0; k <= seg; k++) {
      const t = k / seg,
        m = 1 - t;
      out.push([m * m * s[0] + 2 * m * t * p[0] + t * t * e[0], m * m * s[1] + 2 * m * t * p[1] + t * t * e[1]]);
    }
  });
  return out;
}
/** Solide de révolution à section super-elliptique ; axis = direction de h */
function loft(
  profile,
  { a = 1, b = 1, n = 2, axis = 'y', cols = 64, seg = 4, closed = false, planar = null, mod = null } = {},
) {
  const pr = roundProfile(profile, seg);
  const put = { x: (p, q, h) => V(h, q, p), y: (p, q, h) => V(p, h, q), z: (p, q, h) => V(p, q, h) }[axis];
  return grid(
    pr.length - 1,
    cols,
    (i, j) => {
      const th = (j / cols) * PI * 2,
        R = superR(th, a, b, n) * pr[i][0] * (mod ? mod(th, pr[i]) : 1);
      return put(Math.cos(th) * R, Math.sin(th) * R, pr[i][1]);
    },
    { wrapU: true, wrapV: closed, planar },
  );
}
/** Balayage d'une section [demi-largeur, demi-hauteur, exposant] le long d'un chemin */
function sweep(pts, { closed = false, sec, up, cols = 20, caps = true } = {}) {
  const N = pts.length,
    rows = [];
  for (let i = 0; i < N; i++) {
    const p = pts[i],
      A = pts[closed ? (i - 1 + N) % N : Math.max(0, i - 1)],
      B = pts[closed ? (i + 1) % N : Math.min(N - 1, i + 1)];
    const T = B.clone().sub(A).normalize(),
      t = i / (closed ? N : N - 1);
    const U = up(t, p, T).clone();
    U.addScaledVector(T, -U.dot(T)).normalize();
    rows.push({ p, T, U, B: T.clone().cross(U), s: sec(t), k: 1 });
  }
  if (closed) rows.push(rows[0]);
  else if (caps) {
    const cap = (r, d) =>
      [
        [0.35, 0.9],
        [0.75, 0.62],
        [0.93, 0.3],
      ].map(([k, o]) => ({ ...r, p: r.p.clone().addScaledVector(r.T, d * o * Math.min(r.s[0], r.s[1]) * 0.6), k }));
    const z = (r, d) => ({ ...r, p: r.p.clone().addScaledVector(r.T, d * Math.min(r.s[0], r.s[1]) * 0.6), k: 0 });
    const F = rows[0],
      L = rows[N - 1];
    rows.unshift(z(F, -1), ...cap(F, -1));
    rows.push(...cap(L, 1).reverse(), z(L, 1));
  }
  return grid(
    rows.length - 1,
    cols,
    (i, j) => {
      const r = rows[i],
        th = (j / cols) * PI * 2,
        R = superR(th, r.s[0], r.s[1], r.s[2] || 2) * r.k;
      return r.p
        .clone()
        .addScaledVector(r.B, Math.cos(th) * R)
        .addScaledVector(r.U, Math.sin(th) * R);
    },
    { wrapU: true, wrapV: closed },
  );
}
const curve = (pts, n = 40, closed = false) => {
  const c = new THREE.CatmullRomCurve3(pts, closed, 'centripetal');
  const o = [];
  for (let i = 0; i < n; i++) o.push(c.getPoint(i / (closed ? n : n - 1)));
  return o;
};
const rbox = (w, h, d, r = 0.02, s = 3) => {
  const g = new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  return g;
};
const cyl = (r1, r2, h, s = 32) => new THREE.CylinderGeometry(r1, r2, h, s);
const xf = (g, p = [0, 0, 0], r = [0, 0, 0], s = 1) =>
  g.applyMatrix4(
    new THREE.Matrix4().compose(
      V(...p),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),
      typeof s === 'number' ? V(s, s, s) : V(...s),
    ),
  );
const merge = list =>
  mergeGeometries(
    list.map(g => {
      const q = g.index ? g.toNonIndexed() : g;
      for (const k in q.attributes) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k);
      return q;
    }),
  );
