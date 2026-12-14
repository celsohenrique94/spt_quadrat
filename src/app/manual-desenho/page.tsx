import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { ConsultaTutoriais } from "@/components/ConsultaTutoriais";
import { listarTutoriaisConsulta, SLUGS_SOFTWARE } from "@/lib/consulta";

export default async function ManualDesenhoPage() {
  const tutoriais = await listarTutoriaisConsulta(SLUGS_SOFTWARE.civil3d);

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
        tutoriais={tutoriais}
      />
    </>
  );
}
