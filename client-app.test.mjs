import assert from "node:assert/strict";
import vm from "node:vm";
import {clientAppUI,serveClientAppAsset,appShortcuts} from "./client-app.js";
import {serveAppAsset} from "./app-icons.js";
import {serve} from "./routing.js";
const html=clientAppUI("<html><head></head><body></body></html>");
assert.match(html,/apple-mobile-web-app-capable/);
const script=html.match(/<script id="santino-app-script">([\s\S]*?)<\/script>/)[1];
new vm.Script(script);
// Bundling may introduce __name inside the serialized browser function.
const namedScript=script.replace("function enhanceApp() {","function enhanceApp() { const probe=__name(()=>42,'probe');");
assert.notEqual(namedScript,script);
vm.runInNewContext(namedScript,{document:{body:null}});
assert.equal(appShortcuts.length,3);
const manifest=await serveAppAsset("/manifest.webmanifest","GET").json();
assert.deepEqual(manifest.shortcuts.map(s=>s.url),["/#reservar","/#servicios","/#ubicacion"]);
for(const path of ["/app-sw.js","/app-offline"]){
 const r=await serve(new Request("https://app.test"+path),{},"client","");
 assert.equal(r.status,200);
 assert.equal((await serve(new Request("https://app.test"+path,{method:"HEAD"}),{},"client","")).status,200);
 assert.equal((await serve(new Request("https://app.test"+path,{method:"POST"}),{},"client","")).status,405);
}
const sw=await serveClientAppAsset("/app-sw.js","GET").text();
const namedSW=sw.replace("function serviceWorker(version, files) {","function serviceWorker(version, files) { const probe=__name(()=>42,'probe');");
assert.notEqual(namedSW,sw);
const listeners={},cached=[],deleted=[];
const cache={addAll:async files=>cached.push(...files),match:async req=>String(req)==="/app-offline" ? new Response("offline") : null};
const ctx={URL,Response,fetch:async()=>{throw Error("offline")},caches:{
 open:async()=>cache,keys:async()=>["santinos-client-app-v0","santinos-client-app-v1","santinos-client-app-v2","santinos-client-app-v3","other-app"],delete:async k=>deleted.push(k)
},self:{location:{origin:"https://app.test"},clients:{claim:async()=>{}},skipWaiting:()=>{},addEventListener:(name,fn)=>listeners[name]=fn}};
vm.runInNewContext(namedSW,ctx);
let work;listeners.install({waitUntil:p=>work=p});await work;
assert.ok(cached.includes("/app-offline"));assert.ok(!cached.some(x=>x.includes("/api/")));
listeners.activate({waitUntil:p=>work=p});await work;
assert.deepEqual(deleted,["santinos-client-app-v0","santinos-client-app-v1","santinos-client-app-v2","santinos-client-app-v3"]);
let response;const run=(url,method="GET",mode="cors")=>{
 response=undefined;listeners.fetch({request:{url,method,mode},respondWith:p=>response=p});return response;
};
assert.equal(run("https://app.test/api/booking"),undefined);
assert.equal(run("https://app.test/api/request","POST"),undefined);
assert.equal(run("https://payments.example/checkout","GET","navigate"),undefined);
assert.equal(run("https://app.test/dueno","GET","navigate"),undefined);
assert.equal(await (await run("https://app.test/","GET","navigate")).text(),"offline");
console.log("PASS: app manifest, scoped offline fallback, privacy and update lifecycle");
