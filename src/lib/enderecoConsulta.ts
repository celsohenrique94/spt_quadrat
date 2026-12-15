export const PARAMETRO_ITEM = "item";
export const PARAMETRO_EQUIPAMENTO = "equipamento";
export const PARAMETRO_TERMO = "termo";

// Troca só o endereço, sem ir ao servidor: o Next acompanha o pushState/replaceState e atualiza o useSearchParams.
// "push" cria uma entrada no histórico (o Voltar desfaz); "replace" troca a atual.
export function trocarParametrosEndereco(alterar: (parametros: URLSearchParams) => void, modo: "push" | "replace") {
  const parametros = new URLSearchParams(window.location.search);
  alterar(parametros);
  const consulta = parametros.toString();
  const endereco = `${window.location.pathname}${consulta ? `?${consulta}` : ""}`;

  if (modo === "push") window.history.pushState(null, "", endereco);
  else window.history.replaceState(null, "", endereco);
}
