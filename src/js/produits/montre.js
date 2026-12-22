/** AURA CHRONO */
function buildWatch() {
  const P = newProduct('watch', -1.1);
  engraveMat(P, 1024, 256);
  const CY = 0.1,
    oct = th => {
      const s = PI / 4,
        k = ((((th + s / 2) % s) + s) % s) - s / 2;
      return Math.cos(s / 2) * Math.min(1 / Math.cos(k), 1.066);
    };
  const O = (pr, crease = 0.45) => {
    // profil : [r, z, q] ; q = 1 octogone, 0 cercle
    const cols = 96,
      g = grid(
        pr.length - 1,
        cols,
        (i, j) => {
          const th = (j / cols) * PI * 2,
            r = pr[i][0] * lerp(1, oct(th), pr[i][2]);
          return V(Math.cos(th) * r, Math.sin(th) * r + CY, pr[i][1]);
        },
        { wrapU: true, planar: p => [p.x * 0.8, p.y * 0.8] },
      );
    return toCreasedNormals(g, crease);
  };
  const Z = (pr, o = {}) => loft(pr, { axis: 'z', cols: 96, ...o }).translate(0, CY, 0);
  P.part(
    [0, 0, 0.1],
    [
      [
        O([
          [0.3, -0.2, 0],
          [0.62, -0.2, 0],
          [0.7, -0.17, 1],
          [0.84, -0.1, 1],
          [0.845, -0.06, 1],
          [0.845, 0.02, 1],
          [0.83, 0.035, 1],
          [0.6, 0.035, 1],
        ]),
        'primary',
      ],
      [
        Z([
          [0, -0.215],
          [0.55, -0.215, 0.01],
          [0.58, -0.2],
        ]),
        'steel',
      ],
      ...[-1, 1].map(s => [xf(rbox(0.8, 0.34, 0.15, 0.045), [0, CY + s * 0.8, -0.13], [s * -0.22, 0, 0]), 'primary']),
    ],
  );
  P.part([-0.35, 0, 0], [[xf(new THREE.PlaneGeometry(0.5, 0.105), [-0.7835, CY, -0.02], [0, -PI / 2, 0]), 'engrave']]);
  P.part(
    [0, 0, 0.85],
    [
      [
        O([
          [0.8, 0.03, 1],
          [0.835, 0.04, 1],
          [0.835, 0.062, 1],
          [0.785, 0.108, 1],
        ]),
        'steel',
      ],
      [
        O([
          [0.785, 0.108, 1],
          [0.655, 0.122, 0],
        ]),
        'primary',
      ],
      [
        O([
          [0.655, 0.122, 0],
          [0.63, 0.105, 0],
          [0.622, 0.05, 0],
        ]),
        'steel',
      ],
      ...Array.from({ length: 8 }, (_, i) => {
        const a = ((i + 0.5) * PI) / 4,
          r = 0.725;
        const g = merge([
          xf(cyl(0.036, 0.036, 0.02, 24), [0, 0, 0], [PI / 2, 0, 0]),
          xf(new THREE.TorusGeometry(0.036, 0.005, 6, 24), [0, 0, 0.006]),
        ]);
        return [xf(g, [Math.cos(a) * r, CY + Math.sin(a) * r, 0.118]), 'steel'];
      }),
      ...Array.from({ length: 8 }, (_, i) => {
        const a = ((i + 0.5) * PI) / 4,
          r = 0.725;
        return [
          xf(rbox(0.052, 0.008, 0.006, 0.001, 1), [Math.cos(a) * r, CY + Math.sin(a) * r, 0.1285], [0, 0, a + PI / 2]),
          'dark',
        ];
      }),
    ],
  );
  const glass = (P.mats.crystal = phys({
    color: 0x000000,
    roughness: 0.02,
    metalness: 0,
    transparent: true,
    opacity: 0.1,
    envMapIntensity: 1.6,
    depthWrite: false,
  }));
  const gg = P.part(
    [0, 0, 1.15],
    [
      [
        Z([
          [0.628, 0.09],
          [0.626, 0.125, 0.01],
          [0.55, 0.137],
          [0.3, 0.145],
          [0, 0.148],
        ]),
        glass,
      ],
    ],
  );
  gg.children[0].castShadow = false;
  // Cadran guilloché, index appliqués
  P.dial = texFrom(mkCanvas(1024), true);
  P.dial.canvas = P.dial.image;
  const dialMat = phys({
    map: P.dial,
    normalMap: TX.tapis,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.34,
    metalness: 0.55,
  });
  const lume = phys({ color: 0xe9f2ea, roughness: 0.55, emissive: 0x9fe8c0, emissiveIntensity: 0.06 });
  const idx = [],
    lum = [];
  for (let i = 0; i < 12; i++) {
    const a = PI / 2 - (i * PI) / 6,
      tw = i % 3 === 0 ? 0.15 : 0.1,
      off = i === 0 ? [-0.028, 0.028] : [0];
    if (i === 3) continue;
    for (const o of off) {
      const r = 0.475 - (tw - 0.1) / 2,
        p = [Math.cos(a) * r - Math.sin(a) * o, CY + Math.sin(a) * r + Math.cos(a) * o, 0.064];
      idx.push(xf(rbox(tw, 0.036, 0.022, 0.005, 2), p, [0, 0, a]));
      lum.push(xf(rbox(tw - 0.025, 0.016, 0.006, 0.002, 1), [p[0], p[1], 0.0755], [0, 0, a]));
    }
  }
  P.part(
    [0, 0, 0.55],
    [
      [new THREE.CircleGeometry(0.625, 96).translate(0, CY, 0.05), dialMat],
      [merge(idx), 'steel'],
      [merge(lum), lume],
      [xf(rbox(0.15, 0.11, 0.012, 0.006), [0.44, CY, 0.055]), 'steel'],
      [
        xf(new THREE.PlaneGeometry(0.125, 0.085), [0.44, CY, 0.0615]),
        (() => {
          const c = mkCanvas(128, 88),
            x = c.getContext('2d');
          x.fillStyle = '#f5f5f0';
          x.fillRect(0, 0, 128, 88);
          x.fillStyle = '#111';
          x.font = '600 70px Inter';
          x.textAlign = 'center';
          x.fillText(new Date().getDate(), 64, 70);
          return phys({ map: texFrom(c, true), roughness: 0.6 });
        })(),
      ],
    ],
  );
  const hand = (len, w, z, tail, mat, lu) => {
    const g = new THREE.Group();
    g.position.set(0, CY, z);
    const s = new THREE.Shape(
      [
        [-w, -tail],
        [w, -tail],
        [w * 1.15, len * 0.8],
        [0, len],
        [-w * 1.15, len * 0.8],
      ].map(p => new THREE.Vector2(...p)),
    );
    const m = new THREE.Mesh(
      new THREE.ExtrudeGeometry(s, {
        depth: 0.006,
        bevelEnabled: true,
        bevelSize: 0.003,
        bevelThickness: 0.004,
        bevelSegments: 2,
      }),
      mat,
    );
    m.castShadow = true;
    g.add(m);
    if (lu) {
      const l = new THREE.Mesh(rbox(w * 1.1, len * 0.52, 0.004, 0.001, 1), lu);
      l.position.set(0, len * 0.5, 0.0115);
      g.add(l);
    }
    return g;
  };
  const HG = P.part([0, 0, 0.68], [[xf(cyl(0.034, 0.034, 0.04, 24), [0, CY, 0.095], [PI / 2, 0, 0]), 'steel']]);
  P.hands = {
    h: hand(0.29, 0.022, 0.066, 0.07, P.mats.steel, lume),
    m: hand(0.45, 0.016, 0.08, 0.08, P.mats.steel, lume),
    s: hand(0.5, 0.0045, 0.096, 0.15, P.mats.accent),
  };
  HG.add(P.hands.h, P.hands.m, P.hands.s);
  // Couronne moletée + poussoirs
  P.part(
    [0.55, 0, 0],
    [
      [
        xf(
          loft(
            [
              [0, 0],
              [0.7, 0],
              [1, 0.02, 0.01],
              [1, 0.13, 0.015],
              [0.8, 0.15, 0.01],
              [0, 0.155],
            ],
            {
              a: 0.098,
              b: 0.098,
              axis: 'x',
              cols: 120,
              mod: (t, p) => (p[0] > 0.95 ? 1 + 0.035 * Math.cos(t * 30) : 1),
            },
          ),
          [0.81, CY, -0.02],
        ),
        'steel',
      ],
      [xf(cyl(0.06, 0.06, 0.1, 24), [0.78, CY, -0.02], [0, 0, PI / 2]), 'steel'],
      ...[-1, 1].map(s => [
        xf(
          loft(
            [
              [0, 0],
              [1, 0, 0.01],
              [1, 0.09, 0.02],
              [0, 0.095],
            ],
            { a: 0.062, b: 0.085, n: 4, axis: 'x', cols: 32 },
          ),
          [0.665, CY + s * 0.39, -0.02],
          [0, 0, (s * PI) / 4],
        ),
        'steel',
      ]),
    ],
  );
  // Mouvement
  const gears = [],
    rubis = [];
  for (const [x, y, r, k] of [
    [0.2, 0.18, 0.2, 26],
    [-0.22, 0.1, 0.26, 34],
    [0.05, -0.24, 0.23, 30],
    [-0.2, -0.26, 0.12, 16],
    [0.33, -0.12, 0.14, 18],
  ]) {
    gears.push(
      xf(
        loft(
          [
            [0, 0],
            [1, 0],
            [1, 0.02],
            [0, 0.02],
          ],
          {
            a: r,
            b: r,
            axis: 'z',
            cols: k * 4,
            mod: (t, p) => (p[0] === 1 ? 1 + 0.04 * Math.sign(Math.cos(t * k)) : 1),
          },
        ),
        [x, y + CY, -0.03 - r * 0.1],
      ),
    );
    rubis.push(xf(cyl(0.022, 0.022, 0.03, 16), [x, y + CY, -0.01 - r * 0.1], [PI / 2, 0, 0]));
  }
  P.part(
    [0, 0, 0.32],
    [
      [
        Z([
          [0, -0.14],
          [0.58, -0.14, 0.01],
          [0.58, -0.09, 0.01],
          [0, -0.09],
        ]),
        'steel',
      ],
      [merge(gears), 'copper'],
      [merge(rubis), phys({ color: 0xc01040, roughness: 0.1, clearcoat: 1 })],
    ],
  );
  // Bracelets : caoutchouc (série) / maillons titane (option)
  const ry = 1.14,
    rz = 0.86,
    cz = -0.98,
    arc = f => V(0, CY + Math.sin(f) * ry, cz + Math.cos(f) * rz),
    a0 = 0.92,
    a1 = 2 * PI - 0.92,
    up = (t, p) => V(0, (p.y - CY) / ry, (p.z - cz) / rz);
  const sp = Array.from({ length: 80 }, (_, i) => arc(lerp(a0, a1, i / 79)));
  P.rubberStrap = P.part(
    [0, 0, -0.6],
    [
      [
        sweep(sp, {
          sec: t => [lerp(0.46, 0.35, smooth(Math.abs(t - 0.5) < 0.5 ? 0.5 - Math.abs(t - 0.5) : 0, 0, 0.3)), 0.055, 5],
          up,
          cols: 28,
        }),
        'rubber',
      ],
      ...[-0.16, 0.16].map(o => [
        sweep(
          sp.map(p =>
            p
              .clone()
              .add(V(o, 0, 0))
              .add(up(0, p).normalize().multiplyScalar(0.05)),
          ),
          { sec: () => [0.05, 0.014, 3], up, cols: 10 },
        ),
        'rubber',
      ]),
      [xf(rbox(0.8, 0.3, 0.05, 0.02), [0, CY, cz - rz - 0.06]), 'steel'],
    ],
  );
  const c1 = [],
    c2 = [],
    K = 34;
  for (let i = 0; i <= K; i++) {
    const f = lerp(a0, a1, i / K),
      p = arc(f),
      q = arc(f + 0.01).sub(arc(f - 0.01)),
      rot = -Math.atan2(q.z, q.y),
      w = lerp(0.92, 0.72, smooth(0.5 - Math.abs(i / K - 0.5), 0, 0.3));
    const L = ((5.85 * 1.0) / K) * 0.87;
    c1.push(xf(rbox(w * 0.4, L, 0.085, 0.018, 2), p.toArray(), [-rot, 0, 0]));
    for (const s of [-1, 1]) c2.push(xf(rbox(w * 0.27, L, 0.1, 0.02, 2), [s * w * 0.35, p.y, p.z], [-rot, 0, 0]));
  }
  P.metalStrap = P.part(
    [0, 0, -0.6],
    [
      [merge(c1), 'steel'],
      [merge(c2), 'primary'],
    ],
  );
  P.setAddon = v => {
    P.metalStrap.visible = v;
    P.rubberStrap.visible = !v;
  };
  P.setAddon(false);
  P.setTime = d => {
    const s = d.getSeconds() + d.getMilliseconds() / 1000,
      m = d.getMinutes() + s / 60,
      h = (d.getHours() % 12) + m / 60;
    P.hands.s.rotation.z = (-s / 60) * PI * 2;
    P.hands.m.rotation.z = (-m / 60) * PI * 2;
    P.hands.h.rotation.z = (-h / 12) * PI * 2;
  };
  return P;
}
