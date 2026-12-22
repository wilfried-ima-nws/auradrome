/** Repères cliquables posés sur le produit */
let hotspots = [];

function buildHotspots() {
  const list = currentProduct().hotspots;
  setHTML(
    $('hotspots-layer'),
    list.map(
      ([title], i) => html`<button class="hotspot" data-action="openHotspotCard:${i}" aria-label="${title}"></button>`,
    ),
  );
  hotspots = list.map(([, , point, normal], i) => ({
    p: V(...point),
    n: V(...normal).normalize(),
    el: $('hotspots-layer').children[i],
  }));
}
function openHotspotCard(i) {
  const [title, text] = currentProduct().hotspots[i];
  $('hotspot-title').textContent = title;
  $('hotspot-desc').textContent = text;
  $('hotspot-card').classList.remove('hidden');
}
const closeHotspotCard = () => $('hotspot-card').classList.add('hidden');

/** À chaque image : suit le produit, masque les repères tournés de l'autre côté ou hors cadre */
function updateHotspots() {
  const show = state.journey === 'showroom' && anim.explode < 0.02 && mounted?.P;
  const { w, h } = stageSize();
  for (const spot of hotspots) {
    let on = false;
    if (show) {
      const matrix = mounted.P.group.matrixWorld;
      const point = spot.p.clone().applyMatrix4(matrix);
      const facing = spot.n.clone().transformDirection(matrix).dot(camera.position.clone().sub(point).normalize());
      point.project(camera);
      const x = (point.x * 0.5 + 0.5) * w,
        y = (-point.y * 0.5 + 0.5) * h;
      on = facing > 0.22 && x > 20 && x < w - 20 && y > 20 && y < h - 20;
      if (on) spot.el.style.transform = `translate(${x}px, ${y}px)`;
    }
    spot.el.style.opacity = on ? 1 : 0;
    spot.el.style.pointerEvents = on ? '' : 'none';
    spot.el.tabIndex = on ? 0 : -1;
  }
}
