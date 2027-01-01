// Retire only the standalone classic service. Keep combos and history intact.
export function retireClassicUI(page) {
  const pair=/<input class="service-choice" type="radio" name="servicio" id="opcion-corte" value="corte"(?: checked)? \/>\s*<label class="visual-service-card" for="opcion-corte" data-pick-service="corte" id="card-foto-corte">[\s\S]*?<\/label>/g;
  return page.replace(pair,"")
    .replace(/        corte: \{\s*nombre: 'Corte Clásico o Degradé',\s*corto: 'Corte Clásico',\s*precio: '\$ 20\.000', min: 40\s*\},\s*/,"")
    .replace("if (!SERVICIOS[idServicio]) return;","if (!SERVICIOS[idServicio] || idServicio==='corte') return;");
}
