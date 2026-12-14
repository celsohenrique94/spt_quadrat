import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { ConsultaTutoriais } from "@/components/ConsultaTutoriais";
import { listarTutoriaisConsulta, SLUGS_SOFTWARE } from "@/lib/consulta";

export default async function ClickUpPage() {
  const tutoriais = await listarTutoriaisConsulta(SLUGS_SOFTWARE.clickup);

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
        tutoriais={tutoriais}
      />
    </>
  );
}
