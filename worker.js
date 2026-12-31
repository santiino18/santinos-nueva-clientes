import {compactHeroUI} from "./hero-compact.js";
import {clientAppUI} from "./client-app.js";
import {cashSwitchUI} from "./cash-switch.js";
import html from "./clientes-horarios.html";
import reviewsHTML from "./client-reviews.html";
import {serve} from "./routing.js";
import {prioritizeCatalog} from "./catalog-order.js";
import {useBookingMessage} from "./booking-message.js";
import {fastPaymentUX} from "./payment-ux.js";
import {reduceClientLoad} from "./client-load.js";
import {readableUI} from "./readable-ui.js";
import {paymentRedirectUI} from "./payment-redirect.js";
import {holidayClientUI} from "./holiday-client.js";
import {cancelledNoticeUI} from "./cancelled-notice.js";
import {repeatBookingUI} from "./repeat-booking.js";
import {statusNavigationUI} from "./status-navigation.js";
import {privateHistoryUI} from "./private-history.js";
import {customerThemeUI} from "./theme.js";

// The customer site is direct booking. Remove the legacy stylist's entire
// section and its independent client script/styles before serving the page.
// The guided tour is no longer injected.
export function removeCustomerAssistant(page) {
  return page
    .replace(/<style id="santino-ai(?:87)?-style">[\s\S]*?<\/style>/g, "")
    .replace(/<section class="sai" id="santino-ai"(?=\s|>)[^>]*>[\s\S]*?<\/section>/g, "")
    .replace(/<script id="santino-ai-js">[\s\S]*?<\/script>/g, "");
}

const baseCustomerPage=customerThemeUI(privateHistoryUI(statusNavigationUI(repeatBookingUI(cancelledNoticeUI(holidayClientUI(paymentRedirectUI(readableUI(prioritizeCatalog(useBookingMessage(reduceClientLoad(fastPaymentUX(removeCustomerAssistant(html))))).replace("</main>",reviewsHTML+"</main>")))))))));
// Defer the small hero enhancement until the first page request. Avoid
// another full-document transformation during Workers startup validation.
const customerPage=clientAppUI(cashSwitchUI(baseCustomerPage));
let compactCustomerPage;
export default {fetch(req,env){
  // Prevent the old customer AI endpoint from creating new requests.
  if(new URL(req.url).pathname === "/api/ai")
    return Response.json({error:"Esta función no está disponible."},{status:404,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
  const path=new URL(req.url).pathname;
  if((req.method==="GET"||req.method==="HEAD")&&(path==="/"||path==="/clientes")){
    compactCustomerPage ||= compactHeroUI(customerPage);
    return serve(req,env,"client",compactCustomerPage);
  }
  return serve(req,env,"client",customerPage);
}};
