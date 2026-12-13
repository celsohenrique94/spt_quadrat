import { removerAcentos } from "@/lib/tratamentoTexto";

// Remove acentos para que "onibus" encontre "Ônibus" nas buscas feitas em campo.
export function normalizarTexto(texto: string) {
  return removerAcentos(texto).toLowerCase().trim();
}
