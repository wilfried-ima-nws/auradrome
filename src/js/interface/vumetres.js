/** Vu-mètres à aiguille et spectre du banc audio */
const NEEDLES = {};
const BARS = 28;
const DIAL = [-20, -10, -7, -5, -3, 0, 3]; // graduations en décibels
const dialAngle = db => -46 + 92 * Math.pow(clamp((db + 20) / 23, 0, 1), 1.35);

function initMeters() {
  const at = (deg, r) =>
    [100 + r * Math.sin((deg * PI) / 180), 128 - r * Math.cos((deg * PI) / 180)].map(n => n.toFixed(1));
  const arc = (from, to) => `M${at(from, 88)}A88 88 0 0 1 ${at(to, 88)}`;
  for (const [id, side] of [
    ['vu-gauche', 'G'],
    ['vu-droite', 'D'],
  ]) {
    setHTML(
      $(id),
      html`<svg viewBox="0 0 200 112">
        <path d="${arc(-46, dialAngle(0))}" />
        <path class="rouge" d="${arc(dialAngle(0), 46)}" />
        ${DIAL.map(db => {
          const a = dialAngle(db);
          return html`<path class="${db > 0 ? 'rouge' : ''}" d="${`M${at(a, 88)}L${at(a, 96)}`}" /><text
              x="${at(a, 104)[0]}"
              y="${at(a, 104)[1]}"
              >${Math.abs(db)}</text
            >`;
        })}
        <text class="cote" x="100" y="86">${side}</text>
        <path class="aiguille" d="M100 128V34" />
      </svg>`,
    );
    NEEDLES[side] = { el: $(id).querySelector('.aiguille'), angle: -46 };
    NEEDLES[side].el.style.transform = 'rotate(-46deg)';
  }
  setHTML(
    $('audio-bars'),
    Array.from({ length: BARS }, () => html`<div></div>`),
  );
}
/** Une vraie aiguille : monte vite, retombe lentement */
function moveNeedles(level) {
  const pan = +$('pan').value;
  for (const [side, gain] of [
    ['G', Math.min(1, 1 - pan)],
    ['D', Math.min(1, 1 + pan)],
  ]) {
    const n = NEEDLES[side],
      target = dialAngle(20 * Math.log10(Math.max(level * gain, 1e-3)) + 6);
    if (Math.abs(target - n.angle) < 0.05) continue;
    n.angle += (target - n.angle) * (target > n.angle ? 0.4 : 0.07);
    n.el.style.transform = `rotate(${n.angle.toFixed(2)}deg)`;
  }
}
