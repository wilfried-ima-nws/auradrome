/** AURA ORB */
function buildSpeaker() {
  const P = newProduct('speaker', -1.1);
  engraveMat(P, 1024, 256);
  const C = 0.25,
    R = 0.76,
    cap = (a0, a1, s) => {
      const o = [];
      for (let i = 0; i <= 20; i++) {
        const a = lerp(a0, a1, i / 20);
        o.push([Math.sin(a) * R, C + s * Math.cos(a) * R]);
      }
      return o;
    };
  const L = (pr, o = {}) => loft(pr, { cols: 96, ...o });
  P.part(
    [0, 0.55, 0],
    [
      [
        L([
          [0.24, C + 0.69],
          [0.24, C + 0.722],
          ...cap(0.33, 1.02, 1),
          [R * 0.855, C + R * 0.505],
          [R * 0.8, C + R * 0.5],
          [0.2, C + R * 0.5],
        ]),
        'primary',
      ],
      [
        L([
          [0.24, C + 0.712],
          [0.22, C + 0.706],
          [0, C + 0.698],
        ]),
        'glassBlack',
      ],
      [
        L(
          [
            [0.17, C + 0.7],
            [0.17, C + 0.706, 0.002],
            [0.162, C + 0.706, 0.002],
            [0.162, C + 0.7],
          ],
          { closed: true },
        ),
        'accent',
      ],
    ],
  );
  // Grille : ailettes individuelles usinées
  const blade = sweep(
    Array.from({ length: 13 }, (_, i) => {
      const a = lerp(1.06, PI - 1.06, i / 12);
      return V(Math.sin(a) * 0.715, C + Math.cos(a) * 0.715, 0);
    }),
    { sec: () => [0.0075, 0.034, 5], up: (t, p) => V(p.x, p.y - C, 0), cols: 8, caps: false },
  );
  P.part(
    [0, 0, 0],
    [[merge(Array.from({ length: 84 }, (_, i) => blade.clone().rotateY((i / 84) * PI * 2))), 'secondary']],
  );
  P.part(
    [0, 0.1, 0],
    [
      [new THREE.SphereGeometry(0.25, 48, 32).translate(0, C, 0), 'steel'],
      ...[-0.15, 0, 0.15].map(y => [
        new THREE.TorusGeometry(Math.sqrt(0.0625 - y * y) + 0.004, 0.016, 10, 64)
          .rotateX(PI / 2)
          .translate(0, C + y, 0),
        'accent',
      ]),
      ...[-1, 1].map(s => [
        L(
          [
            [0.5, C + s * 0.37],
            [0.46, C + s * 0.37],
            [0.44, C + s * 0.35],
            [0.2, C + s * 0.28],
            [0, C + s * 0.3],
          ],
          { cols: 48 },
        ),
        'steel',
      ]),
    ],
  );
  P.part(
    [0, -0.3, 0],
    [
      [
        L(
          [...cap(1.02, 0.02, -1).map(p => p), [0, C - R]].reverse().concat([
            [R * 0.855, C - R * 0.505],
            [R * 0.8, C - R * 0.5],
            [0.2, C - R * 0.5],
          ]),
        ),
        'primary',
      ],
      [xf(cyl(0.2, 0.2, 0.12, 48), [0, C - 0.5, 0]), 'copper'],
    ],
  );
  const tilt = g => xf(xf(g, [0, 0, 0], [0.32, 0, -0.2]), [0, C, 0]);
  P.part(
    [0, 0.28, 0],
    [
      [
        tilt(
          L(
            [
              [1.1, -0.045, 0.015],
              [1.125, 0, 0.02],
              [1.1, 0.045, 0.015],
              [1.045, 0.04, 0.01],
              [1.045, -0.04, 0.01],
            ].concat([[1.1, -0.045]]),
            { cols: 128, closed: true },
          ),
        ),
        'steel',
      ],
      [
        tilt(
          L(
            [
              [1.046, -0.012],
              [1.038, 0],
              [1.046, 0.012],
            ],
            { cols: 128 },
          ),
        ),
        'accent',
      ],
    ],
  );
  P.part(
    [0, -0.55, 0],
    [
      [
        L([
          [0, -1.085],
          [0.86, -1.085, 0.02],
          [0.9, -1.05, 0.04],
          [0.88, -0.88, 0.03],
          [0.8, -0.8, 0.07],
          [0.5, -0.775, 0.06],
          [0.34, -0.8, 0.04],
          [0, -0.81],
        ]),
        'primary',
      ],
      [
        L([
          [0.84, -1.1],
          [0.84, -1.08],
          [0, -1.08],
        ]),
        'rubber',
      ],
      [
        L(
          [
            [0.5, -0.769],
            [0.5, -0.765],
            [0.485, -0.765],
            [0.485, -0.772],
          ],
          { closed: true },
        ),
        'accent',
      ],
    ],
  );
  const pl = new THREE.CylinderGeometry(0.897, 0.912, 0.125, 40, 1, true, -0.36, 0.72).translate(0, -0.965, 0);
  P.part([0, -0.55, 0.22], [[pl, 'engrave']]);
  P.mats.engrave.side = THREE.DoubleSide;
  P.light = new THREE.PointLight(0xffffff, 1.2, 2.2, 1.6);
  P.light.position.set(0, C, 0);
  P.group.add(P.light);
  return P;
}
