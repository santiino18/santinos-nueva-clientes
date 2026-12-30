// The customer-approved WhatsApp template, populated only from the successful
// reservation response (the submitted name is a fallback). No simulated or
// hard-coded booking details; no change to payment or reservation requests.
export function formatBookingMessage(r, customer) {
  const date = new Date(r.day + 'T12:00:00Z');
  const day = Number.isFinite(date.getTime())
    ? new Intl.DateTimeFormat('es-AR', {
        weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC'
      }).format(date).replace(',', '')
    : r.day;
  const time = String(Math.floor(r.start / 60)).padStart(2, '0') + ':' +
    String(r.start % 60).padStart(2, '0');
  const price = Number(r.price).toLocaleString('es-AR');
  return [
    '¡Hola, Santino’s! 💈',
    'Reservé un turno a través de la web.',
    '',
    '📋 *DETALLES DE MI RESERVA*',
    '',
    'Cliente: ' + (r.customer || customer),
    'Servicio: ' + r.service,
    'Barbero: ' + r.barber,
    'Fecha: ' + day,
    'Horario: ' + time + ' hs',
    'Duración: ' + r.min + ' minutos',
    'Importe a pagar en el local: $' + price,
    '',
    'Quisiera consultar el importe o modificar mi reserva. ¡Gracias! ✂️',
    '',
    'Referencia de reserva: ' + r.reference
  ].join('\n');
}

// Inject only into the successful local booking branch. Keep the private
// customer's lookup link separately on the result card, not in WhatsApp.
export function useBookingMessage(html) {
  if (typeof html !== 'string') return html;
  const begin = "          const code=r.code||('SNT-'+String(r.reference||'').replace(/-/g,'').slice(0,8).toUpperCase());";
  const end = '          previewWhatsapp.textContent=mensaje;';
  const start = html.indexOf(begin);
  const finish = html.indexOf(end, start);
  const oldCopy = 'const texto = previewWhatsapp.textContent;';
  const before = html.slice(start, finish);
  if (start < 0 || finish < 0 || !before.includes('Envié esta solicitud de turno:') ||
      !before.includes('const mensaje=lineas.join(') ||
      html.indexOf(oldCopy) < 0 || html.indexOf(oldCopy) !== html.lastIndexOf(oldCopy)) return html;
  const replacement = `          const mensaje= (${formatBookingMessage.toString()})(r,nombre);
          const title='📋 *DETALLES DE MI RESERVA*';
          const titleAt=mensaje.indexOf(title);
          const strong=document.createElement('strong');
          strong.textContent='📋 DETALLES DE MI RESERVA';
          previewWhatsapp.replaceChildren(document.createTextNode(mensaje.slice(0,titleAt)),strong,document.createTextNode(mensaje.slice(titleAt+title.length)));
          previewWhatsapp.dataset.waMessage=mensaje;
          let turnLink=document.getElementById('wa-ver-turno');
          if(!turnLink){
            turnLink=document.createElement('a');
            turnLink.id='wa-ver-turno';turnLink.className='btn-copy-wa';
            turnLink.textContent='Ver mi turno';turnLink.target='_blank';turnLink.rel='noopener noreferrer';
            linkAbrirWhatsapp.parentElement.append(turnLink);
          }
          turnLink.hidden=!mpIsHex64(r.lookup);
          if(turnLink.hidden){turnLink.removeAttribute('href');turnLink.style.display='none'}
          else{turnLink.href=location.origin+'/?turno='+encodeURIComponent(r.lookup);turnLink.style.display=''}
`;
  return (html.slice(0,start)+replacement+html.slice(finish+end.length))
    .replace(oldCopy,'const texto = previewWhatsapp.dataset.waMessage || previewWhatsapp.textContent;');
}
