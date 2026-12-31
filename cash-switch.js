// Customer-only progressive enhancement. Keep the existing form and receipt
// machinery, but never require or transmit a customer's telephone number.
export function cashSwitchUI(html){
  const patch=(a,b)=>{
    if(html.indexOf(a)<0||html.indexOf(a)!==html.lastIndexOf(a))throw Error("Cash switch marker missing: "+a.slice(0,70));
    html=html.replace(a,()=>b);
  };
  const start=html.indexOf('            <div class="booking-step">\n              <label class="step-label" for="campo-telefono">');
  const end=html.indexOf('            <div class="booking-step" id="mp-email-wrap">',start);
  if(start<0||end<0)throw Error("Phone field marker missing");
  // Legacy scripts reference this element for resetting forms; it is never populated.
  html=html.slice(0,start)+'            <input id="campo-telefono" type="hidden" value="" />\n'+html.slice(end);
  patch('for="mp-email">7. Tu correo','for="mp-email">6. Tu correo');
  patch('<span class="step-label">8. ¿Cómo querés pagar?</span>','<span class="step-label">7. ¿Cómo querés pagar?</span>');
  patch("if(!nombre||!telefono){mostrarError('Ingresá tu nombre y teléfono.');return;}","if(!nombre){mostrarError('Ingresá tu nombre.');campoNombre.focus();return;}");
  patch('||!draft.phone||!draft.email','||!draft.email');
  if(!html.includes(',phone:telefono'))throw Error('Phone payload marker missing');
  html=html.replaceAll(',phone:telefono','');
  patch('<button id="mp-cancel-btn"', '<button id="mp-switch-cash" class="mp-btn mp-secondary" type="button" hidden>Prefiero pagar en efectivo</button>\n          <button id="mp-cancel-btn"');
  patch('cancelBtn.hidden=true;cancelBtn.disabled=mpCancelling;',`cancelBtn.hidden=true;cancelBtn.disabled=mpCancelling;
        const cashSwitch=mpEl("mp-switch-cash");
        cashSwitch.hidden=!(r.mode==="live"&&((r.payment==="checkout"&&!r.has_activity)||r.payment==="redirecting")&&r.lookup);
        cashSwitch.disabled=mpCancelling;`);
  patch('      mpEl("mp-cancel-btn").addEventListener("click",mpCancel);',`      mpEl("mp-switch-cash").addEventListener("click",async()=>{
        if(!mpLookup||mpCancelling)return;
        const lookup=mpLookup,button=mpEl("mp-switch-cash");
        if(typeof mpFinishRedirect==="function")mpFinishRedirect();
        mpCancelling=true;button.disabled=true;button.textContent="Cambiando a efectivo…";
        clearTimeout(mpPollTimer);mpPollTimer=null;
        mpSetFeedback("Verificando que no haya un cobro antes de cambiar el medio de pago…");
        try{
          const r=await api("/api/mp/switch-cash",{lookup});
          mpPollMode="local";mpLookup=lookup;mpReturnHint="";
          mpShow(r,true,true);mpSetFeedback("Turno confirmado. Pagás en efectivo en el local.");
        }catch(e){
          mpSetFeedback(e.message||"No pudimos confirmar el cambio. Consultá el estado antes de pagar.");
          mpPollStart=Date.now();mpScheduleNextPoll();
        }finally{mpCancelling=false;button.disabled=false;button.textContent="Prefiero pagar en efectivo"}
      });
      mpEl("mp-cancel-btn").addEventListener("click",mpCancel);`);
  const css=`<style id="santino-cash-transition">
    #mp-result #mp-switch-cash[hidden]{display:none!important}
    #mp-switch-cash{border:1.5px solid #39432b;font-weight:700}
    #mp-result[data-phase="redirecting"]{background:radial-gradient(ellipse at 50% 32%,#e0e9c5 0%,#e5e9e0 36%,#dce0e0 75%);gap:0;isolation:isolate}
    #mp-result[data-phase="redirecting"] .mp-redirect-logo{border:1px solid #617735;box-shadow:0 14px 36px #28351838;animation:santinoLogoIn .55s cubic-bezier(.2,.8,.2,1) both}
    #mp-result[data-phase="redirecting"] .mp-halo{animation:santinoHalo 2.2s ease-in-out infinite}
    #mp-result[data-phase="redirecting"] .mp-heading{color:#182015;animation:santinoHeading .45s ease-out both}
    #mp-result[data-phase="redirecting"] .mp-lead,#mp-result[data-phase="redirecting"] .mp-foot-note{color:#394336}
    #mp-result[data-phase="redirecting"] .mp-auto-row{background:#dce9bc;color:#334615;border:1px solid #a5bc71;border-radius:18px}
    #mp-result[data-phase="redirecting"] .mp-auto-row::after{background:#70991d}
    #mp-result[data-phase="redirecting"] .mp-actions{margin-top:14px}
    #mp-result[data-phase="redirecting"] .mp-foot-note{margin-top:18px}
    @keyframes santinoLogoIn{from{opacity:0;transform:translateY(8px) scale(.94)}to{opacity:1;transform:translateY(0) scale(1)}}
    @keyframes santinoHeading{from{opacity:.6;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}
    @keyframes santinoHalo{0%,100%{transform:scale(.94);opacity:.22}50%{transform:scale(1.12);opacity:.42}}
    @media(prefers-reduced-motion:reduce){#mp-result[data-phase="redirecting"] *{animation:none!important;transition:none!important}}
    @media(max-height:640px){#mp-result[data-phase="redirecting"]{justify-content:flex-start}#mp-result[data-phase="redirecting"] .mp-stage{width:86px;height:86px;margin:8px auto}#mp-result[data-phase="redirecting"] .mp-redirect-logo{width:76px;height:76px}#mp-result[data-phase="redirecting"] .mp-foot-note{margin-top:8px}}
  </style>`;
  patch('</head>',css+'</head>');
  return html;
}
