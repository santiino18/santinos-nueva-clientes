import {test} from "node:test";
import assert from "node:assert/strict";
import {register} from "node:module";
import {readFileSync} from "node:fs";
register("./html-loader.mjs",import.meta.url);
const {default:worker}=await import("../worker.js");
const {allowedRoute}=await import("../routing.js");
const origin="https://client.example";
function makeHarness(){
 let calls=[],down=false;
 const env={REVIEWS:{idFromName:x=>x,get:()=>({fetch:async req=>{
   if(down)throw Error("offline fixture");
   calls.push({path:new URL(req.url).pathname,method:req.method,body:req.method==="POST"?await req.text():null});
   return Response.json({ok:true,count:0,items:[]});
 }})},AGENDA:{idFromName:x=>x,get:()=>({fetch:req=>Response.json({agenda:true})})}};
 const api=(path,body,headers={})=>worker.fetch(new Request(origin+path,{method:body===undefined?"GET":"POST",headers:{origin,"Content-Type":"application/json",...headers},body:body===undefined?undefined:JSON.stringify(body)}),env);
 return {api,calls,down:()=>{down=true}};
}
test("public reviews routes only; no exposure of issue/moderation; exact path",async()=>{
 const h=makeHarness();
 assert(allowedRoute("client","/api/reviews","GET"));assert(allowedRoute("client","/api/reviews/submit","POST"));
 for(const path of ["/api/reviews/owner","/api/reviews/issue","/api/reviews/moderate","/api/reviews/submit/../issue"])assert.equal((await h.api(path,{})).status,404);
 const r=await h.api("/api/reviews?page=2");assert.equal(r.status,200);assert.equal(h.calls[0].path,"/public");assert.equal(h.calls[0].method,"GET");
 const p=await h.api("/api/reviews/submit",{token:"fixture",rating:4.5,comment:"Demo"});assert.equal(p.status,200);assert.equal(h.calls[1].path,"/submit");assert.equal(h.calls[1].method,"POST");
});
test("CSRF/content type limits, isolated failures and existing agenda remains available",async()=>{
 const h=makeHarness();assert.equal((await h.api("/api/reviews/submit",{}, {origin:"https://evil.example"})).status,403);
 assert.equal((await h.api("/api/reviews/submit",{}, {"Content-Type":"text/plain"})).status,415);
 assert.equal((await h.api("/api/reviews/submit",{comment:"x".repeat(4001)})).status,413);
 h.down();assert.equal((await h.api("/api/reviews")).status,503);
 assert.equal((await h.api("/api/public")).status,200);
});
test("worker serves actual review UI, no production fixture, token uses fragment and comment via textContent",async()=>{
 const h=makeHarness(),html=await(await h.api("/")).text();
 assert(!html.includes('id="sg-dialog"'));assert(!html.includes('id="santino-guide-js"'));assert(!html.includes('id="santino-ai"'));assert(html.includes('id="opiniones"'));assert(html.includes('id="rv-form"'));assert(html.includes('id="santino-reviews-js"'));
 assert(html.includes('#opinar='));assert(html.includes('history.replaceState'));assert(html.includes('textContent=text'));
 assert(!html.includes("EJEMPLOS FICTICIOS"));assert(!html.includes("Demo 01"));
 assert(html.includes('r.name||"Cliente anónimo"'));assert(html.includes('el("rv-summary").hidden=!hasOpinions'));assert(html.includes("vacío = anónimo"));assert(html.includes("https://wa.me/5493416806705?text="));
 const cfg=JSON.parse(readFileSync(new URL("../wrangler.jsonc",import.meta.url),"utf8"));
 assert.deepEqual(cfg.durable_objects.bindings.find(x=>x.name==="REVIEWS"),{name:"REVIEWS",class_name:"SantinoReviews",script_name:"santinos-nueva"});
});
