/** Base commune à tous les produits : pièces, éclaté, plaque gravée */
function newProduct(id, floorY) {
  const P = { id, floorY, group: new THREE.Group(), parts: [], mats: makeMats() };
  P.part = (off, list) => {
    const g = new THREE.Group();
    P.group.add(g);
    P.parts.push({ g, off: V(...off) });
    for (const [geo, mat] of list) {
      const m = new THREE.Mesh(geo, typeof mat === 'string' ? P.mats[mat] : mat);
      m.castShadow = m.receiveShadow = true;
      if (mat === 'accent') m.castShadow = false;
      g.add(m);
    }
    return g;
  };
  P.explode = k => P.parts.forEach(p => p.g.position.copy(p.off).multiplyScalar(k));
  return P;
}
const engraveMat = (P, w, h, round) => {
  P.engraving = mkEngraving(w, h, round);
  P.mats.engrave.map = P.engraving.map;
  P.mats.engrave.normalMap = P.engraving.normal;
};
