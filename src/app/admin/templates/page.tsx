import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { CampoAreaTexto, CampoSelecao, CampoTexto } from "@/components/CampoFormulario";

// As opções de contrato, atividade e tipo de arquivo virão das tabelas de opções do banco.
export default function AdminTemplatesPage() {
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina
        secao="Painel Admin"
        titulo="Cadastro de Templates"
        descricao="Cadastre arquivos .DWT e materiais organizados por contrato, atividade e versão."
      />

      <form className="flex flex-col p-5 gap-5 bg-superficie border border-linha rounded-lg sm:p-8">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <CampoTexto
            id="admin-template-titulo"
            rotulo="Título"
            exemplo="Ex.: Template Levantamento Cadastral"
            ocupaLinhaInteira
          />
          <CampoSelecao id="admin-template-contrato" rotulo="Contrato" opcoes={["IPPUC", "PMC", "SMOP-OPO"]} />
          <CampoSelecao
            id="admin-template-atividade"
            rotulo="Atividade"
            opcoes={["Levantamento Cadastral", "Planialtimetria"]}
          />
          <CampoSelecao id="admin-template-tipo-arquivo" rotulo="Tipo de arquivo" opcoes={["DWT"]} />
          <CampoTexto id="admin-template-versao" rotulo="Versão" exemplo="Ex.: 2026.1" />
          <CampoTexto
            id="admin-template-link"
            rotulo="Link de download (Google Drive)"
            tipo="url"
            exemplo="https://drive.google.com/..."
            ocupaLinhaInteira
          />
          <CampoAreaTexto
            id="admin-template-descricao"
            rotulo="Descrição"
            exemplo="Explique o que o arquivo contém."
            ocupaLinhaInteira
          />
          <CampoAreaTexto id="admin-template-observacao" rotulo="Observação" opcional ocupaLinhaInteira />
        </div>

        <div className="flex flex-wrap items-center justify-between pt-4 gap-3 border-t border-linha">
          <span className="text-[13px] text-suave">
            Persistência será conectada na etapa do Prisma.
          </span>
          <button
            type="button"
            disabled
            className="inline-flex items-center justify-center min-h-10 px-4 py-2 text-sm font-semibold text-sobre-marca bg-marca border border-marca rounded-md opacity-60 cursor-not-allowed"
          >
            Salvar template
          </button>
        </div>
      </form>
    </div>
  );
}
