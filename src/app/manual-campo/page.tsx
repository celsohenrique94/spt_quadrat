import { CabecalhoDetalhe } from "@/components/CabecalhoDetalhe";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { ConsultaReferencia } from "@/components/ConsultaReferencia";
import { Etiqueta } from "@/components/Etiqueta";
import { GaleriaMidias } from "@/components/GaleriaMidias";
import { Observacao } from "@/components/Observacao";
import { SecaoDetalhe } from "@/components/SecaoDetalhe";

// Mesmo formato que a tabela elementos_campo vai devolver (com tipo e categoria).
interface ElementoCampoExemplo {
  id: number;
  codigo: string;
  nome: string;
  slug: string;
  tipoElemento: { nome: string };
  categoriaElemento: { nome: string };
  descricao: string | null;
  linkFoto: string | null;
  linkVideo: string | null;
  observacao: string | null;
}

// Em ordem alfabética do código, como o banco vai devolver.
const ELEMENTOS_EXEMPLO: ElementoCampoExemplo[] = [
  {
    id: 2,
    codigo: "MF I",
    nome: "Meio-Fio Inferior Existente",
    slug: "meio-fio-inferior-existente",
    tipoElemento: { nome: "Linha" },
    categoriaElemento: { nome: "Viário" },
    descricao:
      "Coletar os pontos do meio-fio inferior nas seções transversais, incluindo início, fim, interrupções e mudanças de direção.",
    linkFoto: "https://res.cloudinary.com/exemplo/meio-fio.jpg",
    linkVideo: "https://youtu.be/exemplo",
    observacao: "Sempre manter continuidade da linha ao longo do trecho.",
  },
  {
    id: 1,
    codigo: "PST QD",
    nome: "Poste Quadrado",
    slug: "poste-quadrado",
    tipoElemento: { nome: "Ponto" },
    categoriaElemento: { nome: "Postes" },
    descricao:
      "Coletar o ponto no centro da base do poste quadrado e registrar interferências próximas na descrição.",
    linkFoto: "https://res.cloudinary.com/exemplo/poste-quadrado.jpg",
    linkVideo: null,
    observacao: null,
  },
  {
    id: 3,
    codigo: "PTO BUS",
    nome: "Ponto De Ônibus",
    slug: "ponto-de-onibus",
    tipoElemento: { nome: "Ponto" },
    categoriaElemento: { nome: "Mobiliário Urbano" },
    descricao: null,
    linkFoto: null,
    linkVideo: null,
    observacao: "Indicar na observação se possui abrigo.",
  },
];

export default function ManualCampoPage() {
  return (
    <>
      <CabecalhoPagina
        secao="Manual de Campo"
        titulo="Códigos e Elementos"
        descricao="Abreviações, orientações e referências visuais para cadastrar cada elemento em campo."
      />

      <ConsultaReferencia
        idBusca="busca-codigos-campo"
        rotuloBusca="Buscar código ou elemento"
        exemploBusca="Ex.: PST QD, meio-fio, ponto de ônibus"
        itens={ELEMENTOS_EXEMPLO.map((elemento) => {
          const midias = [
            ...(elemento.linkFoto ? [{ tipo: "foto" as const, rotulo: "Foto de referência" }] : []),
            ...(elemento.linkVideo ? [{ tipo: "video" as const, rotulo: "Vídeo explicativo" }] : []),
          ];

          return {
            identificador: String(elemento.id),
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
    </>
  );
}
