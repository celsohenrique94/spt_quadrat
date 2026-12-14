import { CabecalhoDetalhe } from "@/components/CabecalhoDetalhe";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { ConsultaReferencia } from "@/components/ConsultaReferencia";
import { EstadoVazio } from "@/components/EstadoVazio";
import { Etiqueta } from "@/components/Etiqueta";
import { GaleriaMidias } from "@/components/GaleriaMidias";
import { Observacao } from "@/components/Observacao";
import { SecaoDetalhe } from "@/components/SecaoDetalhe";
import { listarRepresentacoesConsulta } from "@/lib/consulta";

export default async function ProcedimentosDesenhoPage() {
  const representacoes = await listarRepresentacoesConsulta();

  return (
    <>
      <CabecalhoPagina
        secao="Manual de Desenho"
        titulo="Procedimentos de Desenho"
        descricao="Símbolos, layers e padrões de representação de cada elemento no escritório."
      />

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
              identificador: String(representacao.id),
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
