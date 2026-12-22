/** Rendu d’objectif : vignettage, halo et grain */
/** Objectif : vignettage et grain d'argent, en temps réel */
const FilmShader = {
  uniforms: { tDiffuse: { value: null }, t: { value: 0 } },
  vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:
    'varying vec2 u;uniform sampler2D tDiffuse;uniform float t;float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}void main(){vec2 d=u-.5;float r=dot(d,d);vec3 c=texture2D(tDiffuse,u).rgb;c*=1.-.62*r;float l=dot(c,vec3(.3,.6,.1));c+=(h(gl_FragCoord.xy+t)-.5)*.022*(1.-l*.6);gl_FragColor=vec4(c,1.);}',
};
/** Tirage : halo des hautes lumières, vignettage et grain sur la photo terminée */
function develop(ctx, w, h) {
  const g = mkCanvas(w, h),
    x = g.getContext('2d');
  x.filter = `brightness(.62) contrast(2.6) blur(${w / 70}px)`;
  x.drawImage(ctx.canvas, 0, 0);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = 0.2;
  ctx.drawImage(g, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'multiply';
  const v = ctx.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.56);
  v.addColorStop(0, '#fff');
  v.addColorStop(1, '#a9a9ae');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
  const im = ctx.getImageData(0, 0, w, h),
    d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    const l = (d[i] + d[i + 1] + d[i + 2]) / 765,
      k = (Math.random() + Math.random() - 1) * 5 * (1 - l * 0.65);
    d[i] += k;
    d[i + 1] += k;
    d[i + 2] += k;
  }
  ctx.putImageData(im, 0, 0);
}
