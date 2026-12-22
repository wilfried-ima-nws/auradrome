// Coût réel en ms, carte graphique comprise, même fenêtre masquée : premier affichage de chaque geste, puis image courante
window.cout = async () => {
  window.BENCH = 1;
  const A = AURA, g = A.renderer.getContext(), px = new Uint8Array(4), out = {}, cv = A.renderer.domElement;
  const sync = () => g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px);
  const image = ombre => { if (ombre) A.renderer.shadowMap.needsUpdate = true; A.composer.render(); sync(); };
  const moyenne = ombre => { const t = performance.now(); for (let i = 0; i < 10; i++) image(ombre); return +((performance.now() - t) / 10).toFixed(1); };
  const geste = async (nom, f) => {
    sync(); const t = performance.now(); f(); image(true); const premier = performance.now() - t;
    out[nom] = `premier ${premier.toFixed(0)} | courant ${moyenne(false)} | avec ombres ${moyenne(true)} | ${cv.width}x${cv.height}`;
    await new Promise(r => setTimeout(r, 30));
  };
  image(true); moyenne(true);
  for (const p of ['speaker', 'watch', 'vision', 'headphone']) await geste(p, () => selectProduct(p));
  await geste('carbone', () => selectMaterial('carbon')); await geste('or', () => selectColor('gold')); await geste('miroir', () => selectMaterial('polished'));
  selectMaterial('brushed'); selectColor('obsidian');
  await geste('rayons X', () => toggleXray()); await geste('retour', () => toggleXray());
  for (const j of ['atelier', 'compare', 'audiolab', 'story', 'checkout', 'showroom']) await geste('page ' + j, () => switchJourney(j));
  const n = cv.width; out.niveaux = [];
  for (let q = 0; q < 8; q++) { try { A.quality = q; image(true); image(true); out.niveaux.push(q + ':' + cv.width + 'px ' + moyenne(false) + '/' + moyenne(true)); } catch { break; } }
  window.BENCH = 0;
  return JSON.stringify(out, null, 1);
};
