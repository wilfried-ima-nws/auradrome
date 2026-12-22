/** Tiroir latéral et messages */
function openDrawer(tab) {
  switchDrawerTab(tab);
  $('drawer-backdrop').classList.remove('hidden');
  requestAnimationFrame(() => $('drawer-backdrop').classList.remove('transparent'));
  $('side-drawer').classList.remove('drawer-closed');
}
function closeDrawer() {
  $('drawer-backdrop').classList.add('transparent');
  setTimeout(
    () => $('drawer-backdrop').classList.contains('transparent') && $('drawer-backdrop').classList.add('hidden'),
    300,
  );
  $('side-drawer').classList.add('drawer-closed');
}
function switchDrawerTab(tab) {
  for (const k of ['cart', 'wishlist']) {
    $('drawer-view-' + k).classList.toggle('hidden', k !== tab);
    $('dtab-' + k).setAttribute('aria-pressed', k === tab);
  }
}

let toastTimer;
function toast(message) {
  $('toast').textContent = message;
  $('toast').classList.remove('transparent');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.add('transparent'), 2400);
}
