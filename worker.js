import {oldStatusVisibilityUI} from "./old-status-visibility.js";
import {retireClassicUI} from "./retire-classic.js";
import {personalizedCutUI} from "./personalized-cut.js";
import {compactHeroUI} from "./hero-compact.js";
import {clientAppUI} from "./client-app.js";
import {cashSwitchUI} from "./cash-switch.js";
import html from "./clientes-horarios.html";
import reviewsHTML from "./client-reviews.html";
import {serve} from "./routing.js";
import {prioritizeCatalog} from "./catalog-order.js";
import {useBookingMessage} from "./booking-message.js";
import {fastPaymentUX} from "./payment-ux.js";
import {reduceClientLoad} from "./client-load.js";
import {readableUI} from "./readable-ui.js";
import {paymentRedirectUI} from "./payment-redirect.js";
import {holidayClientUI} from "./holiday-client.js";
import {cancelledNoticeUI} from "./cancelled-notice.js";
import {repeatBookingUI} from "./repeat-booking.js";
import {statusNavigationUI} from "./status-navigation.js";
import {privateHistoryUI} from "./private-history.js";
import {customerThemeUI} from "./theme.js";

// The customer site is direct booking. Remove the legacy stylist's entire
// section and its independent client script/styles before serving the page.
// The guided tour is no longer injected.
export function removeCustomerAssistant(page) {
  return page
    .replace(/<style id="santino-ai(?:87)?-style">[\s\S]*?<\/style>/g, "")
    .replace(/<section class="sai" id="santino-ai"(?=\s|>)[^>]*>[\s\S]*?<\/section>/g, "")
    .replace(/<script id="santino-ai-js">[\s\S]*?<\/script>/g, "");
}

const baseCustomerPage=customerThemeUI(privateHistoryUI(statusNavigationUI(repeatBookingUI(cancelledNoticeUI(holidayClientUI(paymentRedirectUI(readableUI(prioritizeCatalog(useBookingMessage(reduceClientLoad(fastPaymentUX(removeCustomerAssistant(html))))).replace("</main>",reviewsHTML+"</main>")))))))));
// Defer the small hero enhancement until the first page request. Avoid// another full-document transformation during Workers startup validation.
const customerPage=oldStatusVisibilityUI(retireClassicUI(personalizedCutUI(phoneLinksUI(sidebarOptionsUI(clientAppUI(cashSwitchUI(baseCustomerPage)))))).replace("a cargo de Santino y su equipo.","a cargo del equipo de Santino’s."));

let compactCustomerPage;
export default {fetch(req,env){
  // Prevent the old customer AI endpoint from creating new requests.
  if(new URL(req.url).pathname === "/api/ai")
    return Response.json({error:"Esta función no está disponible."},{status:404,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
  const path=new URL(req.url).pathname;
  if((req.method==="GET"||req.method==="HEAD")&&(path==="/"||path==="/clientes")){
    compactCustomerPage ||= compactHeroUI(customerPage);
    return serve(req,env,"client",compactCustomerPage);
  }
  return serve(req,env,"client",customerPage);
}};


// Customer options drawer: opinions first, device history second.
function sidebarClient(){
 const d=document.getElementById("santino-options"),o=document.getElementById("santino-options-open");
 if(!d||!o)return;
 const buttons=[...d.querySelectorAll("[data-option]")],panels=[...d.querySelectorAll("[data-panel]")];
 const historyBox=document.getElementById("mp-history"),empty=document.getElementById("santino-history-empty");
 function refresh(){if(empty)empty.hidden=!!historyBox&&!historyBox.hidden;}
 function show(key){
  for(const b of buttons)b.setAttribute("aria-pressed",String(b.dataset.option===key));
  for(const p of panels)p.hidden=p.dataset.panel!==key;
  if(key==="reservas")refresh();
 }
 if(historyBox)new MutationObserver(refresh).observe(historyBox,{attributes:true,attributeFilter:["hidden"]});
 function open(key=null){show(key);if(!d.open){if(typeof d.showModal==="function")d.showModal();else d.setAttribute("open","");}}
 function close(){if(d.close)d.close();else d.removeAttribute("open");}
 o.addEventListener("click",()=>open());
 for(const b of buttons)b.addEventListener("click",()=>show(b.dataset.option));
 document.getElementById("santino-options-close").addEventListener("click",close);
 d.addEventListener("click",e=>{if(e.target===d)close();});
 d.addEventListener("close",()=>{
  if(d.open)return;
  const box=document.getElementById("mp-history-listbox");if(box)box.open=false;
  window.dispatchEvent(new Event("santino-options-closed"));show(null);o.focus({preventScroll:true});
 });
 document.getElementById("mp-history-new")?.addEventListener("click",close,{capture:true});
 document.getElementById("santino-options-book").addEventListener("click",()=>{close();document.getElementById("reservar")?.scrollIntoView({behavior:"smooth"});});
 function fromHash(){
  if(location.hash==="#opiniones"||location.hash.startsWith("#opinar=")){
   const token=location.hash.startsWith("#opinar=")?location.hash.slice(8):"";
   open("opiniones");
   if(/^[a-f0-9]{64}$/.test(token)){
    const input=document.getElementById("rv-code"),go=document.getElementById("rv-continue");
    if(input&&go&&document.getElementById("rv-form")?.hidden){input.value=token;go.click();try{history.replaceState(history.state,"",location.pathname+location.search);}catch{}}
   }
  }else if(location.hash==="#mp-history")open("reservas");
 }
 document.addEventListener("click",e=>{const a=e.target.closest?.('a[href="#opiniones"],a[href="#mp-history"]');if(a){e.preventDefault();open(a.hash==="#opiniones"?"opiniones":"reservas");}});
 window.addEventListener("hashchange",fromHash);fromHash();
}
function sidebarOptionsUI(html){
 if(typeof html!=="string"||html.includes('id="santino-options"'))return html;
 const hist=html.match(/<section id="mp-history"(?=\s|>)[\s\S]*?<\/section>/);
 const reviews=html.match(/<section id="opiniones"(?=\s|>)[\s\S]*?<\/section>/);
 if(!hist||!reviews)return html;
 let out=html.replace(reviews[0],"<!-- Opiniones: en opciones laterales -->");
 const drawer='<button type="button" id="santino-options-open" aria-haspopup="dialog" aria-controls="santino-options">Opciones</button>'+
 '<dialog id="santino-options" aria-labelledby="santino-options-title"><div class="so-head"><strong id="santino-options-title">Opciones</strong><button type="button" id="santino-options-close" aria-label="Cerrar opciones">Cerrar ✕</button></div>'+
 '<nav aria-label="Opciones de clientes"><button type="button" data-option="opiniones" aria-pressed="false">Opiniones</button><button type="button" data-option="reservas" aria-pressed="false">Mis reservas</button></nav>'+
 '<div data-panel="opiniones" hidden>'+reviews[0]+'</div><div data-panel="reservas" hidden>'+hist[0]+'<div id="santino-history-empty" hidden><p>Todavía no tenés reservas guardadas en este dispositivo.</p><button type="button" id="santino-options-book">Reservar turno</button></div></div></dialog>'+
 '<script id="santino-options-js">(()=>{const __name=fn=>fn;('+sidebarClient.toString()+')();})();</script>';
 out=out.replace(hist[0],()=>drawer);
 out=out.replace('        irA(mpEl("mp-history"));','        mpEl("mp-history-detail").scrollIntoView?.({block:"nearest"});');
 out=out.replace('      mpEl("mp-private-clear").addEventListener("click",privateClearDevice);',
 '      window.addEventListener("santino-options-closed",()=>{mpHistoryViewEpoch++;const detail=mpEl("mp-history-detail");detail.hidden=true;detail.replaceChildren();mpHistoryRender();});\n      mpEl("mp-private-clear").addEventListener("click",privateClearDevice);');
 const css='<style id="santino-options-style">'+
 '#santino-options-open{position:fixed;right:0;top:42%;z-index:43;writing-mode:vertical-rl;border:1px solid #9bb741;border-right:0;border-radius:12px 0 0 12px;background:#c8ff3d;color:#182013;padding:12px 8px;font:700 13px system-ui,sans-serif;cursor:pointer;box-shadow:0 3px 14px #0003}'+
 '#santino-options{position:fixed;inset:0 0 0 auto;margin:0;width:min(440px,94vw);max-width:none;height:100%;height:100dvh;max-height:none;border:0;border-left:1px solid #65724c;padding:calc(16px + env(safe-area-inset-top,0px)) 16px calc(20px + env(safe-area-inset-bottom,0px));background:#181a13;color:#f5f2eb;overflow:auto;overscroll-behavior:contain;font-family:system-ui,sans-serif;box-shadow:-8px 0 32px #0004}'+
 '#santino-options::backdrop{background:#10150b88}#santino-options [hidden]{display:none!important}#santino-options .so-head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:16px}'+
 '#santino-options button{font:700 .95rem system-ui,sans-serif;min-height:44px;border:1px solid #63704f;border-radius:10px;background:#262b1e;color:#f5f2eb;padding:10px 13px;cursor:pointer}'+
 '#santino-options nav{display:grid;gap:8px}#santino-options nav button{text-align:left}#santino-options nav button[aria-pressed="true"],#santino-options #santino-options-book{background:#c8ff3d;color:#182013;border-color:#a4c633}'+
 '#santino-options :focus-visible,#santino-options-open:focus-visible{outline:3px solid #95b921;outline-offset:3px}#santino-options #opiniones,#santino-options #mp-history{margin:18px 0 0;scroll-margin:0}'+
 'html[data-santino-theme="light"] #santino-options{background:#e5e8ea;color:#182013;border-color:#b7bfc2}html[data-santino-theme="light"] #santino-options button{background:#dfe3e5;color:#182013;border-color:#aeb7ba}html[data-santino-theme="light"] #santino-options nav button[aria-pressed="true"]{background:#c8ff3d;border-color:#91aa35}body.is-keyboard-cramped #santino-options-open,body.is-viewing-mp #santino-options-open{display:none}</style>';
 return out.replace(/<\/head>/i,css+"</head>");
}


// Accessible blue links for the public booking number and footer.
export function phoneLinksUI(page){
 if(typeof page!=="string"||page.includes('id="santino-phone-style"'))return page;
 const link='<a class="santino-phone-link" href="https://wa.me/5493416806705" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp de turnos en Rosario: +54 9 341 680-6705">+54 9 341 680-6705</a>';
 const linked=page
  .replaceAll("WhatsApp de turnos en Rosario: +54 9 341 680-6705",()=> "WhatsApp de turnos en Rosario: "+link)
  .replaceAll("Turnos al +54 9 341 680-6705",()=> "Turnos al "+link);
 const css='<style id="santino-phone-style">'+
 ' .santino-phone-link, a[href^="tel:"]{color:#8fc6ff!important;text-decoration:underline!important;text-underline-offset:3px;font-weight:700}'+
 ' html[data-santino-theme="light"] .santino-phone-link,html[data-santino-theme="light"] a[href^="tel:"]{color:#0645ad!important}'+
 ' .santino-phone-link:visited,a[href^="tel:"]:visited{color:#8fc6ff!important}'+
 ' html[data-santino-theme="light"] .santino-phone-link:visited,html[data-santino-theme="light"] a[href^="tel:"]:visited{color:#0645ad!important}'+
 ' .santino-phone-link:focus-visible,a[href^="tel:"]:focus-visible{outline:2px solid currentColor;outline-offset:3px}'+
 ' </style>';
 return linked.replace(/<\/head>/i,()=>css+"</head>");
}
