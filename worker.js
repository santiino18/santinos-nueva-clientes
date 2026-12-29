import html from "./clientes-horarios.html";
import reviewsHTML from "./client-reviews.html";
import {serve} from "./routing.js";
import {injectTutorial} from "./tutorial.js";
import {prioritizeCatalog} from "./catalog-order.js";
import {useBookingMessage} from "./booking-message.js";
import {fastPaymentUX} from "./payment-ux.js";
const customerPage=injectTutorial(prioritizeCatalog(useBookingMessage(fastPaymentUX(html))).replace("</main>",reviewsHTML+"</main>"));
export default {fetch(req,env){return serve(req,env,"client",customerPage)}};
