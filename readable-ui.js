// Typography-only accessibility layer. Relative units respect the browser's own
// text preferences; native pinch-zoom and existing reservation logic stay intact.
export const readableStyle = `<style id="santino-readable-ui">
html {font-size:112.5%;}
html body {font-size:1rem;line-height:1.6;}
/* Information and labels: cream-white, less tracking, never tiny decorators. */
.section-kicker,.step-label,.visual-service-time,.barber-card .barber-tag,
.sai-overline,.mp-state,.about-pillars b,.about-seal-copy span{
  font-size:.86rem;line-height:1.4;letter-spacing:.09em;font-weight:600;
}
.section-desc,.hero-lead,.visual-service-desc,.schedule-row,.location-secondary,
.closed-notice,.whatsapp-line-box,.form-error,.whatsapp-bubble pre,footer,
.about-text,.about-pillars span,.about-look-sub,.estado-interactivo,#aviso-mechas,
.selected-meta,.stale-notice,.bar-summary-bottom,.mp-info,.mp-lead,.mp-reason,
.mp-test,.mp-feedback,.mp-foot-note,.mp-mail-pill,.mp-active-guard{
  font-size:1rem;line-height:1.55;
}
.hero-pill,.day-pill,.slot-btn,.btn-open-wa,.btn-copy-wa,.change-service,
.btn-reservar-fixed,.extra,.about-cta,.mp-btn,.mp-cal-link,.mp-active-guard button{
  font-size:.94rem;min-height:46px;line-height:1.35;letter-spacing:.035em;
}
.visual-service-name,.visual-service-price,.location-primary,.selected-details strong,
.bar-service-name,.bar-service-price,.about-look-title{
  font-size:1.15rem;line-height:1.25;
}
.visual-service-name,.barber-card b,.selected-details strong{font-weight:650;}
.visual-service-card,.barber-card,.mp-option{min-height:88px;height:auto;}
.visual-service-top,.bar-summary-top{row-gap:4px;}
.barber-card b{font-size:1.13rem;line-height:1.25;}
.barber-card small{font-size:.95rem;line-height:1.45;overflow-wrap:break-word;}
.day-pill,.slot-btn,.schedule-hours,.bar-summary-top,.bar-summary-bottom,.btn-reservar-fixed{
  white-space:normal;overflow-wrap:break-word;
}
.day-pill,.bar-service-name,.bar-summary-bottom{overflow:visible;text-overflow:clip;}
.day-pill,.slot-btn{padding:9px 6px;min-height:48px;}
.dark-input,.control input,.control select,.sai-field input,.sai-field select,
.sai-input,.sai-search{font-size:1rem;line-height:1.4;min-height:48px;}
input[type="date"],input[type="time"]{min-height:48px;max-width:100%;}
.fixed-bottom-bar{flex-wrap:wrap;gap:9px;}
.fixed-bottom-bar .bar-summary{flex:1 1 145px;min-width:0;}
.fixed-bottom-bar .btn-reservar-fixed{max-width:100%;min-height:50px;padding-inline:14px;}
/* Payment: detailed values and buttons are among the most important text. */
.mp-brand-copy strong{font-size:1.12rem;line-height:1.2;}
.mp-card h2{font-size:clamp(1.65rem,7vw,2.05rem);}
.mp-option strong{font-size:1.05rem;}
.mp-option small{font-size:.94rem;line-height:1.45;}
.mp-auto-row{font-size:.9rem;line-height:1.4;text-align:center;}
.mp-ticket-row{font-size:1rem;gap:8px;min-width:0;}
.mp-ticket-label{font-size:.85rem;letter-spacing:.07em;line-height:1.35;flex:0 1 auto;min-width:0;overflow-wrap:break-word;color:#e8e5df;}
.mp-ticket-val{font-size:1rem;line-height:1.35;min-width:0;}
.mp-ticket-row.is-code .mp-ticket-val{font-size:1.2rem;}
.mp-actions-row{grid-template-columns:repeat(2,minmax(0,1fr));}
.mp-btn{white-space:normal;overflow-wrap:break-word;min-width:0;text-align:center;}
/* The integrated stylist and the tutorial also use readable body text/controls. */
.sai-title{font-size:1.48rem;}
.sai-tag,.sai-context,.sai-msg,.sai-no-results,.sai-params p,.sai-facts summary,
.sai-factrow,.sai-field,.sai-library-toggle,.sai-tool{font-size:1rem;line-height:1.5;}
.sai-meta,.sai-wait,.sai-disclaimer,.sai-status,.sai-quota,.sai-mode,.sai-tool small,
.sai-compose-meta,.sai-factnote,.sai-model-badge,.sai-copy-status{
  font-size:.86rem;line-height:1.45;
}
.sai-chip,.sai-clear,.sai-reserve,.sai-send,.sai-cat,.sai-aux button,.sai-msg-actions button{
  font-size:.94rem;line-height:1.35;min-height:44px;white-space:normal;
}
.sai-params,.sai-panel,.sai-library,.sai-tool{min-width:0;overflow-wrap:break-word;}
#sg-help{font-size:.94rem;}
#sg-panel{max-height:min(calc(var(--sg-v-height,100%) - 28px),520px);}
#sg-panel .sg-overline,#sg-count{font-size:.8rem;letter-spacing:.08em;}
#sg-panel .sg-speaker{font-size:1.18rem;line-height:1.2;}
#sg-copy{font-size:1rem;line-height:1.5;}
#sg-sample,#sg-direction,#sg-note{font-size:.88rem;line-height:1.4;}
#sg-controls{flex-wrap:wrap;gap:8px;}
#sg-panel button,#sg-panel #sg-skip{font-size:.94rem;min-height:46px;line-height:1.3;}
#sg-panel #sg-next{min-width:0;padding-inline:18px;}
/* Real opinion cards and rating controls retain all data at larger sizes. */
html #opiniones .rv-badge,html #opiniones .rv-empty::before{font-size:.88rem;letter-spacing:.08em;line-height:1.4;}
html #opiniones .rv-desc,html #opiniones .rv-card p,html #opiniones .rv-notice,
html #opiniones .rv-empty,html #opiniones .rv-form label:not(.rv-rating){
  font-size:1rem;line-height:1.55;
}
html #opiniones .rv-small,html #opiniones .rv-dist{font-size:.94rem;line-height:1.4;}
html #opiniones .rv-row{grid-template-columns:2.8rem minmax(0,1fr) 2rem;gap:8px;}
html #opiniones .rv-button{font-size:.94rem;min-height:46px;line-height:1.35;white-space:normal;}
html #opiniones .rv-rating-grid{grid-template-columns:repeat(5,minmax(0,1fr));}
html #opiniones .rv-rating{font-size:.94rem;min-height:48px;}
html #opiniones .rv-brand{flex-shrink:0;}
/* Reflow at narrow phone widths without shrinking the actual readable text. */
@media(max-width:420px){
  .mp-actions-row{grid-template-columns:minmax(0,1fr);}
  html #opiniones .rv-summary{grid-template-columns:minmax(0,1fr);}
  html #opiniones .rv-rating-grid{grid-template-columns:repeat(3,minmax(0,1fr));}
  .about-pillars{grid-template-columns:minmax(0,1fr);}
}
@media(max-width:390px){
  .day-pills,.slots-grid{grid-template-columns:repeat(2,minmax(0,1fr));}
  #sg-controls{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));}
  #sg-panel #sg-skip{grid-column:1/-1;text-align:left;}
  #sg-panel #sg-next{grid-column:2;margin-left:0;min-width:0;padding-inline:10px;}
  .mp-ticket-row{display:grid;grid-template-columns:minmax(0,1fr);gap:3px;}
  .mp-ticket-val{text-align:left;}
  .sai-tools{grid-template-columns:minmax(0,1fr);}
}
@media(max-width:360px){
  .hero h1{font-size:clamp(2.7rem,16.8vw,3.75rem)!important;white-space:normal;}
  .fixed-bottom-bar{display:grid;grid-template-columns:minmax(0,1fr);}
  .fixed-bottom-bar .btn-reservar-fixed{width:100%;}
  .visual-service-card{gap:9px;padding:9px;}
  .visual-service-photo{width:60px;height:60px;}
  #sg-panel{padding:14px 12px 12px;}
}
</style>`;

export function readableUI(html){
 if(typeof html!=='string'||html.includes('id="santino-readable-ui"')||!html.includes('</head>'))return html;
 return html.replace('</head>',readableStyle+'\n</head>');
}
