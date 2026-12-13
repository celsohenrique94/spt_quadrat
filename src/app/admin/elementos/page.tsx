import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { CampoAreaTexto, CampoImagem, CampoSelecao, CampoTexto } from "@/components/CampoFormulario";

// Elemento e representação de desenho são salvos juntos, neste mesmo formulário.
// As opções de tipo e categoria virão das tabelas de opções do banco.
export default function AdminElementosPage() {
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina
        secao="Painel Admin"
        titulo="Cadastro de Elementos"
        descricao="Gerencie códigos, orientações de campo e padrões de desenho utilizados no SPT."
      />

      <form className="flex flex-col p-5 gap-6 bg-superficie border border-linha rounded-lg sm:p-8">
        <fieldset>
          <legend className="mb-4 text-base font-semibold text-tinta">Campo</legend>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <CampoTexto id="admin-elemento-codigo" rotulo="Código (também é a layer)" exemplo="Ex.: PST QD" />
            <CampoTexto id="admin-elemento-nome" rotulo="Nome" exemplo="Ex.: Poste Quadrado" />
            <CampoSelecao id="admin-elemento-tipo" rotulo="Tipo" opcoes={["Linha", "Ponto"]} />
            <CampoSelecao
              id="admin-elemento-categoria"
              rotulo="Categoria"
              opcoes={["Drenagem", "Postes", "Viário"]}
            />
            <CampoAreaTexto
              id="admin-elemento-descricao"
              rotulo="Orientações de campo"
              exemplo="Descreva como o elemento deve ser coletado em campo."
              opcional
              ocupaLinhaInteira
            />
            <CampoImagem id="admin-elemento-foto" rotulo="Foto" opcional />
            <CampoTexto
              id="admin-elemento-video"
              rotulo="Vídeo (YouTube)"
              tipo="url"
              exemplo="https://youtu.be/..."
              opcional
            />
            <CampoAreaTexto id="admin-elemento-observacao" rotulo="Observação" opcional ocupaLinhaInteira />
          </div>
        </fieldset>

        <fieldset className="pt-6 border-t border-linha">
          <legend className="float-left w-full mb-4 text-base font-semibold text-tinta">Desenho</legend>
          <div className="grid grid-cols-1 clear-left gap-4 sm:grid-cols-2">
            <CampoAreaTexto
              id="admin-representacao-descricao"
              rotulo="Orientações de desenho"
              exemplo="Descreva como o elemento deve ser representado no escritório."
              opcional
              ocupaLinhaInteira
            />
            <CampoImagem id="admin-representacao-simbolo" rotulo="Símbolo técnico" opcional />
            <CampoTexto
              id="admin-representacao-video"
              rotulo="Vídeo (YouTube)"
              tipo="url"
              exemplo="https://youtu.be/..."
              opcional
            />
            <CampoAreaTexto id="admin-representacao-observacao" rotulo="Observação" opcional ocupaLinhaInteira />
          </div>
        </fieldset>

        <div className="flex flex-wrap items-center justify-between pt-4 gap-3 border-t border-linha">
          <span className="text-[13px] text-suave">
            Persistência será conectada na etapa do Prisma.
          </span>
          <button
            type="button"
            disabled
            className="inline-flex items-center justify-center min-h-10 px-4 py-2 text-sm font-semibold text-sobre-marca bg-marca border border-marca rounded-md opacity-60 cursor-not-allowed"
          >
            Salvar elemento
          </button>
        </div>
      </form>
    </div>
  );
}
