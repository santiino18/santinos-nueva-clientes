// Display order only: service IDs, prices, duration, barber eligibility and payment
// rules remain unchanged. The input/label pairs keep their original photos and copy.
export const CATALOG_ORDER = Object.freeze(['mullet','taper','crop','buzz','mechas','combo','barba','corte']);
const START='<div class="model-card visual-services" role="radiogroup" aria-label="Elegí un servicio">';
const END='</div>\n      </section>';
const PAIR=/<input[ ]class="service-choice" type="radio" name="servicio" id="opcion-([a-z]+)" value="\1"(?: checked)? \/>\s*<label class="visual-service-card" for="opcion-\1" data-pick-service="\1" id="card-foto-\1">[\s\S]*?<\/label>/g;
const DEFAULTS=[
 ['id="resumen-servicio">Corte Clásico o Degradé</strong>','id="resumen-servicio">Mullet Moderno</strong>'],
 ['id="resumen-duracion">40 min</span>','id="resumen-duracion">50 min</span>'],
 ['id="resumen-precio">$ 20.000</span>','id="resumen-precio">$ 24.000</span>'],
 ['id="barra-servicio">Corte Clásico</span>','id="barra-servicio">Mullet Moderno</span>'],
 ['id="barra-precio">$ 20.000</span>','id="barra-precio">$ 24.000</span>'],
 ["let servicioSeleccionado = 'corte';","let servicioSeleccionado = 'mullet';"],
 ["seleccionarServicio(inicial ? inicial.value : 'corte', false);","seleccionarServicio(inicial ? inicial.value : 'mullet', false);"]
];
// Fail open if the original HTML structure ever changes. A native restored
// radio selection still wins on initialization; existing checkout lookup and
// saved payment draft remain in the original booking logic.
export function prioritizeCatalog(html){
 if(typeof html!=='string')return html;
 const start=html.indexOf(START);if(start<0)return html;
 const from=start+START.length,end=html.indexOf(END,from);if(end<0)return html;
 const chunk=html.slice(from,end);
 const matches=[...chunk.matchAll(PAIR)];
 if(matches.length!==CATALOG_ORDER.length||chunk.replace(PAIR,'').trim())return html;
 const entries=new Map(matches.map(m=>[m[1],m[0]]));
 if(CATALOG_ORDER.some(id=>!entries.has(id)))return html;
 if(DEFAULTS.some(([old])=>html.indexOf(old)<0||html.indexOf(old)!==html.lastIndexOf(old)))return html;
 const sorted=CATALOG_ORDER.map(id=>{
   let pair=entries.get(id);
   // Replace only the radio tag, never its associated photo/label.
   const i=pair.indexOf('/>'),radio=pair.slice(0,i).replace(/ checked\b/g,'').trimEnd();
   return radio+(id==='mullet'?' checked':'')+' />'+pair.slice(i+2);
 }).join('\n\n          ');
 let result=html.slice(0,from)+'\n          '+sorted+'\n        '+html.slice(end);
 for(const [old,next] of DEFAULTS)result=result.replace(old,next);
 return result;
}
