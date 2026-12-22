// Attaques simulées : chacune doit échouer
window.securite = async () => {
  const R = [], ok = (n, c) => R.push((c ? 'ok ' : 'ÉCHEC ') + n), w = ms => new Promise(r => setTimeout(r, ms)), blocked = [];
  const listen = e => blocked.push(e.effectiveDirective + ' ' + e.blockedURI); document.addEventListener('securitypolicyviolation', listen);
  const cart = sessionStorage.getItem('aura-panier'), wishes = localStorage.getItem('aura-creations');
  // 1. Prix falsifié dans le navigateur
  sessionStorage.setItem('aura-panier', JSON.stringify([{ title: 'X', price: 1, details: 'x' }, { productId: 'watch', colorId: 'gold', materialId: 'brushed', engraving: 'a', price: 1 }]));
  AURA.restoreCart(); AURA.updateCart();
  ok('prix falsifié ignoré', state.cart.length === 1 && document.getElementById('cart-total').textContent.replace(/\D/g, '') === '599');
  // 2. Code injecté par une création sauvegardée
  const evil = '"><img src=x onerror=window.PWN=1>';
  localStorage.setItem('aura-creations', JSON.stringify([{ productId: evil, colorId: 'gold', materialId: 'brushed' }, { productId: '__proto__', colorId: 'gold', materialId: 'brushed' }, { productId: 'watch', colorId: 'gold', materialId: 'brushed', engraving: evil }, null, 4]));
  AURA.restoreCart(); AURA.updateWishlist(); await w(150);
  const list = document.getElementById('drawer-view-wishlist');
  ok('création piégée neutralisée', state.wishlist.length === 1 && !list.querySelector('img') && !window.PWN && state.wishlist[0].engraving.length <= 16);
  // 3. HTML brut
  let refused = false; try { document.createElement('div').innerHTML = '<b>x</b>'; } catch { refused = true; }
  ok('HTML brut refusé', refused);
  // 4. Scripts ajoutés dans la page : direct, attribut, fichier extérieur
  const s = document.createElement('script'); try { s.textContent = 'window.PWN=2'; document.body.append(s); } catch {}
  const b = document.createElement('button'); try { b.setAttribute('onclick', 'window.PWN=3'); document.body.append(b); b.click(); } catch {} b.remove(); s.remove();
  const x = document.createElement('script'); try { x.src = 'https://cdn.jsdelivr.net/npm/lodash@4.17.21/lodash.min.js'; document.body.append(x); } catch {}
  await w(300); x.remove(); ok('scripts ajoutés refusés', !window.PWN && !window._);
  // 5. Envoi de données vers un autre site
  let sent = true; try { await window.fetch('https://example.com/?x=1', { mode: 'no-cors' }); } catch { sent = false; } await w(300);
  ok('envoi vers un autre site refusé', !sent && blocked.some(v => v.startsWith('connect-src')));
  const i = document.createElement('img'); i.src = 'https://example.com/x.png'; await w(200); ok('image extérieure refusée', blocked.some(v => v.startsWith('img-src')));
  // 6. Script tiers modifié : une mauvaise empreinte bloque le fichier
  const map = JSON.parse(document.querySelector('script[type=importmap]').textContent), urls = [...document.querySelectorAll('link[rel=modulepreload]')];
  ok('scripts tiers tous vérifiés', urls.length > 20 && urls.every(l => l.integrity && map.integrity[l.href] === l.integrity) && performance.getEntriesByType('resource').filter(e => /\.js$/.test(e.name) && e.name.startsWith('https')).every(e => map.integrity[e.name]));
  // 7. Serveur local
  const code = async (p, o) => (await top.fetch(p, o)).status;
  ok('enregistrement fermé', await code('/save/lb-1.jpg', { method: 'POST', body: 'x' }) === 403);
  ok('fichiers cachés inaccessibles', (await Promise.all(['/.claude/launch.json', '/tools/serve.ps1', '/%2e%2e%2f%2e%2e%2fx.html'].map(p => code(p)))).every(c => c === 403 || c === 404));
  ok('en-têtes de protection', (await top.fetch('/index.html')).headers.get('x-content-type-options') === 'nosniff');
  for (const [store, k, v] of [[sessionStorage, 'aura-panier', cart], [localStorage, 'aura-creations', wishes]]) v === null ? store.removeItem(k) : store.setItem(k, v);
  AURA.restoreCart(); AURA.updateCart(); AURA.updateWishlist(); document.removeEventListener('securitypolicyviolation', listen);
  return R.filter(l => l[0] !== 'o').concat(R.filter(l => l[0] === 'o').length + ' attaques sans effet').join('\n');
};
