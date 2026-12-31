// Optional customer identity. Provider tokens never reach the browser or booking API.
const ORIGIN="https://santinos-nueva-clientes.s15472173.workers.dev";
const SESSION="__Host-santino_customer", TX="__Host-santino_oauth";
const TEN=600, MONTH=30*86400;
const enc=new TextEncoder();
const b64=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_");
const un64=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
const random=()=>b64(crypto.getRandomValues(new Uint8Array(32)));
export const digest=async s=>b64(await crypto.subtle.digest("SHA-256",enc.encode(s)));
const json=(data,status=200,extra={})=>Response.json(data,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer",...extra}});
const cookie=(req,name)=>{const m=(req.headers.get("cookie")||"").split(";").map(x=>x.trim()).find(x=>x.startsWith(name+"="));return m?.slice(name.length+1)||""};
const setCookie=(name,value,age,same="Lax")=>name+"="+value+"; Path=/; Secure; HttpOnly; SameSite="+same+"; Max-Age="+age;
const redirect=(url,cookies=[])=>{const h=new Headers({"Location":url,"Cache-Control":"no-store","Referrer-Policy":"no-referrer"});for(const c of cookies)h.append("Set-Cookie",c);return new Response(null,{status:303,headers:h})};
const cleanName=s=>typeof s==="string"?s.replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,70):"";
export function providers(env){
 return {google:Boolean(env.AUTH_GOOGLE_CLIENT_ID&&env.AUTH_GOOGLE_CLIENT_SECRET),
 apple:Boolean(env.AUTH_APPLE_CLIENT_ID&&env.AUTH_APPLE_TEAM_ID&&env.AUTH_APPLE_KEY_ID&&env.AUTH_APPLE_PRIVATE_KEY)};
}
const stub=env=>env.CUSTOMERS.get(env.CUSTOMERS.idFromName("customer-accounts-v1"));
async function store(env,path,data){
 const r=await stub(env).fetch(new Request("https://customer-store.internal"+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)}));
 if(!r.ok)throw Error("store");return r.json();
}
const endpoints={
 google:{authorize:"https://accounts.google.com/o/oauth2/v2/auth",token:"https://oauth2.googleapis.com/token",keys:"https://www.googleapis.com/oauth2/v3/certs",issuer:"https://accounts.google.com"},
 apple:{authorize:"https://appleid.apple.com/auth/authorize",token:"https://appleid.apple.com/auth/token",keys:"https://appleid.apple.com/auth/keys",issuer:"https://appleid.apple.com"}
};
export async function verifyIdToken(token,{provider,audience,nonce},fetcher=fetch,now=Math.floor(Date.now()/1000)){
 if(typeof token!=="string"||token.length>18000)throw Error("token");
 const parts=token.split(".");if(parts.length!==3)throw Error("token");
 const parse=s=>JSON.parse(new TextDecoder().decode(un64(s)));
 const header=parse(parts[0]), claims=parse(parts[1]), config=endpoints[provider];
 if(!config||header.alg!=="RS256"||typeof header.kid!=="string")throw Error("algorithm");
 const response=await fetcher(config.keys,{redirect:"error"});if(!response.ok)throw Error("keys");
 const jwk=(await response.json()).keys?.find(k=>k.kid===header.kid&&k.kty==="RSA"&&(!k.use||k.use==="sig")&&(!k.alg||k.alg==="RS256"));
 if(!jwk)throw Error("key");
 const key=await crypto.subtle.importKey("jwk",jwk,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
 if(!await crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,un64(parts[2]),enc.encode(parts[0]+"."+parts[1])))throw Error("signature");
 const validIssuer=claims.iss===config.issuer||(provider==="google"&&claims.iss==="accounts.google.com");
 const validAudience=claims.aud===audience||(Array.isArray(claims.aud)&&claims.aud.includes(audience)&&claims.azp===audience);
 if(!validIssuer||!validAudience||typeof claims.exp!=="number"||claims.exp<=now||typeof claims.iat!=="number"||claims.iat>now+60||
  claims.nonce!==nonce||typeof claims.sub!=="string"||!claims.sub||claims.sub.length>255||
  ![true,"true"].includes(claims.email_verified)||typeof claims.email!=="string"||!/^\S+@\S+\.\S+$/.test(claims.email)||claims.email.length>254)throw Error("claims");
 return claims;
}
async function appleSecret(env){
 const now=Math.floor(Date.now()/1000);
 const header=b64(enc.encode(JSON.stringify({alg:"ES256",kid:env.AUTH_APPLE_KEY_ID})));
 const payload=b64(enc.encode(JSON.stringify({iss:env.AUTH_APPLE_TEAM_ID,iat:now,exp:now+300,aud:"https://appleid.apple.com",sub:env.AUTH_APPLE_CLIENT_ID})));
 const pem=env.AUTH_APPLE_PRIVATE_KEY.replace(/\\n/g,"\n").replace(/-----[^-]+-----/g,"").replace(/\s/g,"");
 const key=await crypto.subtle.importKey("pkcs8",un64(pem),{name:"ECDSA",namedCurve:"P-256"},false,["sign"]);
 const sig=await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},key,enc.encode(header+"."+payload));
 return header+"."+payload+"."+b64(sig);
}
export async function customerAuth(req,env){
 const u=new URL(req.url),path=u.pathname;
 if(!path.startsWith("/auth/customer/")&&!path.startsWith("/api/customer/"))return null;
 if(u.origin!==ORIGIN||!env.CUSTOMERS)return json({error:"Acceso no disponible."},503);
 const enabled=providers(env);
 try{
  if(path==="/api/customer/config"&&req.method==="GET")return json(enabled);
  if(path==="/api/customer/profile"&&req.method==="GET"){
   const token=cookie(req,SESSION);const profile=token?await store(env,"/session",{token:await digest(token)}):null;
   return json({profile:profile?.profile||null});
  }
  if(path==="/api/customer/profile"&&req.method==="POST"){
   if(req.headers.get("origin")!==ORIGIN||!req.headers.get("content-type")?.startsWith("application/json")||Number(req.headers.get("content-length")||0)>1024)return json({error:"Solicitud no permitida."},403);
   const token=cookie(req,SESSION);if(!token)return json({error:"Iniciá sesión."},401);
   const body=await req.text();if(body.length>1024)return json({error:"Solicitud demasiado grande."},413);
   const name=cleanName(JSON.parse(body).name);if(!name)return json({error:"Ingresá tu nombre."},400);
   const r=await store(env,"/rename",{token:await digest(token),name});return r.profile?json(r):json({error:"Sesión vencida."},401);
  }
  if(path==="/api/customer/logout"&&req.method==="POST"){
   if(req.headers.get("origin")!==ORIGIN)return json({error:"Solicitud no permitida."},403);
   const token=cookie(req,SESSION);if(token)await store(env,"/logout",{token:await digest(token)});
   return json({ok:true},200,{"Set-Cookie":setCookie(SESSION,"",0)});
  }
  const match=path.match(/^\/auth\/customer\/(google|apple)\/(start|callback)$/);
  if(!match)return json({error:"Ruta no disponible."},404);
  const [,provider,action]=match;
  if(!enabled[provider])return redirect(ORIGIN+"/?cuenta=no-disponible");
  const clientId=provider==="google"?env.AUTH_GOOGLE_CLIENT_ID:env.AUTH_APPLE_CLIENT_ID;
  const callback=ORIGIN+"/auth/customer/"+provider+"/callback";
  if(action==="start"&&req.method==="GET"){
   const ip=await digest(req.headers.get("cf-connecting-ip")||"unknown");
   const token=random(),state=random(),nonce=random(),verifier=provider==="google"?random():"";
   const allowed=await store(env,"/begin",{token:await digest(token),state,nonce,verifier,provider,ip});
   if(!allowed.ok)return json({error:"Demasiados intentos. Probá más tarde."},429);
   const dest=new URL(endpoints[provider].authorize);
   const params={client_id:clientId,redirect_uri:callback,response_type:"code",scope:provider==="google"?"openid email profile":"name email",state,nonce};
   if(provider==="apple")params.response_mode="form_post";
   else {params.code_challenge=await digest(verifier);params.code_challenge_method="S256";}
   for(const [k,v] of Object.entries(params))dest.searchParams.set(k,v);
   return redirect(dest.href,[setCookie(TX,token,TEN,"None")]);
  }
  if(action==="callback"&&((provider==="google"&&req.method==="GET")||(provider==="apple"&&req.method==="POST"))){
   const fail=()=>redirect(ORIGIN+"/?cuenta=error",[setCookie(TX,"",0,"None")]);
   const raw=provider==="apple"?await req.text():u.search.slice(1);
   if(raw.length>12000)return fail();
   const p=new URLSearchParams(raw), token=cookie(req,TX);
   if(!token||!p.get("state")||!p.get("code")||p.has("error"))return fail();
   const tx=await store(env,"/consume",{token:await digest(token),state:p.get("state"),provider});
   if(!tx.nonce)return fail();
   const data=new URLSearchParams({grant_type:"authorization_code",code:p.get("code"),client_id:clientId,redirect_uri:callback,
    client_secret:provider==="google"?env.AUTH_GOOGLE_CLIENT_SECRET:await appleSecret(env)});
   if(provider==="google")data.set("code_verifier",tx.verifier);
   const response=await fetch(endpoints[provider].token,{method:"POST",body:data,redirect:"error"});
   if(!response.ok)return fail();
   const tokens=await response.json();
   const claims=await verifyIdToken(tokens.id_token,{provider,audience:clientId,nonce:tx.nonce});
   let name=cleanName(claims.name);
   if(provider==="apple"&&p.get("user")){
    try{const n=JSON.parse(p.get("user")).name;name=cleanName([n?.firstName,n?.lastName].filter(Boolean).join(" "));}catch{}
   }
   const id=await digest(provider+":"+claims.sub), session=random();
   await store(env,"/login",{id,provider,email:claims.email.toLowerCase(),name:name||claims.email.split("@")[0],token:await digest(session),ttl:MONTH});
   const old=cookie(req,SESSION);if(old)await store(env,"/logout",{token:await digest(old)});
   return redirect(ORIGIN+"/?cuenta=ok",[setCookie(TX,"",0,"None"),setCookie(SESSION,session,MONTH)]);
  }
  return json({error:"Método no permitido."},405);
 }catch{
  if(path.endsWith("/callback"))return redirect(ORIGIN+"/?cuenta=error",[setCookie(TX,"",0,"None")]);
  return json({error:"No se pudo completar el acceso."},503);
 }
}

// Private Durable Object: only the customer Worker binding can call this store.
export class CustomerProfiles {
 constructor(ctx){
  this.ctx=ctx;this.sql=ctx.storage.sql;
  this.sql.exec("CREATE TABLE IF NOT EXISTS profiles (id TEXT PRIMARY KEY, provider TEXT NOT NULL, email TEXT NOT NULL, name TEXT NOT NULL)");
  this.sql.exec("CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, id TEXT NOT NULL, expires INTEGER NOT NULL)");
  this.sql.exec("CREATE TABLE IF NOT EXISTS attempts (token TEXT PRIMARY KEY, state TEXT NOT NULL, nonce TEXT NOT NULL, verifier TEXT NOT NULL, provider TEXT NOT NULL, expires INTEGER NOT NULL)");
  this.sql.exec("CREATE TABLE IF NOT EXISTS rate (ip TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL)");
 }
 one(q,...v){return this.sql.exec(q,...v).toArray()[0]||null}
 run(q,...v){this.sql.exec(q,...v)}
 async fetch(req){
  if(req.method!=="POST")return json({},405);
  const p=await req.json(),path=new URL(req.url).pathname,now=Date.now();
  const result=this.ctx.storage.transactionSync(()=>{
   this.run("DELETE FROM sessions WHERE expires<=?",now);this.run("DELETE FROM attempts WHERE expires<=?",now);this.run("DELETE FROM rate WHERE expires<=?",now);
   if(path==="/begin"){
    const r=this.one("SELECT count FROM rate WHERE ip=?",p.ip);
    if(r&&r.count>=15)return {ok:false};
    this.run("INSERT INTO rate(ip,count,expires) VALUES(?,1,?) ON CONFLICT(ip) DO UPDATE SET count=count+1",p.ip,now+600000);
    this.run("INSERT INTO attempts VALUES(?,?,?,?,?,?)",p.token,p.state,p.nonce,p.verifier,p.provider,now+600000);return {ok:true};
   }
   if(path==="/consume"){
    const tx=this.one("SELECT * FROM attempts WHERE token=? AND state=? AND provider=?",p.token,p.state,p.provider);
    if(!tx)return {};this.run("DELETE FROM attempts WHERE token=?",p.token);return tx;
   }
   if(path==="/login"){
    this.run("INSERT INTO profiles(id,provider,email,name) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET email=excluded.email",p.id,p.provider,p.email,p.name);
    this.run("INSERT INTO sessions VALUES(?,?,?)",p.token,p.id,now+Math.min(p.ttl,MONTH)*1000);return {ok:true};
   }
   if(path==="/logout"){this.run("DELETE FROM sessions WHERE token=?",p.token);return {ok:true};}
   if(path==="/session"||path==="/rename"){
    const session=this.one("SELECT id FROM sessions WHERE token=?",p.token);if(!session)return {profile:null};
    if(path==="/rename")this.run("UPDATE profiles SET name=? WHERE id=?",cleanName(p.name),session.id);
    const profile=this.one("SELECT name,email,provider FROM profiles WHERE id=?",session.id);return {profile};
   }
   return {};
  });
  return json(result);
 }
}
