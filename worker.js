import html from "./clientes-horarios.html";
import {serve} from "./routing.js";
import {injectTutorial} from "./tutorial.js";
const page=injectTutorial(html);
export default {fetch(req,env){return serve(req,env,"client",page)}};
