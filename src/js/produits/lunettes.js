/** AURA VISION */
function buildVision() {
  const P = newProduct('vision', -0.17);
  engraveMat(P, 1024, 192);
  const bend = (x, y, z = 0) => V(x, y, 0.63 - 0.15 * x * x + z - (y - 0.15) * 0.06),
    CX = 0.475,
    CY = 0.13,
    HW = 0.385,
    HH = 0.265;
  const outline = (s, k, N = 72) =>
    Array.from({ length: N }, (_, i) => {
      const a = (i / N) * PI * 2,
        r = superR(a, HW, HH, 3) * k;
      let x = Math.cos(a) * r,
        y = Math.sin(a) * r;
      x += (y / HH) * 0.035;
      if (x < 0 && y < 0) x *= 1 - 0.16 * (y / HH) * (x / HW);
      return bend(s * (CX + x), CY + y);
    });
  const bar = Array.from({ length: 60 }, (_, i) => {
    const x = lerp(-0.9, 0.9, i / 59);
    return bend(x, CY + HH + 0.028 - 0.05 * Math.pow(Math.abs(x) / 0.9, 4), 0.004);
  });
  const fwd = () => V(0, 1, 0);
  P.part(
    [0, 0.16, 0.62],
    [
      ...[-1, 1].map(s => {
        const c = bend(s * CX, CY);
        return [
          sweep(outline(s, 1.035), {
            closed: true,
            sec: () => [0.043, 0.021, 3],
            up: (t, p) => p.clone().sub(c),
            cols: 14,
          }),
          'primary',
        ];
      }),
      [
        sweep(bar, {
          sec: t => {
            const k = 1 - Math.abs(t - 0.5) * 2;
            return [lerp(0.05, 0.066, k), 0.034, 3.5];
          },
          up: fwd,
          cols: 24,
        }),
        'primary',
      ],
      [
        sweep(
          curve(
            [bend(-0.098, 0.205, 0.0), bend(-0.05, 0.24, 0.008), bend(0.05, 0.24, 0.008), bend(0.098, 0.205, 0.0)],
            16,
          ),
          { sec: () => [0.03, 0.02, 3], up: fwd, cols: 14 },
        ),
        'primary',
      ],
      ...[-1, 1].map(s => [
        xf(cyl(0.024, 0.024, 0.02, 28), bend(s * 0.8, CY + HH + 0.008, 0.066).toArray(), [PI / 2, 0, 0]),
        'glassBlack',
      ]),
      [xf(cyl(0.03, 0.03, 0.02, 28), bend(0, CY + HH + 0.028, 0.064).toArray(), [PI / 2, 0, 0]), 'glassBlack'],
      ...[-1, 1].map(s => [
        xf(new THREE.TorusGeometry(0.026, 0.004, 8, 28), bend(s * 0.8, CY + HH + 0.008, 0.077).toArray()),
        'steel',
      ]),
    ],
  );
  P.part(
    [0, 0.2, 0.74],
    [
      [
        merge(
          [-1, 1].map(s =>
            sweep(
              bar.filter(p => s * p.x > 0.07 && s * p.x < 0.72).map(p => p.clone().add(V(0, 0.0, 0.062))),
              { sec: () => [0.004, 0.006, 3], up: fwd, cols: 8 },
            ),
          ),
        ),
        'accent',
      ],
    ],
  );
  // Verres teintés + guide d'ondes
  const lens = (P.mats.lens = phys({
    color: 0x0a1c2b,
    roughness: 0.03,
    metalness: 0.1,
    transparent: true,
    opacity: 0.52,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    iridescence: 0.7,
    iridescenceIOR: 1.6,
    iridescenceThicknessRange: [180, 320],
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const lg = [-1, 1].map(s => {
    const o = outline(s, 1.02),
      c = bend(s * CX, CY);
    return grid(
      8,
      72,
      (i, j) => {
        const q = c.clone().lerp(o[j % 72], 1 - i / 8);
        const b = bend(q.x, q.y, 0);
        return V(q.x, q.y, b.z + 0.012);
      },
      { wrapU: true },
    );
  });
  const LP = P.part([0, 0.16, 1], [[merge(lg), lens]]);
  LP.children[0].castShadow = false;
  const hud = (() => {
    const c = mkCanvas(512, 320),
      x = c.getContext('2d');
    x.strokeStyle = x.fillStyle = '#fff';
    x.lineWidth = 3;
    x.font = '600 54px "Space Grotesk"';
    x.fillText('10:08', 40, 80);
    x.font = '500 26px Inter';
    x.fillText('Rue de la Paix', 40, 124);
    x.fillText('250 m', 40, 158);
    x.beginPath();
    x.moveTo(420, 150);
    x.lineTo(420, 60);
    x.moveTo(390, 92);
    x.lineTo(420, 60);
    x.lineTo(450, 92);
    x.stroke();
    x.globalAlpha = 0.5;
    for (let i = 0; i < 26; i++)
      x.fillRect(42 + i * 16, 280 - (20 + 40 * Math.abs(Math.sin(i * 0.7))), 7, 20 + 40 * Math.abs(Math.sin(i * 0.7)));
    return texFrom(c);
  })();
  P.mats.hud = phys({
    color: 0x000000,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.9,
    alphaMap: hud,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    roughness: 1,
  });
  const hg = new THREE.PlaneGeometry(0.36, 0.225, 12, 1).translate(CX, CY + 0.01, 0),
    hp = hg.attributes.position;
  for (let i = 0; i < hp.count; i++) hp.setZ(i, bend(hp.getX(i), hp.getY(i)).z + 0.02);
  hg.computeVertexNormals();
  P.hudPart = P.part([0, 0.16, 1.15], [[hg, P.mats.hud]]);
  P.hudPart.children[0].castShadow = false;
  P.part(
    [0, 0.05, 0.4],
    [-1, 1].flatMap(s => [
      [
        xf(
          new THREE.SphereGeometry(0.05, 24, 16),
          [s * 0.125, 0.0, 0.535],
          [0.25, s * 0.6, s * -0.2],
          [0.36, 1.15, 0.62],
        ),
        phys({ color: 0xcfd6dd, roughness: 0.25, transparent: true, opacity: 0.55 }),
      ],
      [
        sweep(curve([bend(s * 0.165, 0.09, -0.03), V(s * 0.155, 0.07, 0.55), V(s * 0.132, 0.01, 0.53)], 12), {
          sec: () => [0.007, 0.007],
          up: fwd,
          cols: 8,
        }),
        'steel',
      ],
    ]),
  );
  [-1, 1].forEach(s => {
    const path = curve(
      [
        bend(s * 0.87, 0.35, -0.0),
        V(s * 0.935, 0.35, 0.47),
        V(s * 0.955, 0.345, 0.3),
        V(s * 0.955, 0.33, -0.1),
        V(s * 0.95, 0.31, -0.55),
        V(s * 0.945, 0.27, -0.76),
        V(s * 0.935, 0.11, -0.91),
        V(s * 0.92, -0.13, -1.03),
      ],
      60,
    );
    P.part(
      [s * 0.34, 0.12, -0.12],
      [
        [
          sweep(path, {
            sec: t => [
              t < 0.12 ? lerp(0.05, 0.066, t / 0.12) : lerp(0.066, 0.034, smooth(t, 0.3, 0.85)),
              lerp(0.03, 0.021, smooth(t, 0.05, 0.4)),
              3.4,
            ],
            up: () => V(s, 0, 0.0001),
            cols: 22,
          }),
          'secondary',
        ],
        [xf(cyl(0.014, 0.014, 0.15, 16), [s * 0.925, 0.345, 0.43]), 'steel'],
        [xf(rbox(0.012, 0.02, 0.3, 0.004), [s * 0.975, 0.28, 0.0]), 'dark'],
      ],
    );
    P.part(
      [s * 0.18, 0.12, -0.12],
      [
        [xf(rbox(0.014, 0.07, 0.5, 0.004), [s * 0.952, 0.33, 0.02]), 'pcb'],
        [xf(rbox(0.018, 0.06, 0.3, 0.008), [s * 0.95, 0.315, -0.35]), 'copper'],
      ],
    );
  });
  P.part(
    [0.52, 0.12, -0.12],
    [[xf(new THREE.PlaneGeometry(0.46, 0.072), [0.9795, 0.333, 0.08], [0, PI / 2, 0]), 'engrave']],
  );
  return P;
}
