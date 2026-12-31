// Presentation and read-only status polling only. Never infer payment approval,
// rejection, cancellation or release of a slot from browser navigation/timeout.
export function fastPaymentUX(html) {
  if (typeof html !== 'string' || html.includes('id="santino-fast-payment-style"')) return html;
  let out=html.replace("Tenés 20 minutos para completar el pago en Mercado Pago.","Tenés 8 minutos para completar el pago en Mercado Pago.");
  const replace=(before,after)=>{
    if(out.indexOf(before)<0||out.indexOf(before)!==out.lastIndexOf(before)) throw Error('Payment UX marker mismatch');
    out=out.replace(before,()=>after);
  };
  try{
    replace('let phase="verifying";','let phase="awaiting";');
    replace('else if(isPending)phase="verifying";','else if(isPending||r.payment==="verifying")phase="awaiting";');
    // A checkout that the server says is still open is not a rejected card.
    // Never suggest retry/cancel on an ambiguous success/pending return.
    const start='          const showPayActions=!isLocalPending&&r.payment==="checkout"&&link&&';
    const stop='          footEl.textContent="No ingreses datos de tarjetas en esta web. Confirmamos el estado desde el servidor.";';
    const i=out.indexOf(start),j=out.indexOf(stop,i);
    if(i<0||j<0)throw Error('Payment status branch mismatch');
    out=out.slice(0,i)+`          const localVerifying=r.mode==="local"&&r.payment==="verifying";
          const uncertainReturn=mpReturnHint==="success"||mpReturnHint==="pending";
          const showPayActions=!isLocalPending&&r.payment==="checkout"&&link&&!r.has_activity&&!uncertainReturn;
          stateEl.textContent=localVerifying?"CONSULTANDO RESERVA":isLocalPending?"SOLICITUD PENDIENTE":showPayActions?"PAGO PENDIENTE":r.payment==="processing"?"EN PROCESAMIENTO":"CONFIRMACIÓN PENDIENTE";
          titleEl.textContent=localVerifying?"Consultando tu reserva":isLocalPending?"Tu solicitud está pendiente":showPayActions?"Pago sin completar":r.payment==="processing"?"Pago en procesamiento":"Consultando tu pago";
          if(localVerifying||isLocalPending){
            msgEl.textContent="Estamos consultando el estado de tu reserva. Si necesitás ayuda, escribinos por WhatsApp.";
            waBtn.hidden=false;
          }else if(showPayActions){
            msgEl.textContent="Todavía no hay un pago confirmado. Podés continuar en Mercado Pago o cancelar la reserva.";
            openBtn.hidden=false;openBtn.href=link;
            cancelBtn.hidden=false;
          }else if(r.payment==="processing"||uncertainReturn||r.has_activity){
            msgEl.textContent="Mercado Pago todavía no confirmó la operación. No vuelvas a pagar; actualizamos el estado automáticamente.";
            waBtn.hidden=false;
          }else if(r.payment==="creating"){
            msgEl.textContent="La orden de pago se está preparando. No generes otra reserva.";
          }else{
            msgEl.textContent="Estamos consultando a Mercado Pago. Si tarda en responder, el estado seguirá pendiente, sin generar otro cobro.";
          }
          if(!isLocalPending){autoRow.hidden=false;mpEl("mp-auto-text").textContent="Estado actualizado automáticamente"}
          mpRenderTicket(r);
`+out.slice(j);
    replace(stop,'          footEl.textContent=r.mode==="local"?"Consultá el estado actualizado de tu reserva desde Santino’s.":"No ingreses datos de tarjetas en esta web. Confirmamos el estado desde el servidor.";');
    // No 6-second artificial gate. Poll at the backend's documented-in-code
    // 1.5 second reconciliation cadence, then back off below its per-IP limit.
    replace('if(elapsed<30000)return 2000;\n        if(elapsed<90000)return 5000;', 'if(elapsed<15000)return 1500;\n        if(elapsed<60000)return 2500;\n        if(elapsed<90000)return 5000;');
    replace('function mpScheduleNextPoll(){','function mpScheduleNextPoll(minWait=0){');
    replace('if(!mpLookup||!mpPollStart)return;','if(!mpLookup||!mpPollStart||document.hidden)return;');
    replace('mpPollTimer=setTimeout(()=>mpCheck(false,false),wait);','mpPollTimer=setTimeout(()=>mpCheck(false,false),Math.max(wait,minWait));');
    replace('if(!mpLookup||mpPolling)return;\n        mpPolling=1;', 'if(!mpLookup||mpPolling||mpCancelling||document.hidden)return;\n        mpPolling=1;\n        const lookupAtStart=mpLookup;\n        const controller=new AbortController();\n        const statusDeadline=setTimeout(()=>controller.abort(),8000);');
    replace('const r=await api(endpoint,{lookup:mpLookup});','const r=await api(endpoint,{lookup:lookupAtStart},controller.signal);\n          if(mpLookup!==lookupAtStart||mpCancelling)return;');
    replace('}catch(e){\n          if(e.status===404){mpClearStore();','}catch(e){\n          if(mpLookup!==lookupAtStart||mpCancelling)return;\n          if(e.status===404){mpClearStore();');
    replace('if(!mpCurrentData)mpEl("mp-message").textContent=e.message||"No se pudo consultar el estado. Reintentando automáticamente…";\n          mpScheduleNextPoll();\n        }finally{mpPolling=0}', 'if(!mpCurrentData)mpShow({payment:"verifying",mode:mpPollMode,lookup:mpLookup},false,false);\n          mpEl("mp-auto-text").textContent="Confirmación pendiente · Reintentando";\n          mpScheduleNextPoll(e.status===429?15000:3000);\n        }finally{clearTimeout(statusDeadline);mpPolling=0}');
    replace('mpSetFeedback(e.message||"No se pudo confirmar la cancelación. Tu horario sigue reservado.");','mpSetFeedback(e.message||"No se pudo confirmar la cancelación. Tu horario sigue reservado.");mpScheduleNextPoll();');
    replace('async function api(path,body){','async function api(path,body,signal){');
    replace("body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});","body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',signal});");
    // Preserve the last server state when a return is still unverified.
    replace('state:r.payment,day:r.day||"",start:r.start,min:r.min||40,updatedAt:Date.now(),animated:nextAnimated','state:r.payment==="verifying"?(sameLookup?prevStore.state:(mpPollMode==="local"?"local_pending":"processing")):r.payment,day:r.day||(sameLookup?prevStore.day:"")||"",start:r.start??(sameLookup?prevStore.start:undefined),min:r.min||(sameLookup?prevStore.min:40)||40,updatedAt:Date.now(),animated:r.payment==="verifying"?alreadyAnimated:nextAnimated');
    // Immediate visible state on reload, and fresh status on BFCache/foreground
    // returns from the Mercado Pago app (Safari/Chrome on mobile).
    replace('mpCheck(false,true);\n          return;\n        }\n        if(stored)mpClearStore();','if(["checkout","processing","creating","local_pending"].includes(stored.state))mpShow({payment:"verifying",mode:mpPollMode,lookup:mpLookup},false,false);\n          mpCheck(false,true);\n          return;\n        }\n        if(stored)mpClearStore();');
    replace('document.addEventListener(\'visibilitychange\',()=>{if(!document.hidden&&!enviando&&!retryRequest){cargarEquipo(true);if(mpLookup&&["checkout","processing","creating"].includes(mpCurrentData?.payment))mpCheck(false,false)}});', `function mpRefreshOnReturn(){
        if(document.hidden||enviando||mpCancelling)return;
        if(mpLookup&&["checkout","processing","creating","verifying","local_pending"].includes(mpCurrentData?.payment||mpReadStore()?.state)){
          clearTimeout(mpPollTimer);mpPollTimer=null;mpPollStart=Date.now();mpCheck(false,false);
        }
      }
      window.addEventListener("pageshow",e=>{if(e.persisted)mpRefreshOnReturn()});
      window.addEventListener("focus",mpRefreshOnReturn);
      document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!enviando&&!retryRequest){cargarEquipo(true);mpRefreshOnReturn()}});`);
    const style=`<style id="santino-fast-payment-style">
      #mp-result[data-phase="awaiting"]{border-color:rgba(218,176,94,.42)}
      #mp-result[data-phase="awaiting"] .mp-state{color:#e8c982}
      #mp-result[data-phase="awaiting"] .mp-halo{animation:none;opacity:.15}
      #mp-result[data-phase="awaiting"] .mp-ring-spin{stroke:#d8b56b;stroke-dasharray:252 0;animation:none;filter:none}
      #mp-result[data-phase="awaiting"] .mp-glyph-clock{opacity:1;stroke-dashoffset:0;animation:none}
      #mp-result[data-phase="awaiting"] .mp-auto-dot{animation:none}
      #mp-result{transition:border-color .2s ease,box-shadow .22s ease,background-color .22s ease}
      #mp-result.is-entering{animation:mpFastEnter .24s ease-out both}
      #mp-result.is-settling{animation:mpFastEnter .18s ease-out both}
      #mp-result.is-celebrating .mp-heading{animation:mpFastEnter .22s ease-out both}
      #mp-result.is-celebrating .mp-glyph-check{animation:mpDrawCheck .24s ease-out both}
      #mp-result.is-celebrating .mp-ring-spin{animation:mpRingComplete .24s ease-out both}
      #mp-result.is-celebrating .mp-particles i{animation:none}
      @keyframes mpFastEnter{from{opacity:.8;transform:translateY(3px)}to{opacity:1;transform:translateY(0)}}
      @media(prefers-reduced-motion:reduce){#mp-result,#mp-result *{animation:none!important;transition:none!important}}
      </style>`;
    replace('</head>',style+'</head>');
    return out;
  }catch(e){return html}
}
