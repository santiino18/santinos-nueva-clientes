// Check saved, unguessable receipt links only when the customer opens history.
// The server marks the old cancelled/expired snapshot; new ones remain visible.
export function oldStatusVisibilityUI(html){
  const marker='      function mpHistoryRender(){';
  if(!html.includes(marker))throw Error('Missing history renderer');
  const helpers=`
      const historyVisibility=new Map();
      let historyVisibilityPending=false;
      async function checkHistoryVisibility(rows){
        if(historyVisibilityPending)return;
        const unchecked=rows.filter(r=>!historyVisibility.has(r.lookup));
        if(!unchecked.length)return;
        historyVisibilityPending=true;
        await Promise.all(unchecked.map(async r=>{
          try{
            const result=await api("/api/booking",{lookup:r.lookup,visibility_only:true});
            historyVisibility.set(r.lookup,result.lookup===r.lookup&&!result.hide_from_lists);
          }catch{historyVisibility.set(r.lookup,false)}
        }));
        historyVisibilityPending=false;
        mpHistoryRender();
      }
`;
  html=html.replace(marker,helpers+marker);
  const guard='if(!hasRows||!disclosure.open||!privateStillCurrent()){mpHistoryRenderKey="";list.replaceChildren();return}';
  if(!html.includes(guard))throw Error('Missing private history guard');
  html=html.replace(guard,guard+`
        if(rows.some(r=>!historyVisibility.has(r.lookup))){
          list.replaceChildren();mpHistoryRenderKey="";checkHistoryVisibility(rows);return;
        }
        rows=rows.filter(r=>historyVisibility.get(r.lookup)===true);
        if(!rows.length){
          list.replaceChildren();disclosure.hidden=true;empty.hidden=false;
          empty.textContent="No hay reservas visibles en este dispositivo.";mpHistoryRenderKey="";return;
        }`);
  // The original renderer declares rows with const; use a separate filtered list.
  html=html.replace('const box=mpEl("mp-history"),list=mpEl("mp-history-list"),rows=mpHistoryRead();','const box=mpEl("mp-history"),list=mpEl("mp-history-list");let rows=mpHistoryRead();');
  return html;
}
