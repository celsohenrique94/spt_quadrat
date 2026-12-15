import type { ReactNode } from "react";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { IconeManualCampo, IconeManualDesenho, IconeSoftwares } from "@/components/Icones";
import { ListaModulos } from "@/components/ListaModulos";
import { listarSoftwaresMenu } from "@/lib/consulta";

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
        nome: "Procedimentos de Desenho",
        resumo: "Símbolos, layers e padrões técnicos dos elementos.",
        caminho: "/manual-desenho/procedimentos",
      },
      {
        nome: "Templates e Materiais",
        resumo: "Arquivos .DWT organizados por contrato e atividade.",
        caminho: "/manual-desenho/templates",
      },
    ],
    icone: <IconeManualDesenho className="size-5" />,
  },
];

export default async function Home() {
  const softwares = await listarSoftwaresMenu();
  const secoes: SecaoManual[] =
    softwares.length === 0
      ? SECOES_MANUAIS
      : [
          ...SECOES_MANUAIS,
          {
            titulo: "Softwares",
            descricao: "Comandos, tutoriais e passo a passo dos programas usados no escritório.",
            modulos: softwares.map(({ nome, caminho }) => ({
              nome,
              resumo: "Comandos, tutoriais e passo a passo.",
              caminho,
            })),
            icone: <IconeSoftwares className="size-5" />,
          },
        ];

  return (
    <>
      <CabecalhoPagina
        titulo="Sistema de Padronização Topográfica"
        descricao="Consulte os padrões de campo e de escritório da Quadrat Topografia: códigos, equipamentos, comandos, templates e rotinas."
      />

      {/* mt-4 soma-se ao gap-6 do <main>: 40px entre o título e os blocos. */}
      <div className="grid grid-cols-1 mt-4 gap-8 md:grid-cols-2">
        {secoes.map((secaoManual) => (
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
