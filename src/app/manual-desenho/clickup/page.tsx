import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { ConsultaTutoriais, type Tutorial } from "@/components/ConsultaTutoriais";

// Tutoriais do software ClickUp, em ordem alfabética do título, como o banco vai devolver.
// São rotinas de uso da ferramenta, por isso não têm comando.
const TUTORIAIS_CLICKUP_EXEMPLO: Tutorial[] = [
  {
    id: 4,
    rotulo: "TAREFA",
    titulo: "Criar e atualizar uma tarefa",
    slug: "criar-e-atualizar-uma-tarefa",
    comando: null,
    descricao:
      "Padrão mínimo de preenchimento para rastreabilidade entre campo e escritório.",
    linkVideo: null,
    passos: [
      {
        descricao: "Use a nomenclatura padrão do contrato no título da tarefa.",
        linkFoto: null,
        linkVideo: null,
      },
      {
        descricao: "Preencha prazo, responsável e anexos de levantamento.",
        linkFoto: "https://res.cloudinary.com/exemplo/tarefa-campos.png",
        linkVideo: null,
      },
      {
        descricao: "Atualize o status ao concluir cada etapa do desenho.",
        linkFoto: null,
        linkVideo: null,
      },
    ],
    observacao: null,
    categoriaTutorial: { nome: "Tarefas" },
  },
  {
    id: 5,
    rotulo: "ESPAÇOS E LISTAS",
    titulo: "Estrutura de Espaços e Listas",
    slug: "estrutura-de-espacos-e-listas",
    comando: null,
    descricao:
      "Como localizar corretamente Espaços, Pastas e Listas vinculadas a cada contrato.",
    linkVideo: "https://youtu.be/exemplo",
    passos: [
      {
        descricao: "Identifique o Espaço correspondente ao contrato ou frente de serviço.",
        linkFoto: null,
        linkVideo: null,
      },
      {
        descricao: "Abra a Pasta da obra e localize a Lista da entrega técnica.",
        linkFoto: null,
        linkVideo: null,
      },
      {
        descricao: "Verifique o status e o responsável antes de iniciar a atividade.",
        linkFoto: null,
        linkVideo: null,
      },
    ],
    observacao: "Em caso de dúvida sobre o Espaço correto, consulte o coordenador do contrato.",
    categoriaTutorial: { nome: "Organização" },
  },
];

export default function ClickUpPage() {
  return (
    <>
      <CabecalhoPagina
        secao="Manual de Desenho"
        titulo="ClickUp"
        descricao="Rotinas internas de organização e acompanhamento das entregas no ClickUp."
      />

      <ConsultaTutoriais
        idBusca="busca-clickup"
        rotuloBusca="Buscar rotina, tutorial ou categoria"
        exemploBusca="Ex.: criar tarefa, status, listas"
        tutoriais={TUTORIAIS_CLICKUP_EXEMPLO}
      />
    </>
  );
}
