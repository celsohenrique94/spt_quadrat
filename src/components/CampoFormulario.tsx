// Campos dos formulários do Painel Admin.

const CLASSES_ENTRADA =
  "w-full px-3 py-2.5 text-base text-tinta bg-superficie border border-linha-forte rounded-md placeholder:text-suave focus:border-marca focus:outline-2 focus:-outline-offset-1 focus:outline-marca";

const CLASSES_SELECAO =
  "w-full h-11 px-3 text-base text-tinta bg-superficie border border-linha-forte rounded-md focus:border-marca focus:outline-2 focus:-outline-offset-1 focus:outline-marca";

const CLASSES_ARQUIVO =
  "w-full px-3 py-2 text-sm text-texto bg-superficie border border-linha-forte rounded-md file:mr-3 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-tinta file:bg-sutil-forte file:border-0 file:rounded focus:border-marca focus:outline-2 focus:-outline-offset-1 focus:outline-marca";

// O "!" garante que a cor de erro vença a cor normal, que também está na lista de classes.
const CLASSES_COM_ERRO = "border-erro! focus:border-erro! focus:outline-erro!";

interface PropriedadesBaseCampo {
  id: string;
  rotulo: string;
  opcional?: boolean;
  ocupaLinhaInteira?: boolean;
}

// Usadas pelos formulários que gravam no banco: `nome` é a chave que o servidor recebe.
interface PropriedadesGravacao {
  nome?: string;
  erro?: string;
}

function idMensagemErro(id: string) {
  return `${id}-erro`;
}

function propriedadesAcessibilidadeErro(id: string, erro?: string) {
  return erro ? { "aria-invalid": true, "aria-describedby": idMensagemErro(id) } : {};
}

function MensagemErro({ id, erro }: { id: string; erro?: string }) {
  if (!erro) return null;
  return (
    <p id={idMensagemErro(id)} className="text-sm text-erro">
      {erro}
    </p>
  );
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

interface PropriedadesCampoTexto extends PropriedadesBaseCampo, PropriedadesGravacao {
  tipo?: "text" | "url";
  exemplo?: string;
  valorInicial?: string;
}

export function CampoTexto({
  tipo = "text",
  exemplo,
  nome,
  erro,
  valorInicial,
  ...propriedades
}: PropriedadesCampoTexto) {
  return (
    <div className={classesContainer(propriedades.ocupaLinhaInteira)}>
      <RotuloCampo {...propriedades} />
      <input
        id={propriedades.id}
        name={nome}
        type={tipo}
        placeholder={exemplo}
        defaultValue={valorInicial}
        required={!propriedades.opcional}
        className={`${CLASSES_ENTRADA} ${erro ? CLASSES_COM_ERRO : ""}`}
        {...propriedadesAcessibilidadeErro(propriedades.id, erro)}
      />
      <MensagemErro id={propriedades.id} erro={erro} />
    </div>
  );
}

interface PropriedadesCampoAreaTexto extends PropriedadesBaseCampo, PropriedadesGravacao {
  exemplo?: string;
  valorInicial?: string;
}

export function CampoAreaTexto({
  exemplo,
  nome,
  erro,
  valorInicial,
  ...propriedades
}: PropriedadesCampoAreaTexto) {
  return (
    <div className={classesContainer(propriedades.ocupaLinhaInteira)}>
      <RotuloCampo {...propriedades} />
      <textarea
        id={propriedades.id}
        name={nome}
        rows={3}
        placeholder={exemplo}
        defaultValue={valorInicial}
        required={!propriedades.opcional}
        className={`${CLASSES_ENTRADA} ${erro ? CLASSES_COM_ERRO : ""}`}
        {...propriedadesAcessibilidadeErro(propriedades.id, erro)}
      />
      <MensagemErro id={propriedades.id} erro={erro} />
    </div>
  );
}

export interface OpcaoSelecao {
  valor: string;
  rotulo: string;
}

// Converte registros do banco ({ id, nome }) nas opções de um select.
export function paraOpcoesSelecao(registros: { id: number; nome: string }[]): OpcaoSelecao[] {
  return registros.map((registro) => ({ valor: String(registro.id), rotulo: registro.nome }));
}

interface PropriedadesCampoSelecao extends PropriedadesBaseCampo, PropriedadesGravacao {
  opcoes: (string | OpcaoSelecao)[];
  valorInicial?: string;
  // Seleção controlada: quando a escolha muda outra parte da tela (ex.: o Editar preenche o formulário).
  valor?: string;
  aoMudar?: (valor: string) => void;
}

export function CampoSelecao({
  opcoes,
  nome,
  erro,
  valorInicial,
  valor,
  aoMudar,
  ...propriedades
}: PropriedadesCampoSelecao) {
  return (
    <div className={classesContainer(propriedades.ocupaLinhaInteira)}>
      <RotuloCampo {...propriedades} />
      <select
        id={propriedades.id}
        name={nome}
        defaultValue={valor === undefined ? valorInicial : undefined}
        value={valor}
        onChange={aoMudar && ((evento) => aoMudar(evento.target.value))}
        required={!propriedades.opcional}
        className={`${CLASSES_SELECAO} ${erro ? CLASSES_COM_ERRO : ""}`}
        {...propriedadesAcessibilidadeErro(propriedades.id, erro)}
      >
        <option value="">Selecione</option>
        {opcoes.map((opcao) => {
          const { valor: valorOpcao, rotulo } =
            typeof opcao === "string" ? { valor: opcao, rotulo: opcao } : opcao;
          return (
            <option key={valorOpcao} value={valorOpcao}>
              {rotulo}
            </option>
          );
        })}
      </select>
      <MensagemErro id={propriedades.id} erro={erro} />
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
