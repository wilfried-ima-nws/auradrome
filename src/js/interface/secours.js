/** Si le pilote graphique redémarre : un message, un rechargement automatique, puis un bouton si cela ne suffit pas */
function guardContext() {
  const canvas = renderer.domElement;
  let box = null,
    timer = 0;
  const panel = (text, retry) => {
    if (!box) {
      box = document.createElement('div');
      box.id = 'gpu-panel';
      box.setAttribute('role', 'alert');
      document.body.append(box);
    }
    setHTML(box, [
      html`<p>${text}</p>`,
      retry && html`<button class="btn btn-fort" data-action="reload">Relancer le studio</button>`,
    ]);
  };
  const stuck = () =>
    panel('La carte graphique a interrompu la 3D. Votre panier et vos créations sont conservés.', true);
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    panel('La 3D redémarre…');
    clearTimeout(timer);
    timer = setTimeout(stuck, 4000);
  });
  canvas.addEventListener('webglcontextrestored', () => {
    clearTimeout(timer);
    let last = 0;
    try {
      last = +sessionStorage.getItem('aura-gpu') || 0;
      sessionStorage.setItem('aura-gpu', Date.now());
    } catch {}
    if (Date.now() - last > 60000) location.reload();
    else stuck();
  });
}
