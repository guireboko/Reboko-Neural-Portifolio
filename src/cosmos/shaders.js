export const ruido = /* glsl */ `
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ruido(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*ruido(p);p=p*2.03+7.1;a*=.5;}return s;}`

export const nuvemVert = /* glsl */ `
uniform float uTempo,uNascer,uPensar,uTamanho,uEscala;uniform vec3 uToque;
attribute vec3 aNormal,aCor,aCerebro,aNormalC,aCorC,aGalaxia;attribute float aSorte;
varying vec3 vCor;varying float vLuz;
mat2 gira(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
void main(){
  float n=smoothstep(0.,1.,clamp(uNascer*1.7-aSorte*.45-(position.y+2.8)*.05,0.,1.));
  float c=smoothstep(0.,1.,clamp(uPensar*1.6-aSorte*.6,0.,1.));
  vec3 g=aGalaxia;g.xz*=gira(uTempo*.05);
  vec3 p=mix(g,position,n);p.xz*=gira((1.-n)*n*5.);
  float meio=sin(c*3.14159);
  p=mix(p,aCerebro,c);
  p.xz*=gira(meio*1.8);
  p+=normalize(p+vec3(aSorte-.5,.13,.2))*meio*(1.+aSorte*3.2);
  vec3 nor=normalize(mix(aNormal,aNormalC,c)+1e-4);
  p+=nor*(sin(uTempo*1.4+aSorte*40.)*.006+c*.02*sin(uTempo*2.2+p.y*5.));
  vec4 m=modelMatrix*vec4(p,1.);
  vec2 d=m.xy-uToque.xy;float f=exp(-dot(d,d)*3.2)*uToque.z*n;
  m.xyz+=vec3(normalize(d+1e-4)*.22,.5)*f*(.35+aSorte);
  vec4 v=viewMatrix*m;gl_Position=projectionMatrix*v;
  vec3 nv=normalize(mat3(viewMatrix)*mat3(modelMatrix)*nor);
  float borda=pow(1.-clamp(abs(nv.z),0.,1.),2.4);
  vec3 busto=aCor*(.72+.35*max(nv.z,0.))+borda*mix(vec3(.16,.25,.95),vec3(.95,.2,.5),smoothstep(-.5,.5,nv.x))*.42;
  float pulso=pow(.5+.5*sin(uTempo*1.6-length(aCerebro)*7.+aSorte*1.5),6.);
  vec3 mente=aCorC*(.1+.4*pow(max(nv.z,0.),1.5)+pulso*.35)+aCorC*borda*.5;
  vec3 poeira=mix(vec3(.35,.3,1.),vec3(1.,.55,.3),aSorte)*.45;
  vCor=mix(mix(poeira,busto,n),mente,c)+meio*aCorC*.3+f*vec3(.03,.05,.16);
  gl_PointSize=max(1.,uTamanho*mix(mix(.8,1.55,n),1.05,c)*(.8+aSorte*.4)*uEscala/-v.z);
}`
export const nuvemFrag = /* glsl */ `
varying vec3 vCor;
void main(){vec2 q=gl_PointCoord-.5;if(dot(q,q)>.25)discard;gl_FragColor=vec4(vCor,1.);}`

export const estrelaVert = /* glsl */ `
uniform float uTempo,uEscala;attribute float aTam;attribute vec3 aCor;varying vec3 vCor;varying float vB;
void main(){vCor=aCor;vB=.65+.35*sin(uTempo*(.4+aTam)+position.x*9.);vec4 v=modelViewMatrix*vec4(position,1.);
gl_Position=projectionMatrix*v;gl_PointSize=aTam*uEscala;}`
export const estrelaFrag = /* glsl */ `
varying vec3 vCor;varying float vB;
void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vCor*vB,smoothstep(.5,.05,d));}`

export const quadroVert = /* glsl */ `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`
/** Nebulosa pintada uma única vez em uma textura panorâmica. */
export const nebulosaFrag = ruido + /* glsl */ `
varying vec2 vUv;
void main(){
  float a=(vUv.x-.5)*6.28318,b=(vUv.y-.5)*3.14159;
  vec3 d=vec3(cos(b)*sin(a),sin(b),-cos(b)*cos(a));
  vec3 q=d*2.1+vec3(3.7,1.2,8.4);
  float w=fbm(q+fbm(q*1.3)*1.8);
  float x=fbm(q*1.7+w*2.6+4.);
  float faixa=exp(-pow((d.y*.86+d.x*.42+(w-.5)*.55)*2.4,2.));
  float poeira=smoothstep(.42,.68,fbm(q*3.1+w*1.4));
  float dens=smoothstep(.36,.8,w*.6+x*.5)*(.22+faixa);
  vec3 c=vec3(.004,.004,.016);
  c+=vec3(.05,.03,.22)*dens*1.5;
  c+=vec3(.42,.05,.26)*pow(dens,1.7)*smoothstep(.38,.66,x)*1.25;
  c+=vec3(.02,.24,.32)*dens*smoothstep(.5,.72,w)*.9;
  c+=vec3(1.,.42,.14)*pow(dens,3.4)*1.3;
  c*=1.-poeira*.8*faixa;
  c=pow(c*.36,vec3(1.35));
  gl_FragColor=vec4(c,1.);
}`

export const planetaVert = /* glsl */ `varying vec3 vP,vN,vM,vO;
void main(){vP=position;vN=normalize(normalMatrix*normal);vec4 v=modelViewMatrix*vec4(position,1.);vM=normalize(-v.xyz);
vO=normalize(mat3(viewMatrix)*(-modelMatrix[3].xyz+vec3(0.,1.5,2.4)));gl_Position=projectionMatrix*v;}`
export const planetaFrag = ruido + /* glsl */ `
uniform float uTempo,uTipo;uniform vec3 uA,uB,uC;varying vec3 vP,vN,vM,vO;
void main(){
  vec3 p=normalize(vP);float r=uTempo*.06;p.xz=mat2(cos(r),-sin(r),sin(r),cos(r))*p.xz;
  float f=fbm(p*3.2+uTipo*9.),g=fbm(p*7.+f*2.+uTipo);vec3 c;float luz=0.;
  if(uTipo<.5){c=mix(uA,uB,smoothstep(.46,.52,f));c=mix(c,uC,smoothstep(.55,.72,fbm(p*4.+vec3(uTempo*.03,3.,1.)))*.85);}
  else if(uTipo<1.5){float b=sin((p.y+f*.16)*17.)*.5+.5;c=mix(uA,uB,b);c=mix(c,uC,smoothstep(.55,.8,g)*.7);}
  else if(uTipo<2.5){c=mix(uA,uB,g);vec3 h=fract(p*7.)-.5;float n=smoothstep(.58,.7,fbm(p*9.))*smoothstep(.4,.6,f);luz=n;c+=uC*n;}
  else if(uTipo<3.5){float k=abs(fbm(p*4.5)-.5);c=mix(uC,mix(uA,uB,f),smoothstep(.0,.06,k));luz=1.-smoothstep(.0,.05,k);}
  else if(uTipo<4.5){float s=fbm(p*2.6+vec3(0.,uTempo*.05,0.)+f*2.4);c=mix(uA,uB,smoothstep(.3,.62,s));c=mix(c,uC,smoothstep(.58,.74,s));}
  else{c=mix(uA,uB,smoothstep(.35,.65,g));c=mix(c,uC,smoothstep(.62,.8,abs(p.y)+f*.3-.1));}
  float dia=dot(normalize(vN),normalize(vO));
  float s=smoothstep(-.25,.9,dia);
  float borda=pow(1.-max(dot(normalize(vN),normalize(vM)),0.),3.);
  gl_FragColor=vec4(c*(.05+s*1.05)+uC*luz*.6+borda*uB*(.2+s)*1.3,1.);
}`
export const arFrag = /* glsl */ `
uniform vec3 uB;varying vec3 vN,vM;
void main(){float a=pow(max(-dot(normalize(vN),normalize(vM)),0.),2.6);gl_FragColor=vec4(uB*1.5,a*1.4);}`
export const anelVert = /* glsl */ `varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
export const anelFrag = ruido + /* glsl */ `
uniform vec3 uB,uC;varying vec3 vP;
void main(){float r=length(vP.xy);float k=ruido(vec3(r*38.,1.,2.))*.7+ruido(vec3(r*110.,4.,2.))*.4;
float a=smoothstep(1.4,1.5,r)*smoothstep(2.25,2.1,r)*k;gl_FragColor=vec4(mix(uB,uC,k)*.8,a);}`

export const warpVert = /* glsl */ `
uniform float uTempo,uWarp;attribute float aPonta;varying float vA;
void main(){vec3 p=position;p.z=mod(p.z+uTempo*34.,60.)-48.;p.z-=aPonta*uWarp*9.;vA=(1.-aPonta)*uWarp;
gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`
export const warpFrag = /* glsl */ `varying float vA;void main(){gl_FragColor=vec4(.75,.7,1.3,vA*.8);}`
