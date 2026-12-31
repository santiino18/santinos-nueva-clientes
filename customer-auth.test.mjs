import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {CustomerProfiles,customerAuth,verifyIdToken,digest,providers} from "./customer-auth.js";
import {customerAccountUI} from "./customer-account-ui.js";
import vm from "node:vm";
const db=new DatabaseSync(":memory:");
const sql={exec(q,...args){const s=db.prepare(q);const rows=s.columns().length?s.all(...args):(s.run(...args),[]);return {toArray:()=>rows}}};
const ctx={storage:{sql,transactionSync:fn=>{db.exec("BEGIN");try{const r=fn();db.exec("COMMIT");return r}catch(e){db.exec("ROLLBACK");throw e}}}};
const object=new CustomerProfiles(ctx),env={CUSTOMERS:{idFromName:x=>x,get:()=>object},AUTH_GOOGLE_CLIENT_ID:"google-id",AUTH_GOOGLE_CLIENT_SECRET:"test-only",AUTH_APPLE_CLIENT_ID:"apple-id",AUTH_APPLE_TEAM_ID:"team",AUTH_APPLE_KEY_ID:"key"};
const origin="https://santinos-nueva-clientes.s15472173.workers.dev";
const e=new TextEncoder();
const b64=b=>Buffer.from(b).toString("base64url");
const rsa=await crypto.subtle.generateKey({name:"RSASSA-PKCS1-v1_5",modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:"SHA-256"},true,["sign","verify"]);
const jwk={...await crypto.subtle.exportKey("jwk",rsa.publicKey),kid:"test",alg:"RS256",use:"sig"};
const sign=async claims=>{let a=b64(e.encode(JSON.stringify({alg:"RS256",kid:"test"})))+"."+b64(e.encode(JSON.stringify(claims)));return a+"."+b64(await crypto.subtle.sign("RSASSA-PKCS1-v1_5",rsa.privateKey,e.encode(a)))};
const now=Math.floor(Date.now()/1000);
const claims={iss:"https://accounts.google.com",aud:"google-id",sub:"user-a",email:"a@example.test",email_verified:true,name:"Ana",iat:now,exp:now+300,nonce:"nonce"};
const keys=async()=>Response.json({keys:[jwk]});
let token=await sign(claims);
assert.equal((await verifyIdToken(token,{provider:"google",audience:"google-id",nonce:"nonce"},keys)).sub,"user-a");
for(const change of [{aud:"other"},{iss:"https://evil.test"},{nonce:"wrong"},{exp:now-1},{email_verified:false}]){
 const bad=await sign({...claims,...change});
 await assert.rejects(()=>verifyIdToken(bad,{provider:"google",audience:"google-id",nonce:"nonce"},keys));
}
await assert.rejects(()=>verifyIdToken(token.slice(0,-8)+"AAAAAAAA",{provider:"google",audience:"google-id",nonce:"nonce"},keys));
assert.equal(providers(env).apple,false);
const call=(path,opts={})=>customerAuth(new Request(origin+path,opts),env);
let start=await call("/auth/customer/google/start");
assert.equal(start.status,303);
const dest=new URL(start.headers.get("location")),txCookie=start.headers.getSetCookie()[0].split(";")[0];
assert.equal(dest.searchParams.get("code_challenge_method"),"S256");
const nonce=dest.searchParams.get("nonce"),state=dest.searchParams.get("state");
token=await sign({...claims,nonce});
const originalFetch=globalThis.fetch;
globalThis.fetch=async(url,opts)=>{
 if(String(url)==="https://oauth2.googleapis.com/token"){assert.ok(opts.body.get("code_verifier"));return Response.json({id_token:token})}
 if(String(url)==="https://www.googleapis.com/oauth2/v3/certs")return keys();
 throw Error("unexpected external request");
};
try{
 const path="/auth/customer/google/callback?"+new URLSearchParams({code:"test-code",state});
 let cb=await call(path,{headers:{cookie:txCookie}});
 assert.equal(cb.status,303);assert.match(cb.headers.get("location"),/cuenta=ok/);
 const session=cb.headers.getSetCookie().find(x=>x.startsWith("__Host-santino_customer=")).split(";")[0];
 let p=await (await call("/api/customer/profile",{headers:{cookie:session}})).json();
 assert.equal(p.profile.name,"Ana");assert.equal(p.profile.email,"a@example.test");
 let replay=await call(path,{headers:{cookie:txCookie}});assert.match(replay.headers.get("location"),/cuenta=error/);
 assert.equal((await call("/api/customer/profile",{method:"POST",headers:{cookie:session,"content-type":"application/json",origin:"https://evil.test"},body:'{"name":"Bad"}'})).status,403);
 let rename=await call("/api/customer/profile",{method:"POST",headers:{cookie:session,"content-type":"application/json",origin},body:'{"name":"Ana María"}'});
 assert.equal((await rename.json()).profile.name,"Ana María");
 let anon=await (await call("/api/customer/profile")).json();assert.equal(anon.profile,null);
 await call("/api/customer/logout",{method:"POST",headers:{cookie:session,origin}});
 assert.equal((await (await call("/api/customer/profile",{headers:{cookie:session}})).json()).profile,null);
}finally{globalThis.fetch=originalFetch}
const html=customerAccountUI("<html><head></head><body></body></html>");
assert.match(html,/prefers-reduced-motion/);assert.match(html,/Continuar con Google/);assert.match(html,/Continuar con Apple/);
new vm.Script(html.match(/<script id="customer-account-script">([\s\S]*?)<\/script>/)[1]);
console.log("PASS OIDC verification, state replay, isolated session, profile, CSRF, logout and UI");
const ec=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},true,["sign","verify"]);
const pk=await crypto.subtle.exportKey("pkcs8",ec.privateKey);
env.AUTH_APPLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n"+Buffer.from(pk).toString("base64")+"\n-----END PRIVATE KEY-----";
assert.equal(providers(env).apple,true);
const appleStart=await call("/auth/customer/apple/start");
const appleUrl=new URL(appleStart.headers.get("location"));
const appleCookie=appleStart.headers.getSetCookie()[0].split(";")[0];
assert.equal(appleUrl.searchParams.get("response_mode"),"form_post");
const appleToken=await sign({...claims,iss:"https://appleid.apple.com",aud:"apple-id",sub:"user-a",nonce:appleUrl.searchParams.get("nonce"),email_verified:"true"});
globalThis.fetch=async(url,opts)=>{
 if(String(url)==="https://appleid.apple.com/auth/token"){
  const jwt=opts.body.get("client_secret").split(".");
  assert.equal(jwt.length,3);
  assert.equal(JSON.parse(Buffer.from(jwt[1],"base64url")).sub,"apple-id");
  assert.equal(await crypto.subtle.verify({name:"ECDSA",hash:"SHA-256"},ec.publicKey,Buffer.from(jwt[2],"base64url"),e.encode(jwt[0]+"."+jwt[1])),true);
  return Response.json({id_token:appleToken});
 }
 if(String(url)==="https://appleid.apple.com/auth/keys")return keys();
 throw Error("unexpected");
};
try{
 const cb=await call("/auth/customer/apple/callback",{method:"POST",headers:{cookie:appleCookie,"content-type":"application/x-www-form-urlencoded"},body:new URLSearchParams({code:"apple-code",state:appleUrl.searchParams.get("state"),user:JSON.stringify({name:{firstName:"Eva",lastName:"Prueba"}})})});
 assert.match(cb.headers.get("location"),/cuenta=ok/);
 const session=cb.headers.getSetCookie().find(x=>x.startsWith("__Host-santino_customer=")).split(";")[0];
 const p=await (await call("/api/customer/profile",{headers:{cookie:session}})).json();
 assert.equal(p.profile.name,"Eva Prueba");assert.equal(p.profile.provider,"apple");
 assert.equal(db.prepare("SELECT count(*) AS n FROM profiles").get().n,2,"Different providers must never merge by email");
}finally{globalThis.fetch=originalFetch;db.close();}
console.log("PASS Apple form_post, ES256 client secret, separate identities");
