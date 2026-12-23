// Separa a pessoa do fundo e limpa a cor da borda. Sai: cor (RGB) e al (0..1) em TEMPO.
import { writeFileSync } from 'node:fs'
import { sharp, PASTA, TEMP, cl, ss, TOPO, W, H0, H, dist } from './base.mjs'
const px = await sharp(`${PASTA}/perfil-li.png`).removeAlpha().raw().toBuffer()
// ---- fundo: superfície quadrática por canal
const base=(x,y)=>{x=x/400-1;y=y/400-1;return[1,x,y,x*x,x*y,y*y,x*x*x,y*y*y,x*x*y,x*y*y]};
const solve=(A,b)=>{const m=b.length;for(let i=0;i<m;i++){let p=i;for(let r=i+1;r<m;r++)if(Math.abs(A[r][i])>Math.abs(A[p][i]))p=r;[A[i],A[p]]=[A[p],A[i]];[b[i],b[p]]=[b[p],b[i]];for(let r=0;r<m;r++)if(r!==i){const f=A[r][i]/A[i][i];for(let c=i;c<m;c++)A[r][c]-=f*A[i][c];b[r]-=f*b[i]}}return b.map((v,i)=>v/A[i][i])};
let fundo=null;const azul=(o)=>px[o+2]-px[o];
for(let it=0;it<4;it++){const q=[];for(let y=0;y<700;y+=4)for(let x=0;x<W;x+=4){const o=(y*W+x)*3;const lat=x<140||x>650||(y<300&&(x<150||x>640));if(!lat||azul(o)<14)continue;if(fundo){const m=fundo(x,y);if([0,1,2].some(e=>Math.abs(px[o+e]-m[e])>16))continue}q.push([x,y,o])}
 const co=[0,1,2].map(e=>{const A=Array.from({length:10},()=>Array(10).fill(0)),b=Array(10).fill(0);for(const[x,y,o]of q){const B=base(x,y);for(let i=0;i<10;i++){b[i]+=B[i]*px[o+e];for(let j=0;j<10;j++)A[i][j]+=B[i]*B[j]}}return solve(A,b)});fundo=(x,y)=>{const B=base(x,y);return co.map(c=>c.reduce((s,v,i)=>s+v*B[i],0))}}
// ---- recorte
let a=new Float32Array(W*H0);for(let y=0;y<H0;y++)for(let x=0;x<W;x++){const o=(y*W+x)*3,m=fundo(x,y),s=Math.max(12,m[2]-m[0]);a[y*W+x]=1-ss(.10,.52,azul(o)/s)}
const fila=[],fora=new Uint8Array(W*H0);for(const [x0,x1] of [[0,140],[660,800]])for(let y=0;y<(x0?560:560);y++)for(let x=x0;x<x1;x++){const i=y*W+x;if(a[i]<.35){fora[i]=1;fila.push(i)}}
while(fila.length){const i=fila.pop(),x=i%W;for(const j of [x&&i-1,x<W-1&&i+1,i-W,i+W])if(j>0&&j<W*H0&&!fora[j]&&a[j]<.5){fora[j]=1;fila.push(j)}}
const df=dist(i=>fora[i],W,H0),dd=dist(i=>!fora[i],W,H0);for(let i=0;i<a.length;i++){if(df[i]>7)a[i]=1;if(dd[i]>16)a[i]=0}
const cor=new Float32Array(W*H*3),al=new Float32Array(W*H);
for(let y=0;y<H0;y++)for(let x=0;x<W;x++){const i=y*W+x,o=i*3,m=fundo(x,y),k=a[i];for(let e=0;e<3;e++)cor[((y+TOPO)*W+x)*3+e]=k>.06?cl((px[o+e]-(1-k)*m[e])/k,0,255):25;al[(y+TOPO)*W+x]=k}
{const di=dist(i=>al[i]<.97||i<TOPO*W,W,H),orig=Float32Array.from(cor);for(let y=TOPO;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(al[i]<.01||di[i]>=6)continue;let b=null,m=1e9;for(let r=-9;r<=9;r++)for(let q=-9;q<=9;q++){const X=x+q,Y=y+r;if(X<0||X>=W||Y<TOPO||Y>=H)continue;const j=Y*W+X;if(di[j]<6)continue;const d=q*q+r*r;if(d<m){m=d;b=j}}if(b!==null){const k=cl(1.25-di[i]/6);const escuro=cor[i*3]+cor[i*3+1]+cor[i*3+2]<150&&y<430;for(let e=0;e<3;e++)cor[i*3+e]=orig[i*3+e]*(1-k*(escuro?.75:1))+orig[b*3+e]*k*(escuro?.75:1)}}}
{const g=(A)=>{const o=new Float32Array(W*H);for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++){let s=0,w=0;for(let r=-2;r<=2;r++)for(let q=-2;q<=2;q++){const k=Math.exp(-(r*r+q*q)/3);s+=A[(y+r)*W+x+q]*k;w+=k}o[y*W+x]=s/w}return o};const m=g(g(al));for(let y=TOPO+2;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,p=ss(330,400,y);al[i]=al[i]*(1-p)+(y>H-3?al[i]:ss(.42,.92,m[i]))*p}}
writeFileSync(`${TEMP}/cor.bin`, Buffer.from(cor.buffer)); writeFileSync(`${TEMP}/al.bin`, Buffer.from(al.buffer))
