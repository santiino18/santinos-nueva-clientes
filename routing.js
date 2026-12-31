import {serveClientAppAsset} from "./client-app.js";
import {serveAppAsset, appIconHead} from "./app-icons.js";
import {serveAsset} from "./assets.js";
// Each Worker chooses a constant role in its own entry point; incoming headers cannot change it.
const rules={
 owner:{GET:["/api/public","/api/slots","/api/session","/api/dashboard","/api/live","/api/calendar.ics"],POST:["/api/login","/api/logout","/api/book","/api/staff","/api/appointment","/api/attendance","/api/ai","/api/mp/webhook","/api/mp/check"]},
 staff:{GET:["/api/public","/api/slots","/api/session","/api/dashboard","/api/live"],POST:["/api/login","/api/logout","/api/book","/api/appointment","/api/attendance","/api/ai"]},
 client:{GET:["/api/reviews","/api/public","/api/slots","/api/live","/api/calendar.ics"],POST:["/api/reviews/submit","/api/request","/api/ai","/api/mp/start","/api/mp/status","/api/mp/cancel","/api/mp/switch-cash","/api/booking"]}
};
export const allowedRoute=(site,path,method)=>Boolean(rules[site]?.[method]?.includes(path));
export const scopeHeader="x-santino-internal-site";
const paths={owner:new Set(["/","/dueno"]),staff:new Set(["/","/equipo","/barberos"]),client:new Set(["/","/clientes"])};
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"}});
const htmlHeaders={"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","X-Frame-Options":"DENY","Referrer-Policy":"no-referrer","Content-Security-Policy":"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data:; connect-src 'self' wss:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"};
export async function serve(req,env,site,html){
  const u=new URL(req.url);
  if(u.protocol!=="https:")return json({error:"Usá HTTPS."},403);
  const asset=(site==="client" && serveClientAppAsset(u.pathname,req.method)) || serveAppAsset(u.pathname,req.method) || serveAsset(u.pathname,req.method);
  if(asset)return asset;
  if(u.pathname.startsWith("/api/")){
    if(!allowedRoute(site,u.pathname,req.method))return json({error:"Esta función no pertenece a este sitio."},404);
    if(req.method==="POST"||u.pathname==="/api/live"){
      if(u.pathname!=="/api/mp/webhook"&&req.headers.get("origin")!==u.origin)return json({error:"Origen no permitido."},403);
      if(req.method==="POST"&&!req.headers.get("content-type")?.startsWith("application/json"))return json({error:"Formato incorrecto."},415);
      if(Number(req.headers.get("content-length")||0)>20000)return json({error:"Solicitud demasiado grande."},413);
    }
    if(site==="client"&&(u.pathname==="/api/reviews"||u.pathname==="/api/reviews/submit")){
      try{
        const stub=env.REVIEWS.get(env.REVIEWS.idFromName("santino-reviews-v1"));
        if(req.method==="GET")return await stub.fetch(new Request("https://reviews.internal/public?page="+encodeURIComponent(u.searchParams.get("page")||"1")));
        const body=await req.text();if(body.length>4000)return json({error:"Solicitud demasiado grande."},413);
        return await stub.fetch(new Request("https://reviews.internal/submit",{method:"POST",headers:{"Content-Type":"application/json","cf-connecting-ip":req.headers.get("cf-connecting-ip")||"unknown"},body}));
      }catch{return json({error:"Opiniones temporalmente no disponibles."},503)}
    }
    const headers=new Headers(req.headers);headers.set(scopeHeader,site);
    // Each private login scope is checked again inside the Durable Object.
    const forwarded=new Request(req,{headers});
    try{return await env.AGENDA.get(env.AGENDA.idFromName("santino-nueva-v1")).fetch(forwarded)}
    catch{return json({error:"Agenda temporalmente no disponible."},503)}
  }
  if(!["GET","HEAD"].includes(req.method))return json({error:"Método no permitido."},405);
  if(!paths[site]?.has(u.pathname))return json({error:"Página no encontrada en este sitio."},404);
  return new Response(req.method==="HEAD"?null:appIconHead(html),{headers:htmlHeaders});
}
