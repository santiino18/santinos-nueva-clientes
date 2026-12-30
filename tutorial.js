// The tour is injected only into this customer's HTML at the Worker boundary.
// It deliberately has no API calls, no form writes, and no booking/payment hooks.
const style = `
<style id="santino-guide-style">
#sg-help{font-size:.75rem;font-family:inherit;cursor:pointer;min-height:44px;letter-spacing:inherit}
#sg-help:focus-visible{outline:2px solid #c8ff3d;outline-offset:2px}
html.sg-active{scroll-behavior:auto!important}
#sg-dialog:not([open]){display:none}
#sg-dialog[open]{display:block;position:fixed;inset:0;margin:0;border:0;padding:0;width:100%;height:100%;height:100dvh;max-width:none;max-height:none;background:transparent;color:#f5f2eb;overflow:hidden;overscroll-behavior:contain;box-sizing:border-box}
#sg-dialog::backdrop{background:transparent}
#sg-shade{position:absolute;inset:0;background:rgba(0,0,0,.78);pointer-events:none}
#sg-dialog.sg-spot #sg-shade{background:transparent}
/* On mobile WebKit avoid a composited mask entirely. The real control stays visible. */
#sg-dialog.sg-context #sg-shade{background:rgba(0,0,0,.25)}
/* A clean cut-out, not a new outline around an already outlined control. */
#sg-hole{display:none;position:absolute;border:0;border-radius:14px;box-shadow:0 0 0 180vmax rgba(0,0,0,.78);pointer-events:none;box-sizing:border-box}
#sg-dialog.sg-spot #sg-hole{display:block}
#sg-dialog.sg-measure #sg-hole{display:block;visibility:hidden}
#sg-panel{position:absolute;left:var(--sg-v-center-x,50%);transform:translateX(-50%);bottom:calc(var(--sg-v-bottom,0px) + max(12px,env(safe-area-inset-bottom)));width:min(calc(var(--sg-v-width,100%) - 24px),454px);max-height:min(calc(var(--sg-v-height,100%) - 28px),410px);overflow:auto;overscroll-behavior:contain;box-sizing:border-box;padding:18px 20px 16px;color:#f5f2eb;background:linear-gradient(142deg,#282c1c 0%,#151711 43%,#10110e 100%);border:0;border-radius:22px;box-shadow:0 18px 60px #000a;font-family:var(--font-sans,Jost,system-ui,sans-serif)}
#sg-dialog.sg-top #sg-panel{bottom:auto;top:calc(var(--sg-v-top,0px) + max(12px,env(safe-area-inset-top)))}
#sg-dialog.sg-center #sg-panel{bottom:auto;top:var(--sg-v-center-y,50%);transform:translate(-50%,-50%)}
#sg-panel .sg-brand{display:flex;align-items:center;gap:11px;min-width:0}
#sg-avatar{width:50px;height:50px;flex:none;display:grid;place-items:center;position:relative;color:#c8ff3d;background:#313b1b;border:0;border-radius:17px;box-shadow:inset 0 0 18px #c8ff3d12}
#sg-avatar svg{width:29px;height:29px;transform-origin:center}
#sg-avatar::after{content:'';position:absolute;right:4px;top:4px;width:7px;height:7px;border-radius:50%;background:#c8ff3d;box-shadow:0 0 12px #c8ff3d80}
#sg-panel .sg-voice{min-width:0;flex:1;line-height:1.15}
#sg-panel .sg-overline{display:block;font-weight:650;font-size:10px;letter-spacing:.17em;text-transform:uppercase;color:#c8ff3d}
#sg-panel .sg-speaker{display:block;margin-top:4px;font-family:Anton,Impact,sans-serif;font-weight:400;font-size:19px;color:#f5f2eb;letter-spacing:.025em}
#sg-count{align-self:start;white-space:nowrap;color:#d6dfbf;font-size:10px;letter-spacing:.08em;font-weight:700;margin-top:2px}
#sg-progress{height:3px;margin:13px 0 14px;background:#3d4430;border-radius:4px;overflow:hidden}
#sg-progress span{height:100%;width:0%;display:block;background:#c8ff3d;transition:width .2s ease-out}
#sg-title{margin:0!important;color:#f5f2eb!important;line-height:1.02!important;letter-spacing:0;outline:none!important}
#sg-title-main{display:block;font-family:Anton,Impact,'Arial Narrow',sans-serif;font-size:clamp(29px,7.6vw,42px);font-weight:400;letter-spacing:.018em;text-transform:uppercase;line-height:1.05;overflow-wrap:break-word}
#sg-title-accent{display:block;margin:3px 0 0;font-family:var(--font-serif,'Bodoni Moda',Didot,Georgia,serif);font-weight:500;font-style:italic;font-size:clamp(22px,5.8vw,31px);line-height:1.05;color:#c8ff3d;text-transform:none;overflow-wrap:break-word}
#sg-copy{margin:11px 0 0;color:#f2f1e9;font:500 15px/1.48 var(--font-sans,Jost,system-ui,sans-serif)}
#sg-sample{margin:10px 0 0;color:#c8ff3d;font-size:12px;font-weight:600;line-height:1.35}
#sg-direction{margin:9px 0 0;color:#c8ff3d;font-size:12px;font-weight:650;line-height:1.2}
#sg-note{margin:11px 0 0;color:#bdc6aa;font-size:11px;line-height:1.3;letter-spacing:.015em}
#sg-controls{display:flex;align-items:center;justify-content:space-between;gap:7px;margin-top:13px}
#sg-panel button{min-height:44px;padding:9px 12px;border:0;border-radius:11px;background:#2b3022;color:#f5f2eb;font-size:13px;line-height:1.15;font-weight:650;font-family:inherit;cursor:pointer}
#sg-panel button:focus-visible{outline:2px solid #f5f2eb;outline-offset:-4px}
#sg-panel #sg-next{margin-left:auto;min-width:112px;background:#c8ff3d;color:#10130a;font-weight:800}
#sg-panel #sg-next:focus-visible{outline-color:#14170d}
#sg-panel #sg-skip{padding-inline:4px;color:#d5dcc7;background:transparent;font-size:12px;text-decoration:underline;text-underline-offset:3px}
#sg-panel [hidden]{display:none!important}
#sg-panel.sg-enter #sg-avatar svg{animation:sg-speak .84s ease-in-out 2}
#sg-panel.sg-enter #sg-avatar::after{animation:sg-blink .78s ease-in-out 2}
#sg-panel.sg-enter #sg-title,#sg-panel.sg-enter #sg-copy{animation:sg-reveal .28s ease-out both}
@keyframes sg-speak{0%,100%{transform:rotate(-6deg) scale(.96)}50%{transform:rotate(9deg) scale(1.13)}}
@keyframes sg-blink{0%,100%{opacity:.6}50%{opacity:1}}
@keyframes sg-reveal{from{opacity:.64;transform:translateY(3px)}to{opacity:1;transform:none}}
@media(max-width:350px){#sg-panel{padding:15px 13px 13px}#sg-avatar{width:44px;height:44px;border-radius:14px}#sg-controls{gap:4px}#sg-panel button{padding:8px;font-size:12px}#sg-panel #sg-next{min-width:92px}#sg-title-main{font-size:28px}#sg-title-accent{font-size:22px}#sg-copy{font-size:14px}}
@media(prefers-reduced-motion:reduce){#sg-panel,#sg-panel *,#sg-panel *::after,#sg-progress span{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
</style>`;

const markup = `
<dialog id="sg-dialog" class="sg-center" aria-labelledby="sg-title" aria-describedby="sg-copy sg-note">
  <div id="sg-shade" aria-hidden="true"></div><div id="sg-hole" aria-hidden="true"></div>
  <div id="sg-panel">
    <div class="sg-brand">
      <!-- Same visual identity as #sai-trigger / Tu asesor de estilo; no separate AI service. -->
      <span id="sg-avatar" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3l3.5 9.5L29 16l-9.5 3.5L16 29l-3.5-9.5L3 16l9.5-3.5L16 3Z"/><path d="M25 3v6M22 6h6M7 24v5M4.5 26.5h5"/></svg></span>
      <span class="sg-voice"><span class="sg-overline">SANTINO / IA · GUÍA RÁPIDA</span><span class="sg-speaker">Tu asesor de estilo</span></span>
      <span id="sg-count"></span>
    </div>
    <div id="sg-progress" role="progressbar" aria-label="Progreso del tutorial" aria-valuemin="0" aria-valuemax="5" aria-valuenow="0"><span></span></div>
    <h2 id="sg-title" tabindex="-1"><span id="sg-title-main">¡Hola!</span> <em id="sg-title-accent">Soy Santino IA.</em></h2>
    <p id="sg-copy"></p><p id="sg-sample" hidden></p><p id="sg-direction" hidden aria-hidden="true"></p>
    <p id="sg-note">Guía prearmada · No reserva ni cobra.</p>
    <div id="sg-controls"><button type="button" id="sg-skip">Saltar tutorial</button><button type="button" id="sg-prev" hidden>Atrás</button><button type="button" id="sg-next">Empezar</button></div>
  </div>
</dialog>`;

// Keep browser code literal so a Workers bundler cannot rewrite it or introduce
// server-side helper references into the executable code sent to customers.
const browserScript = String.raw`;(function guide() {
  'use strict';
  const key='santinos-guia-reserva-v1';
  const get=id=>document.getElementById(id);
  const modal=get('sg-dialog');
  const panel=get('sg-panel');
  const hero=document.querySelector('.hero-badges');
  if(!modal||!panel||!hero||typeof modal.showModal!=='function')return;
  const welcome={title:'¡Hola!',accent:'Soy Santino IA.',copy:'Te acompaño a sacar tu turno. Mirá cómo se hace en cinco pasos, sin reservar de verdad.'};
  const steps=[
    {title:'Elegí el corte.',accent:'Tu estilo, tus reglas.',copy:'Mirá el catálogo: cada servicio tiene su precio y duración. Elegí el que más te guste.',targets:['#card-foto-mullet','#titulo-servicios']},
    {title:'Armá tu turno.',accent:'El momento es tuyo.',copy:'Elegí barbero o Cualquiera disponible. Después marcá día y horario libre.',targets:['#barber-grid .barber-card','#barber-grid','#campo-dia','#label-paso-hora']},
    {title:'Tus datos.',accent:'Así de simple.',copy:'En la reserva real, completá tu nombre, teléfono y correo. Nada más.',targets:['#campo-nombre']},
    {title:'Confirmá.',accent:'A un toque.',copy:'Elegí efectivo para confirmar tu turno al instante, o Mercado Pago si está disponible. Tocá Reservar.',targets:['#mp-choice-wrap .mp-option','#btn-reservar','#barra-inferior']},
    {title:'¡Listo!',accent:'Nos vemos ahí.',copy:'Revisá el estado y guardá el enlace. Si elegiste efectivo, pagás cuando vengas; consultanos por WhatsApp si necesitás cambiar algo.',targets:['#mp-view-btn','#mp-result'],sample:'Después de reservar: Ver mi turno'}
  ];
  const heading=get('sg-title'), titleMain=get('sg-title-main'), titleAccent=get('sg-title-accent'), copy=get('sg-copy'), sample=get('sg-sample'), direction=get('sg-direction'), hole=get('sg-hole');
  const next=get('sg-next'), prev=get('sg-prev'), skip=get('sg-skip'), count=get('sg-count'), progress=get('sg-progress');
  if([heading,titleMain,titleAccent,copy,sample,direction,hole,next,prev,skip,count,progress].some(x=>!x))return;
  let storageOK=false, alreadySeen=false;
  try{alreadySeen=!!localStorage.getItem(key);storageOK=true}catch{}
  let active=false,index=0,position=null,opener=null,dirty=false,frame=0;
  let observed=null,observer=null,settling=0,lastGeometry='',stable=0,reposition=false;
  const iosWebKit=typeof navigator!=='undefined'&&(
    /iPad|iPhone|iPod/i.test(navigator.userAgent||'')||
    (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
  );

  const help=document.createElement('button');
  help.type='button';help.id='sg-help';help.className='hero-pill';help.textContent='¿Cómo reservar?';
  help.setAttribute('aria-haspopup','dialog');help.setAttribute('aria-controls','sg-dialog');
  hero.append(help);

  function remember() {try{localStorage.setItem(key,'seen')}catch{}}
  function existingBooking(){
    // Only checks presence of a booking/draft; never parses, displays or logs a token or customer data.
    try{
      if(location.search||location.hash||document.documentElement.dataset.santinoReviewInvite==='1')return true;
      if(['santino-reserva-v2','santino-mp-draft','santino-mp-lookup'].some(k=>localStorage.getItem(k)||sessionStorage.getItem(k)))return true;
      if(!get('mp-result')?.hidden||!get('mp-active-guard')?.hidden)return true;
      return ['campo-nombre','campo-telefono','mp-email'].some(id=>!!get(id)?.value);
    }catch{return true}
  }
  function cleanup(save){
    if(save)remember();
    if(frame){cancelAnimationFrame(frame);frame=0}
    active=false;settling=0;stable=0;lastGeometry='';reposition=false;
    observer?.disconnect();observed=null;
    modal.classList.remove('sg-spot','sg-top','sg-context','sg-measure');
    direction.hidden=true;
    modal.classList.add('sg-center');
    if(modal.open){try{modal.close()}catch{modal.removeAttribute('open')}}
    if(position){try{window.scrollTo({top:position.y,left:position.x,behavior:'auto'})}catch{}}
    document.documentElement.classList.remove('sg-active');
    const focus=opener;
    position=null;opener=null;
    if(focus?.isConnected){try{focus.focus({preventScroll:true})}catch{}}
  }
  function protect(fn){
    return (...args)=>{try{return fn(...args)}catch{
      if(active)cleanup(true);
    }};
  }
  function findTarget(step){
    for(const sel of step?.targets||[]){
      const el=document.querySelector(sel);
      if(!el||el.closest('[hidden]'))continue;
      const rect=el.getBoundingClientRect(),computed=getComputedStyle(el);
      if(rect.width>4&&rect.height>4&&computed.visibility!=='hidden'&&computed.display!=='none')return el;
    }
    return null;
  }
  function isFixed(el){
    for(let e=el;e&&e!==document.body;e=e.parentElement){
      if(getComputedStyle(e).position==='fixed')return true;
    }
    return false;
  }
  // All geometry uses the same coordinate space: getBoundingClientRect().
  // The hole is positioned within the actual dialog, never the page/scroll origin.
  // geometry helpers begin
  function rectIsValid(r){
    return !!r&&[r.left,r.top,r.right,r.bottom,r.width,r.height].every(Number.isFinite)&&r.width>0&&r.height>0;
  }
  function viewportGeometry(overlay,clientWidth,clientHeight,vv){
    if(!rectIsValid(overlay)||!Number.isFinite(clientWidth)||!Number.isFinite(clientHeight)||clientWidth<=0||clientHeight<=0)return null;
    let left=overlay.left,top=overlay.top,right=overlay.right,bottom=overlay.bottom;
    if(vv&&[vv.offsetLeft,vv.offsetTop,vv.width,vv.height].every(Number.isFinite)&&vv.width>0&&vv.height>0){
      left=Math.max(left,vv.offsetLeft);top=Math.max(top,vv.offsetTop);
      right=Math.min(right,vv.offsetLeft+vv.width);bottom=Math.min(bottom,vv.offsetTop+vv.height);
    }
    if(right<=left||bottom<=top)return null;
    return {overlay,visible:{left,top,right,bottom,width:right-left,height:bottom-top},sx:overlay.width/clientWidth,sy:overlay.height/clientHeight,clientWidth,clientHeight};
  }
  function spotlightGeometry(r,viewport,card,gap=14){
    if(!rectIsValid(r)||!viewport||!rectIsValid(card))return null;
    const {visible,overlay,sx,sy}=viewport;
    // Never clip the target, expand it, or share its edges with the speech card.
    if(r.left<visible.left||r.top<visible.top||r.right>visible.right||r.bottom>visible.bottom)return null;
    if(r.bottom>card.top-gap&&r.top<card.bottom+gap)return null;
    return {left:(r.left-overlay.left)/sx,top:(r.top-overlay.top)/sy,width:r.width/sx,height:r.height/sy};
  }
  function contextVisible(r,viewport,card,gap=14){
    if(!rectIsValid(r)||!viewport||!rectIsValid(card))return false;
    const {visible:v}=viewport;
    const left=Math.max(r.left,v.left),right=Math.min(r.right,v.right);
    const top=Math.max(r.top,v.top),bottom=Math.min(r.bottom,v.bottom);
    // A uniform veil may show a naturally clipped portion at the screen edge,
    // but the cue is only used if the real control is readable and separate.
    if(right-left<r.width*.9||bottom-top<r.height*.9)return false;
    return bottom<=card.top-gap||top>=card.bottom+gap;
  }
  function sameRect(a,b,tolerance=.75){
    return rectIsValid(a)&&rectIsValid(b)&&['left','top','right','bottom'].every(k=>Math.abs(a[k]-b[k])<=tolerance);
  }
  function cutoutAllowed(ios,viewport,vv){
    // On iOS the fixed/top-layer compositing can visually lag DOM geometry as Safari's
    // address bar changes. Avoid the mask even when its DOM rect appears correct.
    if(ios||!viewport||Math.abs(viewport.sx-1)>.01||Math.abs(viewport.sy-1)>.01)return false;
    if(vv&&(!Number.isFinite(vv.scale)||Math.abs(vv.scale-1)>.01||Math.abs(vv.offsetLeft)>.5||Math.abs(vv.offsetTop)>.5))return false;
    return true;
  }
  function cornerStyle(computed){
    return {borderTopLeftRadius:computed.borderTopLeftRadius,borderTopRightRadius:computed.borderTopRightRadius,borderBottomRightRadius:computed.borderBottomRightRadius,borderBottomLeftRadius:computed.borderBottomLeftRadius};
  }
  // geometry helpers end
  function mode(value){
    for(const name of ['sg-spot','sg-context','sg-measure'])modal.classList.toggle(name,name===value);
  }
  function centered(){
    mode('');direction.hidden=true;
    modal.classList.remove('sg-top');modal.classList.add('sg-center');
  }
  function currentViewport(){
    const viewport=viewportGeometry(modal.getBoundingClientRect(),modal.clientWidth,modal.clientHeight,window.visualViewport);
    if(!viewport)return null;
    const {visible:v,overlay:o,sx,sy,clientHeight}=viewport;
    const localTop=(v.top-o.top)/sy,localBottom=(v.bottom-o.top)/sy;
    const vars={
      '--sg-v-center-x':((v.left+v.right)/2-o.left)/sx+'px',
      '--sg-v-center-y':((v.top+v.bottom)/2-o.top)/sy+'px',
      '--sg-v-width':v.width/sx+'px','--sg-v-height':v.height/sy+'px',
      '--sg-v-top':localTop+'px','--sg-v-bottom':Math.max(0,clientHeight-localBottom)+'px'
    };
    for(const [name,value] of Object.entries(vars))modal.style.setProperty(name,value);
    return viewport;
  }
  function observeTarget(target){
    if(target===observed)return;
    observer?.disconnect();observed=target;
    if(typeof ResizeObserver!=='undefined'){
      try{
        observer=new ResizeObserver(entries=>scheduleLayout(entries.some(e=>e.target!==panel)));
        observer.observe(panel);observer.observe(modal);
        if(target)observer.observe(target);
      }catch{observer?.disconnect();observer=null}
    }
  }
  function place(doScroll=false){
    if(!active)return;
    const target=findTarget(steps[index-1]);
    observeTarget(target);
    const viewport=currentViewport();
    if(!target||!viewport){centered();return;}
    const fixed=isFixed(target),v=viewport.visible;
    let r=target.getBoundingClientRect();
    if(!rectIsValid(r)){centered();return;}
    const above=fixed&&r.top+r.height/2>v.top+v.height/2;
    modal.classList.remove('sg-center');
    modal.classList.toggle('sg-top',above);
    direction.hidden=false;
    const label=index===1?'la tarjeta del corte':index===2?'las opciones del turno':index===3?'el campo de nombre':index===4?(fixed?'el botón Reservar':'las opciones de pago'):'el estado de tu turno';
    const cue=above?'↓ Mirá '+label+' abajo':'↑ Mirá '+label+' arriba';
    if(direction.textContent!==cue)direction.textContent=cue;
    if(doScroll&&!fixed){
      const p=panel.getBoundingClientRect();
      const available=Math.max(0,p.top-v.top-24);
      const top=v.top+Math.max(10,(available-Math.min(r.height,available))/2);
      window.scrollBy({top:r.top-top,behavior:'auto'});
      r=target.getBoundingClientRect();
    }
    const card=panel.getBoundingClientRect();
    const box=spotlightGeometry(r,viewport,card);
    if(!box){if(contextVisible(r,viewport,card))mode('sg-context');else centered();return;}
    if(!cutoutAllowed(iosWebKit,viewport,window.visualViewport)){mode('sg-context');return;}
    // Wait for scroll/layout/animation to settle before showing the mask. A
    // resize, scroll, animation or changed computed rectangle resets the gate.
    const computed=getComputedStyle(target),corners=cornerStyle(computed);
    if(Math.abs(r.width-target.offsetWidth)>1.5||Math.abs(r.height-target.offsetHeight)>1.5){mode('sg-context');return;}
    const signature=JSON.stringify([r.left,r.top,r.right,r.bottom,viewport.overlay.left,viewport.overlay.top,card.top,card.bottom,...Object.values(corners)]);
    if(signature!==lastGeometry){lastGeometry=signature;stable=0;mode('sg-context');return;}
    if(++stable<2){mode('sg-context');return;}
    if(!Object.values(corners).every(x=>typeof x==='string'&&x.length)){mode('sg-context');return;}
    Object.assign(hole.style,{left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px',...corners});
    mode('sg-measure');
    // Measure the physically positioned hole in rendered coordinates. If it
    // cannot be made exact, never show it. Retain only the contextual view.
    if(sameRect(hole.getBoundingClientRect(),r))mode('sg-spot');
    else mode('sg-context');
  }
  const reflow=protect(()=>{
    frame=0;
    if(!active)return;
    const move=reposition;reposition=false;
    place(move);
    if(--settling>0)frame=requestAnimationFrame(reflow);
  });
  function scheduleLayout(move=false){
    if(!active)return;
    reposition=reposition||move===true;
    stable=0;lastGeometry='';settling=12;
    if(modal.classList.contains('sg-spot'))mode('sg-context');
    if(!frame)frame=requestAnimationFrame(reflow);
  }
  function showStep(){
    const step=steps[index-1]||welcome;
    titleMain.textContent=step.title;titleAccent.textContent=step.accent;copy.textContent=step.copy;
    sample.hidden=!step.sample;sample.textContent=step.sample||'';
    count.textContent=index?String(index).padStart(2,'0')+' / '+String(steps.length).padStart(2,'0'):'5 PASOS';
    progress.setAttribute('aria-valuenow',String(index));
    progress.querySelector('span').style.width=(index/steps.length*100)+'%';
    prev.hidden=index===0;
    next.textContent=index===0?'Empezar':index===steps.length?'Finalizar':'Siguiente';
    panel.classList.remove('sg-enter');void panel.offsetWidth;panel.classList.add('sg-enter');
    heading.focus({preventScroll:true});
    if(frame){cancelAnimationFrame(frame);frame=0;}
    stable=0;lastGeometry='';mode('');
    place(true);scheduleLayout();
  }
  function open(source){
    if(active)return;
    // A manual click is explicit. Automatic opening will never interrupt a draft,
    // a payment return, an existing booking, a deep link or recent user interaction.
    if(source==='auto'&&(!storageOK||alreadySeen||dirty||existingBooking()||document.visibilityState!=='visible'||window.scrollY>25))return;
    position={x:window.scrollX,y:window.scrollY};
    opener=source==='manual'?help:document.activeElement;
    active=true;index=0;
    document.documentElement.classList.add('sg-active');
    try{modal.showModal();showStep()}catch{cleanup(false)}
  }
  const interacted=e=>{if(e.isTrusted&&!active)dirty=true};
  // No listeners mutate the booking form or simulate any client action.
  for(const event of ['pointerdown','input','change','keydown'])document.addEventListener(event,interacted,{capture:true,passive:true});
  help.addEventListener('click',protect(()=>open('manual')));
  skip.addEventListener('click',protect(()=>cleanup(true)));
  prev.addEventListener('click',protect(()=>{if(index>0){index--;showStep()}}));
  next.addEventListener('click',protect(()=>{if(index===steps.length)cleanup(true);else{index++;showStep()}}));
  modal.addEventListener('keydown',protect(e=>{
    if(e.key!=='Tab')return;
    const buttons=[skip,prev,next].filter(b=>!b.hidden&&!b.disabled);
    if(!buttons.length)return;
    const first=buttons[0],last=buttons[buttons.length-1],focused=document.activeElement;
    if(e.shiftKey&&(focused===first||focused===heading)){e.preventDefault();last.focus()}
    else if(!e.shiftKey&&focused===last){e.preventDefault();first.focus()}
  }));
  modal.addEventListener('cancel',e=>{e.preventDefault();cleanup(true)});
  modal.addEventListener('close',()=>{if(active)cleanup(true)});
  window.addEventListener('resize',protect(()=>scheduleLayout(true)),{passive:true});
  window.addEventListener('scroll',protect(scheduleLayout),{passive:true});
  window.visualViewport?.addEventListener('resize',protect(()=>scheduleLayout(true)),{passive:true});
  window.visualViewport?.addEventListener('scroll',protect(scheduleLayout),{passive:true});
  for(const evt of ['transitionrun','transitionend','animationstart','animationend']){
    document.addEventListener(evt,protect(e=>{
      if(active&&observed&&(e.target===observed||e.target.contains?.(observed)))scheduleLayout();
    }),{capture:true,passive:true});
  }
  setTimeout(protect(()=>open('auto')),250);
})();`;

// CSP already permits inline scripts/styles. Only insert into intact HTML and
// never throw on a changed markup shape: the original page remains usable.
export function injectTutorial(html) {
  if(typeof html!=='string'||html.includes('id="sg-dialog"')||!html.includes('</head>')||!html.includes('</body>'))return html;
  const code='<script id="santino-guide-js">'+browserScript+'</script>';
  return html.replace('</head>',()=>style+'\n</head>').replace('</body>',()=>markup+code+'\n</body>');
}
