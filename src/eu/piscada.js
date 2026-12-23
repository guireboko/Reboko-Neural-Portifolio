/** A piscada: a pálpebra fechada vem de `eu-piscada.webp` e desce esticando, com a borda e os cílios juntos. O resto é sempre a foto. */

/** Segundos para fechar, ficar fechado e abrir. Abrir demora mais, como em uma piscada de verdade. */
const FECHA = 0.085, SEGURA = 0.045, ABRE = 0.19
const TOTAL = FECHA + SEGURA + ABRE
const curva = (t) => {
  if (t <= 0 || t >= TOTAL) return 0
  if (t < FECHA) return Math.sin((t / FECHA) * Math.PI / 2)
  if (t < FECHA + SEGURA) return 1
  const a = (t - FECHA - SEGURA) / ABRE
  return 1 - a * a * (3 - 2 * a)
}

export const criarPiscada = () => ({ espera: 2, t: TOTAL, dupla: false })
/** Devolve quanto os olhos estão fechados, de 0 a 1. Pisca a cada 2,5 a 6,5 segundos e, de vez em quando, duas vezes seguidas. */
export function piscar(p, dt, pode) {
  if (!pode) { Object.assign(p, { espera: 2, t: TOTAL, dupla: false }); return 0 }
  p.espera -= dt
  if (p.espera <= 0) {
    p.t = 0
    p.dupla = !p.dupla && Math.random() < 0.12
    p.espera = p.dupla ? 0.42 : 2.5 + Math.random() * 4
  }
  p.t += dt
  return curva(p.t)
}

/** A faixa dos olhos na foto, em pixels: x, y, largura e altura. A mesma de `scripts/retrato/piscada.mjs`. */
const FAIXA = [232, 411, 336, 96]
/**
 * Por olho, em pixels da foto: centro; altura da dobra, da borda aberta e da borda fechada no meio do olho;
 * e quanto cada uma dessas linhas curva até o canto, que fica a 45 pixels.
 */
const OLHOS = [[303, [430, 448, 476], [22, 18, -9]], [485, [435, 453, 480], [20, 15.5, -9]]]
const v3 = (v) => `vec3(${v.map((n) => n.toFixed(1))})`

/** Entra antes da luz, para a pálpebra ser iluminada como o resto da pele. */
export const palpebras = (altura) => /* glsl */ `
uniform sampler2D uOlhos;uniform float uPisca;
vec4 fechado(vec2 p){vec2 q=(p-vec2(${FAIXA[0].toFixed(1)},${FAIXA[1].toFixed(1)}))/vec2(${FAIXA[2].toFixed(1)},${FAIXA[3].toFixed(1)});
return q.x<.0||q.x>1.||q.y<.01||q.y>.99?vec4(0.):textureLod(uOlhos,vec2(q.x,1.-q.y),0.);}
vec3 piscada(vec3 c,vec2 foto){
  float k=uPisca;if(k<.001)return c;
  vec2 p=vec2(foto.x*800.,(1.-foto.y)*${altura.toFixed(1)});bool e=p.x<394.;
  float u=clamp((p.x-(e?${OLHOS[0][0].toFixed(1)}:${OLHOS[1][0].toFixed(1)}))/45.,-1.,1.);
  vec3 l=e?${v3(OLHOS[0][1])}+${v3(OLHOS[0][2])}*u*u:${v3(OLHOS[1][1])}+${v3(OLHOS[1][2])}*u*u;
  float borda=mix(l.y,l.z,k),y=p.y-borda;
  // Acima da borda a pele estica desde a dobra; abaixo só os cílios, que escurecem o que está atrás.
  float t=(p.y-l.x)/(borda-l.x);
  vec4 pele=fechado(vec2(p.x,t>0.?l.x+min(t,1.)*(l.z-l.x):p.y)),fio=fechado(vec2(p.x,l.z+max(y,0.)));
  vec3 baixo=mix(c,min(c,fio.rgb),fio.a*smoothstep(12.*k+.5,4.*k,y)*smoothstep(0.,.3,k));
  vec4 fim=fechado(p);baixo=mix(baixo,fim.rgb,fim.a*smoothstep(.8,1.,k));
  return mix(mix(c,pele.rgb,pele.a*smoothstep(0.,.18,k)),baixo,smoothstep(-.8,.8,y));}`
