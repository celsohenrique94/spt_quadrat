import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { CampoAreaTexto, CampoSelecao, CampoTexto } from "@/components/CampoFormulario";
import { EditorPassos } from "@/components/EditorPassos";
import { passoEmBranco } from "@/lib/passosFormulario";

// O procedimento pertence a um equipamento, e o equipamento a uma categoria (ex.: GNSS → i93).
// As opções de categoria e equipamento virão das tabelas de opções do banco.
export default function AdminProcedimentosPage() {
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina
        secao="Painel Admin"
        titulo="Cadastro de Procedimentos"
        descricao="Cadastre configurações de equipamentos e etapas operacionais para consulta em campo."
      />

      <form className="flex flex-col p-5 gap-5 bg-superficie border border-linha rounded-lg sm:p-8">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <CampoSelecao
            id="admin-procedimento-categoria"
            rotulo="Categoria"
            opcoes={["Estação Total", "GNSS"]}
          />
          <CampoSelecao id="admin-procedimento-equipamento" rotulo="Equipamento" opcoes={["i73", "i93"]} />
          <CampoTexto
            id="admin-procedimento-titulo"
            rotulo="Título"
            exemplo="Ex.: Configuração NTRIP"
            ocupaLinhaInteira
          />
          <CampoAreaTexto
            id="admin-procedimento-descricao"
            rotulo="Descrição"
            exemplo="Explique o que o procedimento faz."
            ocupaLinhaInteira
          />
          <CampoTexto id="admin-procedimento-software" rotulo="Software" exemplo="Ex.: LandStar 8" opcional />
          <CampoTexto
            id="admin-procedimento-versao-software"
            rotulo="Versão do software"
            exemplo="Ex.: 8.0.1.7"
            opcional
          />
        </div>

        <EditorPassos idPrefixo="admin-procedimento" passosIniciais={[passoEmBranco("0")]} erros={{}} />

        <CampoAreaTexto id="admin-procedimento-observacao" rotulo="Observação" opcional />

        <div className="flex flex-wrap items-center justify-between pt-4 gap-3 border-t border-linha">
          <span className="text-[13px] text-suave">
            Persistência será conectada na etapa do Prisma.
          </span>
          <button
            type="button"
            disabled
            className="inline-flex items-center justify-center min-h-10 px-4 py-2 text-sm font-semibold text-sobre-marca bg-marca border border-marca rounded-md opacity-60 cursor-not-allowed"
          >
            Salvar procedimento
          </button>
        </div>
      </form>
    </div>
  );
}
