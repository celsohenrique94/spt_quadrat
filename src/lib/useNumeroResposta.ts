import { useState } from "react";
import type { EstadoFormulario } from "@/lib/estadoFormulario";

// O React limpa o formulário a cada resposta do servidor, mas alguns campos guardam o valor na própria
// memória (o editor de passos e o campo de imagem). Usar este número na chave dos campos faz com que
// sejam recriados a cada resposta e voltem com os valores certos, inclusive em dois erros ou dois
// registros seguidos, quando a situação da resposta não muda.
export function useNumeroResposta(estado: EstadoFormulario) {
  const [ultimaResposta, definirUltimaResposta] = useState(estado);
  const [numeroResposta, definirNumeroResposta] = useState(0);
  if (estado !== ultimaResposta) {
    definirUltimaResposta(estado);
    definirNumeroResposta(numeroResposta + 1);
  }
  return numeroResposta;
}
