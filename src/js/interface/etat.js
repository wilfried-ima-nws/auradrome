/** État de l'application : une seule source pour l'interface et la scène 3D */
const state = {
  journey: 'showroom',
  productId: 'headphone',
  colorId: 'obsidian',
  materialId: 'brushed',
  engraving: 'AURA 2026',
  hasAddon: false,
  hasCare: false,
  atelierStep: 1,
  worn: true,
  skin: 0,
  led: 'breathe',
  exploded: false,
  xray: false,
  ambiance: 'pure',
  filter: 'all',
  compareSync: true,
  cart: [],
  wishlist: [],
  promo: false,
  storyCh: 0,
};

/** Valeurs animées à chaque image (voir boucle.js) */
const anim = {
  explode: 0,
  spin: 0,
  angle: 0,
  scroll: 0,
  shift: [0, 0],
  shiftT: [0, 0],
  cam: null,
  lid: 1,
  lidT: 1,
  interacting: false,
  boost: 0,
};

const CARE_PRICE = 39;
const eur = n => n.toLocaleString('fr-FR') + '\u00a0€';
const stacked = () => innerWidth < 860; // scène au-dessus, contenu dessous (voir 6-petits-ecrans.css)
const shortName = p => p.name.replace('AURA ', '');
const currentProduct = () => CATALOG[state.productId];
const currentColor = () => COLORS.find(c => c.id === state.colorId);
const currentMaterial = () => MATERIALS.find(m => m.id === state.materialId);
const configLabel = () => `${currentProduct().name}, ${currentColor().name}, ${currentMaterial().name}`;

/** Le prix se calcule toujours à partir du catalogue : il n'est jamais lu dans le navigateur */
function priceOf({ productId, materialId, addon, care }) {
  const p = CATALOG[productId];
  return (
    p.price + MATERIALS.find(m => m.id === materialId).bonus + (addon ? p.addon.price : 0) + (care ? CARE_PRICE : 0)
  );
}
const currentConfig = () => ({
  productId: state.productId,
  colorId: state.colorId,
  materialId: state.materialId,
  engraving: state.engraving,
  addon: state.hasAddon,
  care: state.hasCare,
});
const unitPrice = () => priceOf(currentConfig());

/** 16 caractères visibles au maximum, sans caractère de contrôle */
const cleanEngraving = text => String(text).replace(/\p{C}/gu, '').slice(0, 16).toUpperCase();

/** Le produit est-il présenté porté, sur le mannequin ou dans son décor ? */
function isWorn() {
  if (state.journey === 'story') return state.storyCh === 1;
  if (state.journey === 'checkout' || state.journey === 'compare') return false;
  if (state.journey === 'atelier' && state.atelierStep === 3 && viewName === 'engrave') return false;
  return state.worn && !state.exploded && !state.xray;
}
function wantsExplode() {
  if (state.journey === 'story') return state.storyCh === 2;
  return state.journey !== 'checkout' && state.exploded;
}

/** Configuration transmise à la scène */
const liveCfg = () => ({
  productId: state.productId,
  colorId: state.colorId,
  materialId: state.materialId,
  engraving: state.engraving,
  addon: state.hasAddon,
  xray: state.xray && !['story', 'checkout'].includes(state.journey),
  worn: isWorn(),
  skin: state.skin,
  ambiance: state.ambiance,
  explode: anim.explode,
  rotY: anim.angle,
  box: state.journey === 'checkout',
});
function remount() {
  if (!renderer || shooting) return;
  if (state.journey === 'compare') return mountCompare();
  mount(liveCfg());
}
