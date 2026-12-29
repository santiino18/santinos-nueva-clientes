// The agenda publishes shop closures. The browser never guesses holidays or
// permits an override; the server remains authoritative for every reservation.
export function holidayClientUI(html){
 if(typeof html!=='string'||html.includes('id="santino-closure-style"'))return html;
 let out=html;
 const patch=(a,b)=>{if(out.indexOf(a)<0||out.indexOf(a)!==out.lastIndexOf(a))throw Error('Holiday UI marker mismatch');out=out.replace(a,()=>b)};
 try{
  patch('<input class="dark-input date-input" type="date" id="campo-dia" name="dia" required />','<input class="dark-input date-input" type="date" id="campo-dia" name="dia" aria-describedby="closure-selected" required />');
  patch('            <!-- 3. Hora -->',`            <div class="closure-calendar" id="closure-calendar">
              <p id="closure-selected" class="closure-selected" role="status" aria-live="polite" hidden></p>
              <details id="closure-details" hidden>
                <summary>Feriados y próximos cierres</summary>
                <p>En los feriados, festividades y el día siguiente a cada uno, Santino’s permanece cerrado.</p>
                <ul id="closure-list"></ul>
              </details>
            </div>
            <!-- 3. Hora -->`);
  patch('      function esDiaAbierto(fecha) {\n        const dia = fecha.getDay();\n        return dia >= 2 && dia <= 6;\n      }',`      function closureReason(fecha){
        if(!fecha)return "";
        const iso=formatearISO(fecha);
        const row=Array.isArray(datosAgenda?.closures)?datosAgenda.closures.find(c=>c&&c.day===iso&&typeof c.reason==="string"):null;
        return row?.reason||"";
      }
      function esDiaAbierto(fecha) {
        if(!fecha||closureReason(fecha))return false;
        const dia=fecha.getDay();
        return dia>=2&&dia<=6;
      }
      function closedDayMessage(fecha){
        const reason=closureReason(fecha);
        return reason?"Cerrado: "+reason+". Elegí otro día disponible.":"Los domingos y lunes Santino’s permanece cerrado. Elegí otro día disponible.";
      }
      function syncClosureCalendar(autoSelect=false){
        const rows=Array.isArray(datosAgenda?.closures)?datosAgenda.closures.filter(c=>c&&typeof c.day==="string"&&typeof c.reason==="string"&&c.day>=datosAgenda.today&&c.day<=datosAgenda.maxDate).sort((a,b)=>a.day.localeCompare(b.day)):[];
        const details=document.getElementById("closure-details"),list=document.getElementById("closure-list");
        const days=obtenerProximosDiasAbiertos(3);
        if(autoSelect&&!campoDia.dataset.userChanged&&days.length&&(!campoDia.value||!esDiaAbierto(parsearISO(campoDia.value)))){
          campoDia.value=formatearISO(days[0]);ultimaFechaProcesada=campoDia.value;
        }
        renderizarPildorasDias(days);
        sincronizarPildorasDias();
        details.hidden=rows.length===0;
        const items=rows.map(c=>{
          const li=document.createElement("li"),date=parsearISO(c.day);
          const strong=document.createElement("strong");
          strong.textContent=date?formatearFechaLarga(date):c.day;
          li.append(strong,document.createTextNode(": "+c.reason));
          return li;
        });
        list.replaceChildren(...items);
      }
      function showSelectedClosure(fecha){
        const reason=closureReason(fecha),el=document.getElementById("closure-selected");
        el.hidden=!reason;el.textContent=reason?closedDayMessage(fecha):"";
        if(reason)campoDia.setAttribute("aria-invalid","true");else campoDia.removeAttribute("aria-invalid");
      }
      function registerServerClosure(fecha,reason){
        if(!fecha||typeof reason!=="string"||!reason||!datosAgenda)return false;
        const day=formatearISO(fecha);
        const entries=Array.isArray(datosAgenda.closures)?datosAgenda.closures:[];
        if(!entries.some(x=>x.day===day)){
          datosAgenda.closures=[...entries,{day,reason}];syncClosureCalendar(false);
        }
        return true;
      }`);
  patch('        const hoy = new Date();\n        return new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());','        const serverDate=parsearISO(datosAgenda?.today);if(serverDate)return serverDate;\n        const hoy = new Date();\n        return new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());');
  patch('        const ahora = new Date();\n        const cursor = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());','        const cursor=obtenerBaseHoy();\n        const max=parsearISO(datosAgenda?.maxDate);let guard=0;');
  patch('        while (resultado.length < cantidad) {','        while(resultado.length<cantidad&&guard++<370&&(!max||cursor<=max)){');
  patch("          barraFechaHora.textContent = 'Elegí un día de mar a sáb';","          barraFechaHora.textContent = cierreBarra(fecha);");
  patch('      function actualizarBarraInferior() {','      function cierreBarra(fecha){return closureReason(fecha)?"Cerrado · Elegí otro día":"Elegí un día de mar a sáb"}\n      function actualizarBarraInferior() {');
  patch("            retryRequest=null;campoDia.value = iso;","            retryRequest=null;campoDia.dataset.userChanged='1';campoDia.value = iso;");
  patch("        retryRequest=null;ultimaFechaProcesada = campoDia.value;","        retryRequest=null;campoDia.dataset.userChanged='1';ultimaFechaProcesada = campoDia.value;");
  patch('      async function renderizarGrillaHoras(fecha, prefetched) {\n        const actual=++consulta, anterior=horaSeleccionada;',`      async function renderizarGrillaHoras(fecha, prefetched) {
        const actual=++consulta, anterior=horaSeleccionada;
        showSelectedClosure(fecha);
        btnReservar.disabled=enviando||!navigator.onLine||!datosAgenda?.barbers?.length||(!esDiaAbierto(fecha)&&!retryRequest);`);
  patch("          aviso.textContent =\n            'Los domingos y lunes Santino’s permanece cerrado. Elegí un día de martes a sábado para ver los horarios.';","          aviso.textContent=closedDayMessage(fecha);");
  patch('          listaHoras=prefetched||respuesta.slots.map(aHora);horasRemotas=listaHoras;llaveHoras=k;','          if(respuesta?.closure&&registerServerClosure(fecha,respuesta.closure)){return renderizarGrillaHoras(fecha,[])}\n          listaHoras=prefetched||respuesta.slots.map(aHora);horasRemotas=listaHoras;llaveHoras=k;');
  patch('if(!fecha||!campoBarbero.value||!datosAgenda||enviando)return;','if(!fecha||!campoBarbero.value||!datosAgenda||enviando||!esDiaAbierto(fecha))return;');
  patch('          const lista=p.slots.map(aHora);','          if(p.closure&&registerServerClosure(fecha,p.closure)){await renderizarGrillaHoras(fecha,[]);return}\n          const lista=p.slots.map(aHora);');
  patch('          const sig=JSON.stringify(snapshot.barbers),anterior=campoBarbero.value,changed=sig!==lastTeam;','          const sig=JSON.stringify(snapshot.barbers),anterior=campoBarbero.value,changed=sig!==lastTeam;\n          const firstSnapshot=!datosAgenda,closuresChanged=JSON.stringify(snapshot.closures||[])!==JSON.stringify(datosAgenda?.closures||[]),dateRangeChanged=snapshot.today!==datosAgenda?.today||snapshot.maxDate!==datosAgenda?.maxDate;');
  patch('          campoDia.min=snapshot.today;campoDia.max=snapshot.maxDate;','          campoDia.min=snapshot.today;campoDia.max=snapshot.maxDate;\n          if(firstSnapshot||closuresChanged||dateRangeChanged||!silent)syncClosureCalendar(firstSnapshot);');
  patch('          btnReservar.disabled=enviando||snapshot.barbers.length===0;','          btnReservar.disabled=enviando||snapshot.barbers.length===0||(!esDiaAbierto(parsearISO(campoDia.value))&&!retryRequest);');
  patch('if(changed||!silent)await renderizarGrillaHoras(parsearISO(campoDia.value));else await refrescarDisponibilidad();','if(changed||closuresChanged||dateRangeChanged||firstSnapshot||!silent)await renderizarGrillaHoras(parsearISO(campoDia.value));else await refrescarDisponibilidad();');
  patch("        if (!esDiaAbierto(fecha)) {\n          mostrarError('Los domingos y lunes estamos cerrados. Elegí un día de martes a sábado.');","        if(!esDiaAbierto(fecha)&&!retryRequest){\n          mostrarError(closedDayMessage(fecha));");
  // Preserve existing payment lookup and idempotent retry: the backend rejects
  // every new booking on a closed date even if a customer manipulates this UI.
  const style=`<style id="santino-closure-style">
    .closure-calendar{margin:0 0 14px;min-width:0}
    .closure-selected{margin:0 0 8px;padding:12px 14px;border:1px solid #8e753b;border-radius:11px;background:#2c2619;color:#f9e3aa;font-size:1rem;line-height:1.5;font-weight:600}
    #closure-details{padding:12px 14px;border:1px solid #4a5034;border-radius:12px;background:#1c2116;color:#e8e5df;font-size:.94rem;line-height:1.5}
    #closure-details summary{min-height:44px;cursor:pointer;display:flex;align-items:center;color:#c8ff3d;font-weight:650}
    #closure-details summary::before{content:"＋";margin-right:9px;color:#c8ff3d}
    #closure-details[open] summary::before{content:"−"}
    #closure-details p{margin:4px 0 10px}
    #closure-list{margin:0;padding-left:1.2em;display:grid;gap:6px;overflow-wrap:break-word}
    #closure-list strong{color:#f5f2eb}
    </style>`;
  patch('</head>',style+'\n</head>');
  return out;
 }catch{return html}
}
