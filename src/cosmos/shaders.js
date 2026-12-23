const ruido = /* glsl */ `
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ruido(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*ruido(p);p=p*2.03+7.1;a*=.5;}return s;}`

export const quadroVert = /* glsl */ `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,1.,1.);}`

/** Tecido pintado à mão, como os fundos de retrato: pinceladas largas em camadas. Pintado uma vez só. */
export const telaFrag = ruido + /* glsl */ `
varying vec2 vUv;
void main(){
  vec3 p=vec3(vUv*vec2(3.2,1.8),0.);
  vec2 w=vec2(fbm(p*1.3+3.),fbm(p*1.3+11.));
  float a=fbm(p*1.1+vec3(w*2.2,1.));
  float b=fbm(vec3(p.xy*mat2(.8,.6,-.6,.8)*vec2(2.,5.5)+w*1.6,5.));
  float c=fbm(vec3(p.xy*mat2(.75,-.66,.66,.75)*vec2(9.,2.6)+w*2.,9.));
  float trama=ruido(vec3(p.xy*vec2(150.,150.),2.));
  gl_FragColor=vec4(a,b,c,trama);
}`
/** Estúdio: a luz abre atrás do retrato e cai para a sombra; a mesma parede recebe o cérebro depois. */
export const estudioFrag = /* glsl */ `
uniform sampler2D uTela;uniform vec4 uFoco;uniform vec2 uRato,uFormato;uniform float uTempo,uDentro,uPiso,uChao;varying vec2 vUv;
float grao(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){
  vec2 s=(vUv-.5)*uFormato;
  vec4 t=texture2D(uTela,vUv*.86+.07+uRato*.006);
  float pincel=(t.r-.47)*1.5+(t.g-.47)*.85+(t.b-.47)*.5;
  vec2 d=(s-uFoco.xy-uRato*vec2(.05,.03))/uFoco.zw;
  d*=1.+pincel*.22;
  float luz=exp(-dot(d,d)*1.15);
  luz+=.16*exp(-dot(d,d)*.28);
  // A parede encontra o chão no escuro: é ali que o ombro do retrato se perde.
  luz*=mix(1.,smoothstep(uChao,uChao+.44,s.y),uPiso);
  luz*=1.+pincel*.62;
  vec3 c=mix(vec3(.0052,.0058,.005),vec3(.058,.066,.05),smoothstep(0.,.5,luz));
  c=mix(c,vec3(.255,.245,.18),smoothstep(.32,1.15,luz));
  c*=max(0.,1.-.58*uDentro);
  c*=1.+(t.a-.5)*.1;
  float g=grao(gl_FragCoord.xy+fract(uTempo*7.)*61.)-.5;
  gl_FragColor=vec4(max(c+g*(.0022+c*.13),0.),1.);
}`

/** Só mostra o lado de dentro pela abertura da testa, enquanto a câmera ainda está fora. */
const janela = /* glsl */ `
uniform vec4 uTesta;
void janela(vec3 m){float z=cameraPosition.z-.3;if(z>0.){float k=z/(cameraPosition.z-m.z);
vec2 q=(mix(cameraPosition.xy,m.xy,k)-uTesta.xy)*vec2(1.,.85);if(length(q)>uTesta.w)discard;}}`

/** Um ponto isolado muito claro viraria um clarão no brilho; na beira dos triângulos a conta pode escapar. */
const limpo = 'vec3 limpo(vec3 c){return min(max(c,0.),vec3(4.));}'

/** A massa do cérebro: cera escura, luz de estúdio e fios que acompanham cada dobra. */
const materia = ruido + limpo + /* glsl */ `
uniform float uTempo;
vec3 massa(vec3 p,vec3 n,vec3 v,float s,float o,vec3 ativa,float forca,float fios,float vela){
  float luz=max(dot(n,normalize(vec3(-.5,.72,.62))),0.);
  float volta=max(dot(n,normalize(vec3(.75,-.1,.35))),0.);
  float borda=pow(1.-clamp(dot(n,v),0.,1.),3.);
  vec3 cor=mix(vec3(.06,.014,.012),vec3(.4,.24,.2),smoothstep(.12,.95,s));
  vec3 c=cor*(luz*1.35*vec3(1.,.93,.8)+volta*.3*vec3(.55,.75,.62)+.09)*o*vela;
  float brilho=pow(max(dot(n,normalize(normalize(vec3(-.5,.72,.62))+v)),0.),38.);
  c+=brilho*.13*o*smoothstep(.4,.9,s)*vela;
  c+=borda*o*vec3(.34,.36,.25)*.5*vela;
  float f=s*fios,w=fwidth(f);
  float fio=(1.-smoothstep(.45,1.4,abs(fract(f)-.5)/max(w,1e-4)))*smoothstep(.5,.16,w)*smoothstep(.3,.6,s);
  c+=fio*vec3(.95,.72,.46)*(.03+.16*luz)*o*vela;
  // Sinais: trechos curtos dos fios acendem e correm pela dobra.
  float corre=ruido(p*2.6+vec3(0.,uTempo*.22,uTempo*.13));
  float sinal=smoothstep(.72,.86,corre);
  c+=fio*sinal*vec3(1.6,.95,.45)*.5*o;
  float pulsa=.55+.45*sin(uTempo*2.6-s*9.+corre*11.);
  c+=ativa*forca*(fio*(1.1+1.5*pulsa)+.2*smoothstep(.2,1.,s)*(.55+.45*pulsa)+.05)*mix(.55,1.,o);
  return c;
}`

export const cerebroVert = /* glsl */ `
attribute float aSulco,aSombra;uniform vec4 uReg[6];uniform vec3 uRegCor[6];uniform float uRegAcesa[6];
varying vec3 vP,vN,vV,vA;varying float vS,vO,vF;
void main(){
  vP=position;vS=aSulco;vO=aSombra;vN=normalize(mat3(modelMatrix)*normal);
  vA=vec3(0.);vF=0.;
  for(int i=0;i<6;i++){float d=distance(position,uReg[i].xyz)/uReg[i].w;float g=exp(-d*d*1.7)*uRegAcesa[i];vA+=uRegCor[i]*g;vF+=g;}
  vA/=max(vF,1e-3);
  vec4 m=modelMatrix*vec4(position,1.);vV=normalize(cameraPosition-m.xyz);gl_Position=projectionMatrix*viewMatrix*m;}`
export const cerebroFrag = materia + /* glsl */ `
uniform float uCalar,uSurge,uFios;varying vec3 vP,vN,vV,vA;varying float vS,vO,vF;
void main(){
  float o=clamp(vO,0.,1.);o*=o*1.15;
  vec3 c=massa(vP,normalize(vN),normalize(vV),clamp(vS,0.,1.),o,clamp(vA,0.,1.),clamp(vF,0.,1.5),uFios,mix(1.,.5,uCalar));
  // O fundo da cabeça se perde no escuro: perto e longe ficam separados.
  c*=mix(.16,1.,smoothstep(-1.1,1.1,vP.z))*smoothstep(-2.3,-1.05,vP.y);
  gl_FragColor=vec4(limpo(c)*uSurge,1.);
}`

const entrar = /* glsl */ `
vec3 noCaminho(vec3 p){p.xy+=uTesta.xy*(1.-smoothstep(0.,10.,-p.z));return p;}`
const nevoa = /* glsl */ `
float some(float d){return exp(-d*.16);}`

export const tunelVert = 'uniform vec4 uTesta;' + entrar + /* glsl */ `
attribute float aSulco;varying vec3 vM,vN;varying float vS;
void main(){vS=aSulco;vN=normal;vM=noCaminho(position);gl_Position=projectionMatrix*viewMatrix*vec4(vM,1.);}`
export const tunelFrag = materia + janela + nevoa + /* glsl */ `
varying vec3 vM,vN;varying float vS;
void main(){
  janela(vM);
  vec3 d=cameraPosition-vM;float l=length(d);vec3 v=d/l,n=normalize(vN);if(dot(n,v)<0.)n=-n;
  float fundo=smoothstep(-9.,-14.6,vM.z);if(ruido(vM*5.)<smoothstep(-12.6,-14.6,vM.z))discard;
  float perto=1.05/(1.+l*l*.12);
  vec3 c=massa(vM*.6,n,v,vS,.22+.78*vS*vS,vec3(1.,.5,.2),smoothstep(.6,.8,ruido(vM*.9+vec3(0.,0.,uTempo*1.4)))*.55,4.,perto*(.45+.9*max(dot(n,v),0.))+fundo*.2);
  c=mix(vec3(.011,.0075,.006),c*smoothstep(.1,.7,l),some(l*.75))*smoothstep(-.4,-1.8,vM.z);
  gl_FragColor=vec4(limpo(c),1.);
}`

/** Fio: uma fita sempre virada para a câmera, com sombra de cilindro. */
const fioVert = (preparo) => /* glsl */ `
uniform vec2 uTelaPx;attribute vec3 aTang;attribute vec4 aFio;varying vec3 vM;varying float vL,vT,vK,vLargo,vD;varying vec3 vLado;
void main(){
  vec3 p=position,t=aTang;${preparo}
  vec4 m=vec4(p,1.);vec3 v=normalize(cameraPosition-p);vec3 l=normalize(cross(t,v)+1e-5);
  float dist=distance(cameraPosition,p);
  // Nunca mais fino que um ponto da tela: em vez de sumir, o fio enfraquece.
  float px=dist*uTelaPx.x,largo=max(aFio.w,px*.62);
  vLargo=aFio.w/largo;vL=aFio.x;vT=aFio.y;vK=aFio.z;vD=dist;vLado=l;
  m.xyz+=l*aFio.x*largo;vM=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}`
export const fibraVert = 'uniform vec4 uTesta;' + entrar + fioVert('p=noCaminho(p);')
export const fibraFrag = janela + nevoa + /* glsl */ `
uniform float uTempo,uVoo;varying vec3 vM,vLado;varying float vL,vT,vK,vLargo,vD;
void main(){
  janela(vM);
  float z=sqrt(max(1.-vL*vL,0.));vec3 v=normalize(cameraPosition-vM);vec3 n=normalize(vLado*vL+v*z);
  float luz=max(dot(n,normalize(vec3(-.5,.72,.62))),0.);
  vec3 c=mix(vec3(.055,.018,.015),mix(vec3(.46,.29,.22),vec3(.23,.26,.19),step(.72,fract(vK*5.7))),luz)*(.3+.7*z);
  c+=pow(1.-z,2.)*vec3(.3,.32,.22)*.4;
  // O sinal corre pela fibra, com cabeça clara e rastro.
  float q=fract(vT*1.6-uTempo*(.55+vK*.5)-vK*7.);
  float s=smoothstep(.76,.96,q)*(1.-smoothstep(.96,1.,q));
  c+=s*s*mix(vec3(1.7,.72,.24),vec3(.8,1.05,.7),step(.7,fract(vK*9.)))*(.4+z);
  float a=(1.-smoothstep(.8,.985,uVoo))*smoothstep(.12,.9,vD)*some(vD*1.25)*vLargo*smoothstep(1.,.75,abs(vL))*smoothstep(0.,.06,vT)*smoothstep(1.,.9,vT);
  gl_FragColor=vec4(c,a);
}`

export const neuronioVert = 'uniform vec4 uTesta;' + entrar + /* glsl */ `
attribute float aLonge;varying vec3 vM,vN;varying float vR,vK;
void main(){vec4 m=modelMatrix*instanceMatrix*vec4(position,1.);vM=noCaminho(m.xyz);
vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);vR=aLonge;vK=fract(instanceMatrix[3].x*7.3+instanceMatrix[3].z*3.1);
gl_Position=projectionMatrix*viewMatrix*vec4(vM,1.);}`
export const neuronioFrag = ruido + janela + nevoa + /* glsl */ `
uniform float uTempo;varying vec3 vM,vN;varying float vR,vK;
void main(){
  janela(vM);
  vec3 d=cameraPosition-vM;float l=length(d);if(l<.22)discard;vec3 v=d/l,n=normalize(vN);
  float luz=max(dot(n,normalize(vec3(-.5,.72,.62))),0.),b=pow(1.-clamp(dot(n,v),0.,1.),2.2);
  float r=ruido(vM*9.);
  vec3 c=mix(vec3(.07,.018,.015),vec3(.5,.27,.21),luz*.9+.1)*(.75+.5*r);
  c+=b*vec3(.75,.5,.3)*.75;
  // O disparo nasce no corpo da célula e vai até as pontas.
  float t=fract(uTempo*.62+vK),onda=exp(-pow((vR-t*2.6)*4.2,2.))*(1.-t);
  vec3 tom=mix(vec3(2.,.78,.25),vec3(.75,1.25,.9),step(.62,vK));
  c+=onda*tom*.85+tom*.16*exp(-vR*7.)*(.4+.6*exp(-t*5.));
  gl_FragColor=vec4(mix(vec3(.011,.0075,.006),c*smoothstep(.22,.8,l),some(l*1.2)),1.);
}`

/** Os caminhos entre as regiões, por fora do córtex. */
export const tratoVert = 'attribute float aTrato;varying float vQual;' + fioVert('p=(modelMatrix*vec4(p,1.)).xyz;t=mat3(modelMatrix)*t;vQual=aTrato;')
export const tratoFrag = /* glsl */ `
uniform float uTempo,uSurge;uniform vec4 uSinal;uniform vec3 uCorSinal;varying vec3 vM,vLado;varying float vL,vT,vK,vLargo,vD,vQual;
void main(){
  float z=sqrt(max(1.-vL*vL,0.));
  float eu=1.-step(.5,abs(vQual-uSinal.x));
  float q=(uSinal.y-vT)*uSinal.z+vK*.05;
  float cabeca=exp(-pow(q*24.,2.)),rastro=smoothstep(.55,0.,q)*step(0.,q);
  float livre=exp(-pow((fract(uTempo*.11+vK*3.7+vQual*.17)*1.4-.2-vT)*26.,2.))*step(.62,fract(vK*5.3));
  vec3 c=vec3(.75,.56,.37)*(.35+.65*z);
  float a=.02+livre*.75;
  c+=livre*vec3(1.3,.75,.35);
  c+=eu*uSinal.w*(cabeca*5.+rastro*1.5)*uCorSinal;
  a+=eu*uSinal.w*(cabeca+rastro*.6);
  gl_FragColor=vec4(c,min(a,1.)*vLargo*smoothstep(0.,.05,vT)*smoothstep(1.,.95,vT)*uSurge);
}`
/** Feixe que desce do tronco e se perde no escuro. */
export const feixeFrag = /* glsl */ `
uniform float uTempo,uSurge;varying vec3 vM,vLado;varying float vL,vT,vK,vLargo,vD,vQual;
void main(){
  float z=sqrt(max(1.-vL*vL,0.));float q=fract(vT*.8+uTempo*(.12+vK*.12)+vK*5.);
  float s=smoothstep(.9,.995,q)*(1.-smoothstep(.995,1.,q));
  gl_FragColor=vec4(vec3(.17,.105,.07)*(.25+.75*z)+s*vec3(2.,1.1,.45),(.5+s*.5)*vLargo*smoothstep(1.,.15,vT)*smoothstep(0.,.08,vT)*uSurge);
}`
