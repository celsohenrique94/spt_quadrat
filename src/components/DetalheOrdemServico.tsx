import Image from "next/image";
import type { ReactNode } from "react";
import { Etiqueta } from "@/components/Etiqueta";
import type { OrdemServicoDetalhe } from "@/lib/leiturasOrdensServico";
import {
  calcularDataPrazo,
  compararComPrazo,
  formatarCep,
  formatarCpfCnpj,
  formatarData,
  formatarTelefone,
  lerDataIso,
  ROTULOS_SITUACAO,
  SEPARADOR_EQUIPES,
} from "@/lib/ordensServico";

interface Informacao {
  rotulo: string;
  valor: ReactNode;
  ocupaLinhaInteira?: boolean;
}

function quantidadeDias(dias: number) {
  return dias === 1 ? "1 dia" : `${dias} dias`;
}

// Só aparecem as informações preenchidas.
function ListaInformacoes({ informacoes, colunas }: { informacoes: Informacao[]; colunas: string }) {
  const preenchidas = informacoes.filter(({ valor }) => valor !== null && valor !== "");
  return (
    <dl className={`grid grid-cols-1 gap-x-6 gap-y-3 ${colunas}`}>
      {preenchidas.map(({ rotulo, valor, ocupaLinhaInteira }) => (
        <div key={rotulo} className={`flex flex-col ${ocupaLinhaInteira ? "col-span-full" : ""}`}>
          <dt className="text-[13px] text-suave">{rotulo}</dt>
          <dd className="text-tinta">{valor}</dd>
        </div>
      ))}
    </dl>
  );
}

function BlocoOrdem({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 break-inside-avoid">
      <h2 className="pb-1.5 text-sm font-bold tracking-wide text-marca uppercase border-b border-linha print:text-tinta">
        {titulo}
      </h2>
      {children}
    </section>
  );
}

const DUAS_COLUNAS = "sm:grid-cols-2 print:grid-cols-2";

export function DetalheOrdemServico({ ordem }: { ordem: OrdemServicoDetalhe }) {
  const { cliente, endereco } = ordem;
  const dataInicio = lerDataIso(ordem.dataInicio);

  return (
    <article className="flex flex-col p-5 gap-7 bg-superficie border border-linha rounded-lg sm:p-8 print:p-0 print:border-0">
      <header className="flex flex-col pb-5 gap-4 border-b border-linha-forte sm:flex-row sm:items-center sm:justify-between print:flex-row print:items-center print:justify-between">
        {/* Na tela escura a logo branca; na impressão, sempre a colorida (o papel é branco). */}
        <Image
          src="/logoquadrat-horizontal.png"
          alt="Logo Quadrat Topografia"
          width={1024}
          height={238}
          loading="eager"
          className="w-auto h-10 dark:hidden print:block!"
        />
        <Image
          src="/logoquadrat-horizontal-branca.png"
          alt=""
          width={1024}
          height={238}
          loading="eager"
          className="hidden w-auto h-10 dark:block print:hidden!"
        />
        <div className="flex flex-col items-start gap-1.5 sm:items-end print:items-end">
          <h1 className="text-[22px]/tight font-bold tracking-tight text-tinta">
            Ordem de serviço nº <span className="tabular-nums">{ordem.numero}</span>
          </h1>
          <Etiqueta>{ROTULOS_SITUACAO[ordem.situacao]}</Etiqueta>
        </div>
      </header>

      <ListaInformacoes
        colunas="grid-cols-2 sm:grid-cols-4 print:grid-cols-4"
        informacoes={[
          { rotulo: "Data de início", valor: formatarData(dataInicio) },
          { rotulo: "Prazo", valor: `${quantidadeDias(ordem.prazoDias)} corridos` },
          { rotulo: "Data-limite", valor: formatarData(calcularDataPrazo(dataInicio, ordem.prazoDias)) },
          {
            rotulo: "Tempo de serviço",
            valor:
              ordem.tempoServicoDias === null
                ? null
                : `${quantidadeDias(ordem.tempoServicoDias)} (${compararComPrazo(ordem.tempoServicoDias, ordem.prazoDias)})`,
          },
        ]}
      />

      <BlocoOrdem titulo="Cliente">
        <ListaInformacoes
          colunas={DUAS_COLUNAS}
          informacoes={[
            { rotulo: "Nome ou razão social", valor: cliente.nome, ocupaLinhaInteira: true },
            { rotulo: "CPF ou CNPJ", valor: formatarCpfCnpj(cliente.cpfCnpj) },
            { rotulo: "Contato", valor: cliente.contato },
            { rotulo: "Telefone", valor: cliente.telefone && formatarTelefone(cliente.telefone) },
            { rotulo: "E-mail", valor: cliente.email },
          ]}
        />
      </BlocoOrdem>

      <BlocoOrdem titulo="Local do serviço">
        <ListaInformacoes
          colunas={DUAS_COLUNAS}
          informacoes={[
            { rotulo: "Endereço", valor: endereco.endereco, ocupaLinhaInteira: true },
            { rotulo: "Bairro / localidade", valor: endereco.bairro },
            { rotulo: "Cidade", valor: `${endereco.cidade} - ${endereco.uf}` },
            { rotulo: "CEP", valor: formatarCep(endereco.cep) },
          ]}
        />
      </BlocoOrdem>

      <BlocoOrdem titulo="Serviço">
        <ListaInformacoes
          colunas={DUAS_COLUNAS}
          informacoes={[
            { rotulo: "Tipo de serviço", valor: ordem.tipoServico },
            {
              rotulo: "Equipe",
              valor: (
                <ul className="flex flex-col gap-1">
                  {ordem.equipe.split(SEPARADOR_EQUIPES).map((equipe, indice) => (
                    // Duas equipes podem ter o mesmo texto: a posição desempata.
                    <li key={`${indice}-${equipe}`}>{equipe}</li>
                  ))}
                </ul>
              ),
            },
            {
              rotulo: "Equipamentos",
              // Um por linha, com a caixa sempre vazia para a equipe marcar à mão na folha impressa.
              valor: (
                <ul className="flex flex-col gap-1.5 mt-1">
                  {ordem.equipamentos.map((equipamento) => (
                    <li key={equipamento} className="flex items-center gap-2">
                      <span aria-hidden="true" className="size-4 shrink-0 border border-linha-forte rounded-sm print:border-tinta" />
                      {equipamento}
                    </li>
                  ))}
                </ul>
              ),
              ocupaLinhaInteira: true,
            },
          ]}
        />
      </BlocoOrdem>

      <BlocoOrdem titulo="Descrição">
        <p className="text-tinta whitespace-pre-line">{ordem.descricao}</p>
      </BlocoOrdem>

      {ordem.observacao && (
        <BlocoOrdem titulo="Observação">
          <p className="text-tinta whitespace-pre-line">{ordem.observacao}</p>
        </BlocoOrdem>
      )}
    </article>
  );
}
