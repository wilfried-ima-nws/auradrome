// Lancé avant l'affichage : évite un éclair clair quand la façade noire est choisie
try {
  if (localStorage.getItem('aura-facade') === 'noire') document.documentElement.dataset.facade = 'noire';
} catch {}
