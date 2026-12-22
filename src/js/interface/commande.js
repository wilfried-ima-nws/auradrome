/** Commande : livraison, total, écrin scellé */
function openCheckout() {
  const { w, h } = stageSize();
  anim.lid = anim.lidT = 1;
  setCheckoutStep(state.cart.length ? 1 : 0);
  anim.cam = { pos: V(2.4, 3.1, 9.6).multiplyScalar(w < h ? 1.35 : 1), target: V(0, 0.2, 0) };
}
function proceedToCheckout() {
  closeDrawer();
  switchJourney('checkout');
}
function setCheckoutStep(step) {
  $('checkout-step-badge').textContent = step ? `Étape ${step} sur 3` : '';
  for (let i = 0; i < 4; i++) $('ck-step-' + i).classList.toggle('hidden', i !== step);
  if (step < 3) anim.lidT = 1;
}
function finalizeOrder() {
  if (!state.cart.length) return setCheckoutStep(0);
  setCheckoutStep(3);
  anim.lidT = 0; // le couvercle se referme
  $('ck-order-num').textContent = 'AURA-' + (1000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000));
  $('ck-step-1').reset(); // le nom et l'adresse ne restent pas dans la page
  state.cart = [];
  $('promo-input').value = $('promo-feedback').textContent = '';
  state.promo = false;
  updateCart();
}
