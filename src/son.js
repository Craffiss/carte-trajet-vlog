/* Sons entièrement fabriqués par le code : aucun échantillon, donc aucun droit à payer.
   Toute la bande-son est calculée d'un coup, et sert à l'aperçu comme à l'export. */
const DEBIT=48000;
export async function creerSon(film){
  const D=film.duree,ctx=new OfflineAudioContext(2,Math.ceil(D*DEBIT),DEBIT);
  let s=20270101;const alea=()=>(s=(s*16807)%2147483647)/2147483647;
  const bruit=ctx.createBuffer(1,DEBIT*3,DEBIT),B=bruit.getChannelData(0);let b0=0,b1=0,b2=0;
  for(let i=0;i<B.length;i++){const w=alea()*2-1;b0=.99765*b0+w*.099;b1=.963*b1+w*.2965;b2=.57*b2+w*1.0527;B[i]=(b0+b1+b2+w*.1848)*.16;}
  for(let i=0;i<4800;i++){const k=i/4800;B[i]=B[i]*k+B[B.length-4800+i]*(1-k);}
  const fin=B.length-4800;
  const sortie=ctx.createGain(),comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=5;
  sortie.gain.setValueAtTime(.9,0);sortie.gain.setValueAtTime(.9,Math.max(0,D-.7));sortie.gain.linearRampToValueAtTime(.0001,D);sortie.connect(comp).connect(ctx.destination);
  let bus=sortie;const gain=(v,d=bus)=>{const g=ctx.createGain();g.gain.value=v;g.connect(d);return g;};
  const filtre=(type,f,q,d)=>{const n=ctx.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=q;n.connect(d);return n;};
  const souffle=(t,d,dest)=>{const n=ctx.createBufferSource();n.buffer=bruit;n.loop=true;n.loopEnd=fin/DEBIT;n.connect(dest);n.start(t,alea()*2);n.stop(t+d);return n;};
  const osc=(type,f,t,d,dest)=>{const o=ctx.createOscillator();o.type=type;o.frequency.value=f;o.connect(dest);o.start(t);o.stop(t+d);return o;};
  const courbe=(p,f,t,d)=>{const n=Math.max(2,Math.ceil(d*30)),c=new Float32Array(n);for(let i=0;i<n;i++)c[i]=f(i/(n-1));p.setValueCurveAtTime(c,t,d);};
  const cloche=(f,t,d,v)=>{for(const[m,a]of[[1,1],[2.76,.4],[5.4,.18]]){const g=gain(0);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*a,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+d/m**.5);osc('sine',f*m,t,d,g);}};
  const coup=(t,f,q,d,v,dest=bus)=>{const g=gain(0,dest);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);souffle(t,d,filtre('bandpass',f,q,g));};
  const corne=(fs,t,d,v,type='sawtooth',lp=1400)=>{const g=gain(0);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.04);g.gain.setValueAtTime(v,t+d-.08);g.gain.linearRampToValueAtTime(0,t+d);const l=filtre('lowpass',lp,.8,g);fs.forEach(f=>osc(type,f,t,d,l));};
  const pop=t=>{const g=gain(0);g.gain.setValueAtTime(.3,t);g.gain.exponentialRampToValueAtTime(.0001,t+.16);const o=osc('sine',380,t,.17,g);o.frequency.setValueAtTime(380,t);o.frequency.exponentialRampToValueAtTime(980,t+.09);};

  const NIVEAU={avion:.72,voiture:.5,van:.5,train:1.9,bateau:1.4,velo:3.4,marche:4};
  for(const x of film.troncons){
    bus=gain(NIVEAU[x.mode],sortie);
    const t=x.t0,d=x.t1-x.t0,env=k=>Math.min(1,k*d/.35,(1-k)*d/.45);
    // allure ressentie à l'écran : sert d'accélérateur
    const vit=k=>{const e=.01,a=film.a(t+d*Math.max(0,k-e)),b=film.a(t+d*Math.min(1,k+e));return Math.min(1,Math.abs(b.d-a.d)/b.w/(2*e*d)/.9);};
    const V=Array.from({length:61},(_,i)=>vit(i/60)),v=k=>{const i=Math.min(59,Math.floor(k*60));return V[i]+(V[i+1]-V[i])*(k*60-i);};
    const m=x.mode;
    if(m==='avion'){
      const g=gain(0);courbe(g.gain,k=>env(k)*(.34+.34*Math.sin(Math.PI*k)),t,d);const f=filtre('lowpass',500,.5,g);courbe(f.frequency,k=>320+1500*Math.sin(Math.PI*Math.min(1,k*1.15))**.7,t,d);souffle(t,d,f);
      const h=gain(0);courbe(h.gain,k=>env(k)*.022,t,d);for(const q of[1,1.507,2.01]){const o=osc('triangle',300,t,d,h);courbe(o.frequency,k=>q*(230+230*Math.min(1,k*4)-110*Math.max(0,k-.7)/.3),t,d);}
      const r=gain(0);courbe(r.gain,k=>env(k)*.12,t,d);osc('sine',62,t,d,r);
      if(d>1.6){cloche(880,t+.12,.9,.1);cloche(698,t+.42,1.1,.1);}
    }else if(m==='voiture'||m==='van'){
      const base=m==='van'?46:58,g=gain(0);courbe(g.gain,k=>env(k)*(.13+.1*v(k)),t,d);const f=filtre('lowpass',500,1.2,g);courbe(f.frequency,k=>260+620*v(k),t,d);
      const regime=k=>{const a=v(k),e=(a*3.2)%1;return base*(1+.55*a+.35*(a>.05?e:0));};
      for(const[q,ty]of[[1,'sawtooth'],[2.01,'square'],[.5,'triangle']]){const o=osc(ty,base*q,t,d,f);courbe(o.frequency,k=>regime(k)*q,t,d);}
      const r=gain(0);courbe(r.gain,k=>env(k)*.16*v(k),t,d);souffle(t,d,filtre('bandpass',750,.5,r));
      if(d>1)for(const q of[.04,.24])corne(m==='van'?[330,415]:[415,523],t+q,.14,.06,'square',1900);
    }else if(m==='train'){
      const g=gain(0);courbe(g.gain,k=>env(k)*(.12+.22*v(k)),t,d);souffle(t,d,filtre('lowpass',240,.7,g));
      for(let q=.1,i=0;q<d-.15&&i<600;i++){const a=v(q/d),p=.78-.42*a;for(const[e,f]of[[0,1500],[.095,1150]])coup(t+q+e,f,3,.07,.55*Math.min(1,.4+a));const o=gain(0);o.gain.setValueAtTime(.28,t+q);o.gain.exponentialRampToValueAtTime(.0001,t+q+.1);osc('sine',88,t+q,.11,o);q+=p;}
      if(d>1)corne([466,554,698],t+.05,Math.min(.7,d*.3),.05,'sawtooth',1700);
    }else if(m==='bateau'){
      const g=gain(0);courbe(g.gain,k=>env(k)*(.2+.16*Math.sin(k*d*2.1)),t,d);const f=filtre('lowpass',700,.4,g);courbe(f.frequency,k=>520+330*Math.sin(k*d*2.1+.6),t,d);souffle(t,d,f);
      for(let q=0;q<d-.1;q+=.13){const o=gain(0);o.gain.setValueAtTime(.13*env(q/d),t+q);o.gain.exponentialRampToValueAtTime(.0001,t+q+.1);osc('triangle',74,t+q,.11,o);}
      if(d>1)corne([116.5,155.6,174.6],t+.05,Math.min(1.1,d*.4),.11,'sawtooth',620);
    }else if(m==='velo'){
      const g=gain(0);courbe(g.gain,k=>env(k)*.07*(.3+v(k)),t,d);souffle(t,d,filtre('bandpass',900,.6,g));
      for(let q=.45;q<d-.05;){coup(t+q,4200,6,.018,.22);q+=.105-.05*v(q/d);}
      for(const q of[.02,.11,.2,.5,.59,.68])if(q<d-.2)cloche(2350,t+q,.45,.06);
    }else{
      for(let q=.08,i=0;q<d-.1;q+=.27,i++){coup(t+q,i%2?420:520,1.1,.09,.75);coup(t+q+.035,2300,1.4,.045,.13);}
    }
  }
  bus=sortie;pop(.06);film.arrivees.forEach((a,i)=>{if(i)pop(Math.max(0,a-.08));});cloche(1046.5,Math.max(0,film.arrivees.at(-1)+.06),.8,.07);cloche(1318.5,Math.max(0,film.arrivees.at(-1)+.18),.8,.07);
  return ctx.startRendering();
}
