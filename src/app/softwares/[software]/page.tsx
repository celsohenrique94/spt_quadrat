import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { ConsultaTutoriais } from "@/components/ConsultaTutoriais";
import { listarSoftwaresConsulta, listarTutoriaisConsulta } from "@/lib/consulta";

// Uma página para cada software cadastrado em Opções → Softwares. O endereço só é lido dentro do <Suspense>:
// um software cadastrado depois da publicação não existe no build, e a página abre na hora com o "Carregando…".
// Endereço de um software que não existe mostra a página "não encontrada", mas com o código 200 em vez de 404,
// porque a resposta já começou a ser enviada.
function descreverSoftware(nome: string) {
  return `Comandos, tutoriais e passo a passo do ${nome}.`;
}

// O título da prévia do link vem do software do endereço. Para robôs como o do WhatsApp, o Next espera esta leitura
// e põe o título no <head>; para as pessoas, ele chega junto com o resto da página.
// Com um tutorial no endereço (?item=...), a prévia mostra o título e a descrição dele.
export async function generateMetadata({ params, searchParams }: PageProps<"/softwares/[software]">): Promise<Metadata> {
  const [{ software: slug }, { item }] = await Promise.all([params, searchParams]);
  const software = (await listarSoftwaresConsulta()).find((opcao) => opcao.slug === slug);
  if (!software) return {};
  const tutorial = (await listarTutoriaisConsulta(slug)).find((opcao) => opcao.slug === item);
  if (!tutorial) return { title: software.nome, description: descreverSoftware(software.nome) };
  return { title: tutorial.titulo, description: tutorial.descricao };
}

async function ConteudoSoftware({ params }: { params: PageProps<"/softwares/[software]">["params"] }) {
  const { software: slug } = await params;
  const software = (await listarSoftwaresConsulta()).find((item) => item.slug === slug);
  if (!software) notFound();
  const tutoriais = await listarTutoriaisConsulta(slug);

  return (
    <>
      <CabecalhoPagina
        secao="Softwares"
        titulo={software.nome}
        descricao={descreverSoftware(software.nome)}
      />

      <ConsultaTutoriais
        idBusca={`busca-${slug}`}
        rotuloBusca="Buscar tutorial, comando ou categoria"
        exemploBusca="Ex.: nome do tutorial, comando ou categoria"
        tutoriais={tutoriais}
      />
    </>
  );
}

export default function SoftwarePage({ params }: PageProps<"/softwares/[software]">) {
  return (
    <Suspense fallback={<p className="text-sm text-suave">Carregando…</p>}>
      <ConteudoSoftware params={params} />
    </Suspense>
  );
}
