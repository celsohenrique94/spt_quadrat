// Resposta da ação do servidor para os formulários do admin.
export interface EstadoFormulario {
  situacao: "inicial" | "erro" | "sucesso";
  mensagem?: string;
  erros: Record<string, string>;
  // O que foi digitado volta para a tela quando há erro, para não ter que digitar de novo.
  valores: Record<string, string>;
}

export type ModoFormulario = "registrar" | "editar";

export const ESTADO_INICIAL_FORMULARIO: EstadoFormulario = { situacao: "inicial", erros: {}, valores: {} };

export const MENSAGENS_SUCESSO: Record<ModoFormulario, string> = {
  registrar: "Registro concluído.",
  editar: "Edição concluída.",
};

// Avisos que aparecem embaixo do Salvar quando a falha não é de um campo. O que foi digitado continua na tela.
export const MENSAGENS_FALHA = {
  // A sessão do login terminou com o formulário aberto: dá para entrar de novo em outra aba e salvar.
  sessaoEncerrada: "Sua sessão terminou. Entre de novo em outra aba e depois clique em Salvar.",
  // Falha que a pessoa não resolve no formulário (ex.: banco fora do ar). O detalhe vai para o log do servidor.
  salvar: "Não foi possível salvar agora. Tente de novo em instantes e, se continuar, avise o responsável pelo site.",
  // A OS foi concluída ou cancelada (talvez em outra aba) depois que o formulário foi aberto.
  ordemFinalizada: "Esta OS já foi concluída ou cancelada e não pode mais ser alterada.",
};

export function falhaGeral(mensagem: string, valores: Record<string, string>): EstadoFormulario {
  return { situacao: "erro", mensagem, erros: {}, valores };
}
