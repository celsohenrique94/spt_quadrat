import type { ReactNode } from "react";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { IconeManualCampo, IconeManualDesenho } from "@/components/Icones";
import { ListaModulos } from "@/components/ListaModulos";

interface ModuloManual {
  nome: string;
  resumo: string;
  caminho: string;
}

interface SecaoManual {
  titulo: string;
  descricao: string;
  modulos: ModuloManual[];
  icone: ReactNode;
}

const SECOES_MANUAIS: SecaoManual[] = [
  {
    titulo: "Manual de Campo",
    descricao:
      "Referência prática para execução de levantamentos topográficos em campo.",
    modulos: [
      {
        nome: "Códigos e Elementos",
        resumo: "Abreviações, fotos e orientações para cadastro em campo.",
        caminho: "/manual-campo",
      },
      {
        nome: "Equipamentos e Procedimentos",
        resumo: "Configuração e operação de cada equipamento, por tipo de aparelho.",
        caminho: "/manual-campo/equipamentos",
      },
    ],
    icone: <IconeManualCampo className="size-5" />,
  },
  {
    titulo: "Manual de Desenho",
    descricao:
      "Padrões técnicos, ferramentas e materiais utilizados na produção em escritório.",
    modulos: [
      {
        nome: "Civil 3D",
        resumo: "Comandos, aplicações e passo a passo.",
        caminho: "/manual-desenho",
      },
      {
        nome: "Procedimentos de Desenho",
        resumo: "Símbolos, layers e padrões técnicos dos elementos.",
        caminho: "/manual-desenho/procedimentos",
      },
      {
        nome: "Templates e Materiais",
        resumo: "Arquivos .DWT organizados por contrato e atividade.",
        caminho: "/manual-desenho/templates",
      },
      {
        nome: "ClickUp",
        resumo: "Rotinas internas, organização e tutoriais de escritório.",
        caminho: "/manual-desenho/clickup",
      },
    ],
    icone: <IconeManualDesenho className="size-5" />,
  },
];

export default function Home() {
  return (
    <>
      <CabecalhoPagina
        titulo="Sistema de Padronização Topográfica"
        descricao="Consulte os padrões de campo e de escritório da Quadrat Topografia: códigos, equipamentos, comandos, templates e rotinas."
      />

      {/* mt-4 soma-se ao gap-6 do <main>: 40px entre o título e os blocos. */}
      <div className="grid grid-cols-1 mt-4 gap-8 md:grid-cols-2">
        {SECOES_MANUAIS.map((secaoManual) => (
          <section key={secaoManual.titulo} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <h2 className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-tinta">
                <span className="grid place-items-center size-9 text-marca bg-marca-clara rounded-lg">
                  {secaoManual.icone}
                </span>
                {secaoManual.titulo}
              </h2>
              <p className="text-[15px] text-suave">{secaoManual.descricao}</p>
            </div>
            <ListaModulos modulos={secaoManual.modulos} />
          </section>
        ))}
      </div>
    </>
  );
}
