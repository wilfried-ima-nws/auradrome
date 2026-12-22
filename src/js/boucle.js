/** Boucle d’animation et qualité adaptative */
const clock = new THREE.Clock();
let perf = { t: 0, n: 0, hold: 2 };
let lastFrame = 0,
  frameCount = 0;
const covered = () =>
  state.journey === 'lookbook' || ['photo-modal', 'photo-lightbox'].some(id => !$(id).classList.contains('hidden'));
function frame(now = performance.now()) {
  requestAnimationFrame(frame);
  if (now - lastFrame < 10) return; // écrans 120 Hz et plus : inutile de doubler le travail
  lastFrame = now;
  const raw = clock.getDelta(),
    dt = Math.min(raw, 0.05),
    T = clock.elapsedTime;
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
  if (frameCount++ % 2 === 0) renderer.shadowMap.needsUpdate = true;
  composer.render();
  // Qualité adaptative
  if (document.visibilityState === 'visible' && raw < 0.5) {
    perf.t += raw;
    perf.n++;
    if (perf.t > 1.6) {
      const fps = perf.n / perf.t;
      window.__fps = fps;
      perf.t = perf.n = 0;
      if (perf.hold > 0) perf.hold--;
      else if (perf.from && fps < perf.from * 1.12) {
        quality = perf.prev;
        perf.from = 0;
        perf.lock = true;
        applyQuality();
      } else {
        perf.from = 0;
        if (perf.lock) return;
        if (fps < 26 && quality > 0) {
          perf.from = fps;
          perf.prev = quality;
          quality--;
          perf.cap = quality;
          perf.hold = 1;
          applyQuality();
        } else if (fps > 52 && quality < 3 && (perf.cap === undefined || quality < perf.cap)) {
          quality++;
          perf.hold = 1;
          applyQuality();
        }
      }
    }
  }
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
