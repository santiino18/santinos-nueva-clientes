// Dismiss only the visual acknowledgement of a server-confirmed cancellation.
// No reservation, payment, lookup, or receipt is removed or modified.
export function cancelledNoticeUI(html){
 if(typeof html!=="string"||html.includes('id="santino-cancel-notice-style"'))return html;
 let out=html;
 const patch=(a,b)=>{if(out.indexOf(a)<0||out.indexOf(a)!==out.lastIndexOf(a))throw Error("Cancellation marker mismatch");out=out.replace(a,()=>b)};
 try{
  patch('      function mpShow(r,scroll=false,allowCelebrate=true){',`      let mpCancelNoticeId="",mpCancelNoticeAt=0,mpCancelDelay=null,mpCancelFade=null,mpCancelDismissed=false,mpCancelExplicit=false;
      function mpClearCancelNotice(){
        clearTimeout(mpCancelDelay);clearTimeout(mpCancelFade);
        mpCancelDelay=mpCancelFade=null;mpCancelNoticeId="";mpCancelNoticeAt=0;mpCancelDismissed=false;
        const card=mpEl("mp-result");card.classList.remove("is-cancel-fading");card.style.removeProperty("--mp-cancel-height");
      }
      function mpCancelNoticeTick(){
        if(!mpCancelNoticeId||mpCancelNoticeId!==mpLookup||mpCurrentData?.payment!=="cancelled")return;
        const card=mpEl("mp-result");
        if(card.hidden||mpCancelDismissed||mpCancelFade!==null)return;
        clearTimeout(mpCancelDelay);mpCancelDelay=null;
        const remaining=mpCancelNoticeAt+100000-Date.now();
        if(remaining>0){mpCancelDelay=setTimeout(mpCancelNoticeTick,remaining);return}
        const noticeId=mpCancelNoticeId;
        const finish=()=>{
          mpCancelFade=null;
          if(mpLookup!==noticeId||mpCancelNoticeId!==noticeId||mpCurrentData?.payment!=="cancelled")return;
          mpCancelDismissed=true;
          const hadFocus=card.contains(document.activeElement);
          card.hidden=true;
          card.classList.remove("is-cancel-fading");card.style.removeProperty("--mp-cancel-height");
          if(hadFocus)document.getElementById("campo-dia")?.focus({preventScroll:true});
          mpUpdateGuard();
        };
        if(movimiento.matches){finish();return}
        card.style.setProperty("--mp-cancel-height",card.getBoundingClientRect().height+"px");
        card.classList.add("is-cancel-fading");
        mpCancelFade=setTimeout(finish,500);
      }
      function mpTrackCancelNotice(r,phase,prevStore,sameLookup){
        if(phase!=="cancelled"||r.payment!=="cancelled"||!mpIsHex64(mpLookup)){
          mpClearCancelNotice();
          if(r.payment!=="verifying")mpCancelExplicit=false;
          return 0;
        }
        const card=mpEl("mp-result");
        if(mpCancelNoticeId!==mpLookup||mpCancelExplicit){
          mpClearCancelNotice();
          mpCancelNoticeId=mpLookup;
          const prior=Number(prevStore?.cancelNoticeAt);
          mpCancelNoticeAt=!mpCancelExplicit&&sameLookup&&prior>0&&prior<=Date.now()?prior:Date.now();
          mpCancelExplicit=false;
          if(Date.now()-mpCancelNoticeAt>=100000)mpCancelDismissed=true;
        }
        if(mpCancelDismissed)card.hidden=true;
        else mpCancelNoticeTick();
        return mpCancelNoticeAt;
      }
      document.addEventListener("visibilitychange",()=>{if(!document.hidden)mpCancelNoticeTick()});
      window.addEventListener("pageshow",mpCancelNoticeTick);
      function mpShow(r,scroll=false,allowCelebrate=true){`);
  patch('        if(mpIsHex64(mpLookup)){\n          const nextAnimated=', '        const cancelNoticeAt=mpTrackCancelNotice(r,phase,prevStore,sameLookup);\n        if(mpIsHex64(mpLookup)){\n          const nextAnimated=');
  patch('updatedAt:Date.now(),animated:r.payment==="verifying"?alreadyAnimated:nextAnimated','updatedAt:Date.now(),cancelNoticeAt:cancelNoticeAt||(r.payment==="verifying"&&sameLookup?prevStore.cancelNoticeAt:0),animated:r.payment==="verifying"?alreadyAnimated:nextAnimated');
  patch('if(scroll)card.scrollIntoView({behavior:movimiento.matches?"auto":"smooth",block:"start"});','if(scroll&&!card.hidden)card.scrollIntoView({behavior:movimiento.matches?"auto":"smooth",block:"start"});');
  patch('      function mpResetToBook(){\n','      function mpResetToBook(){\n        mpClearCancelNotice();\n');
  patch('        if(vPay&&mpIsHex64(vPay)){','        if(vPay&&mpIsHex64(vPay)){\n          mpCancelExplicit=true;');
  patch('        if(vTurno&&mpIsHex64(vTurno)){','        if(vTurno&&mpIsHex64(vTurno)){\n          mpCancelExplicit=true;');
  const style=`<style id="santino-cancel-notice-style">
  #mp-result[data-phase="cancelled"].is-cancel-fading{box-sizing:border-box;overflow:hidden;pointer-events:none;animation:mpCancelFade .5s cubic-bezier(.22,.65,.32,1) both}
  @keyframes mpCancelFade{0%{max-height:var(--mp-cancel-height);opacity:1}45%{opacity:.18;transform:translateY(-4px)}100%{max-height:0;opacity:0;transform:translateY(-8px);padding-top:0;padding-bottom:0;margin-top:0;margin-bottom:0;border-width:0}}
  @media(prefers-reduced-motion:reduce){#mp-result[data-phase="cancelled"].is-cancel-fading{animation:none!important}}
  </style>`;
  patch('</head>',style+'</head>');
  return out;
 }catch{return html}
}
