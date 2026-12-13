// Remove acentos para que "onibus" encontre "Ônibus" nas buscas feitas em campo.
export function normalizarTexto(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}
