import html from "./clientes-horarios.html";
import reviewsHTML from "./client-reviews.html";
import {serve} from "./routing.js";
import {injectTutorial} from "./tutorial.js";
const customerPage=injectTutorial(html.replace("</main>",reviewsHTML+"</main>"));
export default {fetch(req,env){return serve(req,env,"client",customerPage)}};
