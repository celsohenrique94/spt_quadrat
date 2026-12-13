// Passo a passo dos tutoriais e procedimentos no formulário do admin.
//
// Cada passo vai ao servidor como "passos.<chave>.descricao", "passos.<chave>.linkFoto" e
// "passos.<chave>.linkVideo". A chave não muda enquanto o passo está na tela, nem quando outro
// passo é removido: assim cada mensagem de erro continua no passo em que aconteceu.

// Formato de cada passo na coluna JSONB (seção 4.1 do doc do banco).
export interface PassoCadastrado {
  descricao: string;
  linkFoto: string | null;
  linkVideo: string | null;
}

export interface PassoFormulario {
  chave: string;
  descricao: string;
  linkFoto: string;
  linkVideo: string;
}

type CampoPasso = Exclude<keyof PassoFormulario, "chave">;

const CAMPOS_PASSO: CampoPasso[] = ["descricao", "linkFoto", "linkVideo"];

const PADRAO_DESCRICAO_PASSO = /^passos\.(\d+)\.descricao$/;
const PADRAO_ERRO_PASSO = /^passos\.(\d+)\.(.+)$/;

export function nomeCampoPasso(chave: string, campo: CampoPasso) {
  return `passos.${chave}.${campo}`;
}

export function passoEmBranco(chave: string): PassoFormulario {
  return { chave, descricao: "", linkFoto: "", linkVideo: "" };
}

// Os passos na ordem em que estavam na tela (a ordem dos campos enviados).
export function passosDosValores(valores: Record<string, string>): PassoFormulario[] {
  const chaves = Object.keys(valores).flatMap((nome) => PADRAO_DESCRICAO_PASSO.exec(nome)?.[1] ?? []);
  return [...new Set(chaves)].map((chave) => ({
    chave,
    descricao: valores[nomeCampoPasso(chave, "descricao")] ?? "",
    linkFoto: valores[nomeCampoPasso(chave, "linkFoto")] ?? "",
    linkVideo: valores[nomeCampoPasso(chave, "linkVideo")] ?? "",
  }));
}

export function valoresDosPassos(passos: PassoFormulario[]): Record<string, string> {
  return Object.fromEntries(
    passos.flatMap((passo) => CAMPOS_PASSO.map((campo) => [nomeCampoPasso(passo.chave, campo), passo[campo]])),
  );
}

export function passosSalvos(passos: PassoCadastrado[]): PassoFormulario[] {
  return passos.map((passo, posicao) => ({
    chave: String(posicao),
    descricao: passo.descricao,
    linkFoto: passo.linkFoto ?? "",
    linkVideo: passo.linkVideo ?? "",
  }));
}

// A validação aponta o passo pela posição na lista ("passos.1.linkFoto"); a tela usa a chave.
export function errosComChaveDoPasso(erros: Record<string, string>, passos: PassoFormulario[]) {
  return Object.fromEntries(
    Object.entries(erros).map(([campo, erro]) => {
      const [, posicao, campoDoPasso] = PADRAO_ERRO_PASSO.exec(campo) ?? [];
      const passo = posicao === undefined ? undefined : passos[Number(posicao)];
      return [passo ? `passos.${passo.chave}.${campoDoPasso}` : campo, erro];
    }),
  );
}
