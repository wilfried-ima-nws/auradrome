// Qualité automatique : on imite des cadences et on note le niveau choisi
window.qualite = async () => {
  const P = AURA.perf, vu = [], w = ms => new Promise(r => setTimeout(r, ms));
  window.BENCH = 1;
  const joue = (nom, cadence, secondes) => { const n = []; let t = 0; while (t < secondes) { const r = 1 / cadence(AURA.quality); AURA.adaptQuality(r); t += r; if (n.at(-1) !== AURA.quality) n.push(AURA.quality); } vu.push(nom + ' : ' + n.join('>')); };
  const remise = () => { AURA.quality = 3; Object.assign(P, { t: 0, times: [], hold: 0, good: 0, cap: Infinity, from: 0, start: 0, patience: 12 }); };
  remise(); joue('carte rapide', () => 60, 40);
  remise(); joue('carte moyenne', q => q > 4 ? 40 : 60, 120);
  remise(); joue('carte lente', q => [60, 58, 45, 38, 30, 25, 20, 15][q], 60);
  remise(); joue('ecran bride a 30', () => 30, 60);
  remise(); joue('ralenti passager', () => 35, 5); joue('puis normal', () => 60, 60);
  remise(); window.BENCH = 0; await w(50); return vu;
};
