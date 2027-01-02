// Progressive enhancement only: booking and payment remain server-authoritative.
const VERSION = "santinos-client-app-v2";
const OFFLINE = "/app-offline";
const STATIC = [OFFLINE, "/app-icons/apple-touch-icon.png", "/app-icons/icon-192.png", "/app-icons/icon-512.png"];

export const appShortcuts = [
  {name:"Reservar turno", short_name:"Turno", url:"/#reservar"},
  {name:"Ver servicios", short_name:"Cortes", url:"/#servicios"},
  {name:"Ubicación y horarios", short_name:"Ubicación", url:"/#ubicacion"}
];

function serviceWorker(version, files) {
  self.addEventListener("install", event => {
    event.waitUntil(caches.open(version).then(cache => cache.addAll(files)).then(() => self.skipWaiting()));
  });
  self.addEventListener("activate", event => {
    event.waitUntil(caches.keys().then(keys => Promise.all(keys
      .filter(key => key.startsWith("santinos-client-app-") && key !== version)
      .map(key => caches.delete(key)))).then(() => self.clients.claim()));
  });
  self.addEventListener("message", event => {
    if (event.data === "ACTIVATE_UPDATE") self.skipWaiting();
  });
  self.addEventListener("fetch", event => {
    const request = event.request;
    const url = new URL(request.url);
    if (request.method !== "GET" || url.origin !== self.location.origin) return;
    // Never cache API responses, booking data, checkout, or authenticated pages.
    if (request.mode === "navigate" && ["/", "/clientes"].includes(url.pathname)) {
      event.respondWith(fetch(request).catch(() => caches.open(version)
        .then(cache => cache.match(files[0])).then(response => response || Response.error())));
      return;
    }
    if (!url.search && files.includes(url.pathname)) {
      event.respondWith(caches.open(version).then(async cache =>
        (await cache.match(request)) || fetch(request)));
    }
  });
}

const offlinePage = `<!doctype html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Santino’s · Sin conexión</title><style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;min-height:100dvh;display:grid;place-items:center;background:#e1e5e6;color:#182013;font:17px/1.5 system-ui,sans-serif;padding:24px}
main{max-width:390px;text-align:center}img{width:78px;height:78px;border-radius:18px}h1{font-size:1.7rem;line-height:1.2}a{display:inline-block;background:#c8ff3d;border:2px solid #182013;border-radius:14px;color:#182013;font-weight:700;padding:12px 24px;text-decoration:none}a:focus-visible{outline:3px solid #466500;outline-offset:4px}
</style></head><body><main><img src="/app-icons/icon-192.png" alt="Santino’s"><h1>Estás sin conexión</h1>
<p>Para consultar horarios y reservar necesitás internet. Cuando vuelva la conexión, reintentá.</p>
<a href="/">Reintentar</a></main></body></html>`;

export function serveClientAppAsset(path, method) {
  if (!["/app-sw.js", OFFLINE].includes(path)) return null;
  if (!["GET","HEAD"].includes(method)) return new Response(null,{status:405,headers:{Allow:"GET, HEAD"}});
  const sw = path === "/app-sw.js";
  // Workers' bundler may add __name calls inside functions serialized with
  // toString(). Supply that helper in the *receiving* script as well.
  const body = sw ? `const __name = fn => fn;
(${serviceWorker.toString()})(${JSON.stringify(VERSION)},${JSON.stringify(STATIC)});` : offlinePage;
  return new Response(method === "HEAD" ? null : body, {headers:{
    "Content-Type":sw?"application/javascript; charset=utf-8":"text/html; charset=utf-8",
    "Cache-Control":sw?"no-cache":"public, max-age=3600",
    "X-Content-Type-Options":"nosniff",
    "Content-Security-Policy":"default-src 'self'; style-src 'unsafe-inline'; img-src 'self'; frame-ancestors 'none'; base-uri 'none'"
  }});
}

const style = `<style id="santino-app-style">
:root{--app-accent:#c8ff3d;--app-ink:#182013;--app-surface:#e5e8ea;--app-line:#b7bfc2;--app-nav-height:60px}
html[data-santino-theme="dark"]{--app-surface:#211f19;--app-line:#55513e;--app-ink:#f6f3e9}
.app-tools,.app-dialog,.app-progress,.app-connection,.app-update,.app-nav{font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:var(--app-ink)}
.app-tools{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:20px auto 8px;padding:10px 0;border-top:1px solid var(--app-line);background:transparent;max-width:1100px;width:calc(100% - 32px)}
.app-tools strong{margin-right:auto;font-size:14px;font-weight:600;opacity:.85}
.app-tools button,.app-dialog button,.app-update button,.app-next{font:650 15px/1.3 system-ui,sans-serif;min-height:44px;border:1px solid var(--app-line);border-radius:12px;padding:9px 14px;color:var(--app-ink);background:var(--app-surface);cursor:pointer;touch-action:manipulation}
.app-tools button{background:transparent;font-size:14px;padding:8px 12px;border-radius:10px}.app-next{background:var(--app-accent);color:#182013;border:1px solid #5d751c}
:is(.app-tools,.app-dialog,.app-update,.app-nav,.app-progress) :focus-visible,.app-next:focus-visible{outline:3px solid #668b16;outline-offset:3px}
.app-dialog{position:fixed;inset:0;margin:auto;max-width:min(420px,calc(100% - 28px));width:100%;max-height:85dvh;overflow:auto;border:1px solid var(--app-line);border-radius:22px;background:var(--app-surface);padding:22px;box-shadow:0 15px 50px #0004}
.app-dialog::backdrop{background:#10150c88}.app-dialog h2{font:750 22px/1.2 system-ui,sans-serif;margin:0 0 12px}.app-dialog ol{padding-left:22px}.app-dialog li{margin:8px 0}.app-dialog button{width:100%}
.app-connection,.app-update{padding:10px 14px;border:1px solid #a67821;border-radius:12px;background:#fff0d0;color:#583b08;font-size:14px;line-height:1.4}
.app-connection{position:fixed;top:calc(env(safe-area-inset-top,0px) + 8px);left:12px;right:12px;z-index:1000;box-shadow:0 4px 15px #0002}
.app-update{margin:10px 0;display:flex;align-items:center;justify-content:space-between;gap:8px}.app-update button{background:#c8ff3d;color:#182013;white-space:nowrap}
.app-progress{margin:0 0 14px;padding:12px 14px;border:1px solid var(--app-line);border-radius:14px;background:var(--app-surface)}
.app-progress-label{display:flex;justify-content:space-between;gap:8px;font-size:14px;font-weight:650}
.app-progress-track{height:6px;overflow:hidden;border-radius:20px;background:#89918755;margin-top:9px}
.app-progress-fill{height:100%;background:#759b15;border-radius:inherit;transition:width .2s ease}
.app-next{margin:0 0 12px;width:100%;text-align:center}
.app-nav{position:fixed;bottom:0;left:0;right:0;z-index:45;display:none;grid-template-columns:repeat(4,1fr);min-height:calc(var(--app-nav-height) + env(safe-area-inset-bottom,0px));padding:4px max(8px,env(safe-area-inset-left,0px)) calc(4px + env(safe-area-inset-bottom,0px)) max(8px,env(safe-area-inset-right,0px));background:var(--app-surface);border-top:1px solid var(--app-line)}
.app-nav a{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:48px;border-radius:12px;color:inherit;text-decoration:none;font-size:11px;font-weight:650}
.app-nav a[aria-current="location"]{background:#c8ff3d;color:#182013}.app-nav svg{width:21px;height:21px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
body.app-standalone .app-nav{display:grid}
body.app-standalone .fixed-bottom-bar{bottom:calc(var(--app-nav-height) + env(safe-area-inset-bottom,0px));padding-bottom:8px}
body.app-standalone{padding-bottom:calc(var(--bottom-bar-h) + var(--app-nav-height) + env(safe-area-inset-bottom,0px) + 20px)}
body.app-standalone #arriba{bottom:calc(var(--bottom-bar-h) + var(--app-nav-height) + env(safe-area-inset-bottom,0px) + 16px)}
body.is-keyboard-cramped .app-nav,body.is-viewing-mp .app-nav{display:none}
body.is-keyboard-cramped.app-standalone .fixed-bottom-bar{bottom:0}
.app-skip{position:fixed;left:12px;top:calc(env(safe-area-inset-top,0px) + 8px);z-index:1100;transform:translateY(-180%);padding:12px;background:#c8ff3d;color:#182013;border:2px solid #182013;border-radius:10px;font:700 16px system-ui}
.app-skip:focus{transform:none}
.app-tools button:active,.app-nav a:active,.app-next:active{transform:scale(.97)}
@media(pointer:coarse){.app-tools button,.app-next,.app-nav a{min-height:48px}}
.app-tools [hidden],.app-dialog [hidden],.app-connection[hidden],.app-update[hidden],.app-nav[hidden]{display:none!important}
@media(max-width:400px){.app-tools{gap:6px}.app-tools strong{flex-basis:100%}.app-tools button{padding:8px 12px}}
@media(prefers-reduced-motion:reduce){.app-progress-fill{transition:none!important}}
</style>`;

function enhanceApp() {
  const $ = id => document.getElementById(id);
  const body = document.body;
  if (!body || !$("reservar")) return;
  const media = window.matchMedia("(display-mode: standalone)");
  const standalone = () => media.matches || navigator.standalone === true;
  const updateMode = () => body.classList.toggle("app-standalone", standalone());
  updateMode();
  media.addEventListener?.("change", updateMode);
  const tools = document.createElement("div");
  tools.className = "app-tools";
  tools.innerHTML = '<strong>Santino’s en tu celular</strong><button type="button" id="app-install">Instalar app</button><button type="button" id="app-share">Compartir</button>';
  // Keep optional install/share actions near the end, before location.
  const locationSection = $("ubicacion");
  const footer = document.querySelector("footer");
  if (locationSection) locationSection.insertAdjacentElement("beforebegin",tools);
  else if (footer) footer.insertAdjacentElement("beforebegin",tools);
  else body.append(tools);
  const dialog = document.createElement("dialog");
  dialog.className = "app-dialog";
  dialog.setAttribute("aria-labelledby","app-dialog-title");
  dialog.innerHTML = '<h2 id="app-dialog-title">Agregar a inicio</h2><p id="app-dialog-text"></p><ol id="app-dialog-steps"></ol><button type="button" id="app-dialog-close">Listo</button>';
  body.append(dialog);
  let installPrompt = null;
  const install = $("app-install");
  const refreshInstall = () => { install.hidden = standalone(); };
  refreshInstall();
  media.addEventListener?.("change",refreshInstall);
  window.addEventListener("beforeinstallprompt",event => {
    event.preventDefault(); installPrompt=event; refreshInstall();
  });
  window.addEventListener("appinstalled",() => {installPrompt=null;install.hidden=true;});
  function showDialog(title,text,steps) {
    $("app-dialog-title").textContent=title;
    $("app-dialog-text").textContent=text;
    const list=$("app-dialog-steps"); list.replaceChildren();
    for(const step of steps){const li=document.createElement("li");li.textContent=step;list.append(li);}
    if(typeof dialog.showModal==="function") dialog.showModal();
    else {dialog.setAttribute("open","");}
  }
  $("app-dialog-close").addEventListener("click",()=>{if(dialog.close)dialog.close();else dialog.removeAttribute("open");});
  install.addEventListener("click",async()=>{
    if(installPrompt){
      const prompt=installPrompt; installPrompt=null;
      try{await prompt.prompt();await prompt.userChoice;}catch{}
      return;
    }
    const ios=/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
    showDialog("Agregar a inicio",ios?"En iPhone o iPad:":"Si tu navegador lo permite:",ios?
      ["Abrí Compartir en Safari o en el menú del navegador.","Elegí Agregar a inicio.","Dejá activado Abrir como app web y tocá Agregar."]:
      ["Abrí el menú del navegador.","Elegí Instalar aplicación o Agregar a pantalla de inicio.","Confirmá la instalación."]);
  });
  $("app-share").addEventListener("click",async()=>{
    const url=location.origin+"/";
    if(navigator.share){
      try{await navigator.share({title:"Santino’s Barbería",url});return;}catch(e){if(e?.name==="AbortError")return;}
    }
    try{await navigator.clipboard.writeText(url);announce("Enlace copiado.");}
    catch{showDialog("Compartir web",url,["Copiá la dirección desde la barra del navegador."]);}
  });
  const notice=document.createElement("div");
  notice.className="app-connection";notice.setAttribute("role","status");notice.hidden=true;body.append(notice);
  let noticeTimer;
  function announce(message,temporary=true){
    clearTimeout(noticeTimer);notice.textContent=message;notice.hidden=false;
    if(temporary)noticeTimer=setTimeout(()=>{notice.hidden=true;},3500);
  }
  function connection(){
    if(navigator.onLine===false)announce("Sin conexión. Necesitás internet para confirmar un turno.",false);
    else if(!notice.hidden)announce("Conexión recuperada.");
  }
  window.addEventListener("offline",connection);window.addEventListener("online",connection);connection();

  const icons={
    portada:'<path d="m3 10 9-7 9 7v10h-6v-6H9v6H3z"/>',
    servicios:'<path d="M4 6h16M4 12h16M4 18h16"/>',
    reservar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/>',
    ubicacion:'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>'
  };
  const labels={portada:"Inicio",servicios:"Cortes",reservar:"Turno",ubicacion:"Ubicación"};
  const nav=document.createElement("nav");nav.className="app-nav";nav.setAttribute("aria-label","Navegación de la app");
  const sections=Object.keys(labels).filter(id=>$(id));
  nav.innerHTML=sections.map(id=>`<a href="#${id}" data-section="${id}"><svg viewBox="0 0 24 24" aria-hidden="true">${icons[id]}</svg><span>${labels[id]}</span></a>`).join("");
  body.append(nav);
  const links=[...nav.querySelectorAll("a")];
  function active(id){for(const a of links){if(a.dataset.section===id)a.setAttribute("aria-current","location");else a.removeAttribute("aria-current");}}
  let pending=false;
  function updateSection(){
    pending=false;let current=sections[0];
    for(const id of sections){if($(id).getBoundingClientRect().top<=window.innerHeight*.32)current=id;}
    active(current);
  }
  window.addEventListener("scroll",()=>{if(!pending){pending=true;requestAnimationFrame(updateSection);}},{passive:true});
  window.addEventListener("resize",updateSection);updateSection();
  for(const a of links)a.addEventListener("click",()=>active(a.dataset.section));

  const skip=document.createElement("a");skip.className="app-skip";skip.href="#reservar";skip.textContent="Saltar a la reserva";body.prepend(skip);
  const form=$("form-reserva");
  if(form){
    const progress=document.createElement("div");progress.className="app-progress";
    progress.innerHTML='<div class="app-progress-label"><span>Tu reserva</span><span id="app-progress-text" aria-live="polite"></span></div><div class="app-progress-track" role="progressbar" aria-label="Datos de reserva" aria-valuemin="0" aria-valuemax="5"><div class="app-progress-fill"></div></div>';
    form.prepend(progress);
    const next=document.createElement("button");next.type="button";next.className="app-next";next.textContent="Ir al siguiente paso";
    progress.insertAdjacentElement("afterend",next);
    const steps=()=>[
      [!!document.querySelector(".service-choice:checked"),document.querySelector("#servicios"),"Elegí un servicio"],
      [!!$("campo-barbero")?.value,$("campo-barbero"),"Elegí un barbero"],
      [!!$("campo-dia")?.value,$("campo-dia"),"Elegí un día"],
      [!!document.querySelector(".slot-btn[aria-checked=true]"),$("contenedor-horas"),"Elegí una hora"],
      [!!$("campo-nombre")?.value.trim()&&!!$("mp-email")?.value.trim(),!$("campo-nombre")?.value.trim() ? $("campo-nombre") : $("mp-email"),"Completá tus datos"]
    ];
    function sync(){
      const s=steps(),count=s.filter(x=>x[0]).length;
      const label=count+" de 5";
      if($("app-progress-text").textContent!==label)$("app-progress-text").textContent=label;
      progress.querySelector("[role=progressbar]").setAttribute("aria-valuenow",String(count));
      progress.querySelector(".app-progress-fill").style.width=count*20+"%";
      next.hidden=count===5;
      next.textContent=s.find(x=>!x[0])?.[2] || "Datos completos";
    }
    next.addEventListener("click",()=>{
      const target=steps().find(x=>!x[0])?.[1];
      if(!target)return;
      const reduce=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target.scrollIntoView({behavior:reduce?"auto":"smooth",block:"center"});
      if(target.matches("input,select"))try{target.focus({preventScroll:true});}catch{}
    });
    // Do not queue or replay booking submissions while offline.
    form.addEventListener("submit",event=>{
      if(navigator.onLine===false){event.preventDefault();event.stopImmediatePropagation();connection();}
    },true);
    form.addEventListener("input",sync);form.addEventListener("change",sync);
    document.addEventListener("click",event=>{if(event.target.closest(".service-choice,.visual-service-card,.slot-btn,.barber-card"))requestAnimationFrame(sync);});
    const hours=$("contenedor-horas");
    if(hours&&window.MutationObserver)new MutationObserver(sync).observe(hours,{childList:true,subtree:true,attributes:true,attributeFilter:["aria-checked"]});
    // Arrow keys work on the custom time-slot radio group without changing
    // the existing click handler or making a booking.
    hours?.addEventListener("keydown",event=>{
      if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","End"].includes(event.key))return;
      const buttons=[...hours.querySelectorAll(".slot-btn:not(:disabled)")];
      const index=buttons.indexOf(event.target);
      if(index<0||!buttons.length)return;
      event.preventDefault();
      const delta=["ArrowLeft","ArrowUp"].includes(event.key)?-1:1;
      const target=event.key==="Home"?0:event.key==="End"?buttons.length-1:(index+delta+buttons.length)%buttons.length;
      buttons[target].focus();buttons[target].click();
    });
    sync();
  }
  if("serviceWorker" in navigator && window.isSecureContext){
    navigator.serviceWorker.register("/app-sw.js", {updateViaCache:"none"}).then(reg=>{
      // Check on reopening without reloading a booking in progress.
      let lastUpdate=Date.now();
      document.addEventListener("visibilitychange",()=>{
        if(!document.hidden&&Date.now()-lastUpdate>60000){lastUpdate=Date.now();reg.update().catch(()=>{});}
      });
      function update(){
        if(!reg.waiting||!navigator.serviceWorker.controller||$("app-update"))return;
        const box=document.createElement("div");box.id="app-update";box.className="app-update";
        box.innerHTML='<span>Hay una versión nueva de la app.</span><button type="button">Actualizar</button>';
        tools.insertAdjacentElement("afterend",box);
        box.querySelector("button").addEventListener("click",()=>{
          if((document.activeElement?.matches("input,textarea,select") || $("campo-nombre")?.value || $("mp-email")?.value) &&
            !window.confirm("¿Actualizar? Se pueden perder los datos que estás escribiendo."))return;
          const waiting=reg.waiting;if(!waiting){box.remove();return;}
          navigator.serviceWorker.addEventListener("controllerchange",()=>location.reload(),{once:true});
          waiting.postMessage("ACTIVATE_UPDATE");
        });
      }
      update();reg.addEventListener("updatefound",()=>{
        const worker=reg.installing;worker?.addEventListener("statechange",()=>{if(worker.state==="installed")update();});
      });
    }).catch(()=>{});
  }
}

export function clientAppUI(html) {
  const script = `<script id="santino-app-script">(() => {const __name = fn => fn; (${enhanceApp.toString()})();})();</script>`;
  const meta = '<meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Santino’s">';
  return html.replace(/<\/head>/i,style+meta+"</head>").replace(/<\/body>/i,script+"</body>");
}
