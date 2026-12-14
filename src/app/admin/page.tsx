import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { ListaModulos } from "@/components/ListaModulos";

interface CadastroAdmin {
  nome: string;
  resumo: string;
  caminho: string;
}

const CADASTROS_ADMIN: CadastroAdmin[] = [
  {
    nome: "Cadastro de Elementos",
    resumo:
      "Códigos topográficos, orientações de campo e escritório, fotos, vídeos e símbolos.",
    caminho: "/admin/elementos",
  },
  {
    nome: "Cadastro de Procedimentos",
    resumo:
      "Configurações de equipamentos, metodologias e etapas operacionais de campo.",
    caminho: "/admin/procedimentos",
  },
  {
    nome: "Cadastro de Tutoriais",
    resumo:
      "Tutoriais do Civil 3D, do ClickUp e de outros softwares, com passo a passo e vídeos.",
    caminho: "/admin/tutoriais",
  },
  {
    nome: "Cadastro de Templates",
    resumo:
      "Arquivos .DWT e materiais organizados por contrato, atividade e versão.",
    caminho: "/admin/templates",
  },
  {
    nome: "Ordens de Serviço",
    resumo:
      "Registro, acompanhamento e impressão das ordens de serviço dos clientes.",
    caminho: "/admin/ordens-servico",
  },
];

export default function AdminPage() {
  return (
    <>
      <CabecalhoPagina
        titulo="Painel Admin"
        descricao="Selecione na barra lateral ou abaixo a base que deseja cadastrar ou atualizar."
      />
      <ListaModulos modulos={CADASTROS_ADMIN} />
    </>
  );
}
