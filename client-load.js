// Bound background reads during bursts of concurrent bookings. Only coalesce
// identical in-flight GETs; POST/payment/reservation actions are never cached.
export function reduceClientLoad(html){
 if(typeof html!=='string'||html.includes('santinoAgendaInflight'))return html;
 let out=html;
 const patch=(a,b)=>{if(out.indexOf(a)<0||out.indexOf(a)!==out.lastIndexOf(a))throw Error('Client load marker mismatch');out=out.replace(a,()=>b)};
 try{
  patch('async function api(path,body,signal){',`const santinoAgendaInflight=new Map();
      function api(path,body,signal){
        if(body!==undefined||signal||!(path==="/api/public"||path.startsWith("/api/slots?")))return apiUnshared(path,body,signal);
        if(santinoAgendaInflight.has(path))return santinoAgendaInflight.get(path);
        const pending=apiUnshared(path,body,signal).finally(()=>{if(santinoAgendaInflight.get(path)===pending)santinoAgendaInflight.delete(path)});
        santinoAgendaInflight.set(path,pending);
        return pending;
      }
      async function apiUnshared(path,body,signal){`);
  patch('async function cargarEquipo(silent=false){',`let agendaRefreshPending=null,agendaRefreshQueued=false,liveRefreshTimer=null,livePaymentLast=0,reconnectAttempts=0,reconnectTimer=null;
      function scheduleLiveRefresh(){
        if(liveRefreshTimer!==null||document.hidden||enviando||retryRequest)return;
        liveRefreshTimer=setTimeout(()=>{
          liveRefreshTimer=null;
          if(!document.hidden&&!enviando&&!retryRequest)cargarEquipo(true);
        },650+Math.random()*350);
      }
      function cargarEquipo(silent=false){
        if(agendaRefreshPending){agendaRefreshQueued=true;return agendaRefreshPending}
        const pending=cargarEquipoImpl(silent).finally(()=>{
          if(agendaRefreshPending===pending)agendaRefreshPending=null;
          if(agendaRefreshQueued){agendaRefreshQueued=false;scheduleLiveRefresh()}
        });
        agendaRefreshPending=pending;
        return pending;
      }
      async function cargarEquipoImpl(silent=false){`);
  patch('if(socket||!datosAgenda||!navigator.onLine)return;','if(socket||!datosAgenda||!navigator.onLine||document.hidden)return;');
  patch("ws.onopen=()=>{estado('Agenda conectada en tiempo real.');refrescarDisponibilidad()};","ws.onopen=()=>{reconnectAttempts=0;clearTimeout(reconnectTimer);reconnectTimer=null;estado('Agenda conectada en tiempo real.');refrescarDisponibilidad()};");
  patch("if(e.data==='refresh'&&!enviando&&!retryRequest){cargarEquipo(true);if(mpLookup&&(mpPollTimer||mpMailTimer||[\"checkout\",\"processing\",\"creating\"].includes(mpCurrentData?.payment)||(mpCurrentData?.has_email&&!mpCurrentData?.email_sent)))mpCheck(false,false)}",
    "if(e.data==='refresh'&&!enviando&&!retryRequest){scheduleLiveRefresh();if(!document.hidden&&mpLookup&&Date.now()-livePaymentLast>=1500&&(mpPollTimer||mpMailTimer||[\"checkout\",\"processing\",\"creating\"].includes(mpCurrentData?.payment)||(mpCurrentData?.has_email&&!mpCurrentData?.email_sent))){livePaymentLast=Date.now();mpCheck(false,false)}}");
  patch('setTimeout(conectar,2500)','if(reconnectTimer===null&&navigator.onLine&&!document.hidden){const delay=Math.min(16000,1500*2**Math.min(reconnectAttempts++,4))+Math.random()*900;reconnectTimer=setTimeout(()=>{reconnectTimer=null;conectar()},delay)}');
  patch("pongTimer=setTimeout(()=>socket?.close(),6500)}catch(_){socket?.close()}}},12000);","pongTimer=setTimeout(()=>socket?.close(),6500)}catch(_){socket?.close()}}},12000+Math.random()*4000);");
  return out;
 }catch{return html}
}
