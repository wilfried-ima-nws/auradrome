/** Nom du produit en lettres géantes, placé dans la scène derrière le sujet : le sujet passe devant */
const lettering = { mesh: null, text: '', aspect: 1, progress: 0, veils: [] };
function initLettering() {
  const texture = new THREE.CanvasTexture(mkCanvas(2048, 512));
  texture.anisotropy = 4;
  lettering.mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      uniforms: { map: { value: texture }, p: { value: 0 }, light: { value: 1.35 } },
      transparent: true,
      depthWrite: false,
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      // chaque lettre monte derrière un cache, de gauche à droite
      fragmentShader: `varying vec2 u;uniform sampler2D map;uniform float p,light;
        void main(){float q=clamp(p*1.7-u.x*.7,0.,1.);q=1.-pow(1.-q,4.);vec2 t=vec2(u.x,u.y+1.-q);
        float a=t.y>1.?0.:texture2D(map,t).r;if(a<.01)discard;gl_FragColor=vec4(vec3(light),a);}`,
    }),
  );
  lettering.mesh.renderOrder = -1;
  lettering.mesh.frustumCulled = false;
  lettering.mesh.visible = false;
  scene.add(lettering.mesh);
}
function writeLettering(text) {
  const texture = lettering.mesh.material.uniforms.map.value,
    canvas = texture.image,
    c = canvas.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = '#000';
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.font = '800 expanded 400px Archivo, sans-serif';
  const m = c.measureText(text),
    w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight,
    h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  lettering.aspect = w / h;
  lettering.text = text;
  lettering.progress = reduced ? 1 : 0;
  // le mot remplit exactement la texture
  c.setTransform((canvas.width - 8) / w, 0, 0, (canvas.height - 8) / h, 4, 4);
  c.fillStyle = '#fff';
  c.fillText(text, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent);
  texture.needsUpdate = true;
}
/** Cache invisible à la hauteur des cheveux : les lettres claires ne percent pas entre les mèches */
function hairVeil(src, flat) {
  const geometry = new THREE.BufferGeometry(),
    p = src.attributes.position.clone(),
    n = src.attributes.normal,
    index = [];
  geometry.setAttribute('position', p);
  const inside = i => scalp(p.getX(i), p.getY(i), p.getZ(i)) > 0.05;
  const { array } = src.index;
  for (let t = 0; t < array.length; t += 3)
    if (inside(array[t]) && inside(array[t + 1]) && inside(array[t + 2]))
      index.push(array[t], array[t + 1], array[t + 2]);
  geometry.setIndex(index);
  for (let i = 0; i < p.count; i++) {
    let k = lerp(0.05, 0.15, smooth(p.getY(i), 2.5, 3.5));
    if (flat) k *= lerp(0.4, 1, smooth(Math.abs(p.getZ(i) + 0.15), 0.25, 0.6));
    p.setXYZ(i, p.getX(i) + n.getX(i) * k, p.getY(i) + n.getY(i) * k, p.getZ(i) + n.getZ(i) * k);
  }
  const veil = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true }));
  veil.renderOrder = -2;
  return veil;
}
function showLettering(on) {
  for (const o of [lettering.mesh, ...lettering.veils]) o.visible = on;
}
/** À chaque image : reste au fond du cadre, quelle que soit la caméra */
function updateLettering(text, dt) {
  const { mesh } = lettering;
  showLettering(!!text);
  if (!text) {
    lettering.text = '';
    return;
  }
  if (text !== lettering.text) writeLettering(text);
  lettering.progress = Math.min(1, lettering.progress + dt / 1.1);
  mesh.material.uniforms.p.value = lettering.progress;
  const depth = camera.position.distanceTo(controls.target) + 2.4,
    H = 2 * depth * Math.tan((camera.fov * PI) / 360),
    W = H * camera.aspect,
    w = Math.min(W * 0.94, H * 0.5 * lettering.aspect),
    h = w / lettering.aspect;
  mesh.scale.set(w, h, 1);
  mesh.quaternion.copy(camera.quaternion);
  mesh.position
    .set(0, H * 0.43 - h / 2, -depth)
    .applyQuaternion(camera.quaternion)
    .add(camera.position);
}
