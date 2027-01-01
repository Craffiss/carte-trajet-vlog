# Dessine l'icône avec l'avion de l'outil. Lancer depuis la racine du dépôt (Playwright requis).
import base64
from playwright.sync_api import sync_playwright
js=open('src/dessin.js',encoding='utf-8').read().replace('export ','')
page='''<canvas id=c></canvas><script>'''+js+'''
window.icone=n=>{const k=document.getElementById('c');k.width=k.height=n;const c=k.getContext('2d');c.scale(n/512,n/512);c.lineJoin=c.lineCap='round';
c.fillStyle='#5fb9e8';c.fillRect(0,0,512,512);
const terre=()=>{c.beginPath();c.moveTo(-60,250);c.bezierCurveTo(40,215,95,255,140,300);c.bezierCurveTo(190,350,270,330,305,385);c.bezierCurveTo(335,430,400,425,420,470);c.bezierCurveTo(440,520,430,560,420,600);c.lineTo(-60,600);c.closePath();};
terre();c.strokeStyle='#8ed3f3';c.lineWidth=62;c.stroke();c.save();c.translate(0,20);terre();c.fillStyle='#5f9e4c';c.fill();c.restore();terre();c.fillStyle='#b9e08a';c.fill();c.strokeStyle='#63a650';c.lineWidth=5;c.stroke();
const r=()=>{c.beginPath();c.moveTo(98,412);c.bezierCurveTo(140,300,190,250,285,222);};
r();c.strokeStyle='#fff';c.lineWidth=40;c.stroke();r();c.strokeStyle='#ff4f3f';c.lineWidth=20;c.stroke();
c.beginPath();c.arc(98,412,36,0,7);c.fillStyle='#fff';c.fill();c.lineWidth=11;c.strokeStyle=ENCRE;c.stroke();c.beginPath();c.arc(98,412,15,0,7);c.fillStyle='#ff4f3f';c.fill();
poser(c,VEHICULES.avion.f,318,196,-.5,5.1,1,.35);return k.toDataURL();};</script>'''
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page();g.set_content(page)
    for n in(64,180,192,512):open(f'assets/icone-{n}.png','wb').write(base64.b64decode(g.evaluate('n=>icone(n)',n).split(',')[1]))
    b.close()
