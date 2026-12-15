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
import { listarElementosConsulta } from "@/lib/consulta";

const TITULO = "Códigos e Elementos";
const DESCRICAO = "Abreviações, orientações e referências visuais para cadastrar cada elemento em campo.";

// Link com um elemento (?item=...): a prévia e a aba mostram o nome e a descrição dele.
export async function generateMetadata({ searchParams }: PageProps<"/manual-campo">): Promise<Metadata> {
  const { item } = await searchParams;
  const elemento = (await listarElementosConsulta()).find(({ slug }) => slug === item);
  if (!elemento) return { title: TITULO, description: DESCRICAO };
  return { title: elemento.nome, description: elemento.descricao ?? DESCRICAO };
}

export default async function ManualCampoPage() {
  const elementos = await listarElementosConsulta();

  return (
    <>
      <CabecalhoPagina
        secao="Manual de Campo"
        titulo={TITULO}
        descricao={DESCRICAO}
      />
      <MarcadorPedido />

      {elementos.length === 0 ? (
        <EstadoVazio mensagem="Nenhum elemento cadastrado ainda." />
      ) : (
        <ConsultaReferencia
          idBusca="busca-codigos-campo"
          rotuloBusca="Buscar código ou elemento"
          exemploBusca="Ex.: PST QD, meio-fio, ponto de ônibus"
          itens={elementos.map((elemento) => {
            const midias = [
              ...(elemento.linkFoto
                ? [{ tipo: "foto" as const, rotulo: "Foto de referência", link: elemento.linkFoto }]
                : []),
              ...(elemento.linkVideo
                ? [{ tipo: "video" as const, rotulo: "Vídeo explicativo", link: elemento.linkVideo }]
                : []),
            ];

            return {
              identificador: elemento.slug,
              etiqueta: <Etiqueta>{elemento.codigo}</Etiqueta>,
              nome: elemento.nome,
              complemento: elemento.tipoElemento.nome,
              textoBusca: `${elemento.codigo} ${elemento.nome} ${elemento.categoriaElemento.nome}`,
              detalhe: (
                <>
                  <CabecalhoDetalhe
                    etiqueta={<Etiqueta>{elemento.codigo}</Etiqueta>}
                    titulo={elemento.nome}
                    metadados={[
                      { rotulo: "Tipo", valor: elemento.tipoElemento.nome },
                      { rotulo: "Categoria", valor: elemento.categoriaElemento.nome },
                    ]}
                  />
                  {elemento.descricao && (
                    <SecaoDetalhe titulo="Como cadastrar">
                      <p className="max-w-[70ch]">{elemento.descricao}</p>
                    </SecaoDetalhe>
                  )}
                  {midias.length > 0 && <GaleriaMidias midias={midias} />}
                  {elemento.observacao && <Observacao>{elemento.observacao}</Observacao>}
                </>
              ),
            };
          })}
        />
      )}
    </>
  );
}
