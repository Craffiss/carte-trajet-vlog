// Calcul d'itinéraire hors ligne (routes, rails, mers) dans un fil séparé.
const RAD=Math.PI/180;
let brut=null; const graphes={};
function km(x1,y1,x2,y2){const a=Math.sin((y2-y1)*RAD/2)**2+Math.cos(y1*RAD)*Math.cos(y2*RAD)*Math.sin((x2-x1)*RAD/2)**2;return 12742*Math.asin(Math.min(1,Math.sqrt(a)));}
const VITESSE=[115,85,62,22];            // autoroute, route principale, route, ferry
function lignes(nom){
  const r=brut[nom];
  if(nom==='sea') return r.map(l=>[l,0]);
  const {scale:s,translate:t}=r.s;
  return r.arcs.map((a,i)=>{let x=0,y=0;return [a.map(d=>{x+=d[0];y+=d[1];return [x*s[0]+t[0],y*s[1]+t[1]];}),r.k?r.k[i]:0];});
}
function graphe(nom){
  if(graphes[nom]) return graphes[nom];
  const id=new Map(),X=[],Y=[],A=[],B=[],C=[];
  const pt=p=>{const k=Math.round((p[0]+180)*2000)*1e6+Math.round((p[1]+90)*2000);let i=id.get(k);if(i===undefined){i=X.length;id.set(k,i);X.push(p[0]);Y.push(p[1]);}return i;};
  for(const [l,cl] of lignes(nom)){
    let av=pt(l[0]);
    for(let i=1;i<l.length;i++){const b=pt(l[i]);if(b!==av){const v=nom==='road'?(VITESSE[cl]||50):100;A.push(av);B.push(b);C.push(km(X[av],Y[av],X[b],Y[b])/v);}av=b;}
  }
  if(nom==='sea'){ // recolle les deux bords de la carte
    const g=[],d=[];X.forEach((x,i)=>{if(x<=-179.9)g.push(i);if(x>=179.9)d.push(i);});
    for(const i of g)for(const j of d)if(Math.abs(Y[i]-Y[j])<.3){A.push(i);B.push(j);C.push(.01);}
  }
  const n=X.length,deb=new Uint32Array(n+1);
  for(let i=0;i<A.length;i++){deb[A[i]+1]++;deb[B[i]+1]++;}
  for(let i=0;i<n;i++)deb[i+1]+=deb[i];
  const pos=deb.slice(),vers=new Uint32Array(A.length*2),cout=new Float32Array(A.length*2);
  for(let i=0;i<A.length;i++){let p=pos[A[i]]++;vers[p]=B[i];cout[p]=C[i];p=pos[B[i]]++;vers[p]=A[i];cout[p]=C[i];}
  const comp=new Int32Array(n).fill(-1);let nc=0;const pile=[];
  for(let i=0;i<n;i++){if(comp[i]>=0)continue;comp[i]=nc;pile.push(i);while(pile.length){const u=pile.pop();for(let e=deb[u];e<deb[u+1];e++)if(comp[vers[e]]<0){comp[vers[e]]=nc;pile.push(vers[e]);}}nc++;}
  return graphes[nom]={X:Float64Array.from(X),Y:Float64Array.from(Y),deb,vers,cout,comp,n};
}
function proches(g,p,max){           // point le plus proche, par morceau de réseau
  const m=new Map(),dy=max/111;
  for(let i=0;i<g.n;i++){if(Math.abs(g.Y[i]-p[1])>dy)continue;const d=km(p[0],p[1],g.X[i],g.Y[i]);if(d>max)continue;const c=m.get(g.comp[i]);if(!c||d<c[1])m.set(g.comp[i],[i,d]);}
  return m;
}
function chemin(nom,a,b){
  const g=graphe(nom),max=nom==='sea'?600:60,pa=proches(g,a,max),pb=proches(g,b,max);
  let best=null;for(const[c,[i,d]]of pa){const o=pb.get(c);if(o&&(!best||d+o[1]<best[2]))best=[i,o[0],d+o[1]];}
  if(!best||best[0]===best[1])return null;
  const [s,t]=best,vmax=nom==='road'?115:100;
  const G=new Float32Array(g.n).fill(Infinity),prec=new Int32Array(g.n).fill(-1),fait=new Uint8Array(g.n);
  const hn=[],hp=[];
  const push=(n,p)=>{let i=hn.length;hn.push(n);hp.push(p);while(i){const q=(i-1)>>1;if(hp[q]<=p)break;hn[i]=hn[q];hp[i]=hp[q];i=q;}hn[i]=n;hp[i]=p;};
  const pop=()=>{const r=hn[0],n=hn.pop(),p=hp.pop();if(hn.length){let i=0;for(;;){let c=2*i+1;if(c>=hn.length)break;if(c+1<hn.length&&hp[c+1]<hp[c])c++;if(hp[c]>=p)break;hn[i]=hn[c];hp[i]=hp[c];i=c;}hn[i]=n;hp[i]=p;}return r;};
  const H=i=>km(g.X[i],g.Y[i],g.X[t],g.Y[t])/vmax*.999;
  G[s]=0;push(s,H(s));
  while(hn.length){const u=pop();if(fait[u])continue;fait[u]=1;if(u===t)break;
    for(let e=g.deb[u];e<g.deb[u+1];e++){const v=g.vers[e],c=G[u]+g.cout[e];if(c<G[v]){G[v]=c;prec[v]=u;push(v,c+H(v));}}}
  if(!fait[t])return null;
  const out=[b];for(let i=t;i>=0;i=prec[i])out.push([g.X[i],g.Y[i]]);out.push(a);return out.reverse();
}
onmessage=e=>{const m=e.data;
  if(m.texte){brut=JSON.parse(m.texte);return;}
  let r=null;try{r=chemin(m.nom,m.a,m.b);}catch(err){console.error(err);}
  postMessage({id:m.id,r});};
