import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { CampoAreaTexto, CampoSelecao, CampoTexto } from "@/components/CampoFormulario";
import { EditorPassos } from "@/components/EditorPassos";

// Tutoriais de todos os softwares (Civil 3D, ClickUp…) ficam na mesma tabela.
// As opções de software e categoria virão das tabelas de opções do banco.
export default function AdminTutoriaisPage() {
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina
        secao="Painel Admin"
        titulo="Cadastro de Tutoriais"
        descricao="Cadastre tutoriais do Civil 3D, do ClickUp e de outros softwares."
      />

      <form className="flex flex-col p-5 gap-5 bg-superficie border border-linha rounded-lg sm:p-8">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <CampoSelecao id="admin-tutorial-software" rotulo="Software" opcoes={["Civil 3D", "ClickUp"]} />
          <CampoSelecao
            id="admin-tutorial-categoria"
            rotulo="Categoria"
            opcoes={["Superfícies", "Vetorização", "Organização", "Tarefas"]}
          />
          <CampoTexto id="admin-tutorial-rotulo" rotulo="Rótulo" exemplo="Ex.: SUPERFÍCIE" />
          <CampoTexto id="admin-tutorial-titulo" rotulo="Título" exemplo="Ex.: Criar Superfície" />
          <CampoTexto
            id="admin-tutorial-comando"
            rotulo="Comando"
            exemplo="Ex.: Create Surface"
            opcional
            ocupaLinhaInteira
          />
          <CampoAreaTexto
            id="admin-tutorial-descricao"
            rotulo="Descrição"
            exemplo="Explique para que serve o tutorial."
            ocupaLinhaInteira
          />
          <CampoTexto
            id="admin-tutorial-video"
            rotulo="Vídeo do tutorial (YouTube)"
            tipo="url"
            exemplo="https://youtu.be/..."
            opcional
            ocupaLinhaInteira
          />
        </div>

        <EditorPassos idPrefixo="admin-tutorial" />

        <CampoAreaTexto id="admin-tutorial-observacao" rotulo="Observação" opcional />

        <div className="flex flex-wrap items-center justify-between pt-4 gap-3 border-t border-linha">
          <span className="text-[13px] text-suave">
            Persistência será conectada na etapa do Prisma.
          </span>
          <button
            type="button"
            disabled
            className="inline-flex items-center justify-center min-h-10 px-4 py-2 text-sm font-semibold text-sobre-marca bg-marca border border-marca rounded-md opacity-60 cursor-not-allowed"
          >
            Salvar tutorial
          </button>
        </div>
      </form>
    </div>
  );
}
