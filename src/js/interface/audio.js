/** Banc audio : son synthétisé dans le navigateur, analysé pour animer la 3D */
const audio = { on: false, preset: 'studio' },
  AP = [
    ['deep', 'Sub 55 Hz'],
    ['studio', 'Studio'],
    ['harmonic', 'Harmonique'],
  ];
function audioUI() {
  setHTML(
    $('audio-presets'),
    AP.map(
      ([k, n]) => html`<button data-action="setAudioPreset:${k}" aria-pressed="${k === audio.preset}">${n}</button>`,
    ),
  );
}
function startVoice() {
  const c = audio.ctx,
    bus = (audio.bus = c.createGain());
  bus.connect(audio.pan);
  const osc = (f, type, g) => {
    const o = c.createOscillator(),
      a = c.createGain();
    o.type = type;
    o.frequency.value = f;
    a.gain.value = g;
    o.connect(a).connect(bus);
    o.start();
    return a;
  };
  clearInterval(audio.iv);
  if (audio.preset === 'deep') {
    const a = osc(55, 'sine', 0.5);
    osc(110, 'sine', 0.08);
    const l = c.createOscillator(),
      lg = c.createGain();
    l.frequency.value = 0.5;
    lg.gain.value = 0.25;
    l.connect(lg).connect(a.gain);
    l.start();
  } else if (audio.preset === 'harmonic')
    [165, 247.5, 330, 412.5, 495].forEach((f, i) => osc(f, 'triangle', 0.13 / (1 + i * 0.5)));
  else {
    let next = c.currentTime + 0.05,
      n = 0;
    const nz = c.createBuffer(1, c.sampleRate * 0.1, c.sampleRate),
      d = nz.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const sch = () => {
      while (next < c.currentTime + 0.25) {
        const env = (node, g, len) => {
          const a = c.createGain();
          a.gain.setValueAtTime(g, next);
          a.gain.exponentialRampToValueAtTime(0.001, next + len);
          node.connect(a).connect(bus);
          node.start(next);
          node.stop(next + len);
        };
        if (n % 4 === 0) {
          const o = c.createOscillator();
          o.frequency.setValueAtTime(140, next);
          o.frequency.exponentialRampToValueAtTime(45, next + 0.12);
          env(o, 0.6, 0.35);
        }
        if (n % 2) {
          const b = c.createBufferSource(),
            hp = c.createBiquadFilter();
          b.buffer = nz;
          hp.type = 'highpass';
          hp.frequency.value = 7000;
          const a = c.createGain();
          a.gain.setValueAtTime(0.12, next);
          a.gain.exponentialRampToValueAtTime(0.001, next + 0.06);
          b.connect(hp).connect(a).connect(bus);
          b.start(next);
        }
        if (n % 4 !== 0) {
          const o = c.createOscillator();
          o.type = 'triangle';
          o.frequency.value = [55, 55, 65.4, 82.4][(n >> 2) % 4];
          env(o, 0.28, 0.2);
        }
        if (n % 16 === 0)
          [220, 261.6, 329.6, 392].forEach(f => {
            const o = c.createOscillator();
            o.type = 'sine';
            o.frequency.value = f;
            env(o, 0.05, 1.9);
          });
        next += 0.125;
        n++;
      }
    };
    sch();
    audio.iv = setInterval(sch, 60);
  }
}
function stopVoice() {
  clearInterval(audio.iv);
  if (audio.bus) {
    const b = audio.bus;
    b.gain.setTargetAtTime(0, audio.ctx.currentTime, 0.03);
    setTimeout(() => b.disconnect(), 200);
  }
}
function toggleAudioEngine() {
  if (!audio.on) {
    const c = (audio.ctx = audio.ctx || new (window.AudioContext || window.webkitAudioContext)());
    c.resume();
    if (!audio.an) {
      audio.pan = c.createStereoPanner();
      const m = c.createGain();
      m.gain.value = 0.5;
      audio.an = c.createAnalyser();
      audio.an.fftSize = 1024;
      audio.an.minDecibels = -110;
      audio.an.smoothingTimeConstant = 0.72;
      audio.data = new Uint8Array(512);
      audio.pan.connect(m).connect(audio.an).connect(c.destination);
      audio.pan.pan.value = +$('pan').value;
    }
    startVoice();
  } else stopVoice();
  audio.on = !audio.on;
  $('audio-btn').textContent = audio.on ? 'Arrêter le test' : 'Lancer le test acoustique';
}
function setAudioPreset(p) {
  audio.preset = p;
  audioUI();
  if (audio.on) {
    stopVoice();
    startVoice();
  }
}
function updateAudioPan(v) {
  v = +v;
  $('pan').parentElement.style.setProperty('--tour', v);
  $('pan-label').textContent = v ? `${Math.abs(Math.round(v * 100))} % ${v < 0 ? 'gauche' : 'droite'}` : 'Centre';
  if (audio.pan) audio.pan.pan.value = v;
}
function readAudio() {
  if (state.journey === 'audiolab') moveNeedles(audio.on ? soundLevel() : 0);
  const bars = $('audio-bars').children;
  if (!audio.on) {
    if (anim.boost > 0.001) for (const b of bars) b.style.transform = '';
    return 0;
  }
  audio.an.getByteFrequencyData(audio.data);
  let low = 0;
  for (let i = 0; i < BARS; i++) {
    const v = audio.data[Math.min(511, Math.floor(1 + Math.pow(i / (BARS - 1), 2.6) * 330))] / 255;
    if (i < 8) low += v / 8;
    bars[i].style.transform = `scaleY(${Math.max(0.04, v)})`;
  }
  return low;
}
/** Niveau efficace du signal, de 0 à 1 */
function soundLevel() {
  audio.an.getByteTimeDomainData(audio.data);
  let sum = 0;
  for (const v of audio.data) sum += ((v - 128) / 128) ** 2;
  return Math.sqrt(sum / audio.data.length) * 4;
}
