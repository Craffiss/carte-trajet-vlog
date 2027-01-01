import {createRequire} from 'module';import fs from 'fs';import path from 'path';
const ici=import.meta.dirname,req=createRequire(fs.existsSync(ici+'/npm')?ici+'/npm/x.js':ici+'/x.js'),esbuild=req('esbuild');
const V=fs.readFileSync(ici+'/VERSION','utf8').trim(),out=process.env.OUT||ici,test=!!process.env.TEST,mods=path.dirname(req.resolve('esbuild/package.json'))+'/..';
const worker={name:'w',setup(b){b.onResolve({filter:/^worker:/},a=>({path:path.resolve(a.resolveDir,a.path.slice(7)),namespace:'w'}));b.onLoad({filter:/.*/,namespace:'w'},async a=>({contents:(await esbuild.transform(fs.readFileSync(a.path,'utf8'),{minify:true})).code,loader:'text'}));}};
const js=(await esbuild.build({entryPoints:[ici+'/src/main.js'],bundle:true,minify:true,write:false,format:'iife',target:'es2022',nodePaths:[mods],plugins:[worker],define:{__VERSION__:JSON.stringify(V),__TEST__:String(test)},legalComments:'none'})).outputFiles[0].text;
const f=n=>fs.readFileSync(`${mods}/@fontsource-variable/fredoka/files/fredoka-${n}-wght-normal.woff2`).toString('base64');
const police=`@font-face{font-family:"Fredoka Variable";font-weight:300 700;font-display:block;src:url(data:font/woff2;base64,${f('latin-ext')}) format("woff2");unicode-range:U+0100-02BA,U+1E00-1E9F,U+1EF2-1EFF}@font-face{font-family:"Fredoka Variable";font-weight:300 700;font-display:block;src:url(data:font/woff2;base64,${f('latin')}) format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+2000-206F,U+20AC,U+2190-2193,U+2212}`;
const css=police+(await esbuild.transform(fs.readFileSync(ici+'/src/style.css','utf8'),{loader:'css',minify:true})).code;
const page=fs.readFileSync(ici+'/src/page.html','utf8'),data=ici+(fs.existsSync(ici+'/out')?'/out/':'/assets/');
const faire=(s,d,c)=>page.replace('<!--STYLE-->',()=>s).replace('<!--DONNEES-->',()=>d).replace('<!--SCRIPT-->',()=>c);
fs.mkdirSync(out+'/assets',{recursive:true});
fs.writeFileSync(out+'/index.html',faire(`<link rel="stylesheet" href="assets/app.css?v=${V}">`,'',`<script src="assets/app.js?v=${V}"></script>`));fs.writeFileSync(out+'/assets/app.js',js);fs.writeFileSync(out+'/assets/app.css',css);
for(const n of['carte','reseau'])if(path.resolve(data+n+'.bin')!==path.resolve(`${out}/assets/${n}.bin`))fs.copyFileSync(data+n+'.bin',`${out}/assets/${n}.bin`);
fs.mkdirSync(process.env.SEUL||ici+'/dist',{recursive:true});
// le fichier unique n'a pas de dossier à côté : on retire les liens vers les icônes
const sansIcones=p=>p.replace(/<link rel="(apple-touch-icon|icon|manifest)"[^>]*>/g,'');
const seul=(process.env.SEUL||ici+'/dist')+`/carte-trajet-v${V}.html`;
fs.writeFileSync(seul,sansIcones(faire(`<style>${css}</style>`,['carte','reseau'].map(n=>`<script type="text/plain" id="data-${n}">${fs.readFileSync(data+n+'.bin').toString('base64')}</script>`).join('\n'),`<script>${js.replace(/<\/script/gi,'<\\/script')}</script>`)));
console.log(seul,(fs.statSync(seul).size/1e6).toFixed(1)+' Mo','js',(js.length/1e6).toFixed(2));
