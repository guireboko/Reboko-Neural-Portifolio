/** Uma piscada de desenho animado por cima do retrato, só de brincadeira: cor chapada, traço grosso e três cílios. A foto não muda. */
/** Centro de cada olho, em pixels da foto. O primeiro é o da esquerda da tela. */
export const OLHOS = [[309.5, 459], [482, 469]]

/** Fecha, segura um instante e abre. */
const FECHA = 0.09, SEGURA = 0.13, ABRE = 0.13
const TOTAL = FECHA + SEGURA + ABRE
const curva = (t) => (t <= 0 || t >= TOTAL ? 0 : Math.min(1, t / FECHA, (TOTAL - t) / ABRE))

export const criarPiscada = () => ({ espera: 2.5, t: TOTAL, um: -1, dupla: false })
/** Pisca a cada 4 a 8 segundos. Às vezes pisca duas vezes, às vezes só um olho. */
export function piscar(p, saida, dt, pode) {
  if (!pode) { Object.assign(p, { espera: 2.5, t: TOTAL, dupla: false }); saida.set(0, 0); return }
  p.espera -= dt
  if (p.espera <= 0) {
    const sorte = Math.random()
    p.t = 0
    p.um = !p.dupla && sorte < 0.2 ? Math.floor(sorte * 10) : -1
    p.dupla = !p.dupla && sorte > 0.8
    p.espera = p.dupla ? 0.5 : 4 + Math.random() * 4
  }
  p.t += dt
  const v = curva(p.t)
  saida.set(p.um === 1 ? 0 : v, p.um === 0 ? 0 : v)
}

/** Recebe a cor já iluminada e o lugar na foto; pinta a pálpebra chapada, sem luz nem textura. */
export const pintarPiscada = (altura) => /* glsl */ `
uniform vec2 uPisca;
float traco(vec2 p,vec2 a,vec2 b){vec2 q=p-a,r=b-a;return length(q-r*clamp(dot(q,r)/dot(r,r),0.,1.));}
vec3 palpebra(vec3 c,vec2 q,float lado,float k){
  if(k<.001)return c;
  q.x*=lado;float x=q.x/46.,e=(length(q/vec2(46.,29.))-1.)*29.;
  float linha=mix(-30.,13.,k)-x*x*mix(2.,15.,k);
  float dentro=smoothstep(1.,-1.,e);
  c=mix(c,vec3(.62,.27,.15),dentro*smoothstep(1.,-1.,q.y-linha));
  c=mix(c,vec3(.012,.008,.007),smoothstep(1.,-1.,abs(e+1.)-1.5)*smoothstep(1.,-1.,q.y-linha));
  float t=abs(q.y-linha)-3.2;t=max(t,abs(q.x)-41.);
  c=mix(c,vec3(.012,.008,.007),smoothstep(1.,-1.,t)*smoothstep(3.,1.,e));
  if(k>.92){float d=min(traco(q,vec2(-31.,8.),vec2(-41.,19.)),min(traco(q,vec2(-14.,13.),vec2(-19.,27.)),traco(q,vec2(5.,14.),vec2(6.,28.))));c=mix(c,vec3(.012,.008,.007),smoothstep(1.,-1.,d-2.4));}
  return c;}
vec3 piscada(vec3 c,vec2 foto){vec2 q=vec2(foto.x*800.,(1.-foto.y)*${altura.toFixed(1)});
return palpebra(palpebra(c,q-vec2(${OLHOS[0].map((v) => v.toFixed(1))}),1.,uPisca.x),q-vec2(${OLHOS[1].map((v) => v.toFixed(1))}),-1.,uPisca.y);}`
