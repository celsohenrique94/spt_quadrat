import { CabecalhoDetalhe } from "@/components/CabecalhoDetalhe";
import { ConsultaReferencia } from "@/components/ConsultaReferencia";
import { EstadoVazio } from "@/components/EstadoVazio";
import { Etiqueta } from "@/components/Etiqueta";
import { GaleriaMidias } from "@/components/GaleriaMidias";
import { ListaPassos } from "@/components/ListaPassos";
import { Observacao } from "@/components/Observacao";
import { SecaoDetalhe } from "@/components/SecaoDetalhe";
import type { TutorialConsulta } from "@/lib/consulta";

// Civil 3D, ClickUp e outros softwares usam a mesma tabela e o mesmo layout.

interface PropriedadesConsultaTutoriais {
  idBusca: string;
  rotuloBusca: string;
  exemploBusca: string;
  tutoriais: TutorialConsulta[];
}

export function ConsultaTutoriais({
  idBusca,
  rotuloBusca,
  exemploBusca,
  tutoriais,
}: PropriedadesConsultaTutoriais) {
  if (tutoriais.length === 0) return <EstadoVazio mensagem="Nenhum tutorial cadastrado ainda." />;

  return (
    <ConsultaReferencia
      idBusca={idBusca}
      rotuloBusca={rotuloBusca}
      exemploBusca={exemploBusca}
      itens={tutoriais.map((tutorial) => ({
        identificador: String(tutorial.id),
        etiqueta: <Etiqueta>{tutorial.rotulo}</Etiqueta>,
        nome: tutorial.titulo,
        textoBusca: `${tutorial.rotulo} ${tutorial.titulo} ${tutorial.comando ?? ""} ${tutorial.categoriaTutorial.nome} ${tutorial.descricao}`,
        detalhe: (
          <>
            <CabecalhoDetalhe
              etiqueta={<Etiqueta>{tutorial.rotulo}</Etiqueta>}
              titulo={tutorial.titulo}
              resumo={tutorial.descricao}
              metadados={[
                { rotulo: "Categoria", valor: tutorial.categoriaTutorial.nome },
                ...(tutorial.comando ? [{ rotulo: "Comando", valor: tutorial.comando }] : []),
              ]}
            />
            {tutorial.linkVideo && (
              <GaleriaMidias midias={[{ tipo: "video", rotulo: "Vídeo do tutorial", link: tutorial.linkVideo }]} />
            )}
            <SecaoDetalhe titulo="Passo a passo">
              <ListaPassos passos={tutorial.passos} />
            </SecaoDetalhe>
            {tutorial.observacao && <Observacao>{tutorial.observacao}</Observacao>}
          </>
        ),
      }))}
    />
  );
}
