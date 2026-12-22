/** Photographie : rendu instantané, lancer de rayons, débruitage */
let shooting = null,
  ptMod = null,
  pt = null;
const MID = new Date(2026, 0, 1, 10, 8, 34);
function withCamera(v, w, h, fn) {
  const s = {
    p: camera.position.clone(),
    q: camera.quaternion.clone(),
    a: camera.aspect,
    v: camera.view ? { ...camera.view } : null,
  };
  camera.clearViewOffset();
  camera.position.copy(v.pos);
  camera.lookAt(v.target);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  const back = () => {
    camera.position.copy(s.p);
    camera.quaternion.copy(s.q);
    camera.aspect = s.a;
    camera.view = s.v;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
  };
  return fn ? (fn(), back()) : back;
}
/** Rendu temps réel hors écran, dans la même image : aucun clignotement */
function still(cfg, view, w = 900, h = 675) {
  showLettering(false);
  mount(cfg);
  const ao = gtao.enabled,
    bl = bloom.enabled;
  gtao.enabled = bloom.enabled = true;
  hairDetail(true);
  let url;
  renderer.setPixelRatio(1);
  renderer.setSize(w, h, false);
  composer.setPixelRatio(1);
  composer.setSize(w, h);
  withCamera(view, w, h, () => {
    composer.render();
    url = renderer.domElement.toDataURL('image/jpeg', 0.9);
  });
  gtao.enabled = ao;
  bloom.enabled = bl;
  applied = '';
  applyQuality();
  return url;
}
// Débruitage maison : on compare les pixels en contraste perçu, à travers une image guide lissée. Le grain part, les arêtes et la gravure restent.
let dnq = null;
function denoiseTo(map, w, h) {
  const vs = 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    head =
      'precision highp float;uniform sampler2D map;uniform sampler2D guide;vec3 T(ivec2 p){vec3 c=max(texelFetch(map,clamp(p,ivec2(0),textureSize(map,0)-1),0).rgb,0.);return c/(1.+max(c.r,max(c.g,c.b)));}';
  if (!dnq) {
    const mk = (fragmentShader, tm) =>
      new FullScreenQuad(
        new THREE.ShaderMaterial({
          uniforms: { map: { value: null }, guide: { value: null } },
          vertexShader: vs,
          fragmentShader,
          depthTest: false,
          depthWrite: false,
          toneMapped: tm,
        }),
      );
    dnq = {
      g: mk(
        head +
          'void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec3 s=vec3(0.);float n=0.;for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++){float k=exp(-float(x*x+y*y)/2.6);s+=k*sqrt(T(p+ivec2(x,y)));n+=k;}gl_FragColor=vec4(s/n,1.);}',
        false,
      ),
      f: mk(
        head +
          'void main(){ivec2 p=ivec2(gl_FragCoord.xy);ivec2 m=textureSize(map,0)-1;vec3 g=texelFetch(guide,p,0).rgb,s=vec3(0.);float n=0.;for(int x=-6;x<=6;x++)for(int y=-6;y<=6;y++){ivec2 q=clamp(p+ivec2(x,y),ivec2(0),m);vec3 d=texelFetch(guide,q,0).rgb-g;float k=exp(-float(x*x+y*y)/7.-dot(d,d)/(2.*.017*.017));s+=k*T(q);n+=k;}s/=n;s=s/max(1.-max(s.r,max(s.g,s.b)),.002);s=mix(s,min(texelFetch(map,p,0).rgb,s*1.6+.02),.3);gl_FragColor=vec4(s,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
        true,
      ),
    };
  }
  const rt = new THREE.WebGLRenderTarget(w, h, {
    type: THREE.HalfFloatType,
    depthBuffer: false,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
  });
  dnq.g.material.uniforms.map.value = map;
  renderer.setRenderTarget(rt);
  dnq.g.render(renderer);
  dnq.f.material.uniforms.map.value = map;
  dnq.f.material.uniforms.guide.value = rt.texture;
  renderer.setRenderTarget(null);
  dnq.f.render(renderer);
  rt.dispose();
}
/** Mise au point automatique sur le produit : distance du quart le plus proche */
function focusOn(view) {
  const r = new THREE.Raycaster(),
    D = [],
    n = new THREE.Vector2();
  for (let i = -4; i <= 4; i++)
    for (let j = -4; j <= 4; j++) {
      r.setFromCamera(n.set(i / 5, j / 5), camera);
      const h = r.intersectObject(mounted.P.group, true).find(q => q.object.visible);
      if (h) D.push(h.distance);
    }
  D.sort((a, b) => a - b);
  return D.length ? D[D.length >> 2] : view.pos.distanceTo(view.target);
}
// Les cheveux réels transmettent la lumière : le lancer de rayons les traite en opaques, on éclaircit donc la fibre pour la photo
const hairLight = on => {
  for (const h of hairs)
    if (h.geometry.userData.lite) {
      h.material.color.setHex(on ? 0x8a6444 : 0x3b2618);
      h.material.specularIntensity = on ? 0.9 : 0.4;
      h.material.roughness = on ? 0.42 : 0.6;
    }
};
async function photograph({
  cfg,
  view,
  canvas,
  w = 1080,
  h = 720,
  samples = 110,
  ss = 1.6,
  aperture,
  onProgress = () => {},
}) {
  if (shooting) {
    shooting.cancel = true;
    await shooting.done;
  }
  let fin;
  const job = (shooting = { cancel: false, done: new Promise(r => (fin = r)) });
  canvas.width = w;
  canvas.height = h;
  const out = canvas.getContext('2d'),
    rw = Math.round(w * ss),
    rh = Math.round(h * ss);
  out.imageSmoothingQuality = 'high'; // suréchantillonnage : le grain résiduel s'efface à la réduction
  let back = () => {},
    complete = false;
  const mc = new MessageChannel(),
    relay = () =>
      new Promise(r => {
        mc.port1.onmessage = r;
        mc.port2.postMessage(0);
      }),
    gl = renderer.getContext(); // relais non bridé en arrière-plan
  // Régulation : une passe n'est lancée que lorsque la carte graphique a fini la précédente, sinon le pilote réinitialise le contexte
  const gpuDone = async () => {
    const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const t = performance.now();
    do {
      await (document.hidden || performance.now() - t < 2 ? relay() : pause(2));
    } while (
      f &&
      !gl.isContextLost() &&
      gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED &&
      performance.now() - t < 4000
    );
    if (f) gl.deleteSync(f);
    if (gl.isContextLost()) throw new Error('Contexte graphique perdu');
  };
  try {
    onProgress(0, 'Mise au point');
    await Promise.all([loadEnv(cfg.ambiance), studioReady]);
    await pause(30);
    // premier aperçu immédiat
    const url = still(cfg, view, w, h),
      im = new Image();
    im.src = url;
    await im.decode().catch(() => {});
    out.drawImage(im, 0, 0, w, h);
    onProgress(
      0,
      pt ? 'Préparation de la lumière' : 'Préparation de la lumière, une à deux minutes pour la première photo',
    );
    await pause(60);
    ptMod = ptMod || (await import('three-gpu-pathtracer'));
    if (job.cancel) return false;
    if (!pt) {
      pt = new ptMod.WebGLPathTracer(renderer);
      Object.assign(pt, {
        bounces: 6,
        transmissiveBounces: 4,
        filteredGlossyFactor: 0.6,
        renderDelay: 0,
        minSamples: 0,
        fadeDuration: 0,
        rasterizeScene: false,
        dynamicLowRes: false,
        synchronizeRenderSize: true,
      });
      pt.textureSize.set(1024, 1024);
    }
    mount(cfg);
    L.key.visible = L.rim.visible = false;
    L.ptKey.visible = L.ptRim.visible = true;
    renderer.setPixelRatio(1);
    renderer.setSize(rw, rh, false);
    back = withCamera(view, w, h);
    const tl = Math.max(2, Math.ceil(Math.sqrt((rw * rh) / 160000)));
    pt.tiles.set(tl, tl);
    pt.renderToCanvas = true;
    hairDetail(true);
    hairLight(true);
    scene.updateMatrixWorld(true);
    const lens = new ptMod.PhysicalCamera();
    lens.copy(
      Object.assign(camera, { fStop: 1, apertureBlades: 0, apertureRotation: 0, focusDistance: 5, anamorphicRatio: 1 }),
    );
    lens.focusDistance = focusOn(view);
    lens.bokehSize = (cfg.worn && cfg.productId !== 'speaker' ? 150 : 110) * (aperture ?? 1);
    lens.updateMatrixWorld(true);
    pt.setScene(scene, lens);
    pt.reset();
    let last = 0,
      t0 = 0,
      s0 = 0; // chronomètre lancé après la première passe : la compilation ne fausse plus l’estimation
    while (pt.samples < samples && !job.cancel) {
      pt.renderSample();
      await gpuDone();
      const now = performance.now();
      if (!t0 && pt.samples >= 1) {
        t0 = now;
        s0 = pt.samples;
      }
      if (now - last > 700 && pt.samples >= 3) {
        last = now;
        out.drawImage(renderer.domElement, 0, 0, w, h);
        const el = (now - t0) / 1000,
          left = (el / Math.max(0.1, pt.samples - s0)) * (samples - pt.samples);
        onProgress(
          pt.samples / samples,
          `Exposition ${Math.round((pt.samples / samples) * 100)} %` +
            (el > 5 ? `, encore ${left > 90 ? Math.round(left / 60) + ' min' : Math.round(left) + ' s'} environ` : ''),
        );
      }
    }
    if (pt.samples >= 3) {
      try {
        denoiseTo(pt.target.texture, rw, rh);
      } catch (e) {
        console.warn('Débruitage ignoré', e);
      }
      out.drawImage(renderer.domElement, 0, 0, w, h);
      if (!job.cancel) develop(out, w, h);
    }
    complete = !job.cancel;
    if (complete) onProgress(1, 'Photo terminée');
  } catch (e) {
    console.error(e);
    if (gl.isContextLost()) pt = null;
    onProgress(1, 'Le lancer de rayons n’est pas disponible sur cet appareil : voici le rendu temps réel.');
  } finally {
    hairLight(false);
    back();
    L.key.visible = L.rim.visible = true;
    L.ptKey.visible = L.ptRim.visible = false;
    applied = '';
    applyQuality();
    if (shooting === job) shooting = null;
    fin();
  }
  return complete;
}
