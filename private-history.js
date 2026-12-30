// Optional, no-login device history privacy. Applied AFTER repeatBookingUI.
// Reservations and payments remain server-side. This is not an account system.
export function privateHistoryUI(html){
 if(typeof html!=="string"||html.includes('id="santino-private-history-style"'))return html;
 let out=html;
 const patch=(a,b)=>{if(out.indexOf(a)<0||out.indexOf(a)!==out.lastIndexOf(a))throw Error("Privacy marker mismatch: "+a.slice(0,70));out=out.replace(a,()=>b);};
 try{
  patch('<div class="mp-history-header"><strong>Mis reservas</strong><button type="button" id="mp-history-new">Hacer otra reserva</button></div>',
    '<div class="mp-history-header"><strong>Mis reservas en este dispositivo</strong><button type="button" id="mp-history-new">Reservar turno</button></div><p id="mp-history-empty" class="mp-history-empty" hidden role="status">Todavía no tenés reservas guardadas en este dispositivo.</p>' );
  patch('<summary id="mp-history-summary">Ver reservas anteriores</summary><p class="mp-history-note">Guardadas solo en este navegador. Consultá su estado actualizado antes de asistir.</p>',
   '<summary id="mp-history-summary">Abrir mis reservas</summary><p class="mp-history-note">Historial guardado solo en este navegador. Si compartís el dispositivo, otra persona puede abrirlo. No es una cuenta ni se comparte con otros dispositivos. Consultá el estado actualizado antes de asistir.</p>');
  patch('<div id="mp-history-detail" hidden aria-live="polite"></div>',
   '<div id="mp-history-detail" hidden aria-live="polite"></div><div class="mp-private-actions" id="mp-private-actions" hidden><button type="button" id="mp-private-clear">Borrar datos de este dispositivo</button><p id="mp-private-info" role="status" aria-live="polite">Guardá tu enlace privado antes de borrar. Esto no cancela ni elimina ningún turno o pago en Santino’s.</p></div>');
  patch('      const MP_MAPS_URL=',`      // The generation marker contains no personal data; a clear in one tab
      // prevents stale tabs from restoring previous private data.
      const PRIVATE_GEN_KEY="santino-privacidad-generacion-v1",PRIVATE_TAB_KEY="santino-privacidad-generacion-tab-v1";
      const PRIVATE_DATA_KEYS=[MP_STORE_KEY,MP_DRAFT_KEY,MP_LEGACY_KEY,"santino-reservas-confirmadas-v1","santinos-nombre"];
      let privateClosed=false;
      const privateGeneration=(()=>{try{return localStorage.getItem(PRIVATE_GEN_KEY)||""}catch{return null}})();
      function privateStillCurrent(){
        if(privateClosed)return false;
        if(privateGeneration===null)return true; // Storage inaccessible; only this page's memory can be used.
        try{return (localStorage.getItem(PRIVATE_GEN_KEY)||"")===privateGeneration}catch{return false}
      }
      function privateRemoveKeys(storage){
        let ok=true;for(const key of PRIVATE_DATA_KEYS)try{storage.removeItem(key)}catch{ok=false}return ok;
      }
      function privateTabBoot(){
        try{
          const known=sessionStorage.getItem(PRIVATE_TAB_KEY);
          if((known!==null&&known!==privateGeneration)||(known===null&&privateGeneration))privateRemoveKeys(sessionStorage);
          sessionStorage.setItem(PRIVATE_TAB_KEY,privateGeneration||"");
        }catch{}
      }
      privateTabBoot();
      const MP_MAPS_URL=`);
  patch('const mpReadStore=()=>{try{','const mpReadStore=()=>{if(!privateStillCurrent())return null;try{');
  patch('const mpWriteStore=obj=>{const current=mpReadStore();','const mpWriteStore=obj=>{if(!privateStillCurrent())return;const current=mpReadStore();');
  patch('const mpClearStore=()=>{const current=mpReadStore();','const mpClearStore=()=>{if(!privateStillCurrent())return;const current=mpReadStore();');
  patch('const mpReadDraft=()=>{try{','const mpReadDraft=()=>{if(!privateStillCurrent())return null;try{');
  patch('const mpWriteDraft=obj=>{try{','const mpWriteDraft=obj=>{if(!privateStillCurrent())return;try{');
  patch('      function mpHistoryRead(){\n        let raw=[];', '      function mpHistoryRead(){\n        if(!privateStillCurrent())return [];\n        let raw=[];');
  patch('      function mpHistoryRemember(r){\n        if(!mpRealConfirmation(r))return false;', '      function mpHistoryRemember(r){\n        if(!privateStillCurrent()||!mpRealConfirmation(r))return false;');
  patch('        box.hidden=!rows.length&&mpEl("mp-history-detail").hidden;\n        mpEl("mp-history-new").hidden=mpPendingStore(mpReadStore());\n        mpEl("mp-history-listbox").hidden=!rows.length;\n        mpEl("mp-history-summary").textContent="Ver reservas anteriores ("+rows.length+")";\n        const renderKey=JSON.stringify(rows);if(renderKey===mpHistoryRenderKey)return;mpHistoryRenderKey=renderKey;list.replaceChildren();',
   `        // No dates, names, previous count or receipt rendered on a generic visit.
        // The user must explicitly open this disclosure. It is not authentication.
        box.hidden=false;
        const stored=mpReadStore(),pending=mpPendingStore(stored),hasRows=rows.length>0;
        const detailOpen=!mpEl("mp-history-detail").hidden;
        const action=mpEl("mp-history-new"),empty=mpEl("mp-history-empty");
        action.hidden=pending;
        action.textContent=hasRows?"Hacer otra reserva":"Reservar turno";
        empty.hidden=hasRows||detailOpen;
        empty.textContent=pending?"Tenés una reserva en proceso. Consultá su estado antes de hacer otra.":"Todavía no tenés reservas guardadas en este dispositivo.";
        const disclosure=mpEl("mp-history-listbox");
        disclosure.hidden=!hasRows;
        // Hide irrelevant controls only. Keep the privacy action available if
        // any saved receipt, pending lookup or private draft exists.
        mpEl("mp-private-actions").hidden=!hasRows&&!stored&&!mpReadDraft()&&!detailOpen;
        mpEl("mp-history-summary").textContent="Abrir mis reservas";
        if(!hasRows||!disclosure.open||!privateStillCurrent()){mpHistoryRenderKey="";list.replaceChildren();return}
        const renderKey=JSON.stringify(rows);if(renderKey===mpHistoryRenderKey)return;mpHistoryRenderKey=renderKey;list.replaceChildren();`);
  patch('      async function mpHistoryOpen(lookup){\n        if(!mpIsHex64(lookup))return;', '      async function mpHistoryOpen(lookup){\n        if(!privateStillCurrent()||!mpIsHex64(lookup))return;');
  patch('          if(epoch!==mpHistoryViewEpoch)return;\n          if(r.lookup!==lookup)', '          if(epoch!==mpHistoryViewEpoch||!privateStillCurrent())return;\n          if(r.lookup!==lookup)');
  patch('          const close=document.createElement("button");close.type="button";close.textContent="Cerrar detalle";',
   `          const copyLink=document.createElement("button");copyLink.type="button";copyLink.textContent="Copiar enlace privado";
          copyLink.addEventListener("click",async()=>{
            if(!privateStillCurrent())return;
            const url=location.origin+"/?turno="+encodeURIComponent(lookup);
            try{await navigator.clipboard.writeText(url);copyLink.textContent="Enlace copiado";return}catch{}
            window.prompt("Guardá este enlace privado. Cualquiera que lo tenga puede abrir la reserva.",url);
          });detail.append(copyLink);
          const close=document.createElement("button");close.type="button";close.textContent="Cerrar detalle";`);
  // Preserve old single-receipt lookups, but hide them on a generic visit.
  // A genuine direct link or pending return still executes the original path.
  patch('        if(stored&&(!mpStoreExpired(stored)||mpPendingStore(stored))){',
   `        if(stored&&mpIsHex64(stored.lookup)&&!mpPendingStore(stored)){
          // Older versions could have had a single receipt not yet in history.
          // Keep its capability without fetching/disclosing it on a generic load.
          if(stored.mode!=="test"&&stored.state!=="test_paid"&&!mpHistoryRead().some(s=>s.lookup===stored.lookup)){
            const savedAt=Number(stored.updatedAt)||Date.now();
            if(savedAt>=Date.now()-MP_HISTORY_AGE){
              const item={lookup:stored.lookup,day:stored.day||"",start:Number.isInteger(stored.start)?stored.start:null,savedAt};
              mpHistoryMemory=[item,...mpHistoryRead()].sort((a,b)=>b.savedAt-a.savedAt).slice(0,MP_HISTORY_LIMIT);
              if(privateStillCurrent())try{localStorage.setItem(MP_HISTORY_KEY,JSON.stringify(mpHistoryMemory))}catch{}
            }
          }
          mpUpdateGuard();mpHistoryRender();return;
        }
        if(stored&&(!mpStoreExpired(stored)||mpPendingStore(stored))){`);
  patch('function mpShow(r,scroll=false,allowCelebrate=true){','function mpShow(r,scroll=false,allowCelebrate=true){if(!privateStillCurrent())return;');
  patch('      function mpResume(){',`      function privateClearVisible(){
        // No payment or booking API is called. Stop the UI work and invalidate
        // outstanding read-only status queries so old data cannot reappear.
        privateClosed=true;
        mpHistoryViewEpoch++;mpStatusEpoch++;
        if(mpStatusController)mpStatusController.abort();
        mpStopTimers();mpClearCancelNotice();if(typeof mpStopTravel==="function")mpStopTravel();
        mpHistoryMemory=[];mpHistoryRenderKey="";
        mpLookup="";mpCurrentData=null;retryRequest=null;mpLastPhase="";mpLastLookup="";
        for(const id of ["mp-result","mp-compact-notice","mp-active-guard","mp-history-detail","wa-ver-turno","mp-submit-error"]){
          const el=mpEl(id);if(el){el.hidden=true;if(id==="mp-history-detail")el.replaceChildren();if(id==="wa-ver-turno")el.removeAttribute("href")}
        }
        for(const id of ["campo-nombre","campo-telefono","mp-email"]){const e=mpEl(id);if(e)e.value=""}
        const box=mpEl("mp-history-listbox");if(box)box.open=false;
        const list=mpEl("mp-history-list");if(list)list.replaceChildren();
        resultadoWhatsapp.classList.remove("is-visible");previewWhatsapp.replaceChildren();delete previewWhatsapp.dataset.waMessage;
        linkAbrirWhatsapp.removeAttribute("href");mensajeYaGenerado=false;
        mpEl("mp-detail")?.replaceChildren();
        for(const id of ["mp-title","mp-message","mp-reason","mp-foot-note","mp-feedback","mp-submit-error-text"]){const e=mpEl(id);if(e)e.textContent=""}
        for(const id of ["mp-open","mp-wa-btn","mp-cal-apple","mp-cal-google"]){const e=mpEl(id);if(e)e.removeAttribute("href")}
        document.body.classList.remove("is-viewing-mp");
        try{window.SantinoAIReset?.()}catch{}
      }
      function privateReloadClean(){
        privateClearVisible();
        try{privateRemoveKeys(sessionStorage);sessionStorage.removeItem(PRIVATE_TAB_KEY)}catch{}
        // Do not reload a private capability from the current URL.
        try{history.replaceState(null,"",location.pathname)}catch{}
        location.replace(location.pathname);
      }
      function privateClearDevice(){
        if(enviando||mpCancelling||mpRetrying||mpRedirecting){
          mpEl("mp-private-info").textContent="Esperá a que termine la operación actual. Después podés borrar los datos sin cancelar el turno.";
          return;
        }
        if(!window.confirm("¿Borrar los datos de Santino’s de este navegador? Se quitarán los enlaces y el historial de todas sus pestañas. No se cancelan reservas ni pagos. Guardá antes los enlaces privados, en especial si hay un pago pendiente."))return;
        privateClearVisible();
        let ok=true;
        try{localStorage.setItem(PRIVATE_GEN_KEY,crypto.randomUUID())}catch{ok=false}
        try{if(!privateRemoveKeys(localStorage))ok=false}catch{ok=false}
        try{if(!privateRemoveKeys(sessionStorage))ok=false;sessionStorage.removeItem(PRIVATE_TAB_KEY)}catch{ok=false}
        if(ok){privateReloadClean();return}
        mpEl("mp-private-info").textContent="No pudimos limpiar todo el almacenamiento. Cerrá esta pestaña y revisá los datos del sitio en tu navegador. Tu turno no se canceló.";
      }
      function privateCheckGeneration(){if(!privateStillCurrent()&&!privateClosed)privateReloadClean()}
      function mpResume(){`);
  patch('      mpEl("mp-history-new").addEventListener("click",mpResetToBook);',
   `      mpEl("mp-history-new").addEventListener("click",mpResetToBook);
      mpEl("mp-private-clear").addEventListener("click",privateClearDevice);
      mpEl("mp-history-listbox").addEventListener("toggle",()=>{
        if(!mpEl("mp-history-listbox").open){
          mpHistoryViewEpoch++;
          const detail=mpEl("mp-history-detail");detail.hidden=true;detail.replaceChildren();
        }
        mpHistoryRender();
      });
      window.addEventListener("storage",e=>{if(e.key===PRIVATE_GEN_KEY)privateCheckGeneration()});
      window.addEventListener("pageshow",privateCheckGeneration);
      document.addEventListener("visibilitychange",()=>{if(!document.hidden)privateCheckGeneration()});`);
  // Don't autofill a previous customer's name on a shared browser.
  patch(`try{const g=localStorage.getItem('santinos-nombre');if(g&&!nombre.value){nombre.value=g;nombre.dispatchEvent(new Event('input',{bubbles:true}))}}catch(e){}
nombre.addEventListener('change',()=>{try{localStorage.setItem('santinos-nombre',nombre.value.trim())}catch(e){}});`,`// Name is entered for this booking; never autofill or persist it in site storage.
try{localStorage.removeItem('santinos-nombre');sessionStorage.removeItem('santinos-nombre')}catch{}`);
  const style=`<style id="santino-private-history-style">
   #mp-history-empty{margin:11px 0 1px;color:#d9dacf;font-size:.94rem;line-height:1.5}
   #mp-history-empty[hidden],#mp-history-listbox[hidden],#mp-private-actions[hidden],#mp-history-new[hidden]{display:none!important}
   .mp-private-actions{margin-top:11px;padding-top:10px;border-top:1px solid #414633}
   #mp-private-clear{background:transparent!important;color:#f0f1e7!important;border:0!important;text-decoration:underline;text-underline-offset:3px;padding:7px 0;min-height:44px}
   #mp-private-info{font-size:.76rem;color:#c7c8bd;margin:5px 0 0;line-height:1.45}
   #mp-history-summary{color:#c8ff3d}
   #mp-history-detail button{margin:4px 6px 4px 0}
  </style>`;
  patch('</head>',style+'</head>');return out;
 }catch{return html}
}
