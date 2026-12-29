// The agenda publishes shop closures. The browser never guesses holidays or
// permits an override; the server remains authoritative for every reservation.
export function holidayClientUI(html){
 if(typeof html!=='string'||html.includes('id="santino-closure-style"'))return html;
 let out=html;
 const patch=(a,b)=>{if(out.indexOf(a)<0||out.indexOf(a)!==out.lastIndexOf(a))throw Error('Holiday UI marker mismatch');out=out.replace(a,()=>b)};
 try{
  patch('<input class="dark-input date-input" type="date" id="campo-dia" name="dia" required />','<select class="dark-input date-input" id="campo-dia" name="dia" required disabled><option value="">Cargando fechas…</option></select>');
  patch('      function esDiaAbierto(fecha) {\n        const dia = fecha.getDay();\n        return dia >= 2 && dia <= 6;\n      }',`      function closureReason(fecha){
        if(!fecha)return "";
        const iso=formatearISO(fecha);
        const row=Array.isArray(datosAgenda?.closures)?datosAgenda.closures.find(c=>c&&c.day===iso&&typeof c.reason==="string"):null;
        return row?.reason||"";
      }
      function esDiaAbierto(fecha) {
        if(!fecha||closureReason(fecha))return false;
        const iso=formatearISO(fecha);
        if(datosAgenda&&(iso<datosAgenda.today||iso>datosAgenda.maxDate))return false;
        const dia=fecha.getDay();
        return dia>=2&&dia<=6;
      }
      function closedDayMessage(){return "Elegí una fecha disponible."}
      function syncClosureCalendar(){
        const days=datosAgenda?obtenerProximosDiasAbiertos(370):[];
        const selected=campoDia.value;
        const options=days.map(date=>{
          const option=document.createElement("option");
          option.value=formatearISO(date);
          option.textContent=formatearFechaLarga(date)+" de "+date.getFullYear();
          return option;
        });
        if(!options.length){
          const option=document.createElement("option");
          option.value="";
          option.textContent=datosAgenda?"No hay fechas disponibles":"Cargando fechas…";
          options.push(option);
        }
        campoDia.replaceChildren(...options);
        campoDia.disabled=!days.length;
        campoDia.value=options.some(o=>o.value===selected)?selected:options[0].value;
        if(campoDia.value!==selected)horaSeleccionada="";
        ultimaFechaProcesada=campoDia.value;
        renderizarPildorasDias(days.slice(0,3));
        sincronizarPildorasDias();
      }
      function registerServerClosure(fecha,reason){
        if(!fecha||typeof reason!=="string"||!reason||!datosAgenda)return false;
        const day=formatearISO(fecha);
        const entries=Array.isArray(datosAgenda.closures)?datosAgenda.closures:[];
        if(!entries.some(x=>x.day===day)){
          datosAgenda.closures=[...entries,{day,reason}];syncClosureCalendar();
        }
        return true;
      }`);
  patch('        const hoy = new Date();\n        return new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());','        const serverDate=parsearISO(datosAgenda?.today);if(serverDate)return serverDate;\n        const hoy = new Date();\n        return new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());');
  patch('        const ahora = new Date();\n        const cursor = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());','        const cursor=obtenerBaseHoy();\n        const max=parsearISO(datosAgenda?.maxDate);let guard=0;');
  patch('        while (resultado.length < cantidad) {','        while(resultado.length<cantidad&&guard++<370&&(!max||cursor<=max)){');
  patch("          barraFechaHora.textContent = 'Elegí un día de mar a sáb';","          barraFechaHora.textContent = cierreBarra(fecha);");
  patch('      function actualizarBarraInferior() {','      function cierreBarra(fecha){return "Elegí una fecha disponible"}\n      function actualizarBarraInferior() {');
  patch('      async function renderizarGrillaHoras(fecha, prefetched) {\n        const actual=++consulta, anterior=horaSeleccionada;',`      async function renderizarGrillaHoras(fecha, prefetched) {
        const actual=++consulta, anterior=horaSeleccionada;
        btnReservar.disabled=enviando||!navigator.onLine||!datosAgenda?.barbers?.length||(!esDiaAbierto(fecha)&&!retryRequest);`);
  patch("          aviso.textContent =\n            'Los domingos y lunes Santino’s permanece cerrado. Elegí un día de martes a sábado para ver los horarios.';","          aviso.textContent=closedDayMessage(fecha);");
  patch('          listaHoras=prefetched||respuesta.slots.map(aHora);horasRemotas=listaHoras;llaveHoras=k;','          if(respuesta?.closure&&registerServerClosure(fecha,respuesta.closure)){return renderizarGrillaHoras(parsearISO(campoDia.value))}\n          listaHoras=prefetched||respuesta.slots.map(aHora);horasRemotas=listaHoras;llaveHoras=k;');
  patch('if(!fecha||!campoBarbero.value||!datosAgenda||enviando)return;','if(!fecha||!campoBarbero.value||!datosAgenda||enviando||!esDiaAbierto(fecha))return;');
  patch('          const lista=p.slots.map(aHora);','          if(p.closure&&registerServerClosure(fecha,p.closure)){await renderizarGrillaHoras(parsearISO(campoDia.value));return}\n          const lista=p.slots.map(aHora);');
  patch('          const sig=JSON.stringify(snapshot.barbers),anterior=campoBarbero.value,changed=sig!==lastTeam;','          const sig=JSON.stringify(snapshot.barbers),anterior=campoBarbero.value,changed=sig!==lastTeam;\n          const firstSnapshot=!datosAgenda,closuresChanged=JSON.stringify(snapshot.closures||[])!==JSON.stringify(datosAgenda?.closures||[]),dateRangeChanged=snapshot.today!==datosAgenda?.today||snapshot.maxDate!==datosAgenda?.maxDate;');
  patch('          campoDia.min=snapshot.today;campoDia.max=snapshot.maxDate;','          if(firstSnapshot||closuresChanged||dateRangeChanged||!silent)syncClosureCalendar();');
  patch('          btnReservar.disabled=enviando||snapshot.barbers.length===0;','          btnReservar.disabled=enviando||snapshot.barbers.length===0||(!esDiaAbierto(parsearISO(campoDia.value))&&!retryRequest);');
  patch('if(changed||!silent)await renderizarGrillaHoras(parsearISO(campoDia.value));else await refrescarDisponibilidad();','if(changed||closuresChanged||dateRangeChanged||firstSnapshot||!silent)await renderizarGrillaHoras(parsearISO(campoDia.value));else await refrescarDisponibilidad();');
  patch("        if (!esDiaAbierto(fecha)) {\n          mostrarError('Los domingos y lunes estamos cerrados. Elegí un día de martes a sábado.');","        if(!esDiaAbierto(fecha)&&!retryRequest){\n          mostrarError(closedDayMessage(fecha));");
  patch('      campoDia.min = formatearISO(obtenerBaseHoy());','      // Only the authoritative server calendar populates the date selector.');
  patch('      const diasAbiertos = obtenerProximosDiasAbiertos(3);','      const diasAbiertos = [];');
  patch('        // Respeta una elección nativa que el navegador pueda haber restaurado.','      }\n      {\n        // Respeta una elección nativa que el navegador pueda haber restaurado.');
  // Preserve existing payment lookup and idempotent retry: the backend rejects
  // every new booking on a closed date even if a customer manipulates this UI.
  const style=`<style id="santino-closure-style">
    .date-field-wrap select.date-input{appearance:none;-webkit-appearance:none;padding-right:42px;cursor:pointer;font-family:inherit;font-size:1rem;min-height:48px;color-scheme:dark}
    .date-field-wrap select.date-input:disabled{cursor:default;opacity:.7}
    .date-field-wrap select.date-input option{color:#f5f2eb;background:#191814}
    .date-field-wrap:has(select.date-input) .date-field-icon{display:block}
    </style>`;
  patch('</head>',style+'\n</head>');
  return out;
 }catch{return html}
}
