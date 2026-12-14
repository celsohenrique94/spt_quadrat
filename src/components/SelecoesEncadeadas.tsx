"use client";

import { useState } from "react";
import { CampoSelecao, paraOpcoesSelecao, type SemCadastro } from "@/components/CampoFormulario";
import type { OpcaoCadastrada } from "@/lib/tabelasOpcoes";

interface SelecaoEncadeada {
  id: string;
  nome: string;
  rotulo: string;
  opcoes: OpcaoCadastrada[];
  valorInicial: string;
  erro?: string;
  semCadastro: SemCadastro;
}

// Dois selects em que o primeiro filtra o segundo (ex.: Software → Categoria). O segundo fica
// bloqueado até o primeiro ser escolhido e mostra só as opções que pertencem a ele (paiId).
export function SelecoesEncadeadas({ pai, filha }: { pai: SelecaoEncadeada; filha: SelecaoEncadeada }) {
  const [idPai, definirIdPai] = useState(pai.valorInicial);
  const opcoesFilha = filha.opcoes.filter((opcao) => String(opcao.paiId) === idPai);

  return (
    <>
      <CampoSelecao
        id={pai.id}
        nome={pai.nome}
        rotulo={pai.rotulo}
        opcoes={paraOpcoesSelecao(pai.opcoes)}
        valor={idPai}
        aoMudar={definirIdPai}
        erro={pai.erro}
        semCadastro={pai.semCadastro}
      />
      {/* A chave recria o segundo select ao trocar o primeiro, para ele voltar a "Selecione". */}
      <CampoSelecao
        key={idPai}
        id={filha.id}
        nome={filha.nome}
        rotulo={filha.rotulo}
        opcoes={paraOpcoesSelecao(opcoesFilha)}
        valorInicial={idPai === pai.valorInicial ? filha.valorInicial : ""}
        desativado={idPai === ""}
        erro={filha.erro}
        semCadastro={filha.semCadastro}
      />
    </>
  );
}
