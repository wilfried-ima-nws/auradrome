/** Peau du mannequin : grain, pores, diffusion de la lumière */
/** Peau : la lumière rouge diffuse sous l'épiderme et adoucit la limite de l'ombre (temps réel) */
function skinShader(m) {
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <lights_physical_pars_fragment>',
      THREE.ShaderChunk.lights_physical_pars_fragment.replace(
        'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
        'vec3 sssW = vec3( .34, .1, .045 ); vec3 sssN = saturate( ( vec3( dot( geometryNormal, directLight.direction ) ) + sssW ) / ( ( 1. + sssW ) * ( 1. + sssW * .5 ) ) ); reflectedLight.directDiffuse += sssN * directLight.color * BRDF_Lambert( material.diffuseColor );',
      ),
    );
  };
  m.customProgramCacheKey = () => 'peau';
  return m;
}
/** Grain de peau : pores mats, zones grasses et lèvres plus brillantes, tirés de la photo du visage */
function skinRoughness(img) {
  const S = 1024,
    c = mkCanvas(S),
    x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0, S, S);
  const a = x.getImageData(0, 0, S, S),
    d = a.data;
  x.filter = 'blur(5px)';
  x.drawImage(img, 0, 0, S, S);
  x.filter = 'none';
  const b = x.getImageData(0, 0, S, S).data;
  for (let i = 0; i < d.length; i += 4) {
    const l = d[i] + d[i + 1] + d[i + 2],
      m = b[i] + b[i + 1] + b[i + 2],
      red = b[i] - b[i + 1],
      v = clamp(178 - (l - m) * 1.1 - Math.max(0, red - 62) * 1.3 + (rnd() - 0.5) * 26, 70, 255);
    d[i] = d[i + 1] = d[i + 2] = v;
  }
  x.putImageData(a, 0, 0);
  const t = texFrom(c);
  return t;
}

/** Pores ajoutés au relief du scan */
function skinNormal(img) {
  const S = 2048,
    c = mkCanvas(S),
    x = c.getContext('2d');
  x.drawImage(img, 0, 0, S, S);
  const t = mkCanvas(420),
    y = t.getContext('2d');
  y.drawImage(TX.skin.image, 0, 0, 420, 420);
  x.globalCompositeOperation = 'overlay';
  x.globalAlpha = 0.5;
  x.fillStyle = x.createPattern(t, 'repeat');
  x.fillRect(0, 0, S, S);
  return texFrom(c);
}
/** Teinte du cuir chevelu sous les cheveux ras */
function tintScalp(geo, tex) {
  // peinte dans la photo du scan, donc identique en temps réel et en lancer de rayons
  const S = 2048,
    m = mkCanvas(S),
    x = m.getContext('2d'),
    p = geo.attributes.position,
    u = geo.attributes.uv,
    ix = geo.index.array,
    f = t => t - Math.floor(t);
  x.fillStyle = '#fff';
  x.fillRect(0, 0, S, S);
  x.lineWidth = 2;
  x.lineJoin = 'round';
  for (let t = 0; t < ix.length; t += 3) {
    const v = [ix[t], ix[t + 1], ix[t + 2]],
      c = k => (p.getComponent(v[0], k) + p.getComponent(v[1], k) + p.getComponent(v[2], k)) / 3,
      k = smooth(scalp(c(0), c(1), c(2)), -0.12, 0.3);
    if (k <= 0) continue;
    const U = v.map(i => u.getX(i)),
      W = v.map(i => u.getY(i)),
      a = Math.floor(Math.min(...U)),
      b = Math.floor(Math.min(...W));
    x.fillStyle = x.strokeStyle = `rgb(${lerp(255, 74, k)},${lerp(255, 60, k)},${lerp(255, 52, k)})`;
    x.beginPath();
    v.forEach((_, i) => x[i ? 'lineTo' : 'moveTo']((U[i] - a) * S, (1 - (W[i] - b)) * S));
    x.closePath();
    x.fill();
    x.stroke();
  }
  const o = mkCanvas(S),
    y = o.getContext('2d');
  y.drawImage(tex.image, 0, 0, S, S);
  y.globalCompositeOperation = 'multiply';
  y.filter = 'blur(6px)';
  y.drawImage(m, 0, 0);
  return texFrom(o, true);
}
