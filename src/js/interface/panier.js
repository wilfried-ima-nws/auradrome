/** Panier, code promo et créations sauvegardées */
const PROMO = { code: 'AURA3D', rate: 0.15 };
const MAX_ITEMS = 20;

/* --- Stockage du navigateur : modifiable par n'importe qui, donc vérifié à la lecture --- */
const readStore = (store, key) => {
  try {
    const list = JSON.parse(store.getItem(key) || '[]');
    return Array.isArray(list) ? list.slice(0, MAX_ITEMS).map(cleanConfig).filter(Boolean) : [];
  } catch {
    return [];
  }
};
const writeStore = (store, key, value) => {
  try {
    store.setItem(key, JSON.stringify(value));
  } catch {}
};
let lastId = 0;
const newId = () => (lastId = Math.max(Date.now(), lastId + 1));

/** Ne garde que des valeurs qui existent au catalogue ; tout le reste est ignoré */
function cleanConfig(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const known =
    Object.hasOwn(CATALOG, raw.productId) &&
    COLORS.some(c => c.id === raw.colorId) &&
    MATERIALS.some(m => m.id === raw.materialId);
  if (!known) return null;
  return {
    id: newId(),
    productId: raw.productId,
    colorId: raw.colorId,
    materialId: raw.materialId,
    engraving: cleanEngraving(raw.engraving ?? ''),
    addon: raw.addon === true,
    care: raw.care === true,
  };
}
function restoreCart() {
  state.cart = readStore(sessionStorage, 'aura-panier');
  state.wishlist = readStore(localStorage, 'aura-creations');
}
const describe = c =>
  [
    COLORS.find(x => x.id === c.colorId).name,
    MATERIALS.find(x => x.id === c.materialId).name,
    c.engraving && `« ${c.engraving} »`,
    c.addon && CATALOG[c.productId].addon.name,
    c.care && 'Care+',
  ]
    .filter(Boolean)
    .join(', ');

function addToCart(silent) {
  if (state.cart.length >= MAX_ITEMS) return toast(`Le panier est limité à ${MAX_ITEMS} articles`);
  state.cart.push({ id: newId(), ...currentConfig() });
  updateCart();
  if (silent !== true) openDrawer('cart');
}
function totals() {
  const subtotal = state.cart.reduce((sum, c) => sum + priceOf(c), 0);
  const discount = state.promo ? Math.round(subtotal * PROMO.rate) : 0;
  return { subtotal, discount, total: subtotal - discount };
}
const line = (c, actions) =>
  html`<div class="ligne">
    <div>
      <h3>${CATALOG[c.productId].name}</h3>
      <p>${describe(c)}</p>
    </div>
    <div class="ligne-actions">${actions}</div>
  </div>`;
const priceTag = c => html`<strong>${eur(priceOf(c))}</strong>`;

function updateCart() {
  writeStore(sessionStorage, 'aura-panier', state.cart);
  $('cart-badge').textContent = $('dtab-cart-count').textContent = state.cart.length;
  $('cart-footer').classList.toggle('hidden', !state.cart.length);
  setHTML(
    $('cart-items'),
    state.cart.length
      ? state.cart.map(c =>
          line(c, [priceTag(c), html`<button class="lien" data-action="removeCartItem:${c.id}">Retirer</button>`]),
        )
      : html`<p class="vide">Votre panier est vide. Configurez un produit dans le Showroom ou l’Atelier.</p>`,
  );
  setHTML(
    $('ck-recap'),
    state.cart.map(c => line(c, priceTag(c))),
  );
  const t = totals();
  $('cart-subtotal').textContent = eur(t.subtotal);
  $('cart-discount').textContent = '-' + eur(t.discount);
  $('cart-total').textContent = $('ck-amount').textContent = eur(t.total);
  $('discount-row').classList.toggle('hidden', !state.promo);
}
function removeCartItem(id) {
  state.cart = state.cart.filter(c => c.id !== id);
  updateCart();
  if (state.journey === 'checkout' && !state.cart.length) setCheckoutStep(0);
}
function applyPromoCode() {
  const ok = $('promo-input').value.trim().toUpperCase() === PROMO.code;
  if (ok) state.promo = true;
  $('promo-feedback').textContent = ok ? `Code ${PROMO.code} appliqué.` : 'Ce code n’existe pas.';
  updateCart();
}

/* --- Créations --- */
function saveToWishlist() {
  if (state.wishlist.length >= MAX_ITEMS) return toast(`${MAX_ITEMS} créations au maximum`);
  state.wishlist.push({ id: newId(), ...currentConfig() });
  updateWishlist();
  toast('Création sauvegardée');
}
function updateWishlist() {
  writeStore(localStorage, 'aura-creations', state.wishlist);
  $('wishlist-badge').textContent = $('dtab-wish-count').textContent = state.wishlist.length;
  setHTML(
    $('drawer-view-wishlist'),
    state.wishlist.length
      ? state.wishlist.map(c =>
          line(c, [
            html`<button class="btn btn-petit" data-action="loadWishlistItem:${c.id}">Charger</button>`,
            html`<button class="lien" data-action="removeWish:${c.id}">Retirer</button>`,
          ]),
        )
      : html`<p class="vide">Aucune création. Sauvegardez vos configurations à la dernière étape de l’Atelier.</p>`,
  );
}
function removeWish(id) {
  state.wishlist = state.wishlist.filter(c => c.id !== id);
  updateWishlist();
}
function loadWishlistItem(id) {
  const c = state.wishlist.find(x => x.id === id);
  if (!c) return;
  Object.assign(state, { colorId: c.colorId, materialId: c.materialId, engraving: c.engraving });
  $('engraving-input').value = c.engraving;
  selectProduct(c.productId);
  state.hasAddon = $('chk-addon').checked = c.addon;
  state.hasCare = $('chk-care').checked = c.care;
  refreshUI();
  closeDrawer();
  switchJourney('showroom');
  toast('Création restaurée');
}
