// A new appointment is a fresh selection; confirmed lookup tokens are retained in
// a small device-local list. Previous appointments use read-only status queries.
// No booking/payment/cancellation endpoints are changed or called by reset/history.
export function repeatBookingUI(html){
 if(typeof html!=="string"||html.includes('id="santino-repeat-booking-style"'))return html;
 let out=html;
 const patch=(a,b)=>{if(out.indexOf(a)<0||out.indexOf(a)!==out.lastIndexOf(a))throw Error("Repeat booking marker mismatch: "+a.slice(0,60));out=out.replace(a,()=>b)};
 try{
  patch('      <!-- Sección editorial Sobre nosotros -->',`      <section id="mp-history" class="mp-reservations-history" hidden aria-label="Mis reservas en este dispositivo">
        <div class="mp-history-header"><strong>Mis reservas</strong><button type="button" id="mp-history-new">Hacer otra reserva</button></div>
        <details id="mp-history-listbox"><summary id="mp-history-summary">Ver reservas anteriores</summary><p class="mp-history-note">Guardadas solo en este navegador. Consultá su estado actualizado antes de asistir.</p><div id="mp-history-list"></div></details>
        <div id="mp-history-detail" hidden aria-live="polite"></div>
      </section>
      <!-- Sección editorial Sobre nosotros -->`);
  patch('<button type="button" id="mp-compact-open">Ver mi reserva</button>','<button type="button" id="mp-compact-open">Ver mi reserva</button>\n        <button type="button" id="mp-compact-new" hidden>Hacer otra reserva</button>');
  patch('      function mpStoreExpired(s){',`      const MP_HISTORY_KEY="santino-reservas-confirmadas-v1",MP_HISTORY_LIMIT=12,MP_HISTORY_AGE=90*86400000;
      let mpHistoryMemory=[],mpHistoryViewEpoch=0,mpHistoryRenderKey="";
      const mpPendingStore=s=>!!(s&&mpIsHex64(s.lookup)&&["checkout","processing","creating","local_pending","verifying"].includes(s.state));
      const mpRealConfirmation=r=>!!(r&&mpIsHex64(r.lookup)&&((r.payment==="paid"&&["booked","done"].includes(r.booking)&&r.mode!=="test")||(r.payment==="local_confirmed"&&["booked","done"].includes(r.booking))));
      function mpHistoryRead(){
        let raw=[];
        try{raw=JSON.parse(localStorage.getItem(MP_HISTORY_KEY)||"[]")}catch{}
        const seen=new Set();
        return [...mpHistoryMemory,...(Array.isArray(raw)?raw:[])].filter(s=>{
          if(!s||!mpIsHex64(s.lookup)||!Number.isFinite(s.savedAt)||s.savedAt<Date.now()-MP_HISTORY_AGE||seen.has(s.lookup))return false;
          seen.add(s.lookup);return true;
        }).slice(0,MP_HISTORY_LIMIT).map(s=>({lookup:s.lookup,day:typeof s.day==="string"&&/^\\d{4}-\\d{2}-\\d{2}$/.test(s.day)?s.day:"",start:Number.isInteger(s.start)&&s.start>=0&&s.start<1440?s.start:null,savedAt:s.savedAt}));
      }
      function mpHistoryRemember(r){
        if(!mpRealConfirmation(r))return false;
        const prior=mpHistoryRead(),found=prior.find(s=>s.lookup===r.lookup);
        const item={lookup:r.lookup,day:r.day||"",start:Number.isInteger(r.start)?r.start:null,savedAt:found?.savedAt||Date.now()};
        mpHistoryMemory=[item,...prior.filter(s=>s.lookup!==item.lookup)].sort((a,b)=>b.savedAt-a.savedAt).slice(0,MP_HISTORY_LIMIT);
        try{localStorage.setItem(MP_HISTORY_KEY,JSON.stringify(mpHistoryMemory))}catch{}
        return !found;
      }
      function mpHistoryRender(){
        const box=mpEl("mp-history"),list=mpEl("mp-history-list"),rows=mpHistoryRead();
        if(!box||!list)return;
        box.hidden=!rows.length&&mpEl("mp-history-detail").hidden;
        mpEl("mp-history-new").hidden=mpPendingStore(mpReadStore());
        mpEl("mp-history-listbox").hidden=!rows.length;
        mpEl("mp-history-summary").textContent="Ver reservas anteriores ("+rows.length+")";
        const renderKey=JSON.stringify(rows);if(renderKey===mpHistoryRenderKey)return;mpHistoryRenderKey=renderKey;list.replaceChildren();
        rows.forEach(s=>{
          const row=document.createElement("div");row.className="mp-history-line";
          const label=document.createElement("span");
          label.textContent=s.day?mpLongDate(s.day)+(s.start===null?"":" · "+aHora(s.start)+" hs"):"Reserva guardada";
          const button=document.createElement("button");button.type="button";button.textContent="Ver reserva";
          button.addEventListener("click",()=>mpHistoryOpen(s.lookup));
          row.append(label,button);list.append(row);
        });
      }
      async function mpHistoryOpen(lookup){
        if(!mpIsHex64(lookup))return;
        const epoch=++mpHistoryViewEpoch,detail=mpEl("mp-history-detail");
        detail.hidden=false;mpEl("mp-history").hidden=false;detail.textContent="Consultando tu reserva…";
        irA(mpEl("mp-history"));
        try{
          const r=await api("/api/booking",{lookup});
          if(epoch!==mpHistoryViewEpoch)return;
          if(r.lookup!==lookup)throw Error("No pudimos verificar la reserva.");
          mpHistoryRemember(r);detail.replaceChildren();
          const status=document.createElement("strong");
          status.textContent=mpRealConfirmation(r)?r.booking==="done"?"Turno realizado":"Reserva confirmada":r.payment==="local_pending"?"Solicitud pendiente":r.payment==="expired"?"Tiempo vencido":r.payment==="cancelled"?"Reserva cancelada":r.payment==="checkout"?"Pago pendiente":r.booking==="absent"?"Turno ausente":"Estado en revisión";
          detail.append(status);
          const info=document.createElement("p");info.textContent=[r.service,r.barber,r.day?mpLongDate(r.day):"",Number.isInteger(r.start)?aHora(r.start)+" hs":"",r.code?"Código: "+r.code:""].filter(Boolean).join(" · ");
          detail.append(info);
          if(mpRealConfirmation(r)&&r.mode==="local"){
            const cash=document.createElement("p");cash.textContent="Efectivo en el local · "+(r.booking==="done"?"Importe del servicio: ":"Importe a pagar: ")+mpCashAmount(r);detail.append(cash);
            const wa=document.createElement("a");wa.className="mp-history-calendar";wa.textContent="Consultar importe o cambiar turno";wa.href=mpCashContact(r);wa.target="_blank";wa.rel="noopener noreferrer";detail.append(wa);
          }
          const close=document.createElement("button");close.type="button";close.textContent="Cerrar detalle";close.addEventListener("click",()=>{mpHistoryViewEpoch++;detail.hidden=true;mpHistoryRender()});detail.append(close);
          const cal=mpRealConfirmation(r)?mpCalendarLinks(r):null;
          if(cal)for(const [text,href] of [["Apple Calendar",cal.apple],["Google Calendar",cal.google]]){
            const link=document.createElement("a");link.className="mp-history-calendar";link.textContent=text;link.href=href;link.target="_blank";link.rel="noopener noreferrer";detail.append(link);
          }
          mpHistoryRender();
        }catch(e){if(epoch!==mpHistoryViewEpoch)return;detail.textContent=e.message||"No se pudo consultar. Volvé a intentar."}
      }
      function mpFreshSelection(){
        retryRequest=null;horaSeleccionada="";consulta++;llaveHoras="";horasRemotas=[];
        try{sessionStorage.removeItem(MP_DRAFT_KEY)}catch{}
        if(mensajeYaGenerado){mensajeYaGenerado=false;resultadoWhatsapp.classList.remove("is-visible");previewWhatsapp.replaceChildren();delete previewWhatsapp.dataset.waMessage;linkAbrirWhatsapp.removeAttribute("href");const old=mpEl("wa-ver-turno");if(old){old.hidden=true;old.removeAttribute("href");old.style.display="none"}}
        mensajeError.classList.remove("is-visible");avisoCambio.classList.remove("is-visible");
        contenedorHoras.querySelectorAll(".slot-btn").forEach(b=>{b.classList.remove("is-active");b.setAttribute("aria-checked","false")});
        actualizarBarraInferior();
      }
      function mpStoreExpired(s){`);
  // A receipt viewed on another tab must not overwrite or remove a different pending lookup.
  patch('const mpWriteStore=obj=>{try{localStorage.setItem(MP_STORE_KEY,JSON.stringify(obj))}', 'const mpWriteStore=obj=>{const current=mpReadStore();if(mpPendingStore(current)&&current.lookup!==obj.lookup)return;try{localStorage.setItem(MP_STORE_KEY,JSON.stringify(obj))}');
  patch('const mpClearStore=()=>{try{localStorage.removeItem(MP_STORE_KEY)}', 'const mpClearStore=()=>{const current=mpReadStore();if(mpPendingStore(current)&&current.lookup!==mpLookup)return;try{localStorage.removeItem(MP_STORE_KEY)}');
  patch('const show=!!(s&&!mpStoreExpired(s)&&["checkout","processing","creating"].includes(s.state)&&s.mode!=="local"&&mpEl("mp-result").hidden);','const show=mpPendingStore(s)&&mpEl("mp-result").hidden;');
  patch('mpEl("mp-active-guard").hidden=!show;mpSyncCompactNotice();','mpEl("mp-active-guard").hidden=!show;mpSyncCompactNotice();mpHistoryRender();mpEl("mp-compact-new").hidden=!!(mpEl("mp-compact-notice").hidden||!mpRealConfirmation(mpCurrentData)||mpPendingStore(s));if(!mpEl("mp-compact-notice").hidden&&s?.lookup===mpLookup)mpEl("mp-active-guard").hidden=true;');
  patch('Ya tenés una reserva pendiente de pago en curso.','Ya tenés una reserva pendiente de confirmación.');
  patch('      mpEl("mp-compact-open").addEventListener("click",mpReopenNotice);','      mpEl("mp-compact-open").addEventListener("click",mpReopenNotice);\n      mpEl("mp-compact-new").addEventListener("click",mpResetToBook);\n      mpEl("mp-history-new").addEventListener("click",mpResetToBook);\n      window.addEventListener("storage",e=>{if(e.key===MP_HISTORY_KEY||e.key===MP_STORE_KEY)mpUpdateGuard()});');
  patch('        if(scroll&&!card.hidden)card.scrollIntoView','        const recordedNow=mpHistoryRemember(r);if(recordedNow){mpFreshSelection();if(datosAgenda&&!enviando)renderizarGrillaHoras(parsearISO(campoDia.value))}mpHistoryRender();\n        if(scroll&&!card.hidden)card.scrollIntoView');
  patch('        const delay=schedule[mpMailAttempt++];','        const delay=schedule[mpMailAttempt++],mailLookup=mpLookup,mailEpoch=mpStatusEpoch;');
  patch('          if(!mpLookup||mpPolling)return;\n          try{\n            const fresh=await api(r.mode==="local"?"/api/booking":"/api/mp/status",{lookup:mpLookup});','          if(!mailLookup||mpLookup!==mailLookup||mailEpoch!==mpStatusEpoch||mpPolling)return;\n          try{\n            const fresh=await api(r.mode==="local"?"/api/booking":"/api/mp/status",{lookup:mailLookup});\n            if(mpLookup!==mailLookup||mailEpoch!==mpStatusEpoch)return;');
  patch('}catch{mpScheduleEmailCheck(r)}','}catch{if(mpLookup===mailLookup&&mailEpoch===mpStatusEpoch)mpScheduleEmailCheck(r)}');
  patch('      function mpResetToBook(){\n        mpClearCancelNotice();',`      function mpResetToBook(){
        const active=mpReadStore();if(enviando||mpCancelling||mpRedirecting||mpRetrying)return;
        if(mpPendingStore(active)){mpLookup=active.lookup;mpPollMode=active.mode==="local"?"local":"mp";mpCheck(true,true);mostrarError("Terminá o consultá la reserva pendiente antes de crear otra.");return}
        mpHistoryRemember(mpCurrentData);mpFreshSelection();
        mpStatusEpoch++;if(mpStatusController)mpStatusController.abort();
        mpClearCancelNotice();`);
  patch('        if(datosAgenda)refrescarDisponibilidad();\n        irA(document.getElementById("reservar"));\n      }\n      function mpResume()', '        if(datosAgenda)renderizarGrillaHoras(parsearISO(campoDia.value));\n        irA(document.getElementById("reservar"));\n      }\n      function mpResume()');
  patch('        if(vPay&&mpIsHex64(vPay)){','        const requestedLookup=mpIsHex64(vPay)?vPay:mpIsHex64(vTurno)?vTurno:"";\n        if(requestedLookup&&mpPendingStore(stored)&&requestedLookup!==stored.lookup){mpHistoryOpen(requestedLookup);mpLookup=stored.lookup;mpPollMode=stored.mode==="local"?"local":"mp";mpCheck(false,true);return}\n        if(vPay&&mpIsHex64(vPay)){');
  patch('if(stored&&!mpStoreExpired(stored)){','if(stored&&(!mpStoreExpired(stored)||mpPendingStore(stored))){');
  patch('if(["checkout","processing","creating","local_pending"].includes(stored.state))mpShow','if(mpPendingStore(stored))mpShow');
  // Existing paid, rejected and expired guards are preserved; a local pending
  // request now protects its lookup and cannot be bypassed by choosing MP/local.
  patch('if(online&&existingStore&&!mpStoreExpired(existingStore)&&["checkout","processing","creating"].includes(existingStore.state)&&existingStore.mode!=="local"&&!retryRequest){\n          mpLookup=existingStore.lookup;mpPollMode="mp";','const attemptSignature=JSON.stringify({barber:campoBarbero.value,service:servicioSeleccionado,day:formatearISO(fecha),start:aMin(horaSeleccionada),customer:nombre,phone:telefono,email,metodo:online?"mp":"local"});\n        if(mpPendingStore(existingStore)&&!(retryRequest&&retryRequest.signature===attemptSignature&&existingStore.lookup===mpLookup)){\n          mpLookup=existingStore.lookup;mpPollMode=existingStore.mode==="local"?"local":"mp";');
  patch("mostrarError('Ya tenés una reserva pendiente de pago. Podés continuar pagando o cancelarla arriba antes de crear otra.');","mostrarError('Ya tenés una reserva pendiente. Consultá su estado antes de crear otra.');");
  patch("mensajeYaGenerado=true;btnCopiarMensaje.textContent='Copiar mensaje';","mensajeYaGenerado=true;btnCopiarMensaje.textContent='Copiar mensaje';\n          if(mpIsHex64(r.lookup)){mpLastPhase=\"\";mpLastLookup=\"\";mpReturnHint=\"\";mpMailAttempt=0;mpPollMode=\"local\";mpPollStart=Date.now();const booking=r.booking||r.status,localStatus=[\"booked\",\"done\"].includes(booking)?\"local_confirmed\":booking===\"pending\"?\"local_pending\":r.payment||\"verifying\";const localReceipt={...r,payment:localStatus,booking,mode:\"local\",amount:r.price??r.amount};mpShow(localReceipt,true,true);if(localStatus===\"local_pending\"||localStatus===\"verifying\")mpScheduleNextPoll();else if(localStatus===\"local_confirmed\"&&!r.email_sent&&r.has_email)mpScheduleEmailCheck(localReceipt);resultadoWhatsapp.classList.remove(\"is-visible\");return;}");
  patch('      cargarEquipo();mpResume();','      cargarEquipo();mpHistoryRender();mpResume();');
  const style=`<style id="santino-repeat-booking-style">
   .mp-reservations-history[hidden],.mp-reservations-history [hidden],#mp-compact-new[hidden]{display:none!important}
   .mp-reservations-history{margin:9px 0 20px;padding:14px;border:1px solid rgba(200,255,61,.35);border-radius:14px;background:#1b1d14;color:#f5f2eb;overflow-wrap:anywhere;max-width:100%;font-size:.88rem}
   .mp-history-header,.mp-history-line{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px}
   .mp-history-header>strong{font-size:1.1rem}
   .mp-reservations-history button,.mp-history-calendar,#mp-compact-new{font:700 .82rem var(--font-sans);border:1px solid #a5b95e;border-radius:10px;min-height:44px;display:inline-flex;align-items:center;padding:8px 12px;background:#25291a;color:#eef1db;text-decoration:none;cursor:pointer}
   #mp-history-new,#mp-compact-new{background:#c8ff3d;border-color:#c8ff3d;color:#151710}
   #mp-history-listbox{margin-top:12px}
   #mp-history-summary{cursor:pointer;padding:8px 0;font-weight:700;min-height:44px}
   .mp-history-note{margin:4px 0 10px;color:#c7c8bd;font-size:.8rem}
   .mp-history-line{border-top:1px solid #414633;padding:9px 0}
   #mp-history-detail{padding:12px 0 0;border-top:1px solid #414633;line-height:1.5}
   #mp-history-detail p{margin:6px 0 12px}
   #mp-history-detail a{margin:4px 6px 4px 0}
   @media(max-width:360px){.mp-history-header button,.mp-history-line button{width:100%;justify-content:center}}
  </style>`;
  patch('</head>',style+'</head>');return out;
 }catch{return html}
}
