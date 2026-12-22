/** Atelier : teinte, finition, gravure, options */
const ATELIER_STEPS = ['Teinte', 'Finition', 'Gravure', 'Options'];

function refreshAtelier() {
  const { addon } = currentProduct();
  setHTML(
    $('atelier-colors'),
    COLORS.map(
      c =>
        html`<button data-action="selectColor:${c.id}" aria-pressed="${state.colorId === c.id}">
          <i></i>${c.name}
        </button>`,
    ),
  );
  COLORS.forEach((c, i) => {
    const { style } = $('atelier-colors').children[i];
    style.setProperty('--c', c.hex);
    style.setProperty('--m', c.metal);
  });
  setHTML(
    $('atelier-materials'),
    MATERIALS.map(
      m =>
        html`<button data-action="selectMaterial:${m.id}" aria-pressed="${state.materialId === m.id}">
          <span><b>${m.name}</b><small>${m.desc}</small></span
          ><span class="supplement">${m.bonus ? '+' + m.bonus + ' €' : 'Inclus'}</span>
        </button>`,
    ),
  );
  $('atelier-addon-name').textContent = addon.name;
  $('atelier-addon-desc').textContent = addon.desc;
  $('atelier-addon-price').textContent = '+' + addon.price + ' €';
}

function setAtelierStep(step) {
  state.atelierStep = clamp(step, 1, ATELIER_STEPS.length);
  const s = state.atelierStep;
  $('atelier-step-label').textContent = `Étape ${s} sur ${ATELIER_STEPS.length}`;
  setHTML(
    $('step-bars'),
    ATELIER_STEPS.map(
      (name, i) =>
        html`<button
          data-action="setAtelierStep:${i + 1}"
          aria-current="${i + 1 === s ? 'step' : 'false'}"
          class="${i + 1 < s ? 'fait' : ''}"
        >
          ${name}
        </button>`,
    ),
  );
  ATELIER_STEPS.forEach((_, i) => $('atelier-step-' + (i + 1)).classList.toggle('hidden', i + 1 !== s));
  $('btn-prev').disabled = s === 1;
  $('btn-next').disabled = s === ATELIER_STEPS.length;
  setCameraView(s === 3 ? 'engrave' : s === 2 ? 'portrait' : 'global');
  syncButtons();
  remount();
}

function selectColor(id) {
  state.colorId = id;
  refreshUI();
  remount();
}
function selectMaterial(id) {
  state.materialId = id;
  refreshUI();
  remount();
}

let engravingTimer;
function updateEngravingText(text) {
  state.engraving = cleanEngraving(text);
  clearTimeout(engravingTimer);
  engravingTimer = setTimeout(remount, 160);
}
function setEngravingPreset(text) {
  $('engraving-input').value = text;
  updateEngravingText(text);
}
function toggleAddon(on) {
  state.hasAddon = on;
  refreshUI();
  remount();
}
function toggleCare(on) {
  state.hasCare = on;
  refreshUI();
}
