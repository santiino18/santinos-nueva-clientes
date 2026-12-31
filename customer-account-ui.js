const style=`<style id="customer-account-style">
.customer-account-launch{display:none}
body.app-standalone .customer-account-launch{
 display:flex;align-items:center;gap:7px;position:absolute;z-index:4;right:max(14px,env(safe-area-inset-right,0px));top:calc(env(safe-area-inset-top,0px) + 8px);
 min-height:44px;padding:8px 14px;border-radius:24px;background:#171513e8;color:#fff;border:1px solid #c8ff3d99;font:650 15px system-ui;cursor:pointer
}
.customer-account-launch svg,.customer-account-nav svg{width:21px;height:21px;stroke:currentColor;fill:none;stroke-width:1.8}
.customer-account-nav{display:none}
body.app-standalone .app-nav{grid-template-columns:repeat(5,minmax(0,1fr))}
body.app-standalone .customer-account-nav{
 display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:48px;border:0;background:transparent;color:inherit;font:650 11px system-ui;cursor:pointer;border-radius:12px
}
.customer-account-dialog{
 --ca-bg:#171513;--ca-ink:#f8f6ef;--ca-muted:#c1c5b7;--ca-accent:#c8ff3d;
 position:fixed;inset:0;margin:auto;width:min(440px,calc(100% - 28px));max-height:calc(100dvh - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px) - 24px);
 padding:0;border:1px solid #536034;border-radius:26px;background:var(--ca-bg);color:var(--ca-ink);
 box-shadow:0 24px 90px #0008;overflow:auto;overscroll-behavior:contain;font-family:var(--font-sans,system-ui,sans-serif)
}
.customer-account-dialog::backdrop{background:#10140dc0;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.customer-account-dialog[open]{animation:account-in .3s cubic-bezier(.2,.75,.25,1) both}
@keyframes account-in{from{opacity:0;transform:translateY(12px) scale(.98)}to{opacity:1;transform:none}}
.ca-banner{position:relative;padding:25px 24px 19px;background:radial-gradient(ellipse at 100% 0%,#566629 0%,#252b19 42%,#171513 85%);border-bottom:1px solid #536034}
.ca-logo{display:block;width:62px;height:62px;border-radius:15px;border:1px solid #c8ff3d99;box-shadow:0 5px 18px #0005}
.ca-close{position:absolute;right:14px;top:14px;width:44px;height:44px;background:#171513aa;color:white;border:1px solid #8a9074;border-radius:50%;font:26px/1 system-ui;cursor:pointer}
.ca-kicker{display:block;margin-top:17px;color:var(--ca-accent);font:700 11px/1.4 var(--font-sans,system-ui);letter-spacing:.2em;text-transform:uppercase}
#ca-title{font-family:var(--font-serif,Georgia,serif)!important;font-size:clamp(32px,9vw,45px)!important;font-weight:400!important;line-height:1.05!important;text-transform:none!important;letter-spacing:-.035em!important;color:var(--ca-ink)!important;margin:5px 0 7px}
.ca-banner p,.ca-content p{font:400 16px/1.5 var(--font-sans,system-ui);color:var(--ca-muted);margin:0}
.ca-content{padding:20px 24px 24px;display:grid;gap:11px}
.ca-provider,.ca-action,.ca-guest{display:flex;align-items:center;justify-content:center;gap:12px;min-height:50px;border-radius:14px;font:700 16px/1.25 var(--font-sans,system-ui);cursor:pointer;text-decoration:none;transition:transform .16s ease,box-shadow .2s ease}
.ca-content #ca-providers:not([hidden]){display:grid;gap:11px}
.ca-provider,.ca-action,.ca-guest{width:100%}
.ca-provider{background:#f7f8f3;color:#1b2117;border:1px solid #d3d7c8}
.ca-provider.apple{background:#262720;color:#fff;border-color:#667054}
.ca-provider svg{width:22px;height:22px;flex:none}
.ca-provider:active,.ca-action:active,.ca-guest:active{transform:scale(.97)}
.ca-action{background:#c8ff3d;color:#182013;border:1px solid #91b923}
.ca-guest{color:#e2e6d6;background:transparent;border:1px solid #5c654c}
.ca-privacy{font-size:13px!important;text-align:center}
.ca-feedback{color:#e2f6a7!important;font-size:14px!important;min-height:0}
.ca-feedback:empty{display:none}
.ca-profile{display:grid;gap:10px}
.ca-profile label{display:grid;gap:5px;font:650 14px/1.3 var(--font-sans,system-ui)}
.ca-profile input{min-height:46px;padding:10px 12px;border-radius:12px;background:#292b22;color:#f8f6ef;border:1px solid #667054;font:500 16px/1.4 var(--font-sans,system-ui);width:100%}
@keyframes ca-rise{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.customer-account-dialog[open] .ca-banner .ca-logo{animation:ca-rise .38s .04s both}
.customer-account-dialog[open] .ca-content{animation:ca-rise .36s .08s both}
.ca-provider:hover,.ca-action:hover{box-shadow:0 4px 18px #c8ff3d30}
.customer-account-dialog [hidden]{display:none!important}
.customer-account-dialog :focus-visible,.customer-account-launch:focus-visible,.customer-account-nav:focus-visible{outline:3px solid #c8ff3d;outline-offset:3px}
@media(prefers-reduced-motion:reduce){.customer-account-dialog[open],.customer-account-dialog[open] .ca-banner .ca-logo,.customer-account-dialog[open] .ca-content{animation:none!important}.customer-account-dialog *{transition:none!important}}
</style>`;

function accountClient(){
 const $=id=>document.getElementById(id);
 const installed=()=>window.matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
 if(!installed())return;
 const dialog=$("customer-account-dialog"),launch=$("customer-account-launch"),feedback=$("ca-feedback");
 if(!dialog||!launch)return;
 let profile=null,config={google:false,apple:false},lastFocus=null;
 const message=t=>{feedback.textContent=t||""};
 const once=()=>{try{return sessionStorage.getItem("santino-account-dismissed")==="1"}catch{return false}};
 const dismiss=()=>{try{sessionStorage.setItem("santino-account-dismissed","1")}catch{}};
 function render(){
  $("ca-providers").hidden=!!profile;$("ca-profile").hidden=!profile;
  $("ca-title").textContent=profile?"Tu perfil":"Tu cuenta";
  $("ca-intro").textContent=profile?"Tus datos guardados para reservar más rápido.":"Entrá a Santino’s y guardá tus datos para tu próximo turno.";
  $("ca-guest").textContent=profile?"Volver a la app":"Seguir sin cuenta";
  if(profile){$("ca-name").value=profile.name||"";$("ca-email").value=profile.email||"";}
 }
 function open(){
  if(dialog.open)return;
  lastFocus=document.activeElement;
  if(dialog.showModal)dialog.showModal();else dialog.setAttribute("open","");
 }
 function close(){
  dismiss();if(dialog.close)dialog.close();else dialog.removeAttribute("open");
  try{lastFocus?.focus()}catch{}
 }
 $("ca-close").addEventListener("click",close);
 $("ca-guest").addEventListener("click",close);
 dialog.addEventListener("cancel",dismiss);
 launch.addEventListener("click",()=>{message("");render();open()});
 const nav=document.querySelector(".app-nav");
 if(nav){
  const b=document.createElement("button");b.type="button";b.className="customer-account-nav";
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg><span>Cuenta</span>';
  b.addEventListener("click",()=>{message("");render();open()});nav.append(b);
 }
 for(const provider of ["google","apple"]){
  $("ca-"+provider).addEventListener("click",()=>{
   if(!config[provider]){message("Este acceso todavía no está habilitado. Podés reservar sin cuenta.");return;}
   location.assign("/auth/customer/"+provider+"/start");
  });
 }
 function fillBooking(p){
  const n=$("campo-nombre"),e=$("mp-email");
  if(n&&!n.value)n.value=p.name||"";
  if(e&&!e.value)e.value=p.email||"";
 }
 $("ca-profile").addEventListener("submit",async event=>{
  event.preventDefault();message("Guardando…");
  try{
   const r=await fetch("/api/customer/profile",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:$("ca-name").value})});
   const data=await r.json();if(!r.ok||!data.profile)throw Error();
   const old=profile?.name;profile=data.profile;
   if($("campo-nombre")?.value===old)$("campo-nombre").value=profile.name;
   render();message("Nombre guardado.");
  }catch{message("No pudimos guardar el nombre. Probá nuevamente.");}
 });
 $("ca-logout").addEventListener("click",async()=>{
  try{
   const r=await fetch("/api/customer/logout",{method:"POST"});if(!r.ok)throw Error();
   if($("campo-nombre")?.value===profile?.name)$("campo-nombre").value="";
   if($("mp-email")?.value===profile?.email)$("mp-email").value="";
   profile=null;render();close();
  }catch{message("No pudimos cerrar la sesión. Probá nuevamente.");}
 });
 async function init(){
  const url=new URL(location.href),result=url.searchParams.get("cuenta");
  if(result){url.searchParams.delete("cuenta");history.replaceState(null,"",url.pathname+url.search+url.hash);}
  try{
   const [c,p]=await Promise.all([fetch("/api/customer/config").then(r=>r.json()),fetch("/api/customer/profile").then(r=>r.json())]);
   config=c;profile=p.profile||null;render();
   if(profile)fillBooking(profile);
  }catch{render();}
  if(result==="error"){message("No pudimos iniciar sesión. Volvé a intentarlo.");open();}
  else if(result==="no-disponible"){message("Ese acceso todavía no está habilitado.");open();}
  else if(result==="ok"&&profile){message("Sesión iniciada.");open();}
  else if(!profile&&!once())open();
 }
 init();
}

const markup=`<button id="customer-account-launch" class="customer-account-launch" type="button">Mi cuenta</button>
<dialog id="customer-account-dialog" class="customer-account-dialog" aria-labelledby="ca-title" aria-describedby="ca-intro">
 <div class="ca-banner">
  <img class="ca-logo" src="/assets/logo.jpg" alt="Santino’s Barbería" width="62" height="62">
  <button class="ca-close" id="ca-close" type="button" aria-label="Cerrar">×</button>
  <span class="ca-kicker">Santino’s · Acceso personal</span>
  <h2 id="ca-title">Tu cuenta</h2>
  <p id="ca-intro">Entrá a Santino’s y guardá tus datos para tu próximo turno.</p>
 </div>
 <div class="ca-content">
  <div id="ca-providers">
   <button type="button" class="ca-provider" id="ca-google"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2.1H12v4h5.4a4.6 4.6 0 0 1-2 3v2.6h3.3c1.9-1.8 2.9-4.3 2.9-7.5z"/><path fill="#34A853" d="M12 22c2.7 0 5-.9 6.7-2.4l-3.3-2.6c-.9.6-2.1 1-3.4 1-2.6 0-4.8-1.8-5.6-4.2H3v2.7A10 10 0 0 0 12 22z"/><path fill="#FBBC05" d="M6.4 13.8a6 6 0 0 1 0-3.6V7.5H3a10 10 0 0 0 0 9l3.4-2.7z"/><path fill="#EA4335" d="M12 6c1.5 0 2.8.5 3.9 1.5l2.9-2.9A9.7 9.7 0 0 0 12 2a10 10 0 0 0-9 5.5l3.4 2.7C7.2 7.8 9.4 6 12 6z"/></svg>Continuar con Google</button>
   <button type="button" class="ca-provider apple" id="ca-apple"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.1 12.5c0-2 1.7-3.1 1.8-3.2-1-1.5-2.6-1.7-3.1-1.8-1.3-.1-2.6.8-3.3.8-.7 0-1.8-.8-2.9-.8-1.5 0-2.9.9-3.7 2.2-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.3 2.9 2.2 1.1 0 1.5-.7 2.9-.7 1.3 0 1.7.7 2.9.7 1.2 0 2-1.1 2.8-2.2.9-1.3 1.3-2.6 1.3-2.7-.1 0-2.8-1.1-2.8-4zm-2.2-6.4c.6-.8 1.1-1.9 1-3-.9 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1 .1 2.1-.6 2.8-1.4z"/></svg>Continuar con Apple</button>
   <p class="ca-privacy">Tu cuenta es opcional. Podés reservar sin iniciar sesión.</p>
  </div>
  <form id="ca-profile" class="ca-profile" hidden>
   <label>Nombre<input id="ca-name" maxlength="70" autocomplete="given-name" required></label>
   <label>Correo verificado<input id="ca-email" type="email" readonly></label>
   <button type="submit" class="ca-action">Guardar nombre</button>
   <button type="button" class="ca-guest" id="ca-logout">Cerrar sesión</button>
  </form>
  <p id="ca-feedback" class="ca-feedback" role="status" aria-live="polite"></p>
  <button type="button" class="ca-guest" id="ca-guest">Seguir sin cuenta</button>
 </div>
</dialog>`;

export function customerAccountUI(html){
 if(typeof html!=="string"||html.includes('id="customer-account-dialog"'))return html;
 // Do not persist customer names in shared browser storage.
 html=html.replace(/^try\{const g=localStorage\.getItem\('santinos-nombre'\);[^\n]*\n/m,"")
  .replace(/^nombre\.addEventListener\('change',\(\)=>\{try\{localStorage\.setItem\('santinos-nombre'[^\n]*\n/m,"");
 const launch='<button id="customer-account-launch" class="customer-account-launch" type="button">Mi cuenta</button>';
 html=html.replace('<header class="hero" id="portada">','<header class="hero" id="portada">'+launch);
 const script=`<script id="customer-account-script">(() => {const __name=fn=>fn; (${accountClient.toString()})();})();</script>`;
 return html.replace(/<\/head>/i,style+"</head>").replace(/<\/body>/i,markup+script+"</body>");
}
