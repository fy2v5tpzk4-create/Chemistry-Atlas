const cache='chemistry-atlas-ede01d4cd9b87c22'
const assets=['./','./index.html',...['tones.js','classroom.css','classwork.js','classroom.js','challenge.css','titration.js','challenge.js','practice.js','tutorial.js','tutorial.css','particles.js','warehouse.css','periodic.css','periodic.js','inventory.js','warehouse.js','art.js','main.css','canvas.css','main.js','engine.js','content.js','canvas.js','storage.js','score.js','race.js','report.js'].map(f=>'./src/'+f)]
self.oninstall=e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(assets)))
self.onactivate=e=>e.waitUntil(self.clients.claim())
self.onfetch=e=>{
 if(e.request.method!=='GET'||!assets.some(p=>new URL(p,self.location).href===e.request.url))return
 e.respondWith(caches.open(cache).then(c=>c.match(e.request)).then(hit=>hit||fetch(e.request)))
}
