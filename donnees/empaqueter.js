const fs=require('fs'),z=require('zlib'),path='d/';const J=f=>JSON.parse(fs.readFileSync(f));
const r2=x=>+x.toFixed(3);
const ctry=J('ne/ne_10m_admin_0_countries.json').features.map(f=>f.properties);
const iso={};ctry.forEach(c=>{if(c.ISO_A2_EH&&c.ISO_A2_EH!='-99'&&!iso[c.ISO_A2_EH])iso[c.ISO_A2_EH]=c.NAME_FR});
const ne=J('ne/ne_10m_populated_places.json').features.map(f=>f.properties);
const all=require('./npm/node_modules/all-the-cities');const byId=new Map(all.map(c=>[c.cityId,c]));
const used=new Set(),places=[];
for(const p of ne){const g=byId.get(p.GEONAMESID);if(g)used.add(g.cityId);const n=p.NAME_FR||p.NAME;
 const alt=[...new Set([p.NAME,p.NAMEASCII,g&&g.name].filter(x=>x&&x!==n))].join('|');
 places.push([n,r2(p.LONGITUDE),r2(p.LATITUDE),p.ISO_A2=='-99'?'':p.ISO_A2,p.POP_MAX,alt,p.ADM0CAP?1:0])}
const grid=new Map();const key=(a,b)=>Math.round(a*5)+','+Math.round(b*5);places.forEach(p=>{const k=key(p[1],p[2]);(grid.get(k)||grid.set(k,[]).get(k)).push(p)});
const nrm=s=>s.normalize('NFD').replace(/[^a-zA-Z]/g,'').toLowerCase();
for(const c of all){if(used.has(c.cityId)||c.population<(c.country=='FR'?1000:5000))continue;const[x,y]=c.loc.coordinates;let dup=false;
 for(let i=-1;i<2&&!dup;i++)for(let j=-1;j<2&&!dup;j++)dup=(grid.get((Math.round(x*5)+i)+','+(Math.round(y*5)+j))||[]).some(p=>nrm(p[0])==nrm(c.name)||p[5].split('|').some(a=>nrm(a)==nrm(c.name)));
 if(!dup)places.push([c.name,r2(x),r2(y),c.country,c.population,'',0])}
const air=J('ne/ne_10m_airports.json').features.filter(f=>/^[A-Z]{3}$/.test(f.properties.iata_code||'')).map(f=>{const p=f.properties,c=f.geometry.coordinates;return[p.iata_code,(p.name_fr||p.name||'').replace(/^aéroport/,'Aéroport'),r2(c[0]),r2(c[1]),p.name||'']});
// étiquettes : zoom d'apparition calculé une fois pour toutes, donc jamais de clignotement
const X=l=>l/360*512,Y=a=>{const s=Math.sin(Math.max(-85,Math.min(85,a))*Math.PI/180);return-Math.log((1+s)/(1-s))/(4*Math.PI)*512};
const C=ctry.filter(c=>c.LABELRANK<=7&&c.LABEL_X!=null).map(c=>({n:c.NAME_FR,x:c.LABEL_X,y:c.LABEL_Y,base:/VAT|SMR|JEY|GGY|IMN|LIE|MCO|AND|LUX/.test(c.ADM0_A3)?5.5:Math.max(1.6,c.MIN_LABEL),w:c.NAME_FR.length*11+16,h:26,max:6.3,r:c.LABELRANK,c:1})).sort((a,b)=>a.r-b.r);
const base=p=>p[6]?3.4:p[4]>4e6?3.4:p[4]>1e6?4.3:p[4]>3e5?5.3:p[4]>1e5?6.2:p[4]>3e4?7:7.7;
const P=places.filter(p=>p[4]>2e4||p[6]).map(p=>({n:p[0],x:p[1],y:p[2],base:base(p),w:p[0].length*8.5+26,h:24,max:99,r:-(p[4]+p[6]*3e6)})).sort((a,b)=>a.r-b.r);
const placed=[],out=[];
for(const a of[...C,...P]){a.X=X(a.x);a.Y=Y(a.y);let q=a.base;for(const b of placed){const dx=Math.abs(a.X-b.X),dy=Math.abs(a.Y-b.Y);if(dx*400>300&&dx>3)continue;
  const zz=Math.min(Math.log2((a.w+b.w)/2/(dx||1e-9)),Math.log2((a.h+b.h)/2/(dy||1e-9)));const need=Math.min(zz,b.max);if(need>q)q=need}
 if(q>(a.c?5.8:8.6))continue;placed.push(a);out.push([a.n,r2(a.x),r2(a.y),+q.toFixed(2),a.c||0])}
const mont=J('ne/ne_10m_geography_regions_elevation_points.json').features.filter(f=>f.properties.elevation>900).map(f=>[r2(f.geometry.coordinates[0]),r2(f.geometry.coordinates[1]),f.properties.elevation]);
const T=k=>J(path+k+'.topo.json');
const map={countries:T('countries'),admin1:T('admin1'),lakes:T('lakes'),rivers:T('rivers'),urban:T('urban'),routes:T('routes'),places,air,iso,labels:out,mont};
const sea=(()=>{const f=fs.readdirSync('npm/node_modules/searoute-js',{recursive:true}).filter(x=>/json$/.test(x)&&!/package|node_modules/.test(x));let b;for(const x of f){const j=J('npm/node_modules/searoute-js/'+x);if(j.features&&(!b||j.features.length>b.features.length))b=j}return b})();
fs.writeFileSync('d/sea.json',JSON.stringify({type:'FeatureCollection',features:sea.features.map(f=>({type:'Feature',properties:{},geometry:f.geometry}))}));
fs.mkdirSync('out',{recursive:true});
const w=(n,o)=>{const g=z.gzipSync(JSON.stringify(o),{level:9});fs.writeFileSync('out/'+n,g);console.log(n,(g.length/1e6).toFixed(2)+' Mo')};
w('carte.bin',map);
const strip=(t,roads)=>({s:t.transform,arcs:t.arcs,k:roads?(()=>{const k=new Array(t.arcs.length).fill(9);const o=Object.values(t.objects)[0].geometries;for(const g of o){const c=(g.properties.f?3:g.properties.e?0:g.properties.z<=5?1:2);(g.type=='LineString'?g.arcs:g.arcs.flat()).forEach(a=>{const i=a<0?~a:a;k[i]=Math.min(k[i],c)})}return k})():0});
w('reseau.bin',{road:strip(T('roads'),1),rail:strip(T('rails')),sea:sea.features.flatMap(f=>f.geometry.type=='LineString'?[f.geometry.coordinates]:f.geometry.coordinates).map(l=>l.map(p=>[r2(p[0]),r2(p[1])]))});
console.log('lieux',places.length,'étiquettes',out.length,'aéroports',air.length,'monts',mont.length,'mer',sea.features.length,places.find(p=>/^Zanzibar/.test(p[0])),places.find(p=>/Hoenheim/.test(p[0])),places.find(p=>/^Londres/.test(p[0])),air.find(a=>a[0]=='JFK'));
