/** Intérieur de l’enceinte et écrin de livraison */
async function buildInterior() {
  const g = new THREE.Group(),
    t = await new THREE.TextureLoader()
      .loadAsync('https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/walnut_veneer/walnut_veneer_diff_1k.jpg')
      .catch(() => null);
  if (t) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
  }
  const Y = -1.1,
    wood = phys({ color: t ? 0xb09888 : 0x5b3a25, map: t, roughness: 0.42, clearcoat: 0.15, clearcoatRoughness: 0.4 });
  const top = rbox(9, 0.2, 3.6, 0.04),
    p = top.attributes.position,
    u = top.attributes.uv;
  for (let i = 0; i < p.count; i++) u.setXY(i, (p.getZ(i) + p.getY(i)) * 0.28, p.getX(i) * 0.28);
  g.add(new THREE.Mesh(top.translate(0, Y - 0.1, -0.3), wood));
  const cer = phys({
    color: 0xd8d0c4,
    roughness: 0.72,
    normalMap: TX.grain,
    normalScale: new THREE.Vector2(0.5, 0.5),
    side: THREE.DoubleSide,
  });
  g.add(
    new THREE.Mesh(
      loft(
        [
          [0, Y],
          [0.3, Y, 0.03],
          [0.42, Y + 0.3, 0.3],
          [0.4, Y + 0.75, 0.3],
          [0.16, Y + 1.12, 0.2],
          [0.15, Y + 1.3, 0.05],
          [0.19, Y + 1.36, 0.01],
          [0.17, Y + 1.36, 0.01],
          [0.13, Y + 1.25],
          [0.12, Y + 1],
        ],
        { seg: 8 },
      ).translate(-2.05, 0, -0.75),
      cer,
    ),
  );
  const twig = phys({ color: 0x6d5238, roughness: 0.9 }),
    bud = phys({ color: 0xcdb79a, roughness: 0.95, sheen: 1, sheenColor: new THREE.Color(0xfff0d8) }),
    st = [],
    bd = [];
  for (let i = 0; i < 9; i++) {
    const a = rnd() * PI * 2,
      r = 0.3 + rnd() * 0.6,
      h = 1.2 + rnd() * 0.9,
      b = V(-2.05, Y + 1.1, -0.75),
      e = V(-2.05 + Math.cos(a) * r, Y + 1.3 + h, -0.75 + Math.sin(a) * r * 0.7),
      c = curve(
        [
          b,
          b
            .clone()
            .lerp(e, 0.5)
            .add(V(0, 0.16, 0)),
          e,
        ],
        20,
      );
    st.push(sweep(c, { sec: t => [lerp(0.013, 0.005, t), lerp(0.013, 0.005, t)], up: () => V(1, 0, 0.01), cols: 6 }));
    for (let k = 7; k < 20; k += 1.2) {
      const q = c[Math.floor(k)];
      bd.push(
        xf(
          new THREE.SphereGeometry(0.03 + rnd() * 0.025, 10, 8),
          [q.x + (rnd() - 0.5) * 0.1, q.y, q.z + (rnd() - 0.5) * 0.1],
          [rnd(), rnd(), rnd()],
          [1, 1.7, 1],
        ),
      );
    }
  }
  g.add(new THREE.Mesh(merge(st), twig), new THREE.Mesh(merge(bd), bud));
  let y = Y;
  for (const [w, h, d, c, r] of [
    [1.35, 0.17, 0.95, 0x2c3a44, 0.12],
    [1.2, 0.13, 0.88, 0xb9a88c, -0.1],
    [1.02, 0.15, 0.8, 0x7a2f28, 0.2],
  ]) {
    const pg = phys({ color: 0xe8e1d2, roughness: 0.95 }),
      cv = phys({ color: c, roughness: 0.75, normalMap: TX.weave });
    const b = new THREE.Group();
    b.add(
      new THREE.Mesh(rbox(w - 0.05, h - 0.04, d - 0.05, 0.005), pg),
      new THREE.Mesh(rbox(w, 0.02, d, 0.008).translate(0, h / 2 - 0.01, 0), cv),
      new THREE.Mesh(rbox(w, 0.02, d, 0.008).translate(0, -h / 2 + 0.01, 0), cv),
      new THREE.Mesh(rbox(0.025, h, d, 0.01).translate(-w / 2 + 0.01, 0, 0), cv),
    );
    b.position.set(2.05, y + h / 2, -0.55);
    b.rotation.y = r;
    y += h;
    g.add(b);
  }
  return g;
}
function buildCase() {
  // écrin rigide : socle, mousse, couvercle
  const g = new THREE.Group(),
    paper = phys({
      color: 0x121317,
      roughness: 0.72,
      normalMap: TX.grain,
      normalScale: new THREE.Vector2(0.35, 0.35),
      side: THREE.DoubleSide,
    }),
    foam = phys({
      color: 0x26282e,
      roughness: 1,
      sheen: 1,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color(0x4a4f5c),
    });
  const W = 3.3,
    D = 2.9,
    wall = (h, w, d, t) => [
      rbox(w, h, t, 0.015).translate(0, h / 2, d / 2),
      rbox(w, h, t, 0.015).translate(0, h / 2, -d / 2),
      rbox(t, h, d, 0.015).translate(w / 2, h / 2, 0),
      rbox(t, h, d, 0.015).translate(-w / 2, h / 2, 0),
    ];
  const base = new THREE.Mesh(merge([...wall(0.55, W, D, 0.06), rbox(W, 0.06, D, 0.02).translate(0, 0.03, 0)]), paper),
    fo = new THREE.Mesh(rbox(W - 0.08, 0.3, D - 0.08, 0.04).translate(0, 0.2, 0), foam);
  base.castShadow = base.receiveShadow = fo.receiveShadow = true;
  const lid = new THREE.Group(),
    H = 3.1,
    lm = new THREE.Mesh(
      merge([...wall(H, W + 0.14, D + 0.14, 0.06), rbox(W + 0.2, 0.06, D + 0.2, 0.02).translate(0, H, 0)]),
      paper,
    );
  lm.castShadow = lm.receiveShadow = true;
  const e = mkEngraving(1024, 256);
  const x = e.cc.getContext('2d');
  x.fillStyle = '#000';
  x.fillRect(0, 0, 1024, 256);
  x.fillStyle = '#fff';
  x.font = '700 150px "Space Grotesk"';
  x.letterSpacing = '60px';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText('AURA', 542, 132);
  const al = texFrom(e.cc);
  const foil = phys({ color: 0xd9b77c, metalness: 1, roughness: 0.22, alphaMap: al, transparent: true });
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.425).translate(0, H * 0.55, D / 2 + 0.108), foil);
  lid.add(lm, logo);
  g.add(base, fo, lid);
  g.userData.lid = lid;
  return g;
}
