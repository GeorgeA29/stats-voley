/* Datapocket · funciona sin internet y se actualiza sola.
   La página se pide primero a internet (si hay), y si no hay conexión se usa la copia guardada. */
var VERSION='v16'; // huella: d5fc6012b07e (la pone herramientas/publicar-web.ps1)
var CACHE='stats-voley-'+VERSION;
var FILES=["./", "index.html", "privacidad.html", "condiciones.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png", "fonts/barlow-condensed-latin-600-normal.woff2", "fonts/barlow-condensed-latin-700-normal.woff2", "fonts/barlow-condensed-latin-800-normal.woff2", "fonts/barlow-latin-400-normal.woff2", "fonts/barlow-latin-500-normal.woff2", "fonts/barlow-latin-600-normal.woff2"];
self.addEventListener('install',function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(FILES);}).then(function(){return self.skipWaiting();}));
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){return k.indexOf('stats-voley-')===0 && k!==CACHE;}).map(function(k){return caches.delete(k);}));
  }).then(function(){return self.clients.claim();}));
});
/* Cada página se guarda con su nombre: sin esto, abrir privacidad.html machacaría la copia de la app. */
function pageKey(req){ var f=new URL(req.url).pathname.split('/').pop(); return f||'index.html'; }
function savedPage(key){ return caches.match(key).then(function(h){ return h||caches.match('index.html'); }); }
function pageFirstNetwork(req){
  var key=pageKey(req);
  return new Promise(function(resolve){
    var done=false;
    function finish(r){ if(!done && r){ done=true; resolve(r); } }
    var t=setTimeout(function(){ savedPage(key).then(finish); },4000);
    fetch(req,{cache:'no-store'}).then(function(res){
      clearTimeout(t);
      if(res && res.ok){ var c=res.clone(); caches.open(CACHE).then(function(x){ x.put(key,c); }); }
      finish(res);
    }).catch(function(){
      clearTimeout(t);
      savedPage(key).then(function(h){ finish(h||Response.error()); });
    });
  });
}
self.addEventListener('fetch',function(e){
  var req=e.request;
  if(req.method!=='GET' || new URL(req.url).origin!==location.origin) return;
  if(req.mode==='navigate' || req.destination==='document'){ e.respondWith(pageFirstNetwork(req)); return; }
  e.respondWith(caches.match(req,{ignoreSearch:true}).then(function(hit){
    return hit || fetch(req).then(function(res){
      if(res && res.ok){ var c=res.clone(); caches.open(CACHE).then(function(x){ x.put(req,c); }); }
      return res;
    });
  }));
});
