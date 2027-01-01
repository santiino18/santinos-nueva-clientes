// Responsive, progressive treatment of the customer hero only.
const css = `<style id="santino-compact-hero">
.santino-hero-mark{display:none}
@media(max-width:600px){
  .hero .hero-media{
    height:clamp(170px,31vh,260px)!important;
    height:clamp(170px,31svh,260px)!important;
    max-height:none!important;aspect-ratio:auto!important
  }
  .hero .hero-media img{object-position:center 43%}
  .hero .hero-media::after{pointer-events:none}
  .hero .hero-content{margin-top:-13px!important;padding-top:0;padding-bottom:5px}
  .hero .hero-content .section-kicker{margin-bottom:5px;letter-spacing:.13em}
  .hero h1{
    font-size:clamp(3.15rem,16vw,5rem)!important;
    line-height:1.02!important;margin:0 0 7px!important
  }
  .hero .hero-lead{margin:0 0 12px;line-height:1.45}
  .hero .hero-badges{gap:6px}
  .santino-hero-mark{
    display:block;position:absolute;z-index:3;
    top:10px;left:max(14px,env(safe-area-inset-left,0px));
    width:46px;height:46px;border-radius:12px;overflow:hidden;
    background:#171513;border:1px solid #c8ff3d88;box-shadow:0 3px 12px #0005;
    pointer-events:none
  }
  .santino-hero-mark img{display:block;width:100%;height:100%;object-fit:cover}
  /* In installed iOS web apps the image extends under the native status bar.
     Keep the mark below the notch and maintain contrast for white status text. */
  body.app-standalone .santino-hero-mark{
    top:calc(env(safe-area-inset-top,0px) + 8px)
  }
  body.app-standalone .hero .hero-media::after{
    background:linear-gradient(180deg,rgba(16,12,9,.55) 0%,transparent 30%,rgba(180,207,112,.25) 70%,#d9dddf 100%)!important
  }
  html[data-santino-theme="dark"] body.app-standalone .hero .hero-media::after{
    background:linear-gradient(180deg,rgba(16,12,9,.55) 0%,transparent 30%,rgba(81,105,24,.48) 70%,#15180d 100%)!important
  }
}
@supports(-webkit-touch-callout:none){
  body.app-standalone::before{
    content:"";position:fixed;top:0;left:0;right:0;
    height:env(safe-area-inset-top,0px);z-index:2147483646;pointer-events:none;
    background:#171513
  }
  @media(display-mode:standalone){
    /* iOS draws its status icons over the web viewport in translucent mode.
       An opaque layer prevents scrolling buttons and text showing through. */
    body:not(.app-standalone)::before{
      content:"";position:fixed;top:0;left:0;right:0;
      height:env(safe-area-inset-top,0px);z-index:2147483646;
      pointer-events:none;background:#171513
    }
    body:not(.app-standalone) .santino-hero-mark{top:calc(env(safe-area-inset-top,0px) + 8px)}
  }
}
@media(max-width:600px) and (orientation:landscape) and (max-height:500px){
  .hero .hero-media{height:clamp(120px,34vh,170px)!important}
  .hero h1{font-size:clamp(2.75rem,10vh,3.5rem)!important}
}
</style>`;

export function compactHeroUI(html) {
  if(typeof html!=="string")return html;
  const headEnd=html.indexOf("</head>"),header='<header class="hero" id="portada">';
  if(headEnd<0||html.indexOf('id="santino-compact-hero"')!==-1)return html;
  const headerAt=html.indexOf(header);if(headerAt<0)return html;
  const mark='<span class="santino-hero-mark" aria-hidden="true"><img src="/assets/logo.jpg" alt="" width="46" height="46"></span>';
  const meta='<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">';
  return html.slice(0,headEnd)+css+meta+html.slice(headEnd,headerAt+header.length)+mark+html.slice(headerAt+header.length);
}
