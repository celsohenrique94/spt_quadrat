import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { ConsultaTutoriais, type Tutorial } from "@/components/ConsultaTutoriais";

// Tutoriais do software Civil 3D, em ordem alfabética do título, como o banco vai devolver.
const TUTORIAIS_CIVIL_3D_EXEMPLO: Tutorial[] = [
  {
    id: 1,
    rotulo: "SUPERFÍCIE",
    titulo: "Criar Superfície",
    slug: "criar-superficie",
    comando: "Create Surface",
    descricao:
      "Gerar a superfície TIN do terreno a partir de grupos de pontos e linhas obrigatórias.",
    linkVideo: "https://youtu.be/exemplo",
    passos: [
      {
        descricao: "Abrir a aba Toolspace e clicar com o botão direito em Surfaces.",
        linkFoto: "https://res.cloudinary.com/exemplo/toolspace.png",
        linkVideo: null,
      },
      {
        descricao: "Selecionar Create Surface, definir nome e estilo padrão do template.",
        linkFoto: null,
        linkVideo: null,
      },
      {
        descricao: "Adicionar os Point Groups e Breaklines na definição da superfície.",
        linkFoto: null,
        linkVideo: null,
      },
    ],
    observacao: null,
    categoriaTutorial: { nome: "Superfícies" },
  },
  {
    id: 2,
    rotulo: "SEÇÕES",
    titulo: "Seções",
    slug: "secoes",
    comando: "Create Sample Lines, Create Multiple Views",
    descricao: "Gerar as seções transversais ao longo de um alinhamento.",
    linkVideo: null,
    passos: [
      {
        descricao: "Selecionar o alinhamento e criar as Sample Lines no intervalo do contrato.",
        linkFoto: null,
        linkVideo: null,
      },
      {
        descricao: "Usar Create Multiple Views para gerar as vistas das seções.",
        linkFoto: null,
        linkVideo: null,
      },
    ],
    observacao: "Os padrões de seção podem variar conforme o contrato.",
    categoriaTutorial: { nome: "Superfícies" },
  },
  {
    id: 3,
    rotulo: "VETORIZAÇÃO",
    titulo: "Vetorização",
    slug: "vetorizacao",
    comando: "LINE, PL, PLINE, ARC, CIRCLE, RECTANGLE",
    descricao: "Desenhar as feições levantadas usando linhas, polilinhas e arcos.",
    linkVideo: null,
    passos: [
      {
        descricao: "Definir a layer do elemento antes de desenhar.",
        linkFoto: null,
        linkVideo: null,
      },
      {
        descricao: "Unir os pontos coletados com polilinha, seguindo a ordem do levantamento.",
        linkFoto: null,
        linkVideo: "https://youtu.be/exemplo",
      },
    ],
    observacao: null,
    categoriaTutorial: { nome: "Vetorização" },
  },
];

export default function ManualDesenhoPage() {
  return (
    <>
      <CabecalhoPagina
        secao="Manual de Desenho"
        titulo="Civil 3D"
        descricao="Comandos e passo a passo das rotinas de desenho no Civil 3D."
      />

      <ConsultaTutoriais
        idBusca="busca-civil-3d"
        rotuloBusca="Buscar tutorial, comando ou categoria"
        exemploBusca="Ex.: superfície, Create Surface, seções"
        tutoriais={TUTORIAIS_CIVIL_3D_EXEMPLO}
      />
    </>
  );
}
