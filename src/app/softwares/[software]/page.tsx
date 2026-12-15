import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { ConsultaTutoriais } from "@/components/ConsultaTutoriais";
import { listarSoftwaresConsulta, listarTutoriaisConsulta } from "@/lib/consulta";

// Uma página para cada software cadastrado em Opções → Softwares. O endereço só é lido dentro do <Suspense>:
// um software cadastrado depois da publicação não existe no build, e a página abre na hora com o "Carregando…".
// Endereço de um software que não existe mostra a página "não encontrada", mas com o código 200 em vez de 404,
// porque a resposta já começou a ser enviada.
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
        descricao={`Comandos, tutoriais e passo a passo do ${software.nome}.`}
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
