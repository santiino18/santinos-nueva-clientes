// Compact server-reported reservation status cards after 100 seconds.
// Preserve status, access, and automatic verification while the long card is hidden.
// No reservation, payment, lookup, or receipt is removed or modified.
export function cancelledNoticeUI(html){
 if(typeof html!=="string"||html.includes('id="santino-cancel-notice-style"'))return html;
 let out=html;
 const patch=(a,b)=>{if(out.indexOf(a)<0||out.indexOf(a)!==out.lastIndexOf(a))throw Error("Cancellation marker mismatch");out=out.replace(a,()=>b)};
 try{
  patch('      function mpShow(r,scroll=false,allowCelebrate=true){',`      let mpCancelNoticeId="",mpCancelNoticeKey="",mpCancelNoticeAt=0,mpCancelDelay=null,mpCancelFade=null,mpCancelDismissed=false,mpCancelExplicit=false;
      function mpClearCancelNotice(){
        clearTimeout(mpCancelDelay);clearTimeout(mpCancelFade);
        mpCancelDelay=mpCancelFade=null;mpCancelNoticeId="";mpCancelNoticeKey="";mpCancelNoticeAt=0;mpCancelDismissed=false;
        const card=mpEl("mp-result");card.classList.remove("is-cancel-fading");card.style.removeProperty("--mp-cancel-height");
      }
      function mpNoticeKey(r,phase){
        if(!r||!["success","rejected","cancelled","expired","review","awaiting"].includes(phase)||r.payment==="redirecting")return "";
        return phase+"|"+r.payment+"|"+mpEl("mp-title").textContent;
      }
      function mpNoticeMatches(){
        return !!mpCancelNoticeId&&mpCancelNoticeId===mpLookup&&mpCancelNoticeKey===mpNoticeKey(mpCurrentData,mpLastPhase);
      }
      function mpSyncCompactNotice(){
        const compact=mpEl("mp-compact-notice");
        const visible=mpCancelDismissed&&mpNoticeMatches()&&mpEl("mp-result").hidden;
        compact.hidden=!visible;
        if(visible){
          mpEl("mp-compact-status").textContent=mpEl("mp-title").textContent;
        }
      }
      function mpCancelNoticeTick(){
        if(!mpNoticeMatches())return;
        const card=mpEl("mp-result");
        if(card.hidden||mpCancelDismissed||mpCancelFade!==null)return;
        clearTimeout(mpCancelDelay);mpCancelDelay=null;
        const remaining=mpCancelNoticeAt+100000-Date.now();
        if(remaining>0){mpCancelDelay=setTimeout(mpCancelNoticeTick,remaining);return}
        const noticeId=mpCancelNoticeId,noticeKey=mpCancelNoticeKey;
        const finish=()=>{
          mpCancelFade=null;
          if(mpLookup!==noticeId||mpCancelNoticeId!==noticeId||mpCancelNoticeKey!==noticeKey||!mpNoticeMatches())return;
          mpCancelDismissed=true;
          const hadFocus=card.contains(document.activeElement);
          card.hidden=true;
          card.classList.remove("is-cancel-fading");card.style.removeProperty("--mp-cancel-height");
          mpUpdateGuard();
          if(hadFocus)mpEl("mp-compact-open")?.focus({preventScroll:true});
        };
        if(movimiento.matches){finish();return}
        card.style.setProperty("--mp-cancel-height",card.getBoundingClientRect().height+"px");
        card.classList.add("is-cancel-fading");
        mpCancelFade=setTimeout(finish,500);
      }
      function mpTrackCancelNotice(r,phase,prevStore,sameLookup){
        const key=mpNoticeKey(r,phase);
        if(!key||!mpIsHex64(mpLookup)){
          mpClearCancelNotice();
          if(r.payment!=="verifying")mpCancelExplicit=false;
          return 0;
        }
        const card=mpEl("mp-result");
        if(mpCancelNoticeId!==mpLookup||mpCancelNoticeKey!==key||(mpCancelExplicit&&r.payment!=="verifying")){
          mpClearCancelNotice();
          mpCancelNoticeId=mpLookup;mpCancelNoticeKey=key;
          const prior=Number(prevStore?.cancelNoticeAt);
          const prevKey=prevStore?.noticeKey||(prevStore?.state==="cancelled"&&phase==="cancelled"?key:"");
          mpCancelNoticeAt=!mpCancelExplicit&&sameLookup&&prevKey===key&&prior>0&&prior<=Date.now()?prior:Date.now();
          if(r.payment!=="verifying")mpCancelExplicit=false;
          if(Date.now()-mpCancelNoticeAt>=100000)mpCancelDismissed=true;
        }
        if(mpCancelDismissed)card.hidden=true;
        else mpCancelNoticeTick();
        return mpCancelNoticeAt;
      }
      function mpReopenNotice(){
        const stored=mpReadStore();
        if(!mpIsHex64(mpLookup)&&mpIsHex64(stored?.lookup))mpLookup=stored.lookup;
        if(!mpIsHex64(mpLookup))return;
        mpClearCancelNotice();mpCancelExplicit=true;
        if(mpCurrentData&&(!mpCurrentData.lookup||mpCurrentData.lookup===mpLookup)&&mpNoticeKey(mpCurrentData,mpLastPhase)){
          mpShow(mpCurrentData,true,false);
        }
        if(stored?.lookup===mpLookup)mpPollMode=stored.mode==="local"?"local":"mp";
        mpCheck(false,true);
      }
      document.addEventListener("visibilitychange",()=>{if(!document.hidden)mpCancelNoticeTick()});
      window.addEventListener("pageshow",mpCancelNoticeTick);
      function mpShow(r,scroll=false,allowCelebrate=true){`);
  patch('        if(mpIsHex64(mpLookup)){\n          const nextAnimated=', '        const cancelNoticeAt=mpTrackCancelNotice(r,phase,prevStore,sameLookup);\n        if(mpIsHex64(mpLookup)){\n          const nextAnimated=');
  patch('updatedAt:Date.now(),animated:r.payment==="verifying"?alreadyAnimated:nextAnimated','updatedAt:Date.now(),cancelNoticeAt:r.payment==="verifying"&&sameLookup&&prevStore.noticeKey?prevStore.cancelNoticeAt:cancelNoticeAt,noticeKey:r.payment==="verifying"&&sameLookup&&prevStore.noticeKey?prevStore.noticeKey:mpCancelNoticeKey,animated:r.payment==="verifying"?alreadyAnimated:nextAnimated');
  patch('if(scroll)card.scrollIntoView({behavior:movimiento.matches?"auto":"smooth",block:"start"});','if(scroll&&!card.hidden)card.scrollIntoView({behavior:movimiento.matches?"auto":"smooth",block:"start"});');
  patch('      function mpResetToBook(){\n','      function mpResetToBook(){\n        mpClearCancelNotice();\n');
  patch('        if(vPay&&mpIsHex64(vPay)){','        if(vPay&&mpIsHex64(vPay)){\n          mpCancelExplicit=true;');
  patch('        if(vTurno&&mpIsHex64(vTurno)){','        if(vTurno&&mpIsHex64(vTurno)){\n          mpCancelExplicit=true;');
  patch('      <!-- Sección editorial Sobre nosotros -->',`      <div id="mp-compact-notice" class="mp-active-guard" hidden aria-label="Estado de tu reserva">
        <span id="mp-compact-status" role="status" aria-live="polite"></span>
        <button type="button" id="mp-compact-open">Ver mi reserva</button>
      </div>
      <!-- Sección editorial Sobre nosotros -->`);
  patch('        mpEl("mp-active-guard").hidden=!show;','        mpEl("mp-active-guard").hidden=!show;mpSyncCompactNotice();');
  patch('      mpEl("mp-guard-open").addEventListener("click",()=>{\n        const s=mpReadStore();\n        if(s&&mpIsHex64(s.lookup)){mpLookup=s.lookup;mpPollMode=s.mode==="local"?"local":"mp";mpCheck(true,true)}\n      });','      mpEl("mp-guard-open").addEventListener("click",mpReopenNotice);\n      mpEl("mp-compact-open").addEventListener("click",mpReopenNotice);');
  patch('          mpEl("mp-result").hidden=false;\n          mpEl("mp-auto-row").hidden=false;','          if(!(mpCancelDismissed&&mpNoticeMatches()))mpEl("mp-result").hidden=false;else mpEl("mp-compact-status").textContent="Último estado: "+mpEl("mp-title").textContent+" · Reintentando";\n          mpEl("mp-auto-row").hidden=false;');
  const style=`<style id="santino-cancel-notice-style">
  #mp-result.is-cancel-fading{box-sizing:border-box;overflow:hidden;pointer-events:none;animation:mpCancelFade .5s cubic-bezier(.22,.65,.32,1) both}
  #mp-compact-notice[hidden]{display:none!important}
  #mp-compact-notice{margin:8px 0 18px;min-height:52px;font-size:1rem}
  #mp-compact-open{min-height:44px;font-size:.86rem}
  @keyframes mpCancelFade{0%{max-height:var(--mp-cancel-height);opacity:1}45%{opacity:.18;transform:translateY(-4px)}100%{max-height:0;opacity:0;transform:translateY(-8px);padding-top:0;padding-bottom:0;margin-top:0;margin-bottom:0;border-width:0}}
  @media(prefers-reduced-motion:reduce){#mp-result.is-cancel-fading{animation:none!important}}
  </style>`;
  patch('</head>',style+'</head>');
  return out;
 }catch{return html}
}
