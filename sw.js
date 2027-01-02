// Runner Tip｜離線使用：第一次打開後在背景存一份，沒有網路時改用存好的版本
// 有網路時一律先拿最新的，所以改內容不用改這個檔案；新增 js、css、圖片時，要加進 FILES。
const CACHE='runner-tip-1',LIB='https://cdn.jsdelivr.net/npm/three@0.147.0/';
const FILES=['./','css/style.css','manifest.webmanifest','img/icon.svg','img/icon-180.png','img/icon-192.png','img/icon-512.png',
  ...['muscles','exercises','recovery','massage','injuries','machines','runner','runs','fuel','flow','ui','course','fuelline','race','main','holo','body','body-data','figure','figure-data','scene','demo'].map(n=>`js/${n}.js`)];
const LIBS=[LIB+'build/three.min.js',LIB+'examples/js/controls/OrbitControls.js'];
const OWN=new Set(FILES.map(f=>new URL(f,registration.scope).href));
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll([...OWN].map(u=>new Request(u,{cache:'no-cache'})).concat(LIBS))).then(()=>skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('runner-tip-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>clients.claim())));
// 先用網路；4 秒沒回應或失敗，改用存好的
async function fresh(req,key){const c=await caches.open(CACHE),old=await c.match(key);
  const net=fetch(req.mode==='navigate'?key:req,{cache:'no-cache'}).then(r=>{if(r.ok)return c.put(key,r.clone()).then(()=>r);return old||r});
  if(!old)return net;
  return Promise.race([net.catch(()=>old),new Promise(ok=>setTimeout(ok,4000,old))])}
// 函式庫與字型檔不會變：有存就直接用
async function saved(req){const c=await caches.open(CACHE),old=await c.match(req.url);if(old)return old;
  const r=await fetch(req.url,{mode:'cors',credentials:'omit'});if(r.ok)c.put(req.url,r.clone());return r}
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET')return;
  const u=new URL(q.url);u.hash='';u.search='';if(u.href===new URL('index.html',registration.scope).href)u.href=registration.scope;
  if(OWN.has(u.href))e.respondWith(fresh(q,u.href));
  else if(LIBS.includes(q.url)||/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))e.respondWith(saved(q))});
