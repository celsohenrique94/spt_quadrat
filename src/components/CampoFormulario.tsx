// Campos dos formulários do Painel Admin. Ainda não salvam nada: a conexão com o banco vem depois.

const CLASSES_ENTRADA =
  "w-full px-3 py-2.5 text-base text-tinta bg-superficie border border-linha-forte rounded-md placeholder:text-suave focus:border-marca focus:outline-2 focus:-outline-offset-1 focus:outline-marca";

const CLASSES_SELECAO =
  "w-full h-11 px-3 text-base text-tinta bg-superficie border border-linha-forte rounded-md focus:border-marca focus:outline-2 focus:-outline-offset-1 focus:outline-marca";

const CLASSES_ARQUIVO =
  "w-full px-3 py-2 text-sm text-texto bg-superficie border border-linha-forte rounded-md file:mr-3 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-tinta file:bg-sutil-forte file:border-0 file:rounded focus:border-marca focus:outline-2 focus:-outline-offset-1 focus:outline-marca";

interface PropriedadesBaseCampo {
  id: string;
  rotulo: string;
  opcional?: boolean;
  ocupaLinhaInteira?: boolean;
}

function RotuloCampo({ id, rotulo, opcional }: PropriedadesBaseCampo) {
  return (
    <label htmlFor={id} className="text-sm font-semibold text-tinta">
      {rotulo}
      {opcional && <span className="font-normal text-suave"> (opcional)</span>}
    </label>
  );
}

function classesContainer(ocupaLinhaInteira?: boolean) {
  return `flex flex-col gap-1.5 ${ocupaLinhaInteira ? "sm:col-span-2" : ""}`;
}

interface PropriedadesCampoTexto extends PropriedadesBaseCampo {
  tipo?: "text" | "url";
  exemplo?: string;
}

export function CampoTexto({ tipo = "text", exemplo, ...propriedades }: PropriedadesCampoTexto) {
  return (
    <div className={classesContainer(propriedades.ocupaLinhaInteira)}>
      <RotuloCampo {...propriedades} />
      <input
        id={propriedades.id}
        type={tipo}
        placeholder={exemplo}
        required={!propriedades.opcional}
        className={CLASSES_ENTRADA}
      />
    </div>
  );
}

interface PropriedadesCampoAreaTexto extends PropriedadesBaseCampo {
  exemplo?: string;
}

export function CampoAreaTexto({ exemplo, ...propriedades }: PropriedadesCampoAreaTexto) {
  return (
    <div className={classesContainer(propriedades.ocupaLinhaInteira)}>
      <RotuloCampo {...propriedades} />
      <textarea
        id={propriedades.id}
        rows={3}
        placeholder={exemplo}
        required={!propriedades.opcional}
        className={CLASSES_ENTRADA}
      />
    </div>
  );
}

interface PropriedadesCampoSelecao extends PropriedadesBaseCampo {
  opcoes: string[];
}

export function CampoSelecao({ opcoes, ...propriedades }: PropriedadesCampoSelecao) {
  return (
    <div className={classesContainer(propriedades.ocupaLinhaInteira)}>
      <RotuloCampo {...propriedades} />
      <select id={propriedades.id} required={!propriedades.opcional} className={CLASSES_SELECAO}>
        <option value="">Selecione</option>
        {opcoes.map((opcao) => (
          <option key={opcao} value={opcao}>
            {opcao}
          </option>
        ))}
      </select>
    </div>
  );
}

// Imagens serão enviadas do admin direto para o Cloudinary.
export function CampoImagem(propriedades: PropriedadesBaseCampo) {
  return (
    <div className={classesContainer(propriedades.ocupaLinhaInteira)}>
      <RotuloCampo {...propriedades} />
      <input
        id={propriedades.id}
        type="file"
        accept="image/*"
        required={!propriedades.opcional}
        className={CLASSES_ARQUIVO}
      />
    </div>
  );
}
