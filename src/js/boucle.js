/** Boucle d’animation et qualité adaptative */
let perf = { t: 0, times: [], hold: 2, good: 0, cap: Infinity, patience: 12 };
let lastFrame = 0,
  T = 0,
  shadowAngle = null;
const covered = () =>
  state.journey === 'lookbook' || ['photo-modal', 'photo-lightbox'].some(id => !$(id).classList.contains('hidden'));
function frame(now = performance.now()) {
  requestAnimationFrame(frame);
  if (now - lastFrame < 10) return; // écrans 120 Hz et plus : inutile de doubler le travail
  // Temps de l'écran et non de l'horloge : les mouvements avancent d'un pas régulier
  const raw = (now - lastFrame) / 1000,
    dt = Math.min(raw, 0.05);
  lastFrame = now;
  T += dt;
  if (shooting || window.BENCH) return;
  if (covered()) return;
  const ease = r => 1 - Math.exp(-dt * r);
  // Éclatement
  const et = wantsExplode() ? 1 : 0;
  if (Math.abs(anim.explode - et) > 0.0005) {
    const was = anim.explode < 0.02;
    anim.explode += (et - anim.explode) * ease(4);
    if (Math.abs(anim.explode - et) < 0.001) anim.explode = et;
    if (mounted?.P) {
      if (was !== anim.explode < 0.02 || et === anim.explode) remount();
      else {
        mounted.P.explode(anim.explode);
        floor.position.y = mounted.P.floorY - anim.explode * 0.75;
      }
    }
  }
  // Rotation : balancement doux en portrait, plateau tournant sinon
  const boost = readAudio();
  anim.boost += (boost - anim.boost) * ease(18);
  if (mounted?.P) {
    const m = mounted;
    let target = null;
    if (state.journey === 'story')
      target = state.storyCh === 3 ? 0 : anim.scroll * PI * 2 * (state.storyCh === 1 ? 0 : 1);
    else if (viewName === 'engrave' || state.journey === 'checkout') target = 0;
    else if (m.worn) target = Math.sin(T * 0.22) * (m.id === 'watch' ? 0.16 : 0.38);
    if (target === null) {
      if (!anim.interacting && !reduced) anim.angle += dt * 0.22;
    } else {
      let d = target - anim.angle;
      if (state.journey !== 'story') d = Math.atan2(Math.sin(d), Math.cos(d));
      anim.angle += d * ease(3);
    }
    rotateStage(m.P, m.worn, anim.angle);
    m.P.group.scale.setScalar(m.worn ? 1 : 1 + anim.boost * 0.035);
    if (m.P.setTime) m.P.setTime(new Date());
    if (contexts.box?.visible) {
      contexts.box.rotation.y = 0;
      anim.lid += (anim.lidT - anim.lid) * ease(1.8);
      const l = contexts.box.userData.lid;
      l.position.y = 0.3 + anim.lid * 4.6;
      l.visible = anim.lid < 0.995;
    }
  } else if (mounted?.compare) {
    const [a, b] = mounted.compare;
    if (!reduced) {
      a.group.rotation.y += dt * 0.35;
      if (state.compareSync) b.group.rotation.y = a.group.rotation.y;
      else b.group.rotation.y -= dt * 0.25;
    }
    for (const p of [a, b]) if (p.setTime) p.setTime(new Date());
  }
  // LED
  const led =
    { off: 0, static: 2, pulse: Math.sin(T * 6) > 0 ? 3 : 0.4, breathe: 1.7 + Math.sin(T * 1.8) * 0.9 }[state.led] +
    (state.led === 'off' ? 0 : anim.boost * 5);
  for (const k in products) {
    products[k].mats.accent.emissiveIntensity = led;
    if (products[k].light) products[k].light.intensity = led * 0.7;
  }
  // Caméra
  if (anim.cam && !anim.interacting) {
    const k = ease(3.2);
    camera.position.lerp(anim.cam.pos, k);
    controls.target.lerp(anim.cam.target, k);
    if (camera.position.distanceTo(anim.cam.pos) < 0.004) anim.cam = null;
  }
  for (const i of [0, 1]) anim.shift[i] += (anim.shiftT[i] - anim.shift[i]) * ease(4);
  const { w, h } = stageSize();
  camera.setViewOffset(w, h, anim.shift[0], anim.shift[1], w, h);
  controls.update();
  updateHotspots();
  updateLettering(state.journey === 'showroom' && shortName(currentProduct()), dt);
  // Ombres : seulement quand le sujet a vraiment bougé
  const pose = anim.angle + anim.explode * 9 + anim.lid * 9 + anim.boost;
  if (mounted?.compare || shadowAngle === null || Math.abs(pose - shadowAngle) > 0.006) {
    shadowAngle = pose;
    renderer.shadowMap.needsUpdate = true;
  }
  composer.render();
  if (document.visibilityState === 'visible' && raw < 0.5) adaptQuality(raw);
}
/** Vise 60 images par seconde : descend vite d'un niveau si l'affichage ralentit, remonte prudemment */
function adaptQuality(raw) {
  perf.t += raw;
  perf.times.push(raw);
  if (perf.t < 0.8) return;
  // image typique (70e centile) : un accroc isolé ne fait pas baisser la qualité
  const fps = 1 / perf.times.sort((a, b) => a - b)[Math.floor(perf.times.length * 0.7)];
  window.__fps = fps;
  perf.t = 0;
  perf.times = [];
  if (perf.hold > 0) return void perf.hold--;
  const change = to => {
    quality = to;
    perf.hold = 1;
    perf.good = 0;
    applyQuality();
  };
  if (perf.from && (quality === 0 || quality <= perf.start - 3) && fps < perf.from * 1.12) {
    // baisser n'apporte rien : la carte graphique n'est pas en cause (économie d'énergie, écran lent, autre programme)
    const back = perf.start;
    Object.assign(perf, { from: 0, start: 0, cap: back });
    change(back);
    perf.hold = perf.patience;
    perf.patience *= 4;
  } else if (fps < 50 && quality > 0) {
    if (!perf.from) Object.assign(perf, { from: fps, start: quality });
    if (quality > perf.cap) perf.patience *= 2; // l'essai du niveau supérieur a échoué : on attendra plus longtemps
    perf.cap = quality - 1;
    change(quality - 1);
  } else if (fps >= 55) {
    perf.from = 0;
    perf.good++;
    // un niveau trop lourd est retenté plus tard : le ralentissement était peut-être passager
    const wait = quality < perf.cap ? 2 : perf.patience;
    if (perf.good >= wait && quality < LEVELS.length - 1) change(quality + 1);
  }
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
