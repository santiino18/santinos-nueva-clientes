import html from "./clientes 7.html";
import {serve} from "./routing.js";
export default {fetch(req,env){return serve(req,env,"client",html)}};
