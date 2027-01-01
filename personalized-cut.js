// One general service, not a list of additional haircut styles.
export function personalizedCutUI(page) {
  const radio = '<input class="service-choice" type="radio" name="servicio" id="opcion-combo"';
  const config = 'const SERVICIOS = {';
  if (!page.includes(radio) || !page.includes(config)) return page;
  const card = `<input class="service-choice" type="radio" name="servicio" id="opcion-personalizado" value="personalizado" />
  <label class="visual-service-card" for="opcion-personalizado" data-pick-service="personalizado" id="card-foto-personalizado">
    <span class="visual-service-photo" aria-hidden="true" style="display:grid;place-items:center;background:#273518;color:#c8ff3d">
      <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.2 8.2 20 20M14 10l6-6M8.2 15.8 12 12"/></svg>
    </span>
    <span class="visual-service-body">
      <span class="visual-service-top"><span class="visual-service-name">Corte personalizado</span><span class="visual-service-price">$ 20.000</span></span>
      <span class="visual-service-desc">¿Tenés otro estilo en mente? Mostranos una foto al llegar. Corte a máquina o tijera y terminación. Diseños especiales y decoloración se cotizan aparte.</span>
      <span class="visual-service-time">40 min</span>
    </span>
  </label>
  `;
  return page.replace(radio, card + radio).replace(config, config + "\n        personalizado: { nombre: 'Corte personalizado', corto: 'Corte personalizado', precio: '$ 20.000', min: 40 },");
}
