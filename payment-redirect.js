// Presentation of an already-created, validated checkout link. The three-second
// transition never creates another payment, never implies approval/rejection,
// and is not used on return from the provider.
export function paymentRedirectUI(html){
 if(typeof html!=='string'||html.includes('id="santino-redirect-style"'))return html;
 let out=html;
 const patch=(a,b)=>{if(out.indexOf(a)<0||out.indexOf(a)!==out.lastIndexOf(a))throw Error('Redirect marker mismatch');out=out.replace(a,()=>b)};
 try{
  patch('<div class="mp-stage" aria-hidden="true">','<div class="mp-stage" aria-hidden="true"><img class="mp-redirect-logo" src="/assets/logo.jpg" alt="" width="112" height="112" />');
  patch('let phase="awaiting";','let phase="awaiting";\n        if(r.payment==="redirecting")phase="redirecting";');
  // The real success, rejection, cancellation and review branches remain untouched.
  patch('openBtn.hidden=true;openBtn.removeAttribute("href");','openBtn.hidden=true;openBtn.removeAttribute("href");openBtn.textContent="Continuar pagando";');
  patch('        if(phase==="success"){\n          if(isTestPaid){',`        if(phase==="redirecting"){
          stateEl.textContent="PAGO SEGURO";
          titleEl.textContent="Te llevamos a Mercado Pago";
          msgEl.textContent="Enseguida vas a completar el pago de forma segura en Mercado Pago.";
          autoRow.hidden=false;mpEl("mp-auto-text").textContent="Redirigiendo automáticamente…";
          mpEl("mp-detail").hidden=true;
          footEl.textContent="Santino’s Barbería · El pago se completa en Mercado Pago.";
        }else if(phase==="success"){
          if(isTestPaid){`);
  patch('state:r.payment==="verifying"?(sameLookup?prevStore.state:(mpPollMode==="local"?"local_pending":"processing")):r.payment','state:r.payment==="redirecting"?"checkout":r.payment==="verifying"?(sameLookup?prevStore.state:(mpPollMode==="local"?"local_pending":"processing")):r.payment');
  patch('      async function mpCheck(scroll=false,resetStart=false){\n        if(!mpLookup||mpPolling||mpCancelling||document.hidden)return;',`      let mpRedirecting=false,mpRedirectIssued=false,mpRedirectSawHidden=false,mpRedirectTimer=null,mpRedirectFallback=null,mpStatusEpoch=0,mpStatusController=null;
      function mpFinishRedirect(){
        if(!mpRedirecting)return;
        const data=mpCurrentData;
        mpRedirecting=false;mpRedirectIssued=false;mpRedirectSawHidden=false;
        clearTimeout(mpRedirectTimer);clearTimeout(mpRedirectFallback);
        mpRedirectTimer=null;mpRedirectFallback=null;
        if(data&&mpIsHex64(mpLookup)){
          mpShow({...data,payment:"verifying",checkout:null,lookup:mpLookup},false,false);
        }
      }
      function mpBeginRedirect(data,destination){
        const link=mpSafeLink(destination);
        if(!link||mpRedirecting)return false;
        mpRedirecting=true;mpRedirectIssued=false;mpRedirectSawHidden=false;
        mpStopTimers();
        mpStatusEpoch++;if(mpStatusController)mpStatusController.abort();
        mpShow({...data,payment:"redirecting"},false,false);
        mpCurrentData=data;
        const showRetry=()=>{
          if(!mpRedirecting||mpRedirectSawHidden||document.hidden)return;
          mpRedirecting=false;mpRedirectIssued=false;
          mpEl("mp-message").textContent="Si Mercado Pago todavía no se abrió, tocá el botón para continuar.";
          mpEl("mp-auto-row").hidden=true;
          const btn=mpEl("mp-open");btn.href=link;btn.hidden=false;btn.textContent="Abrir Mercado Pago";
        };
        mpRedirectTimer=setTimeout(()=>{
          if(!mpRedirecting)return;
          mpRedirectTimer=null;mpRedirectIssued=true;
          try{
            location.assign(link);
            // A blocked deep link must not leave a customer trapped on this screen.
            mpRedirectFallback=setTimeout(showRetry,5000);
          }catch{showRetry()}
        },3000);
        return true;
      }
      window.addEventListener("pagehide",()=>{if(mpRedirectIssued)mpRedirectSawHidden=true});
      document.addEventListener("visibilitychange",()=>{if(document.hidden&&mpRedirectIssued)mpRedirectSawHidden=true});
      async function mpCheck(scroll=false,resetStart=false){
        if(!mpLookup||mpPolling||mpCancelling||mpRedirecting||document.hidden)return;`);
  // Any status response already in flight must not overwrite the redirect screen.
  const guard='if(mpLookup!==lookupAtStart||mpCancelling)return;';
  if(out.split(guard).length!==3)throw Error('Redirect guard mismatch');
  out=out.split(guard).join('if(mpLookup!==lookupAtStart||mpCancelling||mpRedirecting||statusEpoch!==mpStatusEpoch)return;');
  patch('const controller=new AbortController();','const controller=new AbortController();mpStatusController=controller;const statusEpoch=mpStatusEpoch;');
  patch('}finally{clearTimeout(statusDeadline);mpPolling=0}','}finally{clearTimeout(statusDeadline);if(mpStatusController===controller)mpStatusController=null;mpPolling=0}');
  patch('if(mpCurrentData?.payment==="checkout"&&link){location.assign(link);return}','if(mpCurrentData?.payment==="checkout"&&link){mpBeginRedirect(mpCurrentData,link);return}');
  patch('          mpShow(r,true,true);\n          const nextLink=mpSafeLink(r.checkout);\n          if(nextLink){location.assign(nextLink);return}', '          const nextLink=mpSafeLink(r.checkout);\n          if(nextLink){mpBeginRedirect(r,nextLink);return}\n          mpShow(r,true,true);');
  patch('            mpShow(r,true,true);const link=mpSafeLink(r.checkout);\n            if(link){retryRequest=null;location.assign(link);return}', '            const link=mpSafeLink(r.checkout);\n            if(link){retryRequest=null;mpBeginRedirect(r,link);return}\n            mpShow(r,true,true);');
  patch('      mpEl("mp-cancel-btn").addEventListener("click",mpCancel);',`      mpEl("mp-open").addEventListener("click",e=>{
        const data=mpCurrentData,link=mpSafeLink(data?.checkout);
        if(link&&data?.payment==="checkout"){e.preventDefault();mpBeginRedirect(data,link)}
      });
      mpEl("mp-cancel-btn").addEventListener("click",mpCancel);`);
  patch('function mpRefreshOnReturn(){\n        if(document.hidden||enviando||mpCancelling)return;', 'function mpRefreshOnReturn(){\n        if(document.hidden||enviando||mpCancelling)return;\n        if(mpRedirecting){if(!mpRedirectSawHidden)return;mpFinishRedirect()}');
  patch('window.addEventListener("pageshow",e=>{if(e.persisted)mpRefreshOnReturn()});','window.addEventListener("pageshow",e=>{if(e.persisted){mpFinishRedirect();mpRefreshOnReturn()}});');
  const style=`<style id="santino-redirect-style">
    #mp-result .mp-redirect-logo{display:none}
    #mp-result[data-phase="redirecting"]{position:fixed;inset:0;z-index:1000;max-width:none;width:100%;height:auto;margin:0;border:0;border-radius:0;padding:max(24px,env(safe-area-inset-top)) max(20px,env(safe-area-inset-right)) max(24px,env(safe-area-inset-bottom)) max(20px,env(safe-area-inset-left));display:flex;flex-direction:column;align-items:center;justify-content:center;overflow-y:auto;background:radial-gradient(ellipse at 50% 38%,#273019 0%,#151711 45%,#100f0c 80%);animation:mpRedirectEnter .26s ease-out both}
    #mp-result[data-phase="redirecting"] .mp-brand img{display:none}
    #mp-result[data-phase="redirecting"] .mp-brand-copy{text-align:center}
    #mp-result[data-phase="redirecting"] .mp-state{color:#bff056;letter-spacing:.1em;}
    #mp-result[data-phase="redirecting"] .mp-stage{width:132px;height:132px;margin:14px auto 20px}
    #mp-result[data-phase="redirecting"] .mp-ring-svg,#mp-result[data-phase="redirecting"] .mp-particles{display:none}
    #mp-result[data-phase="redirecting"] .mp-halo{opacity:.34;animation:mpRedirectBreathe 1.5s ease-in-out 2}
    #mp-result[data-phase="redirecting"] .mp-redirect-logo{display:block;width:112px;height:112px;border-radius:26px;position:relative;z-index:2;object-fit:contain;background:#12130e;border:1px solid #5c7134;box-shadow:0 14px 38px #0009}
    #mp-result[data-phase="redirecting"] .mp-heading{max-width:440px;width:100%;padding:0}
    #mp-result[data-phase="redirecting"] h2{font-size:clamp(1.72rem,7.3vw,2.3rem);line-height:1.12}
    #mp-result[data-phase="redirecting"] .mp-auto-row{margin:24px auto 8px;display:flex;position:relative;justify-content:center;max-width:320px;padding:8px 12px 16px;border:0;background:#1b2114;overflow:hidden}
    #mp-result[data-phase="redirecting"] .mp-auto-row[hidden]{display:none!important}
    #mp-result[data-phase="redirecting"] .mp-auto-row::after{content:"";position:absolute;bottom:0;left:0;height:3px;width:100%;background:#c8ff3d;transform-origin:left;animation:mpRedirectProgress 3s linear both}
    #mp-result[data-phase="redirecting"] .mp-auto-dot{animation:none}
    #mp-result[data-phase="redirecting"] .mp-actions{width:min(100%,340px)}
    #mp-result[data-phase="redirecting"] .mp-foot-note{max-width:31ch;text-align:center}
    #mp-result .mp-ticket-row{flex-wrap:wrap}
    #mp-result .mp-ticket-label{flex:0 0 auto;max-width:100%;word-break:normal;overflow-wrap:normal;white-space:normal}
    #mp-result .mp-ticket-val{flex:1 1 110px;min-width:0}
    @media(max-width:440px){#mp-result .mp-ticket-row{display:grid;grid-template-columns:minmax(0,1fr);gap:3px}#mp-result .mp-ticket-val{text-align:left}}
    @keyframes mpRedirectEnter{from{opacity:.87;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}
    @keyframes mpRedirectBreathe{0%,100%{transform:scale(.9);opacity:.26}50%{transform:scale(1.05);opacity:.48}}
    @keyframes mpRedirectProgress{from{transform:scaleX(0)}to{transform:scaleX(1)}}
    @media(prefers-reduced-motion:reduce){#mp-result[data-phase="redirecting"],#mp-result[data-phase="redirecting"] *,#mp-result[data-phase="redirecting"] *::after{animation:none!important;transition:none!important}}
    </style>`;
  patch('</head>',style+'\n</head>');
  return out;
 }catch{return html}
}
