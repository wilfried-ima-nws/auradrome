/** Teintes, finitions et application d’une configuration à un produit */
const COLORS = [
  { id: 'obsidian', name: 'Noir Obsidienne', hex: '#24262c', metal: '#3a3d45', accent: '#7dd3fc' },
  { id: 'titanium', name: 'Titane Argent', hex: '#c3c7cd', metal: '#b9bcc0', accent: '#bae6fd' },
  { id: 'cobalt', name: 'Bleu Cobalt', hex: '#1d3a80', metal: '#2f56b4', accent: '#7dd3fc' },
  { id: 'emerald', name: 'Émeraude', hex: '#0d4a3a', metal: '#1c7a60', accent: '#6ee7b7' },
  { id: 'gold', name: 'Or Solaire', hex: '#a8763a', metal: '#d9a45c', accent: '#fde68a' },
  { id: 'crimson', name: 'Carmin Cyber', hex: '#7d1430', metal: '#b3264c', accent: '#fda4af' },
];
const MATERIALS = [
  { id: 'brushed', name: 'Titane Brossé', desc: 'Reflets satinés, grain directionnel', bonus: 0 },
  { id: 'carbon', name: 'Carbone Forgé', desc: 'Copeaux de fibre sous vernis', bonus: 40 },
  { id: 'ceramic', name: 'Céramique Mate', desc: 'Toucher soyeux, anti-traces', bonus: 30 },
  { id: 'polished', name: 'Poli Miroir', desc: 'Polissage haute brillance', bonus: 60 },
];
const phys = o => new THREE.MeshPhysicalMaterial(o);
function makeMats() {
  return {
    primary: phys({}),
    secondary: phys({}),
    accent: phys({
      color: 0x111111,
      emissive: 0xffffff,
      emissiveIntensity: 1.5,
      roughness: 0.3,
      side: THREE.DoubleSide,
    }),
    cushion: phys({
      color: 0x17181b,
      roughness: TX.leatherR ? 1 : 0.62,
      roughnessMap: TX.leatherR || null,
      normalMap: TX.leather,
      normalScale: new THREE.Vector2(0.9, 0.9),
      sheen: 0.15,
      sheenRoughness: 0.4,
      sheenColor: new THREE.Color(0x5a5f69),
    }),
    fabric: phys({
      color: 0x101114,
      roughness: 0.95,
      normalMap: TX.weave,
      sheen: 0.5,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color(0x3a3f49),
      side: THREE.DoubleSide,
    }),
    rubber: phys({ color: 0x0e0f11, roughness: 0.7, normalMap: TX.grain, normalScale: new THREE.Vector2(0.4, 0.4) }),
    steel: worn(phys({ color: 0xc9ccd1, metalness: 1, roughness: 0.16 })),
    dark: phys({ color: 0x0a0b0d, roughness: 0.35, metalness: 0.2 }),
    pcb: phys({ color: 0x0c3b2a, roughness: 0.5, clearcoat: 0.4 }),
    copper: phys({ color: 0xc57a45, metalness: 1, roughness: 0.3 }),
    glassBlack: worn(phys({ color: 0x050608, roughness: 0.07, clearcoat: 1, clearcoatRoughness: 0.03 })),
    engrave: phys({ color: 0xd4d6da, metalness: 1, roughness: 0.33 }),
  };
}
const XRAY = ['primary', 'secondary', 'cushion', 'fabric', 'rubber', 'dark'];
function applyConfig(P, cfg) {
  const c = COLORS.find(x => x.id === cfg.colorId) || COLORS[0],
    m = cfg.materialId,
    M = P.mats;
  for (const [k, dim] of [
    ['primary', 1],
    ['secondary', 0.62],
  ]) {
    const p = M[k],
      metal = m === 'brushed' || m === 'polished';
    p.color.set(metal ? c.metal : c.hex).multiplyScalar(dim);
    if (m === 'carbon')
      p.color
        .set(c.hex)
        .lerp(new THREE.Color('#8b8f98'), 0.35)
        .multiplyScalar(dim * 1.15);
    p.metalness = metal ? 1 : 0;
    p.roughness = { brushed: 0.33, carbon: 0.5, ceramic: 0.46, polished: 0.06 }[m];
    worn(p, m === 'polished' ? 1.15 : 1);
    p.anisotropy = m === 'brushed' ? 0.55 : 0;
    p.clearcoat = m === 'carbon' ? 1 : m === 'ceramic' ? 0.35 : 0;
    p.clearcoatRoughness = m === 'carbon' ? 0.03 : 0.28;
    p.map = m === 'carbon' ? TX.carbon : null;
    p.normalMap = m === 'brushed' ? TX.brushed : m === 'carbon' ? TX.carbonN : m === 'ceramic' ? TX.grain : null;
    p.normalScale.setScalar(m === 'ceramic' ? 0.25 : m === 'carbon' ? 0.5 : 0.35);
  }
  M.accent.emissive.set(c.accent);
  if (P.light) P.light.color.set(c.accent);
  const finish = m + !!cfg.xray;
  for (const k of XRAY) {
    const p = M[k];
    p.transparent = !!cfg.xray;
    p.opacity = cfg.xray ? (k === 'primary' || k === 'secondary' ? 0.16 : 0.1) : 1;
    p.depthWrite = !cfg.xray;
    if (P.finish !== finish) p.needsUpdate = true;
  }
  P.finish = finish;
  if (P.engraving && P.engravedText !== cfg.engraving) {
    P.engravedText = cfg.engraving;
    drawEngraving(P.engraving, cfg.engraving || ' ');
  }
  if (P.dial && P.dialColor !== c.id) {
    P.dialColor = c.id;
    drawDial(P.dial, '#' + new THREE.Color(c.hex).multiplyScalar(c.id === 'titanium' ? 0.22 : 0.8).getHexString());
  }
  if (P.setAddon) P.setAddon(!!cfg.addon);
}
