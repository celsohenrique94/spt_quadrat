export const CHAVE_TEMA = "spt-tema";

// Roda no <head> antes da primeira pintura: aplica o tema salvo e evita o "piscar" do claro.
// try/catch porque o localStorage pode estar bloqueado (ex.: navegação privada).
export const SCRIPT_TEMA_INICIAL = `(function(){try{if(localStorage.getItem("${CHAVE_TEMA}")==="escuro")document.documentElement.setAttribute("data-tema","escuro")}catch(e){}})()`;
