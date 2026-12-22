// Fluidité : temps entre deux images pendant chaque geste (moyenne, pire image, images de plus de 25 et 50 ms)
window.fluidite = async () => {
  const out = {}, w = ms => new Promise(r => setTimeout(r, ms));
  const mesure = async (nom, geste, ms = 1600) => {
    const d = []; let last = performance.now(), on = true;
    const tick = t => { const n = performance.now(); d.push(n - last); last = n; if (on) requestAnimationFrame(tick); };
    requestAnimationFrame(tick); await w(60); d.length = 0; geste(); await w(ms); on = false; await w(40);
    const s = d.reduce((a, b) => a + b, 0);
    out[nom] = `${(1000 * d.length / s).toFixed(0)} i/s, pire ${Math.max(...d).toFixed(0)} ms, >25: ${d.filter(x => x > 25).length}, >50: ${d.filter(x => x > 50).length}, niveau ${AURA.quality}`;
  };
  switchJourney('showroom'); selectProduct('headphone'); await w(6000);
  out.qualite = AURA.quality;
  await mesure('repos', () => {}, 2500);
  for (const p of ['speaker', 'watch', 'vision', 'headphone']) await mesure('produit ' + p, () => selectProduct(p));
  await mesure('teinte', () => selectColor('gold')); await mesure('finition', () => selectMaterial('carbon'));
  selectColor('obsidian'); selectMaterial('brushed');
  await mesure('eclatee', () => toggleExplodedView()); await mesure('eclatee retour', () => toggleExplodedView());
  await mesure('ambiance neon', () => setStudioAmbiance('cyber'), 2500); await mesure('ambiance loft', () => setStudioAmbiance('pure'), 2000);
  for (const j of ['atelier', 'compare', 'audiolab', 'lookbook', 'story', 'checkout', 'showroom']) await mesure('page ' + j, () => switchJourney(j));
  out.qualiteFin = AURA.quality;
  return JSON.stringify(out, null, 1);
};
