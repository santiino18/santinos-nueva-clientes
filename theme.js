// Client-only appearance preference. No appointment data, network requests,
// third-party scripts, or booking/payment behavior are changed.
const themeStyle = `<style id="santino-theme-style">
.theme-control.hero-pill{gap:7px;cursor:default;padding:6px 10px 6px 13px;white-space:nowrap}
.theme-control svg{width:17px;height:17px}
#santino-theme-select{color:inherit;background:transparent;border:0;font:600 .94rem/1.35 var(--font-sans);min-height:36px;max-width:100%;cursor:pointer}
#santino-theme-select:focus-visible{outline:2px solid var(--border-gold);outline-offset:2px;border-radius:6px}
#santino-theme-select option{background:var(--bg-card);color:var(--ink-white)}
html[data-santino-theme="light"]{
 color-scheme:light;
 --bg-outer:#cdd2d4;--bg-page:#d9dddf;--bg-card:#e5e8ea;--bg-field:#dfe3e5;--bg-field-hover:#d3d8da;--bg-active-card:#eaf5d1;
 --border-card:#c3cace;--border-field:#b7bfc2;--border-gold:#668b16;
 --gold-label:#365600;--gold-price:#365600;--gold-btn-top:#c8ff3d;--gold-btn-bottom:#b5e928;
 --ink-white:#182013;--ink-body:#30382b;--ink-muted:#4e5947;--ink-dark:#141a09;
 --whatsapp-surface:#e7f5e9;--whatsapp-border:#acd1b0;
}
html[data-santino-theme="light"] .mobile-shell{box-shadow:0 14px 50px #18201315}
html[data-santino-theme="light"] .hero-media::after{background:linear-gradient(180deg,transparent 0%,transparent 42%,#d9dddf70 72%,#d9dddf 100%)!important}
html[data-santino-theme="light"] .hero-content{margin-top:-14px!important}
html[data-santino-theme="light"] .hero h1{color:#182013;text-shadow:none}
html[data-santino-theme="light"] .hero h1 .title-italic,html[data-santino-theme="light"] h2 em,html[data-santino-theme="light"] h2 i,html[data-santino-theme="light"] h2 span{color:var(--gold-label)}
html[data-santino-theme="light"] .hero-content>:first-child{text-shadow:none}
html[data-santino-theme="light"] :is(.hero-pill,.schedule-day,.day-pill,.slot-btn,.section-desc strong){color:var(--ink-white)}
html[data-santino-theme="light"] :is(.day-pill,.slot-btn).is-active{background:linear-gradient(#c8ff3d,#b5e928);color:var(--ink-dark)}
html[data-santino-theme="light"] :is(.selection-check,.visual-service-card.is-selected .visual-service-photo::after,.service-choice:checked+.visual-service-card .visual-service-photo::after,.change-service:hover){background:#c8ff3d;color:#141a09}
html[data-santino-theme="light"] .change-service{border-color:#668b16}
html[data-santino-theme="light"] :is(.visual-service-photo,.location-divider){background:#d3d8da;border-color:#b7bfc2}
html[data-santino-theme="light"] .dark-input::placeholder{color:#59634f}
html[data-santino-theme="light"] .date-field-wrap select.date-input option{color:#182013;background:#e5e8ea}
html[data-santino-theme="light"] .date-input::-webkit-calendar-picker-indicator{filter:none}
html[data-santino-theme="light"] :is(.barber-card,.mp-option){background:#dfe3e5;border-color:#b7bfc2;color:#182013}
html[data-santino-theme="light"] :is(.barber-card[aria-pressed="true"],.mp-option:has(input:checked)){background:#eaf5d1;border-color:#668b16;box-shadow:inset 0 0 0 1px #668b1620}
html[data-santino-theme="light"] :is(.barber-card small,.mp-option small,.mp-info){color:#4e5947}
html[data-santino-theme="light"] :is(.barber-card .barber-tag,#aviso-mechas){color:#466500}
html[data-santino-theme="light"] .barber-card .barber-avatar{background:#eaf5d1;color:#365600;border-color:#9cb76f}
html[data-santino-theme="light"] .barber-card[aria-pressed="true"] .barber-avatar{background:#c8ff3d;color:#182013}
html[data-santino-theme="light"] .barber-card:disabled .barber-tag{color:#465143}
html[data-santino-theme="light"] .whatsapp-line-box{background:#dfe3e5;border-color:#c3cace;color:#4e5947}
html[data-santino-theme="light"] .whatsapp-bubble pre{color:#183c23}
html[data-santino-theme="light"] .form-error{color:#8b241a;background:#fce7e3;border-color:#cf9a90}
html[data-santino-theme="light"] .fixed-bottom-bar{background:#e5e8ea;border-color:#c3cace;box-shadow:0 -8px 26px #18201312}
html[data-santino-theme="light"] #arriba{background:#e5e8ea;border-color:#668b16;color:#466500}
html[data-santino-theme="light"] .extra{color:#182013;border-color:#668b16}
html[data-santino-theme="light"] .about-card{background:linear-gradient(#e5e8ea,#dfe3e5);border-color:#c3cace;box-shadow:0 12px 25px #1820130e}
html[data-santino-theme="light"] :is(.about-lead,.about-pillars span){color:#182013}
html[data-santino-theme="light"] :is(.about-text){color:#30382b}
html[data-santino-theme="light"] .about-pillars b{color:#466500}
html[data-santino-theme="light"] .about-look{border-color:#c3cace}
html[data-santino-theme="light"] .about-rule{background:#668b16}
html[data-santino-theme="light"] .mp-card{color:#182013;background:radial-gradient(ellipse at 50% 0%,#eef9d6,#e5e8ea 57%);border-color:#a0b879;box-shadow:0 14px 30px #18201315}
html[data-santino-theme="light"] .mp-card[data-phase="success"]{border-color:#668b16}
html[data-santino-theme="light"] .mp-card[data-phase="rejected"]{background:radial-gradient(ellipse at 50% 0%,#fce2de,#e5e8ea 58%);border-color:#c76a5c}
html[data-santino-theme="light"] :is(.mp-card[data-phase="cancelled"],.mp-card[data-phase="expired"],.mp-card[data-phase="review"]){background:radial-gradient(ellipse at 50% 0%,#fff1d5,#e5e8ea 58%);border-color:#c29a42}
html[data-santino-theme="light"] :is(.mp-brand-copy strong,.mp-card h2,.mp-ticket-val,#mp-submit-error-text){color:#182013}
html[data-santino-theme="light"] :is(.mp-state,.mp-card[data-phase="success"] h2,.mp-ticket-row.is-code .mp-ticket-val,.mp-feedback){color:#365600}
html[data-santino-theme="light"] :is(.mp-card[data-phase="rejected"] .mp-state,.mp-card[data-phase="rejected"] h2){color:#922f25}
html[data-santino-theme="light"] :is(.mp-card[data-phase="cancelled"] .mp-state,.mp-card[data-phase="expired"] .mp-state,.mp-card[data-phase="review"] .mp-state,#mp-result[data-phase="awaiting"] .mp-state){color:#825700}
html[data-santino-theme="light"] .mp-ring-bg{stroke:#c3cace}
html[data-santino-theme="light"] :is(.mp-ring-spin,.mp-glyph-check){stroke:#668b16}
html[data-santino-theme="light"] :is(.mp-card[data-phase="rejected"] .mp-ring-spin,.mp-glyph-x){stroke:#ad3e30}
html[data-santino-theme="light"] :is(.mp-card[data-phase="cancelled"] .mp-ring-spin,.mp-card[data-phase="expired"] .mp-ring-spin,.mp-card[data-phase="review"] .mp-ring-spin,#mp-result[data-phase="awaiting"] .mp-ring-spin,.mp-glyph-clock,.mp-glyph-alert,.mp-card[data-phase="cancelled"] .mp-glyph-x){stroke:#a16f12}
html[data-santino-theme="light"] :is(.mp-lead,.mp-foot-note,.mp-ticket-label){color:#4e5947}
html[data-santino-theme="light"] .mp-ticket{background:#dfe3e5;border-color:#c3cace}
html[data-santino-theme="light"] .mp-ticket-row{border-color:#c3cace}
html[data-santino-theme="light"] :is(.mp-auto-row,.mp-mail-pill,.mp-active-guard){background:#eaf5d1;color:#365600;border-color:#b1c88e}
html[data-santino-theme="light"] :is(.mp-auto-dot,.mp-mail-pill svg){color:#668b16}
html[data-santino-theme="light"] .mp-auto-dot{background:#668b16}
html[data-santino-theme="light"] :is(.mp-reason,.mp-danger){background:#fce7e3;border-color:#cf9a90;color:#8b241a}
html[data-santino-theme="light"] :is(.mp-card[data-phase="cancelled"] .mp-reason,.mp-card[data-phase="expired"] .mp-reason,.mp-card[data-phase="review"] .mp-reason,.mp-test){background:#fff1d5;border-color:#ccaa63;color:#764a00!important}
html[data-santino-theme="light"] :is(.mp-secondary,.mp-ghost,.mp-cal-link){background:#dfe3e5;color:#26331a;border-color:#b1c88e}
html[data-santino-theme="light"] .mp-cal-menu{background:#e5e8ea;border-color:#c3cace}
html[data-santino-theme="light"] #mp-result[data-phase="redirecting"]{background:radial-gradient(ellipse at 50% 38%,#edf8d0,#e5e8ea 80%)}
html[data-santino-theme="light"] #mp-result[data-phase="redirecting"] .mp-state{color:#365600}
html[data-santino-theme="light"] #mp-result[data-phase="redirecting"] .mp-auto-row{background:#eaf5d1}
html[data-santino-theme="light"] .mp-reservations-history{background:#e5e8ea;color:#182013;border-color:#b5c5a2}
html[data-santino-theme="light"] :is(#mp-history-empty,.mp-history-note,#mp-private-info){color:#4e5947}
html[data-santino-theme="light"] :is(#mp-history-summary,#mp-private-clear){color:#365600!important}
html[data-santino-theme="light"] :is(.mp-history-line,.mp-private-actions,#mp-history-detail){border-color:#c3cace}
html[data-santino-theme="light"] :is(.mp-reservations-history button,.mp-history-calendar){background:#dfe3e5;color:#26331a;border-color:#b1c88e}
html[data-santino-theme="light"] :is(#mp-history-new,#mp-compact-new){background:#c8ff3d;color:#141a09;border-color:#8eba23}
html[data-santino-theme="light"] #opiniones{--rv-lime:#466500;--rv-white:#182013;--rv-muted:#4e5947;--rv-line:#b7bfc2}
html[data-santino-theme="light"] #opiniones .rv-frame{background:radial-gradient(ellipse at 0 0,#eef9d6,transparent 42%),#e5e8ea}
html[data-santino-theme="light"] #opiniones :is(.rv-card,.rv-button,.rv-notice,.rv-form input:not([type=radio]),textarea,.rv-rating){background:#dfe3e5;color:#182013;border-color:#b7bfc2}
html[data-santino-theme="light"] #opiniones :is(.rv-primary,.rv-rating:has(input:checked)){background:#c8ff3d;color:#141a09;border-color:#8eba23}
html[data-santino-theme="light"] #opiniones .rv-empty{background:linear-gradient(130deg,#eaf5d1,#dfe3e5)}
html[data-santino-theme="light"] #opiniones .rv-bar{background:#c3cace}
html[data-santino-theme="light"] #opiniones .rv-stars{color:#939f89}

/* Booking first: keep the editorial type and brand accents, quiet the chrome. */
#btn-ir-agenda{background:#c8ff3d;color:#182013;border-color:#a4c82e;font-weight:700}
#btn-ir-agenda svg{color:#365600}
#btn-ir-agenda:focus-visible{outline:2px solid #668b16;outline-offset:3px}
#servicios .section-desc,#reservar .section-desc{max-width:48ch}
#servicios .visual-services{box-shadow:none}
#reservar .booking-step{margin-bottom:18px}
.about-pillars{display:flex;flex-wrap:wrap;gap:8px 16px;padding-top:12px}
.about-pillars li{padding:0;border:0;display:flex;flex-direction:row;align-items:baseline;gap:5px}
.about-pillars b{letter-spacing:.06em}
.about-card{box-shadow:0 6px 18px #18201312}
@media(prefers-reduced-motion:reduce){#btn-ir-agenda{animation:none}}

/* Solid, high-contrast prices and a clearly bounded booking action. */
#btn-reservar.btn-reservar-fixed{border:2px solid #111;box-shadow:none;background:linear-gradient(#c8ff3d,#b5e928);color:#111}
#btn-reservar.btn-reservar-fixed::after{display:none}
#btn-reservar.btn-reservar-fixed:is(:hover,:active){filter:none}
html[data-santino-theme="light"] :is(#barra-precio,.bar-service-price,.visual-service-price,.selected-price){
 color:#203600;-webkit-text-fill-color:#203600;background:none;
 font-family:var(--font-sans);font-weight:700;font-variant-numeric:tabular-nums;
}
html[data-santino-theme="light"] #barra-precio{font-size:1.15rem;line-height:1.3}
html[data-santino-theme="light"] :is(.barber-card,.slot-btn,.day-pill,.dark-input,.date-input,.change-service){border-color:#687277}
html[data-santino-theme="light"] :is(.barber-card[aria-pressed="true"],.slot-btn.is-active,.day-pill.is-active){border-color:#365600}
html[data-santino-theme="light"] :is(button,a,input,select,textarea):focus-visible{outline:2px solid #234b91;outline-offset:3px}
html[data-santino-theme="light"] #btn-reservar:focus-visible{outline:2px solid #234b91;outline-offset:3px}
html[data-santino-theme="dark"] #btn-reservar:focus-visible{outline:2px solid #c8ff3d;outline-offset:3px}

/* Photo-to-page transition: Santino's lime tint, neutral endpoints for legibility. */
.hero-media::after {
  background:linear-gradient(180deg,rgba(16,12,9,.12) 0%,rgba(25,32,12,.35) 38%,rgba(81,105,24,.48) 66%,#15180d 100%) !important;
  pointer-events:none;
}
html[data-santino-theme="light"] .hero-media::after {
  background:linear-gradient(180deg,transparent 0%,rgba(200,255,61,.12) 43%,rgba(180,207,112,.40) 68%,#d9dddf 100%) !important;
}
/* Selection must remain legible over arbitrary service photos and in both themes.
   Do not use the light theme's dark-green label token as the badge fill. */
html[data-santino-theme] .service-choice:checked + .visual-service-card .visual-service-photo::after,html[data-santino-theme] .visual-service-card.is-selected .visual-service-photo::after{
 content:"✓"!important;display:grid!important;place-items:center!important;
 width:29px!important;height:29px!important;right:5px!important;bottom:5px!important;
 background:#c8ff3d!important;color:#101508!important;-webkit-text-fill-color:#101508!important;
 border:2px solid #18210d!important;box-shadow:0 0 0 2px #fff,0 2px 7px #0008!important;
 font:800 19px/1 system-ui,sans-serif!important;opacity:1!important;
 animation:santinoSelectionPop .18s ease-out!important;
}
html[data-santino-theme] .selection-check{background:#c8ff3d!important;color:#101508!important;-webkit-text-fill-color:#101508!important;border:2px solid #18210d;box-shadow:0 0 0 1px #fff;font:800 19px/1 system-ui,sans-serif}
html[data-santino-theme="light"] :is(.service-choice:checked + .visual-service-card,.visual-service-card.is-selected,.barber-card[aria-pressed="true"],.mp-option:has(input:checked),.selected-service){border-color:#365600!important}
html[data-santino-theme] :is(.day-pill.is-active,.slot-btn.is-active){background:#c8ff3d!important;color:#101508!important;-webkit-text-fill-color:#101508!important;border:2px solid #365600!important}
html[data-santino-theme="dark"] :is(.service-choice:checked + .visual-service-card,.visual-service-card.is-selected,.barber-card[aria-pressed="true"],.mp-option:has(input:checked)){border-color:#c8ff3d!important}
@keyframes santinoSelectionPop{from{transform:scale(.9)}to{transform:scale(1)}}
@media(prefers-reduced-motion:reduce){html[data-santino-theme] .service-choice:checked + .visual-service-card .visual-service-photo::after,html[data-santino-theme] .visual-service-card.is-selected .visual-service-photo::after{animation:none!important}}
html[data-santino-theme="light"] :is(button,a,input,select,textarea):focus-visible{outline:3px solid #234b91!important;outline-offset:3px}
html[data-santino-theme="dark"] :is(button,a,input,select,textarea):focus-visible{outline:3px solid #a8caff!important;outline-offset:3px}
</style>`;
const themeScript=`<script id="santino-theme-js">
(()=> {
 const key="santino-client-theme-v2",valid=v=>["auto","light","dark"].includes(v);
 let choice="light";try{const v=localStorage.getItem(key);if(valid(v))choice=v}catch{}
 const system=window.matchMedia("(prefers-color-scheme: light)");
 function apply(){const light=choice==="light"||(choice==="auto"&&system.matches);document.documentElement.setAttribute("data-santino-theme",light?"light":"dark");const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.setAttribute("content",light?"#d9dddf":"#100c09");const select=document.getElementById("santino-theme-select");if(select)select.value=choice}
 apply();
 const changed=()=>{if(choice==="auto")apply()};
 if(system.addEventListener)system.addEventListener("change",changed);else system.addListener?.(changed);
 document.addEventListener("DOMContentLoaded",()=>{const select=document.getElementById("santino-theme-select");if(!select)return;select.value=choice;select.addEventListener("change",()=>{choice=valid(select.value)?select.value:"light";try{localStorage.setItem(key,choice)}catch{}apply()})},{once:true});
 window.addEventListener("storage",e=>{if(e.key===key||e.key===null){choice=valid(e.newValue)?e.newValue:"light";apply()}});
})();
</script>`;
const control=`<label class="hero-pill theme-control" for="santino-theme-select"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.5 1.5m11.2 11.2 1.5 1.5m0-14.2-1.5 1.5M6.4 17.6l-1.5 1.5"/></svg><span>Tema</span><select id="santino-theme-select" aria-label="Tema de la página"><option value="auto">Automático</option><option value="light">Claro</option><option value="dark">Oscuro</option></select></label>`;
// Put the actual booking path before the optional editorial section.
// Move complete sections only, preserving their IDs, links and event handlers.
export function bookingFirstUI(page){
 if(typeof page!=="string")return page;
 const about=page.indexOf('<section id="nosotros"'), services=page.indexOf('<section id="servicios"'),
   booking=page.indexOf('<section id="reservar"'), location=page.indexOf('<section id="ubicacion"');
 if(!(about>=0&&services>about&&booking>services&&location>booking))return page;
 const block=page.slice(about,services);
 if(!block.trimEnd().endsWith('</section>'))return page;
 return (page.slice(0,about)+page.slice(services,location)+block+page.slice(location))
   .replace('<span>Agendar corte</span>','<span>Reservar turno</span>');
}
export function customerThemeUI(page){
 if(typeof page!=="string"||page.includes('id="santino-theme-style"'))return page;
 const marker='<div class="hero-badges">';
 if(!page.includes(marker)||!page.includes('</head>')||page.indexOf(marker)!==page.lastIndexOf(marker))return page;
 return bookingFirstUI(page).replace(/<div class="hero-badges">[\s\S]*?<\/div>/,m=>m.slice(0,-6)+control+'</div>').replace('</head>',themeStyle+themeScript+'</head>');
}
