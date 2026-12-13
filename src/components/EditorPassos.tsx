import { CampoImagem, CampoTexto } from "@/components/CampoFormulario";

const CLASSES_BOTAO_SECUNDARIO_DESATIVADO =
  "inline-flex items-center justify-center min-h-10 px-4 py-2 text-sm font-semibold text-tinta whitespace-nowrap bg-superficie border border-linha-forte rounded-md opacity-60 cursor-not-allowed";

// Molde do passo a passo no admin: cada passo tem descrição (obrigatória), foto e vídeo.
// Ainda mostra um passo fixo; adicionar e remover passos vem com a conexão ao banco.
export function EditorPassos({ idPrefixo }: { idPrefixo: string }) {
  const idPasso = `${idPrefixo}-passo-1`;

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1 text-sm font-semibold text-tinta">Passo a passo</legend>

      <div className="grid grid-cols-1 items-end p-4 gap-3 bg-sutil border border-linha rounded-md md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
        <div className="md:col-span-3">
          <CampoTexto id={`${idPasso}-descricao`} rotulo="Passo 1" exemplo="Descreva o que fazer neste passo." />
        </div>
        <CampoImagem id={`${idPasso}-foto`} rotulo="Foto" opcional />
        <CampoTexto id={`${idPasso}-video`} rotulo="Vídeo (YouTube)" tipo="url" exemplo="https://youtu.be/..." opcional />
        <button type="button" disabled className={CLASSES_BOTAO_SECUNDARIO_DESATIVADO}>
          Remover
        </button>
      </div>

      <button type="button" disabled className={`self-start ${CLASSES_BOTAO_SECUNDARIO_DESATIVADO}`}>
        + Adicionar passo
      </button>
    </fieldset>
  );
}
