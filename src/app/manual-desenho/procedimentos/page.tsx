import type { Metadata } from "next";
import { CabecalhoDetalhe } from "@/components/CabecalhoDetalhe";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { ConsultaReferencia } from "@/components/ConsultaReferencia";
import { EstadoVazio } from "@/components/EstadoVazio";
import { Etiqueta } from "@/components/Etiqueta";
import { GaleriaMidias } from "@/components/GaleriaMidias";
import { MarcadorPedido } from "@/components/MarcadorPedido";
import { Observacao } from "@/components/Observacao";
import { SecaoDetalhe } from "@/components/SecaoDetalhe";
import { listarRepresentacoesConsulta } from "@/lib/consulta";

const TITULO = "Procedimentos de Desenho";
const DESCRICAO = "Símbolos, layers e padrões de representação de cada elemento no escritório.";

// Link com um elemento (?item=...): a prévia e a aba mostram o nome dele e a orientação de desenho.
export async function generateMetadata({ searchParams }: PageProps<"/manual-desenho/procedimentos">): Promise<Metadata> {
  const { item } = await searchParams;
  const representacao = (await listarRepresentacoesConsulta()).find(({ slug }) => slug === item);
  if (!representacao) return { title: TITULO, description: DESCRICAO };
  return { title: representacao.nome, description: representacao.descricao ?? DESCRICAO };
}

export default async function ProcedimentosDesenhoPage() {
  const representacoes = await listarRepresentacoesConsulta();

  return (
    <>
      <CabecalhoPagina
        secao="Manual de Desenho"
        titulo={TITULO}
        descricao={DESCRICAO}
      />
      <MarcadorPedido />

      {representacoes.length === 0 ? (
        <EstadoVazio mensagem="Nenhum procedimento de desenho cadastrado ainda." />
      ) : (
        <ConsultaReferencia
          idBusca="busca-procedimentos-desenho"
          rotuloBusca="Buscar layer ou elemento"
          exemploBusca="Ex.: PST QD, MF I, meio-fio"
          itens={representacoes.map((representacao) => {
            const midias = [
              ...(representacao.linkSimbolo
                ? [{ tipo: "simbolo" as const, rotulo: "Símbolo técnico", link: representacao.linkSimbolo }]
                : []),
              ...(representacao.linkVideo
                ? [{ tipo: "video" as const, rotulo: "Vídeo explicativo", link: representacao.linkVideo }]
                : []),
            ];

            return {
              identificador: representacao.slug,
              etiqueta: <Etiqueta>{representacao.codigo}</Etiqueta>,
              nome: representacao.nome,
              textoBusca: `${representacao.codigo} ${representacao.nome}`,
              detalhe: (
                <>
                  <CabecalhoDetalhe
                    etiqueta={<Etiqueta>{representacao.codigo}</Etiqueta>}
                    titulo={representacao.nome}
                  />
                  {midias.length > 0 && <GaleriaMidias midias={midias} />}
                  {representacao.descricao && (
                    <SecaoDetalhe titulo="Como desenhar">
                      <p className="max-w-[70ch]">{representacao.descricao}</p>
                    </SecaoDetalhe>
                  )}
                  {representacao.observacao && <Observacao>{representacao.observacao}</Observacao>}
                </>
              ),
            };
          })}
        />
      )}
    </>
  );
}
