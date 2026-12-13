import { CabecalhoDetalhe } from "@/components/CabecalhoDetalhe";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { ConsultaReferencia } from "@/components/ConsultaReferencia";
import { Etiqueta } from "@/components/Etiqueta";
import { GaleriaMidias } from "@/components/GaleriaMidias";
import { Observacao } from "@/components/Observacao";
import { SecaoDetalhe } from "@/components/SecaoDetalhe";

// Mesmo formato que a tabela representacoes_desenho vai devolver. A layer é o código do
// elemento, e o nome também vem do elemento.
interface RepresentacaoDesenhoExemplo {
  id: number;
  elementoCampo: {
    id: number;
    codigo: string;
    nome: string;
    slug: string;
  };
  descricao: string | null;
  linkSimbolo: string | null;
  linkVideo: string | null;
  observacao: string | null;
}

// Em ordem alfabética do código, como o banco vai devolver.
const REPRESENTACOES_EXEMPLO: RepresentacaoDesenhoExemplo[] = [
  {
    id: 2,
    elementoCampo: {
      id: 2,
      codigo: "MF I",
      nome: "Meio-Fio Inferior Existente",
      slug: "meio-fio-inferior-existente",
    },
    descricao:
      "Unir os vértices com polilinha 3D contínua respeitando quebras de guia e rampas de acesso.",
    linkSimbolo: null,
    linkVideo: "https://youtu.be/exemplo",
    observacao: "Utilizar como breakline na superfície final.",
  },
  {
    id: 1,
    elementoCampo: {
      id: 1,
      codigo: "PST QD",
      nome: "Poste Quadrado",
      slug: "poste-quadrado",
    },
    descricao:
      "Inserir o bloco padronizado de poste quadrado na coordenada coletada, mantendo escala 1:1 conforme o template.",
    linkSimbolo: "https://res.cloudinary.com/exemplo/simbolo-poste-quadrado.png",
    linkVideo: null,
    observacao: "Não explodir o bloco após a inserção.",
  },
];

export default function ProcedimentosDesenhoPage() {
  return (
    <>
      <CabecalhoPagina
        secao="Manual de Desenho"
        titulo="Procedimentos de Desenho"
        descricao="Símbolos, layers e padrões de representação de cada elemento no escritório."
      />

      <ConsultaReferencia
        idBusca="busca-procedimentos-desenho"
        rotuloBusca="Buscar layer ou elemento"
        exemploBusca="Ex.: PST QD, MF I, meio-fio"
        itens={REPRESENTACOES_EXEMPLO.map((representacao) => {
          const { elementoCampo } = representacao;
          const midias = [
            ...(representacao.linkSimbolo ? [{ tipo: "simbolo" as const, rotulo: "Símbolo técnico" }] : []),
            ...(representacao.linkVideo ? [{ tipo: "video" as const, rotulo: "Vídeo explicativo" }] : []),
          ];

          return {
            identificador: String(representacao.id),
            etiqueta: <Etiqueta>{elementoCampo.codigo}</Etiqueta>,
            nome: elementoCampo.nome,
            textoBusca: `${elementoCampo.codigo} ${elementoCampo.nome}`,
            detalhe: (
              <>
                <CabecalhoDetalhe
                  etiqueta={<Etiqueta>{elementoCampo.codigo}</Etiqueta>}
                  titulo={elementoCampo.nome}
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
    </>
  );
}
