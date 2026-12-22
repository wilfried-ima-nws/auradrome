/** Textures calculées : métal brossé, carbone, cuir, gravure, cadran */
function texFrom(canvas, srgb = false, rep = 1) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.repeat.set(rep, rep);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const mkCanvas = (w, h = w) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};
function heightCanvas(w, h, H, k) {
  const c = mkCanvas(w, h),
    x = c.getContext('2d'),
    im = x.createImageData(w, h),
    d = im.data;
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const g = (a, b) => H[((b + h) % h) * w + ((a + w) % w)];
      let nx = (g(i - 1, j) - g(i + 1, j)) * k,
        ny = (g(i, j + 1) - g(i, j - 1)) * k;
      const l = 1 / Math.hypot(nx, ny, 1),
        o = (j * w + i) * 4;
      d[o] = (nx * l * 0.5 + 0.5) * 255;
      d[o + 1] = (ny * l * 0.5 + 0.5) * 255;
      d[o + 2] = (l * 0.5 + 0.5) * 255;
      d[o + 3] = 255;
    }
  x.putImageData(im, 0, 0);
  return c;
}
function worley(S, cells, fn) {
  const pts = Array.from({ length: cells * cells }, () => [rnd(), rnd()]),
    H = new Float32Array(S * S);
  for (let j = 0; j < S; j++)
    for (let i = 0; i < S; i++) {
      const x = (i / S) * cells,
        y = (j / S) * cells,
        cx = x | 0,
        cy = y | 0;
      let a = 9,
        b = 9;
      for (let q = -1; q < 2; q++)
        for (let p = -1; p < 2; p++) {
          const o = pts[((cy + q + cells) % cells) * cells + ((cx + p + cells) % cells)],
            e = Math.hypot(cx + p + o[0] - x, cy + q + o[1] - y);
          if (e < a) {
            b = a;
            a = e;
          } else if (e < b) b = e;
        }
      H[j * S + i] = fn(a, b);
    }
  return H;
}
const TX = {};
function initTextures() {
  const S = 512,
    H = new Float32Array(S * S);
  for (let j = 0; j < S; j++) {
    let v = 0,
      base = rnd();
    for (let i = 0; i < S; i++) {
      if (rnd() < 0.02) base = rnd();
      v += (base - v) * 0.08;
      H[j * S + i] = v;
    }
  }
  TX.brushed = texFrom(heightCanvas(S, S, H, 0.55), false, 1.6);
  TX.leather = texFrom(
    heightCanvas(
      S,
      S,
      worley(S, 46, (a, b) => Math.min(b - a, 0.35) * 2.2),
      1.3,
    ),
    false,
    2.2,
  );
  TX.skin = texFrom(
    heightCanvas(
      S,
      S,
      worley(S, 90, (a, b) => Math.min(b - a, 0.3)),
      1.1,
    ),
    false,
    0.7,
  );
  TX.grain = texFrom(
    heightCanvas(
      S,
      S,
      Float32Array.from({ length: S * S }, () => rnd()),
      0.22,
    ),
    false,
    2,
  );
  const K = new Float32Array(S * S);
  for (let j = 0; j < S; j++)
    for (let i = 0; i < S; i++) {
      const u = (i / S) * 40,
        v = (j / S) * 40,
        o = (Math.floor(u) + Math.floor(v)) % 2;
      const a = Math.sin((u % 1) * PI),
        b = Math.sin((v % 1) * PI);
      K[j * S + i] = o ? a * 0.6 + b * 0.4 * a : b * 0.6 + a * 0.4 * b;
    }
  TX.weave = texFrom(heightCanvas(S, S, K, 1.6), false, 1.5);
  // Carbone forgé : copeaux orientés au hasard
  const c = mkCanvas(1024),
    x = c.getContext('2d'),
    nh = mkCanvas(1024),
    nx = nh.getContext('2d');
  x.fillStyle = '#555';
  x.fillRect(0, 0, 1024, 1024);
  nx.fillStyle = '#808080';
  nx.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 2600; i++) {
    const px = rnd() * 1024,
      py = rnd() * 1024,
      w = 30 + rnd() * 90,
      h = 12 + rnd() * 34,
      a = rnd() * PI,
      g = 40 + rnd() * 190,
      g2 = g * (0.45 + rnd() * 0.5),
      hh = (rnd() * 255) | 0,
      sk = (rnd() - 0.5) * 30;
    for (const ox of [-1024, 0, 1024])
      for (const oy of [-1024, 0, 1024]) {
        if (px + ox < -130 || px + ox > 1154 || py + oy < -130 || py + oy > 1154) continue;
        for (const [q, m] of [
          [x, 0],
          [nx, 1],
        ]) {
          q.setTransform(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), px + ox, py + oy);
          if (m) q.fillStyle = `rgb(${hh},${hh},${hh})`;
          else {
            const gr = q.createLinearGradient(-w / 2, 0, w / 2, 0);
            gr.addColorStop(0, `rgb(${g | 0},${g | 0},${g | 0})`);
            gr.addColorStop(1, `rgb(${g2 | 0},${g2 | 0},${g2 | 0})`);
            q.fillStyle = gr;
          }
          q.globalAlpha = m ? 1 : 0.85;
          q.beginPath();
          q.moveTo(-w / 2 + sk, -h / 2);
          q.lineTo(w / 2, -h / 2 + 4);
          q.lineTo(w / 2 - sk, h / 2);
          q.lineTo(-w / 2, h / 2 - 3);
          q.fill();
        }
      }
  }
  TX.carbon = texFrom(c, true, 0.55);
  const dd = nx.getImageData(0, 0, 1024, 1024).data,
    HC = new Float32Array(1024 * 1024);
  for (let i = 0; i < HC.length; i++) HC[i] = dd[i * 4] / 255;
  TX.carbonN = texFrom(heightCanvas(1024, 1024, HC, 0.22), false, 0.55);
  // Peau de la main : marbrures discrètes
  const k = mkCanvas(256),
    y = k.getContext('2d');
  y.fillStyle = '#fff';
  y.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 240; i++) {
    const a = rnd() * 256,
      b = rnd() * 256,
      r = 10 + rnd() * 34,
      g = y.createRadialGradient(a, b, 0, a, b, r);
    const red = rnd() > 0.5;
    g.addColorStop(0, red ? 'rgba(236,170,150,.16)' : 'rgba(215,190,160,.16)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    y.fillStyle = g;
    y.fillRect(0, 0, 256, 256);
  }
  TX.mottle = texFrom(k, true, 0.3);
  // Guillochage du cadran
  const T = 1024,
    HT = new Float32Array(T * T),
    q = 34;
  for (let j = 0; j < T; j++)
    for (let i = 0; i < T; i++) {
      const u = ((i / T) * q) % 1,
        v = ((j / T) * q) % 1,
        e = Math.min(u, v, 1 - u, 1 - v);
      HT[j * T + i] = smooth(e, 0.05, 0.17);
    }
  TX.tapis = texFrom(heightCanvas(T, T, HT, 1.1));
  TX.fade = (() => {
    const c = mkCanvas(512),
      x = c.getContext('2d'),
      g = x.createRadialGradient(256, 256, 0, 256, 256, 256);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.72, '#fff');
    g.addColorStop(0.86, '#888');
    g.addColorStop(1, '#000');
    x.fillStyle = g;
    x.fillRect(0, 0, 512, 512);
    return texFrom(c);
  })();
  initWear();
}
/** Plaque gravée : creux réel dans la carte de normales + métal bruni au laser */
function drawEngraving(e, text) {
  const { w, h, round } = e,
    c = e.cc,
    x = c.getContext('2d');
  const paint = (bg, fg) => {
    x.fillStyle = bg;
    x.fillRect(0, 0, w, h);
    x.fillStyle = x.strokeStyle = fg;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    let fs = round ? 150 : h * 0.52;
    const max = w * (round ? 0.74 : 0.86);
    do {
      x.font = `600 ${fs}px "Space Grotesk", sans-serif`;
      x.letterSpacing = fs * 0.08 + 'px';
      fs *= 0.95;
    } while (x.measureText(text).width > max && fs > 12);
    x.fillText(text, w / 2, h / 2 + fs * 0.04);
  };
  paint('#fff', '#000');
  const d = x.getImageData(0, 0, w, h).data,
    H = new Float32Array(w * h);
  let v = 0;
  for (let j = 0; j < h; j++) {
    const row = rnd();
    for (let i = 0; i < w; i++) {
      if (rnd() < 0.03) v = rnd();
      H[j * w + i] = (d[(j * w + i) * 4] / 255) * 3 + (row * 0.5 + v * 0.1) * 0.35;
    }
  }
  e.nc.getContext('2d').drawImage(heightCanvas(w, h, H, 0.55), 0, 0);
  paint('#ffffff', '#3b3630');
  e.map.needsUpdate = e.normal.needsUpdate = true;
}
function mkEngraving(w, h, round = false) {
  const cc = mkCanvas(w, h),
    nc = mkCanvas(w, h);
  return { w, h, round, cc, nc, map: texFrom(cc, true), normal: texFrom(nc) };
}
function drawDial(e, hex) {
  const c = e.canvas,
    x = c.getContext('2d'),
    R = 512;
  x.fillStyle = hex;
  x.fillRect(0, 0, 1024, 1024);
  const g = x.createRadialGradient(R, R, 120, R, R, 540);
  g.addColorStop(0, 'rgba(255,255,255,.10)');
  g.addColorStop(1, 'rgba(0,0,0,.55)');
  x.fillStyle = g;
  x.fillRect(0, 0, 1024, 1024);
  x.fillStyle = 'rgba(8,9,12,.92)';
  x.beginPath();
  x.arc(R, R, 512, 0, 7);
  x.arc(R, R, 452, 0, 7, true);
  x.fill();
  for (let i = 0; i < 240; i++) {
    const a = (i / 240) * PI * 2,
      big = i % 20 === 0,
      mid = i % 4 === 0;
    x.strokeStyle = big ? '#fff' : 'rgba(255,255,255,.75)';
    x.lineWidth = big ? 6 : mid ? 3 : 1.4;
    const r0 = big ? 458 : mid ? 468 : 482;
    x.beginPath();
    x.moveTo(R + Math.cos(a) * r0, R + Math.sin(a) * r0);
    x.lineTo(R + Math.cos(a) * 500, R + Math.sin(a) * 500);
    x.stroke();
  }
  x.fillStyle = '#f4f6fa';
  x.textAlign = 'center';
  x.font = '600 62px "Space Grotesk"';
  x.letterSpacing = '10px';
  x.fillText('AURA', R + 5, 350);
  x.font = '500 24px "Space Grotesk"';
  x.letterSpacing = '7px';
  x.fillText('CHRONO', R + 3, 390);
  x.font = '500 19px Inter';
  x.letterSpacing = '3px';
  x.fillText('SAPHIR · TITANE', R, 700);
  x.fillText('100 M', R, 728);
  e.needsUpdate = true;
}
