const GATE="<!doctype html><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<title>Teaching Library \u00b7 Sign in</title>\n<style>body{font-family:Calibri,sans-serif;background:#1e2a5a;margin:0;min-height:100vh;display:grid;place-items:center}\nform{background:#fff;padding:28px;border-radius:14px;width:min(320px,86vw)}h1{font-size:22px;color:#1e2a5a;margin:0 0 14px}\ninput,button{font:inherit;width:100%;box-sizing:border-box;padding:11px;border-radius:8px;border:1px solid #bbc}\nbutton{background:#f28c28;color:#fff;border:0;margin-top:10px;font-weight:700}p{color:#b00;min-height:1.2em;margin:10px 0 0}</style>\n<form id=\"f\" hidden><h1>Teaching Library</h1><input id=\"p\" type=\"password\" placeholder=\"Password\" autocomplete=\"current-password\" required>\n<button>Open</button><p id=\"m\"></p></form>\n<script>\nconst BASE=window.__BASE||(location.hostname.endsWith('github.io')?'/'+location.pathname.split('/')[1]+'/':'/');\nconst raw=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));\nconst db=()=>new Promise((ok,no)=>{const r=indexedDB.open('lock',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onsuccess=()=>ok(r.result);r.onerror=no});\nasync function ready(){if(!('serviceWorker'in navigator))throw Error('This browser cannot open the site.');\n await navigator.serviceWorker.register(BASE+'sw.js');await navigator.serviceWorker.ready;\n if(!navigator.serviceWorker.controller)await new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true}))}\n(async()=>{try{await ready();\n const has=await db().then(d=>new Promise(ok=>{const s=d.transaction('k').objectStore('k'),a=s.get('key'),b=s.get('at');b.onsuccess=()=>ok(!!a.result&&!!b.result&&Date.now()-b.result<2400000)}));\n if(has&&!window.__BASE){location.reload();return}\n f.hidden=false}catch(e){f.hidden=false;m.textContent=e.message}})();\nf.onsubmit=async e=>{e.preventDefault();m.textContent='Checking\u2026';\n const list=await (await fetch(BASE+'keys.json',{cache:'no-store'})).json();\n const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(p.value.trim()),'PBKDF2',false,['deriveKey']);\n for(const k of list){const w=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:raw(k.salt),iterations:k.iter},base,{name:'AES-GCM',length:256},false,['decrypt']);\n  try{const master=await crypto.subtle.decrypt({name:'AES-GCM',iv:raw(k.iv)},w,raw(k.key));\n   const key=await crypto.subtle.importKey('raw',master,'AES-GCM',false,['decrypt']);\n   const d=await db();await new Promise(ok=>{const t=d.transaction('k','readwrite');t.objectStore('k').put(key,'key');t.objectStore('k').put(Date.now(),'at');t.oncomplete=ok});\n   location.reload();return}catch(_){}}\n m.textContent='Wrong password.'};\n</script>";
const TYPES={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',pdf:'application/pdf',pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',
 docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'};
// a service worker is skipped for <a download>, so drop the attribute and send the header instead
const TTL=40*60*1000;
const FIX=left=>"<script>document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[download]');if(a)a.removeAttribute('download')},true);setTimeout(()=>location.reload(),"+Math.max(1000,left)+")</scr"+"ipt>";
const SCOPE=new URL(self.registration.scope).pathname;
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
const store=mode=>new Promise((ok,no)=>{const r=indexedDB.open('lock',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onsuccess=()=>ok(r.result.transaction('k',mode).objectStore('k'));r.onerror=no});
const getKey=async()=>{const s=await store('readonly');return new Promise(ok=>{const a=s.get('key'),b=s.get('at');b.onsuccess=()=>{const k=a.result,t=b.result;ok(k&&t&&Date.now()-t<TTL?{key:k,left:TTL-(Date.now()-t)}:undefined)}})};
const page=(body,status=200)=>new Response(body,{status,headers:{'Content-Type':TYPES.html,'Cache-Control':'no-store'}});
const gate=()=>page(GATE.replace('<script>',"<script>window.__BASE='"+SCOPE+"';"));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==location.origin||!u.pathname.startsWith(SCOPE))return;
 let path=u.pathname.slice(SCOPE.length);
 if(path==='sw.js'||path==='keys.json'||path.endsWith('.enc'))return;
 e.respondWith((async()=>{
  if(path==='lock'){const s=await store('readwrite');s.delete('key');s.delete('at');return Response.redirect(SCOPE,302)}
  if(path===''||path.endsWith('/'))path+='index.html';
  const kk=await getKey();if(!kk){const s=await store('readwrite');s.delete('key');s.delete('at');return gate()}const key=kk.key;
  const r=await fetch(SCOPE+path+'.enc',{cache:'no-cache'});if(!r.ok)return page('Page not found.',404);
  const b=await r.arrayBuffer();let out;
  try{out=await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},key,b.slice(12))}
  catch(_){const s=await store('readwrite');s.delete('key');s.delete('at');return gate()}
  const ext=path.split('.').pop().toLowerCase(),h={'Content-Type':TYPES[ext]||'application/octet-stream','Cache-Control':'no-store'};
  if(ext==='html')out=new Blob([out,FIX(kk.left)]);
  if(ext==='pptx'||ext==='docx')h['Content-Disposition']="attachment; filename*=UTF-8''"+encodeURIComponent(decodeURIComponent(path.split('/').pop()));
  return new Response(out,{headers:h})})())});
